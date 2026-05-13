import VoiceCommandService from '../src/utils/VoiceCommandService';
import * as Vosk from 'react-native-vosk';
import Voice from '@react-native-voice/voice';
import TTSService from '../src/utils/TTSService';

// Mock dependencies
jest.mock('react-native-vosk', () => ({
  loadModel: jest.fn(),
  start: jest.fn(),
  stop: jest.fn(),
  onResult: jest.fn(),
  onError: jest.fn(),
}));

jest.mock('@react-native-voice/voice', () => ({
  start: jest.fn(),
  stop: jest.fn(),
  destroy: jest.fn(),
  onSpeechResults: null,
}));

jest.mock('../src/utils/TTSService', () => ({
  speak: jest.fn(),
  isSpeaking: jest.fn(() => false),
}));

describe('VoiceCommandService Hybrid Architecture', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  test('handleWakeWord switches from Vosk to Native Voice', async () => {
    // @ts-ignore
    await VoiceCommandService.handleWakeWord();

    expect(Vosk.stop).toHaveBeenCalled();
    expect(TTSService.speak).toHaveBeenCalledWith("Yes? I am listening.");
    
    // Simulate TTS Finish event to trigger the native voice start
    const { DeviceEventEmitter } = require('react-native');
    DeviceEventEmitter.emit('TTS_FINISH');

    // Wait for async start
    await new Promise(resolve => setTimeout(resolve, 0));
    expect(Voice.start).toHaveBeenCalledWith('en-US');
  });

  test('onNativeSpeechEnd resumes Vosk in wake-only mode', async () => {
    // @ts-ignore
    await VoiceCommandService.onNativeSpeechEnd();

    expect(Voice.stop).toHaveBeenCalled();
    // Should resume Vosk with the restricted wake grammar
    expect(Vosk.start).toHaveBeenCalledWith({ 
      grammar: expect.arrayContaining(["assistant"]) 
    });
  });
});
