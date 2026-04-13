import { StyleSheet } from "react-native";
import { COLORS, BORDER_RADIUS, SPACING, TYPOGRAPHY } from "../theme/theme";
import { scale, moderateScale } from "../../utils/responsive";

export default StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
    paddingHorizontal: SPACING.lg,
  },
  card: {
    backgroundColor: COLORS.surface,
    borderRadius: BORDER_RADIUS.xl,
    borderWidth: 1,
    borderColor: COLORS.primary,
    padding: SPACING.md,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: scale(6) },
    shadowOpacity: 0.1,
    shadowRadius: scale(10),
    elevation: 5,
  },
  logo: {
    width: moderateScale(200),
    height: moderateScale(200),
    resizeMode: "contain",
    marginBottom: SPACING.md,
  },
  titleLarge: {
    fontSize: TYPOGRAPHY.h2,
    fontWeight: "800",
    color: COLORS.textDark,
    marginBottom: SPACING.sm,
  },
  subtitle: {
    fontSize: TYPOGRAPHY.body,
    color: COLORS.textGray,
    marginBottom: SPACING.md,
  },
  primaryButton: {
    backgroundColor: COLORS.primary,
    paddingVertical: SPACING.md,
    borderRadius: BORDER_RADIUS.md,
    alignItems: "center",
    justifyContent: "center",
    elevation: 3,
    shadowColor: COLORS.primary,
    shadowOpacity: 0.3,
    shadowRadius: scale(5),
    shadowOffset: { width: 0, height: scale(4) },
  },
  primaryButtonText: {
    color: "#fff",
    fontSize: TYPOGRAPHY.h6,
    fontWeight: "700",
  },
  textButton: {
    color: COLORS.primary,
    fontWeight: "700",
    fontSize: TYPOGRAPHY.bodySmall,
  },
});

// Backward compatibility for components not yet fully reverted
export const getCommonStyles = (colors: any) => StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
    paddingHorizontal: 25,
  },
  card: {
    backgroundColor: colors.surface,
    borderRadius: 25,
    borderWidth: 1,
    borderColor: colors.primary,
    padding: 20,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.1,
    shadowRadius: 10,
    elevation: 5,
  },
  logo: {
    width: 200,
    height: 200,
    resizeMode: "contain",
    marginBottom: 20,
  },
  titleLarge: {
    fontSize: 28,
    fontWeight: "800",
    color: colors.textDark,
    marginBottom: 10,
  },
  subtitle: {
    fontSize: 16,
    color: colors.textGray,
    marginBottom: 20,
  },
  primaryButton: {
    backgroundColor: colors.primary,
    paddingVertical: 16,
    borderRadius: 15,
    alignItems: "center",
    justifyContent: "center",
    elevation: 3,
    shadowColor: colors.primary,
    shadowOpacity: 0.3,
    shadowRadius: 5,
    shadowOffset: { width: 0, height: 4 },
  },
  primaryButtonText: {
    color: "#fff",
    fontSize: 18,
    fontWeight: "700",
  },
  textButton: {
    color: colors.primary,
    fontWeight: "700",
    fontSize: 14,
  },
});
