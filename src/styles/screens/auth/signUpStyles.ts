import { StyleSheet } from "react-native";
import { COLORS, BORDER_RADIUS, SPACING, TYPOGRAPHY, COMPONENT_SIZES } from "../../theme/theme";
import { scale, fontSize } from "../../../utils/responsive";

export default StyleSheet.create({
  wrapper: {
    flex: 1,
    backgroundColor: COLORS.background,
    paddingHorizontal: SPACING.lg,
  },
  card: {
    backgroundColor: COLORS.surface,
    borderRadius: BORDER_RADIUS.xl,
    borderWidth: 1,
    borderColor: COLORS.primary,
    padding: SPACING.lg,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: scale(6) },
    shadowOpacity: 0.1,
    shadowRadius: scale(10),
    elevation: 8,
    marginTop: SPACING.sm,
  },
  input: {
    height: COMPONENT_SIZES.inputHeight,
    borderRadius: BORDER_RADIUS.sm,
    borderWidth: 1,
    borderColor: COLORS.border,
    paddingHorizontal: SPACING.md,
    marginBottom: SPACING.md,
    fontSize: TYPOGRAPHY.body,
    color: COLORS.textDark,
    backgroundColor: COLORS.secondarySurface,
  },
  bigSignUpBtn: {
    marginTop: SPACING.sm,
    borderRadius: BORDER_RADIUS.md,
    paddingVertical: SPACING.md,
    alignItems: "center",
    backgroundColor: COLORS.primary,
    elevation: 3,
    shadowColor: COLORS.primary,
    shadowOpacity: 0.3,
    shadowRadius: scale(5),
    shadowOffset: { width: 0, height: scale(4) },
  },
  footerText: {
    fontSize: fontSize(15),
    color: COLORS.textGray,
    marginTop: SPACING.sm,
  },
  profileSelector: {
    marginTop: SPACING.sm,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: BORDER_RADIUS.sm,
    padding: SPACING.md,
    backgroundColor: COLORS.secondarySurface,
    marginBottom: SPACING.sm,
  },
  passwordContainer: {
    flexDirection: "row",
    alignItems: "center",
    height: COMPONENT_SIZES.inputHeight,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: BORDER_RADIUS.sm,
    marginBottom: SPACING.md,
    backgroundColor: COLORS.secondarySurface,
  },
  showHideButton: {
    paddingHorizontal: SPACING.sm,
  },
});