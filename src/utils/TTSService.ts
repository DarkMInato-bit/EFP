import Tts from 'react-native-tts';
import { DeviceEventEmitter, Platform } from 'react-native';

class TTSService {
    private isInitialized = false;
    private speaking = false;
    private lastSpokenText = '';
    private lastSpokenAt = 0;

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

    /**
     * Speak `text`. The `priority` flag controls interruption behaviour:
     *  - 'critical' (default for safety alerts): stops current speech and
     *    starts immediately. Use for "Stop", "Move left", arrival.
     *  - 'normal' (default): only interrupts if the new text actually
     *    differs from what's playing. Repeating the same line gets
     *    suppressed (prevents the choppy stop/start clicks).
     *  - 'queue': never interrupts; lets current TTS finish, queues this
     *    one after. Use for intro / non-urgent screen announcements.
     */
    public speak(text: string, priority: 'critical' | 'normal' | 'queue' = 'normal') {
        const now = Date.now();
        const normalized = text.trim();
        if (!normalized) return;

        // Same-text dedup window — different per priority.
        //   critical: 6.0 sec — a sustained danger ("Stop. Car ahead.") is
        //                       announced once and then re-announced only
        //                       every 6 sec while the same object stays in
        //                       the path. Shorter felt like "stuck on car"
        //                       — same line repeating every 2-3 sec. DIFFERENT
        //                       critical alerts still interrupt instantly
        //                       (e.g. action escalates from Move → Stop, or
        //                       a new object enters the path).
        //   normal:   3.0 sec — typical screen-intro suppression
        //   queue:    no dedup — explicit chaining
        const dedupWindowMs = priority === 'queue' ? 0 : (priority === 'critical' ? 6000 : 3000);
        if (
            dedupWindowMs > 0 &&
            normalized === this.lastSpokenText &&
            now - this.lastSpokenAt < dedupWindowMs
        ) {
            return;
        }

        // Interruption rules:
        //  critical → always interrupts whatever is currently playing
        //             (different text — same text was deduped above).
        //  normal   → interrupts only if currently speaking AND new text
        //             differs (the same-text dedup above already handled
        //             the matching case, so reaching here means it differs).
        //  queue    → never interrupts; Tts.speak queues after current.
        if (priority === 'critical' || (priority === 'normal' && this.speaking)) {
            this.stop();
        }

        Tts.speak(normalized);
        this.lastSpokenText = normalized;
        this.lastSpokenAt = now;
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