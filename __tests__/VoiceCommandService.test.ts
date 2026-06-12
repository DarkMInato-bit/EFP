// Hoist Platform OS mock to android to enable Vosk stop/start behavior
jest.mock('react-native', () => {
  const rn = jest.requireActual('react-native');
  rn.Platform.OS = 'android';
  return rn;
});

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
  speak: jest.fn(() => {
    const { DeviceEventEmitter } = require('react-native');
    DeviceEventEmitter.emit('TTS_START');
  }),
  isSpeaking: jest.fn(() => false),
}));

describe('VoiceCommandService Hybrid Architecture', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    // @ts-ignore
    VoiceCommandService.modelLoaded = true;
    // @ts-ignore
    VoiceCommandService.isPaused = false;
    // @ts-ignore
    VoiceCommandService.isWaitingForCommand = false;
    // @ts-ignore
    VoiceCommandService.isWaitingForFindPlace = false;
    // @ts-ignore
    VoiceCommandService.isExpectingVoiceAfterTTS = false;
    // @ts-ignore
    VoiceCommandService.isStarting = false;
  });

  test('handleWakeWord switches from Vosk to Native Voice', async () => {
    // @ts-ignore
    VoiceCommandService.isPaused = false;
    // @ts-ignore
    await VoiceCommandService.handleWakeWord();

    expect(Vosk.stop).toHaveBeenCalled();
    expect(TTSService.speak).toHaveBeenCalledWith("Yes? I'm listening.");
    
    // Simulate TTS Finish event to trigger the native voice start
    const { DeviceEventEmitter } = require('react-native');
    DeviceEventEmitter.emit('TTS_FINISH');

    // Wait for async start
    await new Promise<void>(resolve => setTimeout(() => resolve(), 0));
    expect(Voice.start).toHaveBeenCalledWith('en-US');
  });

  test('onNativeSpeechEnd resumes Vosk in wake-only mode', async () => {
    // @ts-ignore
    VoiceCommandService.isPaused = true;
    // @ts-ignore
    await VoiceCommandService.onNativeSpeechEnd();

    expect(Voice.stop).toHaveBeenCalled();
    // Should resume Vosk with the restricted wake grammar
    expect(Vosk.start).toHaveBeenCalledWith({ 
      grammar: expect.arrayContaining(["aya"]) 
    });
  });
});
