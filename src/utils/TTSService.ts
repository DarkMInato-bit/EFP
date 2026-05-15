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
            Tts.setDefaultRate(0.5);
            Tts.setDefaultPitch(1.0);

            // On iOS, the default English voice is the "Compact" version
            // (~10 MB, sounds robotic). The "Enhanced" / "Premium" versions
            // (~150-500 MB if downloaded by the user in Settings → Accessibility
            // → Spoken Content → Voices) sound MUCH cleaner. Pick the best
            // available one — falls back gracefully to whatever exists.
            if (Platform.OS === 'ios') {
                try {
                    const voices: any[] = await Tts.voices();
                    // Prefer Enhanced / Premium English voices in this order.
                    const ranked = voices
                        .filter(v => v.language?.startsWith('en'))
                        .sort((a, b) => {
                            const score = (v: any) => {
                                if (v.quality === 'Premium' || v.quality === 500) return 3;
                                if (v.quality === 'Enhanced' || v.quality === 400) return 2;
                                return 1;
                            };
                            return score(b) - score(a);
                        });
                    if (ranked[0]) {
                        await Tts.setDefaultVoice(ranked[0].id);
                        console.log('TTS: using voice', ranked[0].name, '(' + ranked[0].quality + ')');
                    }
                } catch (e) {
                    console.warn('TTS voice selection failed:', e);
                }
            }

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