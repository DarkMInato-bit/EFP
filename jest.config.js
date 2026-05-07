module.exports = {
  preset: 'react-native',
  setupFilesAfterEnv: ['<rootDir>/jest.setup.js'],
  moduleNameMapper: {
    '\\.(tflite|onnx|png|jpg|jpeg|gif|webp|svg)$': '<rootDir>/__tests__/mocks/fileMock.js',
  },
  transformIgnorePatterns: [
    'node_modules/(?!(react-native|@react-native|react-native-vector-icons|@react-navigation|react-native-screens|react-native-safe-area-context|react-native-vision-camera|react-native-tts|react-native-sqlite-2|react-native-fast-tflite|vision-camera-resize-plugin|react-native-worklets-core)/)',
  ],
  testPathIgnorePatterns: ['<rootDir>/__tests__/mocks/'],
  reporters: [
    'default',
    [
      'jest-html-reporters',
      {
        publicPath: './html-report',
        filename: 'report.html',
        expand: true,
      },
    ],
  ],
};

