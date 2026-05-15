module.exports = {
  presets: ['module:@react-native/babel-preset'],
  plugins: [
    ['@babel/plugin-proposal-optional-chaining'],
    ['@babel/plugin-proposal-nullish-coalescing-operator'],
    ['react-native-worklets-core/plugin'],
  ],
  env: {
    // In release builds, strip all `console.*` calls. They're surprisingly
    // expensive: every call crosses the JS→native bridge to write to
    // logcat, and at ~10 detections/sec from the frame processor plus
    // command/wake logs, this was burning ~25% of JS-thread CPU and
    // starving Vosk's audio buffer — which is why voice accuracy looked
    // worse in release than in dev. Keeps console.error / console.warn
    // so real errors still surface.
    production: {
      plugins: [
        ['transform-remove-console', { exclude: ['error', 'warn'] }],
      ],
    },
  },
};
