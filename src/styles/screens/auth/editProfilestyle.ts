import { StyleSheet } from 'react-native';
import { COLORS, BORDER_RADIUS, SPACING, TYPOGRAPHY, COMPONENT_SIZES } from '../../theme/theme';
import { scale, moderateScale, fontSize } from '../../../utils/responsive';

const styles = StyleSheet.create({
  wrapper: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  header: {
    alignItems: 'center',
    paddingBottom: SPACING.md,
    paddingHorizontal: SPACING.lg,
  },
  title: {
    fontSize: TYPOGRAPHY.h2,
    fontWeight: '800',
    color: COLORS.textDark,
    marginBottom: SPACING.md,
  },
  profileImage: {
    width: moderateScale(100),
    height: moderateScale(100),
    borderRadius: moderateScale(50),
    marginBottom: SPACING.sm,
    borderWidth: 2,
    borderColor: COLORS.primary,
  },
  name: {
    fontSize: TYPOGRAPHY.h5,
    fontWeight: '700',
    color: COLORS.textDark,
    marginBottom: SPACING.md,
  },
  editButton: {
    borderColor: COLORS.primary,
    borderWidth: 1.5,
    borderRadius: BORDER_RADIUS.sm,
    paddingVertical: SPACING.xs,
    paddingHorizontal: SPACING.md,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
  },
  editButtonText: {
    color: COLORS.primary,
    fontWeight: '700',
    marginLeft: scale(5),
    fontSize: TYPOGRAPHY.bodySmall,
  },
  formCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: BORDER_RADIUS.xl,
    borderWidth: 1,
    borderColor: 'rgba(50, 130, 184, 0.2)',
    padding: SPACING.lg,
    marginHorizontal: SPACING.lg,
    marginTop: SPACING.sm,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: scale(6) },
    shadowOpacity: 0.1,
    shadowRadius: scale(10),
    elevation: 5,
  },
  inputGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    borderColor: '#E0E0E0',
    borderWidth: 1,
    borderRadius: BORDER_RADIUS.sm,
    paddingHorizontal: SPACING.md,
    marginBottom: SPACING.md,
    height: COMPONENT_SIZES.inputHeight,
    backgroundColor: '#FAFAFA',
  },
  inputIcon: {
    marginRight: SPACING.sm,
  },
  textInput: {
    flex: 1,
    color: COLORS.textDark,
    fontSize: TYPOGRAPHY.body,
    fontWeight: '500',
  },
  confirmButton: {
    backgroundColor: COLORS.primary,
    borderRadius: BORDER_RADIUS.md,
    paddingVertical: SPACING.md,
    marginTop: SPACING.sm,
    elevation: 3,
    shadowColor: COLORS.primary,
    shadowOpacity: 0.3,
    shadowRadius: scale(5),
    shadowOffset: { width: 0, height: scale(4) },
  },
  confirmButtonText: {
    color: COLORS.textLight,
    fontSize: TYPOGRAPHY.h6,
    fontWeight: '700',
    textAlign: 'center',
  },
});

export default styles;