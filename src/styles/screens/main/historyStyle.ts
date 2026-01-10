import { StyleSheet } from 'react-native';
import { COLORS, BORDER_RADIUS, SPACING, TYPOGRAPHY } from '../../theme/theme';
import { scale, fontSize, moderateScale } from '../../../utils/responsive';

export default StyleSheet.create({
    wrapper: {
        flex: 1,
        backgroundColor: COLORS.secondarySurface,
        paddingHorizontal: SPACING.lg,
    },
    header: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: SPACING.md,
    },
    title: {
        fontSize: TYPOGRAPHY.h1,
        fontWeight: '900',
        color: COLORS.textDark,
        letterSpacing: -1,
    },
    searchBar: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: '#FFFFFF',
        borderRadius: BORDER_RADIUS.md,
        paddingHorizontal: SPACING.md,
        paddingVertical: SPACING.sm,
        marginBottom: SPACING.md,
        borderWidth: 1,
        borderColor: 'rgba(50, 130, 184, 0.1)',
        shadowColor: '#000',
        shadowOffset: { width: 0, height: scale(2) },
        shadowOpacity: 0.05,
        shadowRadius: scale(5),
        elevation: 2,
    },
    searchText: {
        marginLeft: SPACING.sm,
        fontSize: TYPOGRAPHY.body,
        color: '#999',
        flex: 1,
    },
    listContainer: {
    },
    sectionTitle: {
        fontSize: TYPOGRAPHY.h6,
        fontWeight: '800',
        color: COLORS.textDark,
        marginBottom: SPACING.md,
        marginTop: SPACING.sm,
    },
    historyItem: {
        flexDirection: 'row',
        backgroundColor: '#FFFFFF',
        borderRadius: BORDER_RADIUS.lg,
        padding: SPACING.md,
        marginBottom: SPACING.sm,
        alignItems: 'center',
        borderWidth: 1,
        borderColor: 'rgba(50, 130, 184, 0.1)',
        shadowColor: '#000',
        shadowOffset: { width: 0, height: scale(4) },
        shadowOpacity: 0.06,
        shadowRadius: scale(8),
        elevation: 3,
    },
    iconContainer: {
        width: moderateScale(50),
        height: moderateScale(50),
        borderRadius: BORDER_RADIUS.md,
        backgroundColor: 'rgba(50, 130, 184, 0.1)',
        justifyContent: 'center',
        alignItems: 'center',
        marginRight: SPACING.md,
    },
    infoContainer: {
        flex: 1,
    },
    locationName: {
        fontSize: fontSize(17),
        fontWeight: '700',
        color: COLORS.textDark,
    },
    dateText: {
        fontSize: fontSize(13),
        color: COLORS.textGray,
        marginTop: scale(2),
    },
    metaContainer: {
        alignItems: 'flex-end',
    },
    distanceText: {
        fontSize: TYPOGRAPHY.bodySmall,
        fontWeight: '800',
        color: COLORS.primary,
    },
    timeText: {
        fontSize: TYPOGRAPHY.caption,
        color: '#999',
        marginTop: scale(2),
    },
});
