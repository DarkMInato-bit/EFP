import * as Vosk from 'react-native-vosk';
import Voice from '@react-native-voice/voice';
import BackgroundService from 'react-native-background-actions';
import TTSService from './TTSService';
import { DeviceEventEmitter, Platform, PermissionsAndroid } from 'react-native';

const WAKE_WORD = "aya"; // Vosk is better with lower case single words for wake

class VoiceCommandService {
    private static instance: VoiceCommandService;
    private subscriptions: any[] = [];
    private isPaused = false;
    private modelLoaded = false;
    private isWaitingForCommand = false;
    // True after the user says "find" (or "search") and we've prompted them
    // for the place name. While true, Vosk runs in PLACE_GRAMMAR mode so it
    // can transcribe place names biased toward Pakistani vocabulary.
    private isWaitingForFindPlace = false;
    // True when we've just handled a wake word and are expecting to use
    // voice recognition for the command after TTS finishes.
    private isExpectingVoiceAfterTTS = false;
    private isStarting = false;
    private commandTimeout: any = null;
    // iOS-only echo-suppression window. Vosk's audio tap stays running
    // through TTS (we don't pause on iOS — would cause choppy audio session
    // swaps). Instead we mark a timestamp until which any Vosk result is
    // dropped: from the moment TTS starts until 1500 ms AFTER it ends. The
    // ms tail catches batched audio that Vosk emits a moment after TTS
    // finishes, which still contains the speaker's tail/echo.
    private iosTtsActiveUntil = 0;
    private isWalkthroughActive = false;

    public setWalkthroughActive(active: boolean) {
        this.isWalkthroughActive = active;
    }

    public getIsWalkthroughActive() {
        return this.isWalkthroughActive;
    }

    private constructor() {
        if (Platform.OS === 'ios') {
            // iOS: keep Vosk running but mark a "TTS echo window" we use to
            // discard results in onResult. No audio-engine restart needed.
            DeviceEventEmitter.addListener('TTS_START', () => {
                // Set far-future timestamp; TTS_FINISH will clamp it down.
                this.iosTtsActiveUntil = Number.POSITIVE_INFINITY;
            });
            DeviceEventEmitter.addListener('TTS_FINISH', () => {
                // 1500 ms grace period for speaker tail + Vosk batched
                // emissions to clear before we trust the mic input again.
                this.iosTtsActiveUntil = Date.now() + 1500;
            });
        } else {
            // Android: hardware echo isn't a problem and Vosk's audio engine
            // restart is cheap, so pause/resume is the right call.
            DeviceEventEmitter.addListener('TTS_START', () => {
                if (this.modelLoaded) this.pauseRecognition();
            });
            DeviceEventEmitter.addListener('TTS_FINISH', () => {
                if (this.modelLoaded) {
                    // If we're expecting voice recognition after TTS (e.g., after wake word),
                    // start voice recognition instead of resuming Vosk
                    if (this.isExpectingVoiceAfterTTS) {
                        this.isExpectingVoiceAfterTTS = false;
                        this.startVoiceRecognition();
                    } else {
                        setTimeout(() => this.resumeRecognition(), 1500);
                    }
                }
            });
        }
    }

    // Wake-word phrases. ANY of these fires handleWakeWord(). Closed grammar
    // so only these tokens come through during idle listening — everything
    // else gets [unk] and is ignored. Cheap, prevents random transcription.
    private WAKE_GRAMMAR = ["aya", "you there", "hey you", "are you there"];
    private WAKE_PHRASES = ["aya", "you there", "hey you", "are you there"];

    // Grammar used DURING the post-wake command window. Closed list of tab
    // names + common verbs so Vosk reliably recognizes "go to camera",
    // "open history", etc. Closed grammar = high accuracy for these exact
    // words (better than full vocab for short tab names).
    private COMMAND_GRAMMAR = [
        "go", "to", "the", "open", "show", "take", "me", "find", "search", "navigate",
        "home", "dashboard", "map", "navigation", "camera", "history", "profile",
        "stop", "cancel", "exit", "help",
        "next", "back", "previous", "continue", "skip", "finish", "done",
        // start/begin/now → "start navigation" / "begin navigation" /
        // "start now" voice command to kick off the route the user already
        // marked on the map (replaces the on-screen Start Navigation button).
        "start", "begin", "now", "let's", "lets",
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
    // IMPORTANT: every word here must exist in the underlying Vosk model's
    // pronunciation lexicon, or Vosk will emit [unk] for it. Phonetic spelling
    // variants ("haspital", "iskool") do NOT work — Vosk can't invent
    // pronunciations from spelling. For misheard variants, add a mapping in
    // SOUND_ALIKES in GeocodingService (post-processing) instead.
    private PLACE_GRAMMAR = [
        // ── Place-type nouns ───────────────────────────────────────────
        "hospital", "clinic", "school", "college", "university", "market",
        "bazaar", "mall", "plaza", "tower", "park", "garden", "mosque",
        "masjid", "church", "station", "stop", "stand", "club", "hotel",
        "restaurant", "cafe", "bank", "atm", "office", "shop", "pharmacy",
        "petrol", "pump", "fuel", "airport", "society", "complex",

        // ── Pakistani city names (also in English lexicon as proper nouns) ─
        "lahore", "karachi", "islamabad", "faisalabad", "rawalpindi",
        "multan", "peshawar", "quetta", "gujranwala", "sialkot", "hyderabad",
        "lyallpur", "pindi",

        // ── Hospital chains / common building names ────────────────────
        "allied", "fauji", "civil", "district", "agha", "khan",
        "fatima", "fatimah", "aziz", "madina", "national", "international",
        "kohinoor", "noor", "saleem",

        // ── Colony / sector / area modifiers ───────────────────────────
        "colony", "town", "city", "block", "sector", "phase", "scheme",
        "model", "defence", "satellite", "samanabad", "gulberg",
        "johar", "askari", "bahria", "people", "peoples",
        "ghulam", "muhammad", "abad", "jinnah", "iqbal", "madina",
        "kohistan", "lyallpur",

        // ── Roads & direction ──────────────────────────────────────────
        "main", "road", "street", "ring", "super", "highway", "motorway",
        "canal", "satiana", "satyana", "jaranwala",
        "north", "south", "east", "west", "central", "old", "new",
        "near", "the", "of", "and", "by", "to",

        // ── Generic fallback for unknown audio segments ────────────────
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
                // iOS-only echo window: even after TTS_FINISH fires, the
                // speaker tail + Vosk's batched audio mean results emitted
                // in the next ~1.5 sec can still contain TTS audio. Drop them.
                if (Platform.OS === 'ios' && Date.now() < this.iosTtsActiveUntil) {
                    console.log('Voice Command Service: ignoring Vosk result inside iOS TTS echo window.');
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
                    // STEP 2 of find flow: place name spoken in response to
                    // "What would you like to find?". Vosk is in PLACE_GRAMMAR
                    // mode here. Strip [unk] noise (e.g. "the [unk] hospital"
                    // → "the hospital") and dispatch.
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
            // Pick Vosk grammar based on current state:
            //  - find-place mode → PLACE_GRAMMAR (Pakistani place vocab,
            //                       biased toward "allied", "hospital",
            //                       city names, etc.)
            //  - command window  → COMMAND_GRAMMAR (tab names + verbs)
            //  - idle            → WAKE_GRAMMAR (wake phrases only; cheap)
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
            if (this.isWaitingForCommand || this.isWaitingForFindPlace) {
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
        // When TTS finishes, we'll start voice recognition for the command.
        this.isWaitingForCommand = true;
        this.isExpectingVoiceAfterTTS = true;
        if (this.commandTimeout) {
            clearTimeout(this.commandTimeout);
            this.commandTimeout = null;
        }
        TTSService.speak("Yes? I'm listening.");
        DeviceEventEmitter.emit('onWakeWordDetected', {});
    }

    /** Start native voice recognition for command input */
    private async startVoiceRecognition() {
        console.log('Voice Command Service: Starting voice recognition...');
        try {
            // Start listening with English US language model
            await Voice.start('en-US');
        } catch (e) {
            console.error('Error starting voice recognition:', e);
            // Fall back to resuming Vosk if voice recognition fails
            await this.resumeRecognition();
        }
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

    // STEP 1 of "find" flow: prompt for place name, then Vosk swaps to
    // PLACE_GRAMMAR after TTS so the next utterance is captured biased
    // toward Pakistani place vocabulary.
    private async handleFindPrompt() {
        console.log('Voice Command Service: find/search heard — asking for place name.');
        this.isWaitingForFindPlace = true;
        // Clear any pending 7s timer; resumeRecognition will start a fresh
        // window when Vosk transitions to PLACE_GRAMMAR after the TTS prompt.
        if (this.commandTimeout) {
            clearTimeout(this.commandTimeout);
            this.commandTimeout = null;
        }
        TTSService.speak("What would you like to find?");
    }

    // STEP 2 of "find" flow: place name captured by Vosk in PLACE_GRAMMAR
    // mode. Emit through onVoiceCommand as "find <place>" so App.tsx's
    // regex routes it to MapTab + emits mapVoiceDestination.
    private async dispatchFindPlace(place: string) {
        console.log('Voice Command Service: find place captured →', place);
        // Reset flags BEFORE emitting so endCommandWindow's mode-swap
        // doesn't accidentally re-enter find-place mode.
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
        // If a stale background service is running from a previous JS context
        // (e.g. after a hot reload in dev), stop it first so the task is always
        // re-registered in the current JS bundle. Without this, the native service
        // tries to call back with key "VoiceAssistant1" but finds no registered
        // handler → "No task registered for key VoiceAssistant1" warning.
        if (BackgroundService.isRunning()) {
            console.log('Voice Command Service: Stopping stale background service before restart...');
            await BackgroundService.stop();
            this.cleanup();
        }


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

    /**
     * Handle the end of native speech recognition.
     * Stops voice recognition and resumes Vosk for wake word detection.
     */
    public async onNativeSpeechEnd() {
        console.log('Voice Command Service: Native speech ended, resuming wake word detection...');
        try {
            await Voice.stop();
        } catch (e) {
            console.error('Error stopping voice recognition:', e);
        }
        // Resume Vosk for wake word detection
        if (this.modelLoaded) {
            await this.resumeRecognition();
        }
    }
}

export default VoiceCommandService.getInstance();