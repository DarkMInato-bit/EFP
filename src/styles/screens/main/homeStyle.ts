import { StyleSheet } from 'react-native';
import { COLORS, BORDER_RADIUS, SPACING, TYPOGRAPHY } from '../../theme/theme';
import { scale, fontSize, moderateScale } from '../../../utils/responsive';

export default StyleSheet.create({
  wrapper: {
    flex: 1,
    paddingHorizontal: SPACING.lg,
    backgroundColor: COLORS.background,
  },
  title: {
    fontSize: TYPOGRAPHY.h2,
    fontWeight: '800',
    color: COLORS.textDark,
    marginBottom: SPACING.md,
  },
  optionsCard: {
    backgroundColor: COLORS.surface,
    padding: SPACING.lg,
    borderRadius: BORDER_RADIUS.xxl,
    elevation: 8,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: scale(10) },
    shadowOpacity: 0.1,
    shadowRadius: scale(15),
    marginBottom: SPACING.xl,
    borderWidth: 1,
    borderColor: 'rgba(50, 130, 184, 0.1)',
  },
  buttonLarge: {
    backgroundColor: COLORS.primary,
    paddingVertical: SPACING.md + 4,
    borderRadius: BORDER_RADIUS.lg,
    alignItems: "center",
    marginBottom: SPACING.md,
    elevation: 4,
    shadowColor: COLORS.primary,
    shadowOpacity: 0.4,
    shadowRadius: scale(8),
    shadowOffset: { width: 0, height: scale(6) },
  },
  buttonTextLarge: {
    color: "#ffffff",
    fontSize: TYPOGRAPHY.h5,
    fontWeight: "800",
    textAlign: 'center',
  },
  historySection: {
    marginTop: SPACING.sm,
  },
  historyHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: SPACING.md,
  },
  historyTitle: {
    fontSize: TYPOGRAPHY.h4,
    fontWeight: "800",
    color: COLORS.textDark,
  },
  viewAllText: {
    color: COLORS.primary,
    fontWeight: "700",
    fontSize: TYPOGRAPHY.body,
  },
  historyItem: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: COLORS.surface,
    padding: SPACING.md,
    borderRadius: BORDER_RADIUS.lg,
    marginBottom: SPACING.sm,
    elevation: 2,
    shadowColor: "#000",
    shadowOpacity: 0.05,
    shadowRadius: scale(5),
    shadowOffset: { width: 0, height: scale(2) },
  },
  historyIconContainer: {
    width: moderateScale(45),
    height: moderateScale(45),
    borderRadius: BORDER_RADIUS.sm,
    backgroundColor: COLORS.secondarySurface,
    justifyContent: "center",
    alignItems: "center",
    marginRight: SPACING.md,
  },
  historyInfo: {
    flex: 1,
  },
  historyLocation: {
    fontSize: TYPOGRAPHY.body,
    fontWeight: "700",
    color: COLORS.textDark,
  },
  historyDate: {
    fontSize: TYPOGRAPHY.bodySmall,
    color: COLORS.textGray,
    marginTop: scale(2),
  },
  historyDistance: {
    fontSize: fontSize(15),
    fontWeight: "700",
    color: COLORS.primary,
  },
});