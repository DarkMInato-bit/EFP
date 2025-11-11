import { StyleSheet } from 'react-native';
import { COLORS } from './globalStyles';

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
    paddingHorizontal: 20,
  },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 20,
  },
  destinationInput: {
    backgroundColor: COLORS.backgroundLight,
    borderRadius: 15,
    paddingVertical: 15,
    paddingHorizontal: 20,
    flex: 1,
    marginRight: 15,
  },
  destinationText: {
    fontSize: 24,
    fontWeight: '800',
    color: COLORS.textDark,
  },
  locationIcon: {
    backgroundColor: COLORS.backgroundLight,
    borderRadius: 15,
    width: 50,
    height: 50,
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 3,
    elevation: 3,
  },
  // Mock categories (in a real app these would be ScrollView items)
  categoriesContainer: {
    flexDirection: 'row',
    marginTop: 10,
  },
  categoryBadge: {
    flexDirection: 'row',
    backgroundColor: 'rgba(255, 255, 255, 0.7)',
    borderRadius: 20,
    paddingHorizontal: 15,
    paddingVertical: 8,
    marginRight: 10,
  },
  categoryText: {
    marginLeft: 5,
    color: COLORS.textDark,
    fontWeight: '600',
  },
  bottomButton: {
    position: 'absolute',
    bottom: 100, // Above Nav Bar
    left: 20,
    right: 20,
    backgroundColor: COLORS.primary,
    borderRadius: 12,
    paddingVertical: 20,
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 5,
    elevation: 8,
  },
  bottomButtonText: {
    color: COLORS.textLight,
    fontSize: 22,
    fontWeight: '700',
  },
});

export default styles;