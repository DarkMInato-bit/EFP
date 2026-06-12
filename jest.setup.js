import { jest } from '@jest/globals';
import { NativeModules } from 'react-native';

// Mock NativeModules
NativeModules.RNSScreenStackHeaderConfig = {
  usesNewAndroidHeaderHeightImplementation: false,
};
NativeModules.RNSLGPSModule = {}; // Just in case


// Mock Alert
import { Alert } from 'react-native';
Alert.alert = jest.fn();

// Mocks for react-native-vision-camera
jest.mock('react-native-vision-camera', () => {
  const Camera = ({ children }) => children;
  Camera.requestCameraPermission = jest.fn(() => Promise.resolve('granted'));
  Camera.requestMicrophonePermission = jest.fn(() => Promise.resolve('granted'));
  return {
    Camera,
    useCameraDevice: jest.fn(() => ({ name: 'back' })),
    useCameraFormat: jest.fn(() => ({
      videoResolution: { width: 1280, height: 720 },
      photoResolution: { width: 1280, height: 720 },
      fps: 30,
    })),
    useFrameProcessor: jest.fn(),
    runAtTargetFps: jest.fn((fps, callback) => callback()),
    CameraPermissionStatus: jest.fn(),
  };
}, { virtual: true });

// Mocks for react-native-tts
jest.mock('react-native-tts', () => {
  return {
    speak: jest.fn(),
    stop: jest.fn(),
    setDefaultLanguage: jest.fn(),
    setDefaultRate: jest.fn(),
    addEventListener: jest.fn(),
    removeEventListener: jest.fn(),
    getInitStatus: jest.fn(() => Promise.resolve('success')),
    requestInstallEngine: jest.fn(),
    setDucking: jest.fn(),
    setDefaultPitch: jest.fn(),
  };
}, { virtual: true });

// Mocks for react-native-sqlite-2
jest.mock('react-native-sqlite-2', () => {
  const mockDB = {
    transaction: jest.fn((cb) => cb({
      executeSql: jest.fn((sql, params, success, error) => {
        if (success) success({}, { rows: { length: 0, item: () => ({}) }, rowsAffected: 0 });
      })
    }))
  };
  return {
    openDatabase: jest.fn(() => mockDB),
    default: {
      openDatabase: jest.fn(() => mockDB),
    }
  };
}, { virtual: true });


// Mock react-native-safe-area-context
jest.mock('react-native-safe-area-context', () => {
  const React = require('react');
  const inset = { top: 0, right: 0, bottom: 0, left: 0 };
  const frame = { x: 0, y: 0, width: 390, height: 844 };
  return {
    SafeAreaProvider: ({ children }) => children,
    SafeAreaView: ({ children }) => children,
    useSafeAreaInsets: () => inset,
    useSafeAreaFrame: () => frame,
    SafeAreaContext: React.createContext(inset),
    SafeAreaInsetsContext: React.createContext(inset),
    SafeAreaFrameContext: React.createContext(frame),
    initialWindowMetrics: {
      frame: { x: 0, y: 0, width: 0, height: 0 },
      insets: { top: 0, left: 0, right: 0, bottom: 0 },
    },
  };
}, { virtual: true });

// Mock react-native-screens
jest.mock('react-native-screens', () => {
  const React = require('react');
  const { View } = require('react-native');
  return {
    enableScreens: jest.fn(),
    ScreenContainer: View,
    Screen: View,
    NativeScreen: View,
    NativeScreenContainer: View,
    ScreenStack: View,
    ScreenStackItem: View,
    ScreenStackHeaderConfig: View,
    ScreenStackHeaderSubsection: View,
    ScreenStackHeaderCenterView: View,
    ScreenStackHeaderLeftView: View,
    ScreenStackHeaderRightView: View,
    FullWindowOverlay: View,
    compatibilityFlags: {
      usesNewAndroidHeaderHeightImplementation: false,
    },
  };
}, { virtual: true });

// Mock @react-native-community/geolocation
jest.mock('@react-native-community/geolocation', () => ({
  addListener: jest.fn(),
  getCurrentPosition: jest.fn(),
  watchPosition: jest.fn(),
  clearWatch: jest.fn(),
  removeListeners: jest.fn(),
  requestAuthorization: jest.fn(),
  setConfiguration: jest.fn(),
  startObserving: jest.fn(),
  stopObserving: jest.fn(),
}), { virtual: true });

// Mock react-native-vosk
jest.mock('react-native-vosk', () => ({
  default: {
    init: jest.fn(),
    start: jest.fn(),
    stop: jest.fn(),
  }
}), { virtual: true });

// Mock whisper.rn
jest.mock('whisper.rn', () => ({
  initWhisper: jest.fn(),
}), { virtual: true });

// Mock react-native-fast-tflite
jest.mock('react-native-fast-tflite', () => ({
  useTensorflowModel: jest.fn(() => ({
    state: 'loaded',
    model: { run: jest.fn() }
  })),
}), { virtual: true });

// Mock react-native-vector-icons
jest.mock('react-native-vector-icons/MaterialIcons', () => 'Icon', { virtual: true });

// Mock react-native-background-actions
jest.mock('react-native-background-actions', () => ({
  start: jest.fn(),
  stop: jest.fn(),
  isRunning: jest.fn(() => true),
}), { virtual: true });

// Mock react-native-worklets-core
jest.mock('react-native-worklets-core', () => ({
  useSharedValue: jest.fn(() => ({ value: null })),
  Worklets: {
    createRunInJsFn: jest.fn((fn) => fn),
    createRunOnJS: jest.fn((fn) => fn),
    createContext: jest.fn(() => ({
      runAsync: jest.fn(),
    })),
  },
}), { virtual: true });

// Mock @maplibre/maplibre-react-native
jest.mock('@maplibre/maplibre-react-native', () => ({

  MapView: () => null,
  StyleURL: { Street: '' },
  setAccessToken: jest.fn(),
  setConnected: jest.fn(),
  requestAndroidLocationPermissions: jest.fn(),
  UserTrackingMode: { Follow: 0 },
  Camera: () => null,
  PointAnnotation: () => null,
  MarkerView: () => null,
  Callout: () => null,
  ShapeSource: () => null,
  VectorSource: () => null,
  RasterSource: () => null,
  SymbolLayer: () => null,
  CircleLayer: () => null,
  LineLayer: () => null,
  FillLayer: () => null,
  FillExtrusionLayer: () => null,
  RasterLayer: () => null,
  BackgroundLayer: () => null,
  HeatmapLayer: () => null,
  Images: () => null,
  ImageSource: () => null,
}), { virtual: true });

// Mock @react-native/new-app-screen
jest.mock('@react-native/new-app-screen', () => ({
  Colors: { white: '#FFF', black: '#000' },
  Header: () => null,
  ReloadInstructions: () => null,
}), { virtual: true });

// Mock vision-camera-resize-plugin
jest.mock('vision-camera-resize-plugin', () => ({
  useResizePlugin: jest.fn(() => ({
    resize: jest.fn(),
  })),
}), { virtual: true });

// Mocks for @react-native-voice/voice
jest.mock('@react-native-voice/voice', () => ({
  start: jest.fn(),
  stop: jest.fn(),
  destroy: jest.fn(),
  onSpeechStart: jest.fn(),
  onSpeechEnd: jest.fn(),
  onSpeechResults: jest.fn(),
  onSpeechError: jest.fn(),
  addEventListener: jest.fn(),
  removeEventListener: jest.fn(),
}), { virtual: true });

// Mocks for WalkthroughContext
jest.mock('./src/context/WalkthroughContext', () => {
  const React = require('react');
  return {
    useWalkthrough: () => ({
      isWalkthroughActive: false,
      currentStep: 0,
      steps: [],
      startWalkthrough: jest.fn(),
      nextStep: jest.fn(),
      prevStep: jest.fn(),
      skipWalkthrough: jest.fn(),
      finishWalkthrough: jest.fn(),
      checkAndTriggerFirstTime: jest.fn(() => Promise.resolve(false)),
    }),
    WalkthroughProvider: ({ children }) => children,
    WalkthroughOverlay: () => null,
  };
}, { virtual: true });