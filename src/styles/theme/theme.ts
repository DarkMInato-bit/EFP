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

export const SPACING = {
  xs: 4,
  sm: 8,
  md: 16,
  lg: 24,
  xl: 32,
};

export const theme = {
  light: {
    colors: LIGHT_COLORS,
    spacing: SPACING,
  },
  dark: {
    colors: DARK_COLORS,
    spacing: SPACING,
  },
};

export const COLORS = LIGHT_COLORS;