// @ts-ignore
import { initWhisper, WhisperContext } from 'whisper.rn';
import { PermissionsAndroid, Platform } from 'react-native';

interface STTUpdateEvent {
    text: string;
}

class STTService {
    private static instance: STTService;
    private context: WhisperContext | null = null;
    private isInitialized: boolean = false;

    private constructor() { }

    public static getInstance(): STTService {
        if (!STTService.instance) {
            STTService.instance = new STTService();
        }
        return STTService.instance;
    }
    public async initialize(modelPath: string | number): Promise<void> {
        if (this.isInitialized) return;

        try {
            console.log('Initializing Whisper STT...');
            // Note: If modelPath is a string like 'base.bin', Android needs isBundleAsset: true
            this.context = await initWhisper({
                filePath: modelPath,
                isBundleAsset: typeof modelPath === 'string',
            });
            this.isInitialized = true;
            console.log('Whisper STT initialized successfully.');
        } catch (error) {
            console.error('Failed to initialize Whisper STT:', error);
            throw error;
        }
    }

    private async requestPermissions(): Promise<boolean> {
        if (Platform.OS === 'android') {
            const granted = await PermissionsAndroid.request(
                PermissionsAndroid.PERMISSIONS.RECORD_AUDIO,
                {
                    title: 'Microphone Permission',
                    message: 'See Beyond Sight needs access to your microphone for voice input.',
                    buttonNeutral: 'Ask Me Later',
                    buttonNegative: 'Cancel',
                    buttonPositive: 'OK',
                }
            );
            return granted === PermissionsAndroid.RESULTS.GRANTED;
        }
        return true; // iOS handles permissions via Info.plist
    }

    private stopCallback: (() => Promise<void>) | null = null;

    /**
     * Records from the mic and resolves to the final transcribed text.
     *
     * IMPORTANT: whisper.rn ≥0.5.x changed the API. Old shape returned
     * `{ stop, promise }` where awaiting `promise` gave you `{text}`. New
     * shape is `{ stop, subscribe }` — you call `subscribe(cb)` and get
     * events with `isCapturing: false` carrying the final `data.text`.
     * The old await pattern (used here previously) resolved with undefined
     * and threw `Cannot read property 'text' of undefined`.
     *
     * We bridge the new event API back to a Promise so callers stay simple.
     */
    public async transcribe(onUpdate?: (text: string) => void): Promise<string> {
        if (!this.isInitialized || !this.context) {
            throw new Error('STTService not initialized. Call initialize() first.');
        }

        const hasPermission = await this.requestPermissions();
        if (!hasPermission) {
            throw new Error('Microphone permission denied.');
        }

        const { stop, subscribe } = await this.context.transcribeRealtime({
            language: 'en',
            realtimeAudioSec: 8,           // hard cap on a single capture
            realtimeAudioSliceSec: 8,
        });
        this.stopCallback = stop;

        return new Promise<string>((resolve, reject) => {
            let lastText = '';
            let settled = false;

            subscribe((event: any) => {
                // Partial updates: forward the latest text to the caller for
                // live feedback (the screen could show it as the user speaks).
                if (event.data?.text && onUpdate) onUpdate(event.data.text);
                if (event.data?.text) lastText = event.data.text;

                // Final event: isCapturing=false means recording has stopped
                // (either we called stop(), or whisper hit its time cap, or
                // an error occurred).
                if (event.isCapturing === false && !settled) {
                    settled = true;
                    this.stopCallback = null;
                    if (event.error) {
                        reject(new Error(String(event.error)));
                    } else {
                        resolve((event.data?.text ?? lastText ?? '').trim());
                    }
                }
            });
        });
    }

    public async stopTranscription(): Promise<void> {
        if (this.stopCallback) {
            const cb = this.stopCallback;
            this.stopCallback = null;
            try { await cb(); } catch { /* already stopped */ }
        }
    }

    public isReady(): boolean {
        return this.isInitialized;
    }
}

export default STTService.getInstance();