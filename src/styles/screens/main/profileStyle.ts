import { StyleSheet } from 'react-native';
import { COLORS, BORDER_RADIUS, SPACING, TYPOGRAPHY } from '../../theme/theme';
import { scale, fontSize, moderateScale, verticalScale, wp } from '../../../utils/responsive';

export default StyleSheet.create({
    wrapper: {
        flex: 1,
        backgroundColor: COLORS.background,
    },
    scrollContent: {
    },
    heroSection: {
        backgroundColor: COLORS.primary,
        height: verticalScale(220),
        borderBottomLeftRadius: BORDER_RADIUS.xxl,
        borderBottomRightRadius: BORDER_RADIUS.xxl,
        paddingHorizontal: SPACING.lg,
        justifyContent: 'center',
        alignItems: 'center',
        paddingBottom: SPACING.xl,
        shadowColor: COLORS.primary,
        shadowOffset: { width: 0, height: scale(10) },
        shadowOpacity: 0.3,
        shadowRadius: scale(15),
        elevation: 10,
    },
    profileHeader: {
        flexDirection: 'row',
        alignItems: 'center',
    },
    onlineIndicator: {
        position: 'absolute',
        bottom: scale(5),
        right: scale(5),
        width: moderateScale(20),
        height: moderateScale(20),
        borderRadius: moderateScale(10),
        backgroundColor: COLORS.success,
        borderWidth: 3,
        borderColor: COLORS.primary,
    },
    headerTextContainer: {
        marginLeft: SPACING.md,
        flex: 1,
        flexDirection: 'row',
        alignItems: 'center',
    },
    name: {
        fontSize: fontSize(26),
        fontWeight: '900',
        color: COLORS.textLight,
        letterSpacing: -0.5,
    },
    userHandle: {
        fontSize: fontSize(15),
        color: 'rgba(255,255,255,0.7)',
        fontWeight: '500',
        marginLeft: SPACING.sm,
    },
    statsRow: {
        flexDirection: 'row',
        justifyContent: 'space-evenly',
        paddingHorizontal: SPACING.lg,
        marginTop: -scale(35),
        marginBottom: SPACING.lg,
    },
    statCard: {
        backgroundColor: '#FFFFFF',
        borderRadius: BORDER_RADIUS.lg,
        padding: SPACING.md,
        width: (wp(100) - scale(70)) / 3,
        alignItems: 'center',
        shadowColor: '#000',
        shadowOffset: { width: 0, height: scale(4) },
        shadowOpacity: 0.05,
        shadowRadius: scale(10),
        elevation: 4,
    },
    statValue: {
        fontSize: TYPOGRAPHY.h6,
        fontWeight: '800',
        color: COLORS.textDark,
    },
    statLabel: {
        fontSize: TYPOGRAPHY.caption,
        color: COLORS.textGray,
        fontWeight: '600',
        marginTop: scale(2),
    },
    section: {
        paddingHorizontal: SPACING.lg,
        marginBottom: SPACING.md,
    },
    sectionHeader: {
        fontSize: TYPOGRAPHY.bodySmall,
        fontWeight: '800',
        color: '#999',
        textTransform: 'uppercase',
        letterSpacing: 1,
        marginBottom: SPACING.sm,
        marginLeft: SPACING.sm,
    },
    menuCard: {
        backgroundColor: '#FFFFFF',
        borderRadius: BORDER_RADIUS.xl,
        overflow: 'hidden',
        shadowColor: '#000',
        shadowOffset: { width: 0, height: scale(4) },
        shadowOpacity: 0.05,
        shadowRadius: scale(10),
        elevation: 3,
    },
    menuItem: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingVertical: SPACING.md,
        paddingHorizontal: SPACING.lg,
        borderBottomWidth: 1,
        borderBottomColor: '#F0F2F5',
    },
    menuIconContainer: {
        width: moderateScale(42),
        height: moderateScale(42),
        borderRadius: BORDER_RADIUS.sm,
        backgroundColor: '#F0F7FF',
        justifyContent: 'center',
        alignItems: 'center',
    },
    menuTextContainer: {
        flex: 1,
        marginLeft: SPACING.md,
    },
    menuLabel: {
        fontSize: TYPOGRAPHY.body,
        fontWeight: '700',
        color: COLORS.textDark,
    },
    menuSubLabel: {
        fontSize: TYPOGRAPHY.caption,
        color: COLORS.textGray,
        marginTop: scale(2),
        fontWeight: '500',
    },
    chevron: {
        opacity: 0.3,
    },
    logoutText: {
        color: COLORS.error,
    },
    logoutIcon: {
        backgroundColor: '#FFF5F6',
    }
});
