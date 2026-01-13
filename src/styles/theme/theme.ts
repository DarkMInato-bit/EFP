export const LIGHT_COLORS = {
  primary: '#3282B8',
  secondary: '#ff5c5c',
  background: '#FFFFFF',
  surface: '#ffffff',
  secondarySurface: '#F3F3F3',
  cardBorder: '#3282B8',
  textDark: '#111111',
  textLight: '#ffffff',
  textGray: '#555555',
  border: '#cccccc',
  error: '#ff0000',
  success: '#00cc00',
};

// Keeping DARK_COLORS for potential future use or reference, but primary export is LIGHT_COLORS
export const DARK_COLORS = {
  primary: '#3282B8',
  secondary: '#ff5c5c',
  background: '#121212',
  surface: '#1E1E1E',
  secondarySurface: '#2C2C2C',
  cardBorder: '#3282B8',
  textDark: '#FFFFFF',
  textLight: '#ffffff',
  textGray: '#AAAAAA',
  border: '#333333',
  error: '#ff5c5c',
  success: '#00cc00',
};

import { scale, fontSize, iconSize, borderRadius, moderateScale } from '../../utils/responsive';

// Responsive spacing scale
export const SPACING = {
  xs: scale(4),
  sm: scale(8),
  md: scale(16),
  lg: scale(24),
  xl: scale(32),
  xxl: scale(40),
};

// Responsive typography scale
export const TYPOGRAPHY = {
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

// Responsive component sizes
export const COMPONENT_SIZES = {
  buttonHeight: moderateScale(50),
  buttonHeightLarge: moderateScale(55),
  inputHeight: moderateScale(50),
  tabBarHeight: moderateScale(70),
  iconSmall: iconSize(20),
  iconMedium: iconSize(24),
  iconLarge: iconSize(32),
  iconXLarge: iconSize(40),
};

// Responsive border radius
export const BORDER_RADIUS = {
  xs: borderRadius(8),
  sm: borderRadius(12),
  md: borderRadius(16),
  lg: borderRadius(20),
  xl: borderRadius(25),
  xxl: borderRadius(30),
  round: borderRadius(999),
};

export type ThemeColors = typeof LIGHT_COLORS;

export const theme = {
  light: {
    colors: LIGHT_COLORS,
    spacing: SPACING,
    typography: TYPOGRAPHY,
    componentSizes: COMPONENT_SIZES,
    borderRadius: BORDER_RADIUS,
  },
  dark: {
    colors: DARK_COLORS,
    spacing: SPACING,
    typography: TYPOGRAPHY,
    componentSizes: COMPONENT_SIZES,
    borderRadius: BORDER_RADIUS,
  },
};

// Default export for backward compatibility where needed, 
// but hooks should be used for dynamic theme
export const COLORS = LIGHT_COLORS;