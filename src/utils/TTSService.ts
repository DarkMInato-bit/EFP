import Tts from 'react-native-tts';
import { DeviceEventEmitter } from 'react-native';

class TTSService {
    private isInitialized = false;
    private speaking = false;

    constructor() {
        this.init();
        this.setupListeners();
    }

    private async init() {
        try {
            await Tts.getInitStatus();
            Tts.setDefaultLanguage('en-US');
            Tts.setDefaultRate(0.5);
            Tts.setDefaultPitch(1.0);
            this.isInitialized = true;
            console.log('TTS Initialized');
        } catch (err: any) {
            if (err.code === 'no_engine') {
                Tts.requestInstallEngine();
            }
            console.error('TTS Initialization failed:', err);
        }
    }

    private setupListeners() {
        Tts.addEventListener('tts-start', () => {
            this.speaking = true;
            DeviceEventEmitter.emit('TTS_START');
        });
        Tts.addEventListener('tts-finish', () => {
            this.speaking = false;
            DeviceEventEmitter.emit('TTS_FINISH');
        });
        Tts.addEventListener('tts-cancel', () => {
            this.speaking = false;
            DeviceEventEmitter.emit('TTS_FINISH');
        });
        Tts.addEventListener('tts-error', () => {
            this.speaking = false;
            DeviceEventEmitter.emit('TTS_FINISH');
        });
    }

    /**
     * Speak a string
     * @param text The text to speak
     * @param interrupt If true, current speech will stop before speaking new text
     */
    public speak(text: string, interrupt = true) {
        if (interrupt) {
            Tts.stop();
        }
        Tts.speak(text);
    }

    public stop() {
        Tts.stop();
        this.speaking = false;
    }

    public isSpeaking(): boolean {
        return this.speaking;
    }
}

export default new TTSService();
