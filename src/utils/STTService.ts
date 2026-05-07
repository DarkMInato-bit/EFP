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

    public async transcribe(onUpdate?: (text: string) => void): Promise<string> {
        if (!this.isInitialized || !this.context) {
            throw new Error('STTService not initialized. Call initialize() first.');
        }

        const hasPermission = await this.requestPermissions();
        if (!hasPermission) {
            throw new Error('Microphone permission denied.');
        }

        try {
            const { stop, promise } = await this.context.transcribeRealtime({
                language: 'en',
                onTranscribing: (result: STTUpdateEvent) => {
                    if (onUpdate) onUpdate(result.text);
                },
            });

            this.stopCallback = stop;
            const result = await promise;
            this.stopCallback = null;
            return result.text;
        } catch (error) {
            this.stopCallback = null;
            console.error('Transcription error:', error);
            throw error;
        }
    }
    
    public async stopTranscription(): Promise<void> {
        if (this.stopCallback) {
            await this.stopCallback();
            this.stopCallback = null;
        }
    }

    public isReady(): boolean {
        return this.isInitialized;
    }
}

export default STTService.getInstance();