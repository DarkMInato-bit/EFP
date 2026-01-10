import { StyleSheet } from 'react-native';
import { COLORS } from '../../theme/theme';

const styles = StyleSheet.create({
  wrapper: {
    flex: 1,
  },
  mapImage: {
    ...StyleSheet.absoluteFillObject,
    width: '100%',
    height: '100%',
    resizeMode: 'cover',
  },
  overlayContainer: {
    ...StyleSheet.absoluteFillObject,
    paddingHorizontal: 25,
    justifyContent: 'space-between', // Push header to top and button to bottom
    paddingBottom: 110, // Maintain clearance for the floating navbar
  },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 20,
  },
  destinationInput: {
    backgroundColor: '#FFFFFF',
    borderRadius: 18,
    borderWidth: 1,
    borderColor: 'rgba(50, 130, 184, 0.2)',
    paddingVertical: 12,
    paddingHorizontal: 15,
    flex: 1,
    marginRight: 15,
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 5,
    elevation: 3,
  },
  destinationText: {
    fontSize: 16,
    fontWeight: '700',
    color: COLORS.textDark,
  },
  locationIcon: {
    backgroundColor: '#FFFFFF',
    borderRadius: 18,
    borderWidth: 1,
    borderColor: 'rgba(50, 130, 184, 0.2)',
    width: 50,
    height: 50,
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 5,
    elevation: 3,
  },
  // Mock categories (in a real app these would be ScrollView items)
  categoriesContainer: {
    flexDirection: 'row',
    marginTop: 10,
  },
  categoryBadge: {
    flexDirection: 'row',
    backgroundColor: 'rgba(255, 255, 255, 0.9)',
    borderRadius: 20,
    borderWidth: 1,
    borderColor: COLORS.primary,
    paddingHorizontal: 15,
    paddingVertical: 8,
    marginRight: 10,
  },
  categoryText: {
    marginLeft: 5,
    color: COLORS.textDark,
    fontWeight: '700',
  },
  bottomButton: {
    backgroundColor: COLORS.primary,
    borderRadius: 15,
    paddingVertical: 18,
    alignItems: 'center',
    shadowColor: COLORS.primary,
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 10,
  },
  bottomButtonText: {
    color: COLORS.textLight,
    fontSize: 18,
    fontWeight: '800',
  },
  map: {
    flex: 1,
  },
  marker: {
    width: 20,
    height: 20,
    borderRadius: 10,
    borderWidth: 2,
    borderColor: 'white',
  },
  activeInput: {
    borderColor: COLORS.primary,
    borderWidth: 2,
  },
});

export default styles;