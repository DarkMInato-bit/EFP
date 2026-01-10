import { StyleSheet, Dimensions } from 'react-native';
import { COLORS } from '../../theme/theme';

const { width } = Dimensions.get('window');

export default StyleSheet.create({
    wrapper: {
        flex: 1,
        backgroundColor: COLORS.background,
    },
    scrollContent: {
        paddingBottom: 100,
    },
    heroSection: {
        backgroundColor: COLORS.primary,
        height: 220,
        borderBottomLeftRadius: 50,
        borderBottomRightRadius: 50,
        paddingHorizontal: 25,
        justifyContent: 'center',
        alignItems: 'center',
        paddingBottom: 30,
        shadowColor: COLORS.primary,
        shadowOffset: { width: 0, height: 10 },
        shadowOpacity: 0.3,
        shadowRadius: 15,
        elevation: 10,
    },
    profileHeader: {
        flexDirection: 'row',
        alignItems: 'center',
    },
    onlineIndicator: {
        position: 'absolute',
        bottom: 5,
        right: 5,
        width: 20,
        height: 20,
        borderRadius: 10,
        backgroundColor: COLORS.success,
        borderWidth: 3,
        borderColor: COLORS.primary,
    },
    headerTextContainer: {
        marginLeft: 20,
        flex: 1,
        flexDirection: 'row',
        alignItems: 'center',
    },
    name: {
        fontSize: 26,
        fontWeight: '900',
        color: COLORS.textLight,
        letterSpacing: -0.5,
    },
    userHandle: {
        fontSize: 15,
        color: 'rgba(255,255,255,0.7)',
        fontWeight: '500',
        marginLeft: 10,
    },
    statsRow: {
        flexDirection: 'row',
        justifyContent: 'space-evenly',
        paddingHorizontal: 25,
        marginTop: -35,
        marginBottom: 25,
    },
    statCard: {
        backgroundColor: '#FFFFFF',
        borderRadius: 20,
        padding: 15,
        width: (width - 70) / 3,
        alignItems: 'center',
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.05,
        shadowRadius: 10,
        elevation: 4,
    },
    statValue: {
        fontSize: 18,
        fontWeight: '800',
        color: COLORS.textDark,
    },
    statLabel: {
        fontSize: 12,
        color: COLORS.textGray,
        fontWeight: '600',
        marginTop: 2,
    },
    section: {
        paddingHorizontal: 25,
        marginBottom: 20,
    },
    sectionHeader: {
        fontSize: 14,
        fontWeight: '800',
        color: '#999',
        textTransform: 'uppercase',
        letterSpacing: 1,
        marginBottom: 12,
        marginLeft: 10,
    },
    menuCard: {
        backgroundColor: '#FFFFFF',
        borderRadius: 25,
        overflow: 'hidden',
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.05,
        shadowRadius: 10,
        elevation: 3,
    },
    menuItem: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingVertical: 16,
        paddingHorizontal: 25,
        borderBottomWidth: 1,
        borderBottomColor: '#F0F2F5',
    },
    menuIconContainer: {
        width: 42,
        height: 42,
        borderRadius: 12,
        backgroundColor: '#F0F7FF',
        justifyContent: 'center',
        alignItems: 'center',
    },
    menuTextContainer: {
        flex: 1,
        marginLeft: 15,
    },
    menuLabel: {
        fontSize: 16,
        fontWeight: '700',
        color: COLORS.textDark,
    },
    menuSubLabel: {
        fontSize: 12,
        color: COLORS.textGray,
        marginTop: 2,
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
