import Tts from 'react-native-tts';

class TTSService {
    private isInitialized = false;

    constructor() {
        this.init();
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
    }
}

export default new TTSService();
