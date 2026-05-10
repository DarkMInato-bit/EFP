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
    private commandTimeout: any = null;

    private constructor() { 
        // Listen for TTS events to pause/resume recognition
        DeviceEventEmitter.addListener('TTS_START', () => {
            if (this.modelLoaded) this.pauseRecognition();
        });
        DeviceEventEmitter.addListener('TTS_FINISH', () => {
            if (this.modelLoaded) {
                // Delay resume slightly to avoid catching the tail end of audio
                setTimeout(() => this.resumeRecognition(), 500);
            }
        });
    }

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
                    if (text.includes(WAKE_WORD)) {
                        this.handleWakeWord();
                    } else if (this.isWaitingForCommand) {
                        DeviceEventEmitter.emit('onVoiceCommand', text);
                        // Sliding window: each successful command resets the
                        // 7s timer instead of closing it, so the user can
                        // chain commands without saying "assistant" each time.
                        this.refreshCommandWindow();
                    } else {
                        console.log('Voice Command Service: Command ignored (no wake word heard recently):', text);
                    }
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
        if (!this.isPaused || !this.modelLoaded || !BackgroundService.isRunning()) return;
        console.log('Voice Command Service: Resuming recognition...');
        try {
            await Vosk.start();
            this.isPaused = false;
        } catch (e: any) {
            console.error('Error starting Vosk:', e);
            // If it fails with "Model not loaded", try to reset the state
            if (e.message?.includes('Model is not loaded')) {
                this.modelLoaded = false;
            }
        }
    }

    private async handleWakeWord() {
        // Recognition will be paused automatically by TTS_START event
        TTSService.speak("Yes? I am listening.");
        this.refreshCommandWindow();
        DeviceEventEmitter.emit('onWakeWordDetected', {});
    }

    // Open or extend the 7-second window during which subsequent utterances
    // are treated as commands (no wake word required).
    private refreshCommandWindow() {
        this.isWaitingForCommand = true;
        if (this.commandTimeout) clearTimeout(this.commandTimeout);
        this.commandTimeout = setTimeout(() => {
            this.isWaitingForCommand = false;
            this.commandTimeout = null;
        }, 7000);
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