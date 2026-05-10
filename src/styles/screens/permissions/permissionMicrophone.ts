import { StyleSheet } from 'react-native';
import { COLORS, BORDER_RADIUS, SPACING, TYPOGRAPHY } from '../../theme/theme';
import { scale, moderateScale, verticalScale } from '../../../utils/responsive';

const styles = StyleSheet.create({
  wrapper: {
    flex: 1,
    backgroundColor: '#FFFFFF',
    overflow: 'hidden',
  },
  decorationContainer: {
    ...StyleSheet.absoluteFillObject,
    zIndex: -1,
  },
  decorativeCircle1: {
    position: 'absolute',
    top: -scale(50),
    right: -scale(50),
    width: scale(200),
    height: scale(200),
    borderRadius: scale(100),
    backgroundColor: COLORS.primary + '08',
  },
  decorativeCircle2: {
    position: 'absolute',
    bottom: '15%',
    left: -scale(60),
    width: scale(220),
    height: scale(220),
    borderRadius: scale(40),
    backgroundColor: COLORS.primary + '05',
  },
  illustrationContainer: {
    flex: 1.5,
    justifyContent: 'center',
    alignItems: 'center',
    paddingTop: verticalScale(60),
  },
  iconWrapper: {
    width: scale(280),
    height: scale(280),
    borderRadius: scale(140),
    backgroundColor: COLORS.primary + '05',
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1.5,
    borderColor: COLORS.primary + '15',
    shadowColor: COLORS.primary,
    shadowOffset: { width: 0, height: 12 },
    shadowOpacity: 0.1,
    shadowRadius: 25,
    elevation: 8,
  },
  illustration: {
    width: '70%',
    height: '70%',
  },
  contentContainer: {
    flex: 1.2,
    paddingHorizontal: SPACING.xl,
    alignItems: 'center',
    justifyContent: 'flex-start',
  },
  title: {
    fontSize: TYPOGRAPHY.h1,
    fontWeight: '900',
    textAlign: 'center',
    color: COLORS.textDark,
    letterSpacing: -0.5,
    marginBottom: SPACING.sm,
  },
  subtitle: {
    fontSize: TYPOGRAPHY.body + 1,
    textAlign: 'center',
    color: COLORS.textGray,
    marginTop: SPACING.xs,
    lineHeight: scale(26),
    paddingHorizontal: SPACING.sm,
  },
  footer: {
    paddingHorizontal: SPACING.lg,
    paddingBottom: verticalScale(40),
  },
  primaryButton: {
    backgroundColor: COLORS.primary,
    borderRadius: BORDER_RADIUS.xl,
    paddingVertical: SPACING.md + 2,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: COLORS.primary,
    shadowOffset: { width: 0, height: scale(8) },
    shadowOpacity: 0.4,
    shadowRadius: scale(12),
    elevation: 10,
  },
  primaryButtonText: {
    color: '#FFFFFF',
    fontSize: TYPOGRAPHY.h6,
    fontWeight: '800',
    letterSpacing: 0.5,
  },
  secondaryButton: {
    marginTop: SPACING.lg,
    alignItems: 'center',
    paddingVertical: SPACING.sm,
  },
  secondaryButtonText: {
    color: COLORS.primary,
    fontSize: TYPOGRAPHY.body,
    fontWeight: '700',
    opacity: 0.8,
  },
});

export default styles;