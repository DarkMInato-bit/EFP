import * as Vosk from 'react-native-vosk';
import BackgroundService from 'react-native-background-actions';
import TTSService from './TTSService';
import { DeviceEventEmitter, Platform, PermissionsAndroid } from 'react-native';

const WAKE_WORD = "assistant"; // Vosk is better with lower case single words for wake

class VoiceCommandService {
    private static instance: VoiceCommandService;
    private subscriptions: any[] = [];
    private isPaused = false;
    private modelLoaded = false;
    private isWaitingForCommand = false;
    // True after the user says "find" (or "search") and we've prompted them
    // for the place name. While true, Vosk runs in FULL VOCAB mode so it can
    // transcribe arbitrary place names like "allied hospital" / "kfc".
    private isWaitingForFindPlace = false;
    private isStarting = false;
    private commandTimeout: any = null;

    private constructor() {
        // Listen for TTS events to pause/resume recognition
        DeviceEventEmitter.addListener('TTS_START', () => {
            if (this.modelLoaded) this.pauseRecognition();
        });
        DeviceEventEmitter.addListener('TTS_FINISH', () => {
            if (this.modelLoaded) {
                // 1.5s delay (was 500ms). Critical for the find-place flow:
                // when Vosk is in full-vocab mode it would happily transcribe
                // the speaker tail of "What would you like to find?" as a
                // place name. The longer gap lets the audio buffer clear.
                setTimeout(() => this.resumeRecognition(), 1500);
            }
        });
    }

    // Wake-word phrases. ANY of these fires handleWakeWord(). Closed grammar
    // so only these tokens come through during idle listening — everything
    // else gets [unk] and is ignored. Cheap, prevents random transcription.
    private WAKE_GRAMMAR = ["assistant", "you there", "hey you", "are you there"];
    private WAKE_PHRASES = ["assistant", "you there", "hey you", "are you there"];

    // Grammar used DURING the post-wake command window. Closed list of tab
    // names + common verbs so Vosk reliably recognizes "go to camera",
    // "open history", etc. Closed grammar = high accuracy for these exact
    // words (better than full vocab for short tab names).
    private COMMAND_GRAMMAR = [
        "go", "to", "the", "open", "show", "take", "me", "find", "search",
        "home", "dashboard", "map", "navigation", "camera", "history", "profile",
        "stop", "cancel", "exit", "help",
        "[unk]",
    ];

    // Trigger words for the find-place two-step flow.
    private FIND_TRIGGERS = ["find", "search"];

    // Closed grammar used for the find-place capture (after "What would you
    // like to find?"). Full vocab made Vosk pick high-frequency English
    // words over actual place names — e.g. "Allied Hospital" → "Light
    // Hospital" because "light" is far more common in the LM than "allied".
    // This grammar biases recognition toward Pakistani place vocabulary.
    // Add words specific to your test environment as needed.
    private PLACE_GRAMMAR = [
        // Place-type nouns
        "hospital", "clinic", "school", "college", "university", "market",
        "bazaar", "mall", "plaza", "tower", "park", "garden", "mosque",
        "masjid", "church", "station", "stop", "stand", "club", "hotel",
        "restaurant", "cafe", "bank", "atm", "office", "shop", "pharmacy",
        "petrol", "pump", "fuel", "airport",
        // Pakistani city / area words
        "lahore", "karachi", "islamabad", "faisalabad", "rawalpindi",
        "multan", "peshawar", "quetta", "gujranwala", "sialkot", "hyderabad",
        "lyallpur",
        // Common Faisalabad places (add more from your local map)
        "allied", "fauji", "civil", "district", "dhq", "agha", "khan",
        "fatima", "fatimah", "aziz", "madina", "national", "international",
        // Colony / sector / area modifiers
        "colony", "town", "city", "block", "sector", "phase", "scheme",
        "model", "defence", "dha", "satellite", "samanabad", "gulberg",
        "garden", "johar", "askari", "bahria", "askari", "lyallpur",
        "ghulam", "muhammad", "abad", "jinnah", "iqbal",
        // Direction / road words
        "main", "g", "t", "road", "street", "ring", "super", "highway",
        "north", "south", "east", "west", "central", "old", "new",
        "near", "the", "of", "and", "by",
        // Generic fallback
        "[unk]",
    ];

    public static getInstance(): VoiceCommandService {
        if (!VoiceCommandService.instance) {
            VoiceCommandService.instance = new VoiceCommandService();
        }
        return VoiceCommandService.instance;
    }

    private sleep = (time: number) => new Promise<void>((resolve) => setTimeout(resolve, time));

    private backgroundTask = async (taskData: any) => {
        try {
            console.log('Voice Command Service: Initializing...');
            this.modelLoaded = false;

            // Load the model
            await Vosk.loadModel('model-en');
            this.modelLoaded = true;
            console.log('Voice Command Service: Model Loaded');

            // Setup listeners
            this.subscriptions.push(Vosk.onResult((res: string) => {
                if (this.isPaused || TTSService.isSpeaking()) {
                    console.log('Voice Command Service: STT is paused or app is speaking. Ignoring.');
                    return;
                }

                let text = '';
                try {
                    const parsed = JSON.parse(res);
                    text = (parsed.text || '').toLowerCase();
                } catch (e) {
                    text = res.toLowerCase();
                }

                if (text.trim().length > 0) {
                    console.log('Vosk Result:', text);

                    // Match ANY wake phrase, not just the WAKE_WORD constant.
                    const isWake = this.WAKE_PHRASES.some(p => text.includes(p));
                    if (isWake && !this.isWaitingForCommand) {
                        this.handleWakeWord();
                        return;
                    }

                    if (!this.isWaitingForCommand) {
                        console.log('Voice Command Service: Command ignored (no wake word heard recently):', text);
                        return;
                    }

                    // We're inside the post-wake command window.
                    // STEP 2 of find flow: capture the place name spoken in
                    // response to "What would you like to find?". Vosk is in
                    // full-vocab mode here so use the raw text (don't strip
                    // [unk] in case the user said "the kfc" → "the [unk]").
                    if (this.isWaitingForFindPlace) {
                        const place = text.replace(/\[unk\]/g, '').trim();
                        if (place.length === 0) return; // pure noise — keep listening
                        this.dispatchFindPlace(place);
                        return;
                    }

                    // Closed-grammar command — strip [unk] noise around it.
                    const cleaned = text.replace(/\[unk\]/g, '').trim();
                    if (cleaned.length === 0) return;

                    // STEP 1 of find flow: user said "find" / "search" alone.
                    // Prompt them for the place name and switch to full vocab.
                    const startsWithFind = this.FIND_TRIGGERS.some(t =>
                        cleaned === t || cleaned.startsWith(t + ' ')
                    );
                    if (startsWithFind) {
                        this.handleFindPrompt();
                        return;
                    }

                    // Plain tab command — emit as usual.
                    DeviceEventEmitter.emit('onVoiceCommand', cleaned);
                    this.endCommandWindow();
                }
            }));

            this.subscriptions.push(Vosk.onError((err: any) => {
                console.error('Vosk Error:', err);
            }));

            // Start recognition
            await Vosk.start();
            this.isPaused = false;
            console.log('Voice Command Service: Listening for wake word...');

            // Keep the background task alive
            while (BackgroundService.isRunning()) {
                await this.sleep(1000);
            }
        } catch (error) {
            console.error('Voice Command Service Error:', error);
        } finally {
            this.cleanup();
        }
    };

    private cleanup() {
        this.subscriptions.forEach(sub => sub.remove());
        this.subscriptions = [];
        this.modelLoaded = false;
        this.stopCommandWaiting();
        try {
            Vosk.stop();
            Vosk.unload();
        } catch (e) {
            console.log('Cleanup: Vosk already stopped or unloaded');
        }
    }

    public async pauseRecognition() {
        if (this.isPaused || !this.modelLoaded) return;
        console.log('Voice Command Service: Pausing recognition...');
        this.isPaused = true;
        try {
            await Vosk.stop();
        } catch (e) {
            console.error('Error stopping Vosk:', e);
        }
    }

    public async resumeRecognition() {
        if (!this.isPaused || !this.modelLoaded || !BackgroundService.isRunning() || this.isStarting) return;
        console.log('Voice Command Service: Resuming recognition...');
        this.isStarting = true;
        try {
            // Pick grammar based on current state:
            //  - find-place mode  → PLACE_GRAMMAR (Pakistani place vocab).
            //                       Full vocab made Vosk pick high-frequency
            //                       English words ("light" instead of "allied"),
            //                       so we bias the LM toward place names.
            //  - command window   → COMMAND_GRAMMAR (tab names + verbs).
            //  - idle             → WAKE_GRAMMAR (wake phrases only; cheap).
            let modeLabel: string;
            if (this.isWaitingForFindPlace) {
                await Vosk.start({ grammar: this.PLACE_GRAMMAR });
                modeLabel = 'find-place';
            } else if (this.isWaitingForCommand) {
                await Vosk.start({ grammar: this.COMMAND_GRAMMAR });
                modeLabel = 'command';
            } else {
                await Vosk.start({ grammar: this.WAKE_GRAMMAR });
                modeLabel = 'wake';
            }
            this.isPaused = false;
            console.log(`Voice Command Service: Vosk listening (${modeLabel} mode).`);

            // Start/refresh the 7s command-window timer NOW (Vosk is finally
            // listening for commands). Doing this in handleWakeWord means the
            // TTS prompt burns ~3-4s of the window before the user can speak.
            if (this.isWaitingForCommand) {
                this.refreshCommandWindow();
            }
        } catch (e: any) {
            console.error('Error starting Vosk:', e);
            if (e.message?.includes('Model is not loaded')) {
                this.modelLoaded = false;
            }
        } finally {
            this.isStarting = false;
        }
    }

    private async handleWakeWord() {
        // Recognition will be paused automatically by TTS_START event.
        // resumeRecognition() will switch Vosk to COMMAND_GRAMMAR and start
        // the 7s window once TTS finishes — that's why we don't call
        // refreshCommandWindow() here.
        this.isWaitingForCommand = true;
        if (this.commandTimeout) {
            clearTimeout(this.commandTimeout);
            this.commandTimeout = null;
        }
        TTSService.speak("Yes? I am listening.");
        DeviceEventEmitter.emit('onWakeWordDetected', {});
    }

    // Open or extend the 7-second command window. Started by resumeRecognition
    // *after* Vosk is actually in command mode, so the user gets the full 7s
    // (not 7s minus the TTS prompt time).
    private refreshCommandWindow() {
        this.isWaitingForCommand = true;
        if (this.commandTimeout) clearTimeout(this.commandTimeout);
        this.commandTimeout = setTimeout(() => this.endCommandWindow(), 7000);
    }

    // Close the post-wake command window and revert Vosk to wake-only mode
    // so background speech doesn't keep firing commands.
    private async endCommandWindow() {
        if (!this.isWaitingForCommand && !this.isWaitingForFindPlace) return;
        this.isWaitingForCommand = false;
        this.isWaitingForFindPlace = false;
        if (this.commandTimeout) {
            clearTimeout(this.commandTimeout);
            this.commandTimeout = null;
        }
        if (this.modelLoaded && !this.isPaused) {
            try {
                await Vosk.stop();
                this.isPaused = true;     // resumeRecognition will flip back to false
                await this.resumeRecognition();
            } catch (e) {
                console.error('endCommandWindow failed:', e);
            }
        }
    }

    // STEP 1 of "find" flow: prompt the user for the place name, then swap
    // Vosk to full-vocab mode so we can capture an arbitrary place name.
    private async handleFindPrompt() {
        console.log('Voice Command Service: find/search heard — asking for place name.');
        this.isWaitingForFindPlace = true;
        // Keep isWaitingForCommand=true so the place-name capture still
        // happens inside the command-window flow.
        if (this.commandTimeout) {
            clearTimeout(this.commandTimeout);
            this.commandTimeout = null;
        }
        TTSService.speak("What would you like to find?");
        // resumeRecognition (after TTS_FINISH + 1.5s delay) will start Vosk
        // in full-vocab mode because isWaitingForFindPlace is true, AND will
        // restart the 7s window so the user has time to speak the place.
    }

    // STEP 2 of "find" flow: place name captured. Send it through the same
    // onVoiceCommand path so App.tsx routes it to MapTab + emits
    // mapVoiceDestination, which MapView already listens for.
    private async dispatchFindPlace(place: string) {
        console.log('Voice Command Service: find place captured →', place);
        // Reset state BEFORE emitting so endCommandWindow doesn't accidentally
        // re-enter find mode.
        this.isWaitingForFindPlace = false;
        DeviceEventEmitter.emit('onVoiceCommand', `find ${place}`);
        await this.endCommandWindow();
    }

    private stopCommandWaiting() {
        this.isWaitingForCommand = false;
        if (this.commandTimeout) {
            clearTimeout(this.commandTimeout);
            this.commandTimeout = null;
        }
    }

    public async startService() {
        if (BackgroundService.isRunning()) return;

        // Check for microphone permission at runtime for Android 14+
        if (Platform && Platform.OS === 'android') {
            const granted = await PermissionsAndroid.check(PermissionsAndroid.PERMISSIONS.RECORD_AUDIO);
            if (!granted) {
                const request = await PermissionsAndroid.request(PermissionsAndroid.PERMISSIONS.RECORD_AUDIO);
                if (request !== PermissionsAndroid.RESULTS.GRANTED) {
                    console.log('Voice Command Service: Microphone permission denied');
                    return;
                }
            }
        }

        const options = {
            taskName: 'VoiceAssistant',
            taskTitle: 'Eye For Blind Assistant',
            taskDesc: 'Listening for voice commands...',
            taskIcon: {
                name: 'ic_launcher',
                type: 'mipmap',
            },
            color: '#ff00ff',
            // Required on Android 14+ (targetSdk 34+): the foreground service must
            // declare its type. Vosk listens to the mic, so 'microphone'.
            // @ts-ignore - field exists in the native module but is not in the TS types
            foregroundServiceType: ['microphone'] as any,
            // @ts-ignore - internal usage
            parameters: {
                delay: 1000,
            },
        };

        try {
            await BackgroundService.start(this.backgroundTask, options);
        } catch (e) {
            console.error('Failed to start Background Service:', e);
        }
    }

    public async stopService() {
        await BackgroundService.stop();
        this.cleanup();
    }

    // Lets a screen open the 7s command window without requiring the user to
    // say the wake word first (e.g. when they tap the mic button on the map).
    public openCommandWindow() {
        this.refreshCommandWindow();
    }
}

export default VoiceCommandService.getInstance();