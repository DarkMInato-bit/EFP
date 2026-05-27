// Hoist Platform OS mock to android to enable Vosk stop/start behavior
jest.mock('react-native', () => {
  const rn = jest.requireActual('react-native');
  rn.Platform.OS = 'android';
  return rn;
});

import { DeviceEventEmitter } from 'react-native';
import * as Vosk from 'react-native-vosk';
import BackgroundService from 'react-native-background-actions';
import VoiceCommandService from '../../src/utils/VoiceCommandService';
import TTSService from '../../src/utils/TTSService';

// Mock Vosk
jest.mock('react-native-vosk', () => ({
  loadModel: jest.fn(() => Promise.resolve()),
  start: jest.fn(() => Promise.resolve()),
  stop: jest.fn(() => Promise.resolve()),
  unload: jest.fn(() => Promise.resolve()),
  onResult: jest.fn(() => ({ remove: jest.fn() })),
  onError: jest.fn(() => ({ remove: jest.fn() })),
}));

// Mock BackgroundService
jest.mock('react-native-background-actions', () => ({
  start: jest.fn(),
  stop: jest.fn(),
  isRunning: jest.fn(() => true),
}));

// Mock TTSService
jest.mock('../../src/utils/TTSService', () => ({
  isSpeaking: jest.fn(() => false),
  speak: jest.fn(),
  stop: jest.fn(),
}));

describe('Integration: Voice Assistant and TTS Interaction', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    jest.useFakeTimers();
  });

  afterEach(() => {
    jest.useRealTimers();
  });

  test('Scenario 10: Recognition pauses when TTS starts and resumes when it finishes', async () => {
    // 1. Setup: Start the service to load model and set state
    // We manually set modelLoaded to true since it's private but we can trigger the background task
    // Actually, we can just access the instance and assume its listeners are active

    // We need to trigger the private state change. In tests, we can use casting or just rely on the side effects.
    // Since modelLoaded is private, we'll assume it's true if we simulate the startService flow

    // VoiceCommandService is already the instance (from the default export)
    // @ts-ignore - access private for testing
    VoiceCommandService.modelLoaded = true;
    // @ts-ignore
    VoiceCommandService.isPaused = false;

    // 2. Simulate TTS_START event
    DeviceEventEmitter.emit('TTS_START');

    // 3. Verify Vosk.stop was called (to pause recognition)
    expect(Vosk.stop).toHaveBeenCalled();
    // @ts-ignore
    expect(VoiceCommandService.isPaused).toBe(true);

    // 4. Simulate TTS_FINISH event
    DeviceEventEmitter.emit('TTS_FINISH');

    // 5. Fast-forward timer (VoiceCommandService has a 1500ms delay for Android resume)
    jest.advanceTimersByTime(1600);

    // Ensure microtasks run (since resumeRecognition is async)
    await Promise.resolve();
    await Promise.resolve();

    // 6. Verify Vosk.start was called (to resume recognition)
    expect(Vosk.start).toHaveBeenCalled();
    // @ts-ignore
    expect(VoiceCommandService.isPaused).toBe(false);
  });
});
