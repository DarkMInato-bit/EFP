import Tts from 'react-native-tts';
import { DeviceEventEmitter, Platform } from 'react-native';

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
            if (Platform.OS !== 'ios') {
                Tts.setDefaultRate(0.5);
            }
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
    }

    public speak(text: string, interrupt = true) {
        if (interrupt) {
            this.stop();
        }
        Tts.speak(text);
    }

    public stop() {
        try {
            if (Platform.OS === 'ios') {
                Tts.stop();
            }
        } catch (e) {
            console.warn('TTS stop failed:', e);
        }
        this.speaking = false;
    }

    public isSpeaking(): boolean {
        return this.speaking;
    }
}

export default new TTSService();