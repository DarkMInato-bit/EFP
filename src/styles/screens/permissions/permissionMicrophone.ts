import { StyleSheet } from 'react-native';
import { COLORS, BORDER_RADIUS, SPACING, TYPOGRAPHY } from '../../theme/theme';
import { scale, moderateScale, verticalScale } from '../../../utils/responsive';

const styles = StyleSheet.create({
  wrapper: {
    flex: 1,
    backgroundColor: '#FFFFFF',
  },
  illustrationContainer: {
    flex: 1.2,
    justifyContent: 'center',
    alignItems: 'center',
    paddingTop: verticalScale(40),
  },
  illustration: {
    width: '80%',
    height: '80%',
    resizeMode: 'contain',
  },
  contentContainer: {
    flex: 1,
    paddingHorizontal: SPACING.xl,
    alignItems: 'center',
    justifyContent: 'flex-start',
  },
  title: {
    fontSize: TYPOGRAPHY.h1,
    fontWeight: '900',
    textAlign: 'center',
    color: '#111',
    letterSpacing: -0.5,
  },
  subtitle: {
    fontSize: TYPOGRAPHY.body + 1,
    textAlign: 'center',
    color: '#555',
    marginTop: SPACING.md,
    lineHeight: scale(24),
    opacity: 0.8,
  },
  footer: {
    paddingHorizontal: SPACING.lg,
    paddingBottom: verticalScale(50),
  },
  primaryButton: {
    backgroundColor: COLORS.primary,
    borderRadius: BORDER_RADIUS.lg,
    paddingVertical: SPACING.md,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: COLORS.primary,
    shadowOffset: { width: 0, height: scale(6) },
    shadowOpacity: 0.3,
    shadowRadius: scale(10),
    elevation: 8,
  },
  primaryButtonText: {
    color: '#FFFFFF',
    fontSize: TYPOGRAPHY.h6,
    fontWeight: '800',
  },
  secondaryButton: {
    marginTop: SPACING.md,
    alignItems: 'center',
  },
  secondaryButtonText: {
    color: '#3282B8',
    fontSize: TYPOGRAPHY.body,
    fontWeight: '700',
  },
});

export default styles;