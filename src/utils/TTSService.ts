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
            // The previous iOS skip was a workaround for a BOOL* signature bug
            // in react-native-tts 4.1.1. That's now fixed via the patch in
            // patches/react-native-tts+4.1.1.patch, so setDefaultRate is safe
            // on both platforms.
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
    }

    public speak(text: string, interrupt = true) {
        if (interrupt) {
            this.stop();
        }
        Tts.speak(text);
    }

    public stop() {
        // Now that the BOOL* signature bug in react-native-tts 4.1.1 is fixed
        // via patch-package, Tts.stop() is safe on both iOS and Android. This
        // is what makes screen transitions interrupt the previous utterance
        // instead of queueing the new one behind it.
        try {
            Tts.stop();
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