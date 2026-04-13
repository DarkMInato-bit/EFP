const { getDefaultConfig, mergeConfig } = require('@react-native/metro-config');

/**
 * Metro configuration
 * https://reactnative.dev/docs/metro
 *
 * @type {import('@react-native/metro-config').MetroConfig}
 */
const defaultConfig = getDefaultConfig(__dirname);
const {
    transformer,
    resolver
} = defaultConfig;

const config = {
    transformer: {
        ...transformer,
        babelTransformerPath: require.resolve('react-native-svg-transformer'),
    },
    resolver: {
        ...resolver,
        assetExts: [...resolver.assetExts.filter(ext => ext !== 'svg'), 'tflite'],
        sourceExts: [...resolver.sourceExts, 'svg'],
    },
};

module.exports = mergeConfig(defaultConfig, config);
