import { StyleSheet } from 'react-native';

export const COLORS = {
  primary: '#c81b1b', // Red
  secondary: '#ff5c5c', // Lighter Red
  backgroundLight: '#ffffff',
  backgroundGradient: {
    start: '#f0f0f0',
    end: '#e0e0e0',
  },
  textDark: '#111',
  textLight: '#fff',
  border: '#ccc',
  cardBackground: '#f5f5f5',
};

export const globalStyles = StyleSheet.create({
  fullScreen: {
    flex: 1,
    backgroundColor: COLORS.backgroundLight,
  },
  gradientBackground: {
    flex: 1,
    padding: 20,
    backgroundColor: 'rgba(240, 240, 240, 0.9)', 
  },
  buttonPrimary: {
    backgroundColor: COLORS.primary,
    borderRadius: 12,
    paddingVertical: 15,
    paddingHorizontal: 30,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 5,
    elevation: 8,
  },
  buttonText: {
    color: COLORS.textLight,
    fontSize: 18,
    fontWeight: '700',
  },
});