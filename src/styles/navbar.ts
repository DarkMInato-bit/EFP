import { StyleSheet, Platform } from 'react-native';
import { COLORS } from './globalStyles';

export const navBarStyles = StyleSheet.create({
  // The container that sits at the bottom of the screen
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
    paddingBottom: Platform.OS === 'ios' ? 20 : 0,
    borderTopLeftRadius: 25,
    borderTopRightRadius: 25,
  },
  // Style for the individual clickable icons (Home, Schedule, Explore, Profile)
  navItem: {
    padding: 10,
  },
  // Style for the larger, centralized camera button
  navCenterButton: {
    backgroundColor: COLORS.textLight,
    borderRadius: 40,
    width: 65,
    height: 65,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 30, // Lifts the button slightly above the bar
    borderWidth: 5,
    borderColor: COLORS.primary,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 5,
    elevation: 8,
  },
});