import { StyleSheet } from 'react-native';
import { COLORS } from './globalStyles';

const styles = StyleSheet.create({
  wrapper: {
    flex: 1,
    paddingTop: 80,
    paddingHorizontal: 30,
    backgroundColor: 'rgba(240, 240, 240, 0.9)', // Mock gradient background
  },
  title: {
    fontSize: 32,
    fontWeight: '800',
    color: COLORS.textDark,
    marginBottom: 40,
  },
  optionsCard: {
    backgroundColor: COLORS.backgroundLight,
    borderRadius: 20,
    padding: 25,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 10,
    elevation: 5,
  },
  buttonLarge: {
    backgroundColor: COLORS.primary,
    borderRadius: 12,
    paddingVertical: 20,
    marginBottom: 20,
  },
  buttonTextLarge: {
    color: COLORS.textLight,
    fontSize: 22,
    fontWeight: '700',
    textAlign: 'center',
  },
  // Reusable Nav Bar - (Note: In a real app, this would be a separate component)
  navBar: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    flexDirection: 'row',
    justifyContent: 'space-around',
    alignItems: 'center',
    backgroundColor: COLORS.primary,
    height: 70,
    borderTopLeftRadius: 25,
    borderTopRightRadius: 25,
  },
  navItem: {
    padding: 10,
  },
  navCenterButton: {
    backgroundColor: COLORS.textLight,
    borderRadius: 40,
    width: 65,
    height: 65,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 30, // Lift it up slightly
    borderWidth: 5,
    borderColor: COLORS.primary,
  },
});

export default styles;