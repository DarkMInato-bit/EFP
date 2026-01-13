import { StyleSheet } from 'react-native';
import { COLORS, BORDER_RADIUS, SPACING, TYPOGRAPHY } from '../../theme/theme';
import { scale, fontSize, moderateScale } from '../../../utils/responsive';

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
    paddingHorizontal: SPACING.lg,
    justifyContent: 'space-between', // Push header to top and button to bottom
  },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: SPACING.md,
  },
  destinationInput: {
    backgroundColor: '#FFFFFF',
    borderRadius: BORDER_RADIUS.lg,
    borderWidth: 1,
    borderColor: 'rgba(50, 130, 184, 0.2)',
    paddingVertical: SPACING.sm,
    paddingHorizontal: SPACING.md,
    flex: 1,
    marginRight: SPACING.md,
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: scale(4) },
    shadowOpacity: 0.1,
    shadowRadius: scale(5),
    elevation: 3,
  },
  destinationText: {
    fontSize: TYPOGRAPHY.body,
    fontWeight: '700',
    color: COLORS.textDark,
  },
  locationIcon: {
    backgroundColor: '#FFFFFF',
    borderRadius: BORDER_RADIUS.md,
    borderWidth: 1,
    borderColor: 'rgba(50, 130, 184, 0.2)',
    width: moderateScale(50),
    height: moderateScale(50),
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: scale(4) },
    shadowOpacity: 0.1,
    shadowRadius: scale(5),
    elevation: 3,
  },
  // Mock categories (in a real app these would be ScrollView items)
  categoriesContainer: {
    flexDirection: 'row',
    marginTop: SPACING.sm,
  },
  categoryBadge: {
    flexDirection: 'row',
    backgroundColor: 'rgba(255, 255, 255, 0.9)',
    borderRadius: BORDER_RADIUS.lg,
    borderWidth: 1,
    borderColor: COLORS.primary,
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.xs,
    marginRight: SPACING.sm,
  },
  categoryText: {
    marginLeft: scale(5),
    color: COLORS.textDark,
    fontWeight: '700',
  },
  bottomButton: {
    backgroundColor: COLORS.primary,
    borderRadius: BORDER_RADIUS.xl,
    paddingVertical: SPACING.md + 4,
    marginHorizontal: SPACING.lg,
    alignItems: 'center',
    shadowColor: COLORS.primary,
    shadowOffset: { width: 0, height: scale(8) },
    shadowOpacity: 0.4,
    shadowRadius: scale(12),
    elevation: 10,
  },
  bottomButtonText: {
    color: COLORS.textLight,
    fontSize: TYPOGRAPHY.h6,
    fontWeight: '800',
  },
  map: {
    flex: 1,
  },
  marker: {
    width: moderateScale(20),
    height: moderateScale(20),
    borderRadius: moderateScale(10),
    borderWidth: 2,
    borderColor: 'white',
  },
  activeInput: {
    borderColor: COLORS.primary,
    borderWidth: 2,
  },
});

export default styles;