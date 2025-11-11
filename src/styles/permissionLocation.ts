import { StyleSheet } from 'react-native';
import { COLORS, globalStyles } from './globalStyles';

const styles = StyleSheet.create({
  wrapper: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: 'rgba(255, 255, 255, 0.8)', // Mock translucent background
  },
  card: {
    backgroundColor: COLORS.cardBackground,
    borderRadius: 20,
    padding: 30,
    width: '80%',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 10,
    elevation: 5,
  },
  icon: {
    marginBottom: 20,
  },
  message: {
    fontSize: 24,
    fontWeight: '600',
    textAlign: 'center',
    marginBottom: 30,
    color: COLORS.textDark,
  },
  buttonSpacer: {
    height: 15,
  },
  buttonSecondary: {
    ...StyleSheet.flatten(globalStyles.buttonPrimary),
    backgroundColor: COLORS.secondary,
  },
});

export default styles;