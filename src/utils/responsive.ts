import { Dimensions, Platform, PixelRatio } from 'react-native';

// Base design dimensions (iPhone 11 as reference)
const BASE_WIDTH = 375;
const BASE_HEIGHT = 812;

// Get current device dimensions
const { width: SCREEN_WIDTH, height: SCREEN_HEIGHT } = Dimensions.get('window');

// Scaling factors
const widthScale = SCREEN_WIDTH / BASE_WIDTH;
const heightScale = SCREEN_HEIGHT / BASE_HEIGHT;

/**
 * Scales a value based on screen width
 * Use for: padding, margin, width, general spacing
 */
export const scale = (size: number): number => {
    return Math.round(size * widthScale);
};

/**
 * Scales a value based on screen height
 * Use for: height, vertical spacing
 */
export const verticalScale = (size: number): number => {
    return Math.round(size * heightScale);
};

/**
 * Moderate scaling - prevents extreme sizes on large devices
 * @param size - base size to scale
 * @param factor - scaling factor (0 = no scaling, 1 = full scaling)
 */
export const moderateScale = (size: number, factor: number = 0.5): number => {
    return Math.round(size + (scale(size) - size) * factor);
};

/**
 * Width percentage helper
 * @param percentage - percentage of screen width (0-100)
 */
export const wp = (percentage: number): number => {
    return Math.round((SCREEN_WIDTH * percentage) / 100);
};

/**
 * Height percentage helper
 * @param percentage - percentage of screen height (0-100)
 */
export const hp = (percentage: number): number => {
    return Math.round((SCREEN_HEIGHT * percentage) / 100);
};

/**
 * Font size scaling with platform-specific adjustments
 * Ensures text remains readable across all devices
 */
export const fontSize = (size: number): number => {
    const scaledSize = moderateScale(size, 0.3);

    // Platform-specific adjustments
    if (Platform.OS === 'ios') {
        return Math.round(PixelRatio.roundToNearestPixel(scaledSize));
    }

    // Android tends to render fonts slightly larger
    return Math.round(PixelRatio.roundToNearestPixel(scaledSize * 0.95));
};

/**
 * Icon size scaling
 * Use for consistent icon sizing across devices
 */
export const iconSize = (size: number): number => {
    return moderateScale(size, 0.4);
};

/**
 * Border radius scaling
 * Maintains proportional rounded corners
 */
export const borderRadius = (size: number): number => {
    return moderateScale(size, 0.4);
};

/**
 * Get responsive dimensions
 * Returns current screen dimensions
 */
export const getResponsiveDimensions = () => ({
    width: SCREEN_WIDTH,
    height: SCREEN_HEIGHT,
    isSmallDevice: SCREEN_WIDTH < 375,
    isMediumDevice: SCREEN_WIDTH >= 375 && SCREEN_WIDTH < 414,
    isLargeDevice: SCREEN_WIDTH >= 414,
});

/**
 * Responsive spacing helper
 * Returns scaled spacing values for common use cases
 */
export const spacing = {
    xs: scale(4),
    sm: scale(8),
    md: scale(16),
    lg: scale(24),
    xl: scale(32),
    xxl: scale(40),
};

/**
 * Responsive typography helper
 * Returns scaled font sizes for common text styles
 */
export const typography = {
    h1: fontSize(32),
    h2: fontSize(28),
    h3: fontSize(24),
    h4: fontSize(22),
    h5: fontSize(20),
    h6: fontSize(18),
    body: fontSize(16),
    bodySmall: fontSize(14),
    caption: fontSize(12),
    tiny: fontSize(10),
};

export default {
    scale,
    verticalScale,
    moderateScale,
    wp,
    hp,
    fontSize,
    iconSize,
    borderRadius,
    getResponsiveDimensions,
    spacing,
    typography,
};
