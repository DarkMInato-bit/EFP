import { StyleSheet, Dimensions } from 'react-native';
import { COLORS } from '../../theme/theme';

const { width } = Dimensions.get('window');

export default StyleSheet.create({
    wrapper: {
        flex: 1,
        backgroundColor: COLORS.secondarySurface,
        paddingHorizontal: 25,
    },
    header: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: 20,
    },
    title: {
        fontSize: 32,
        fontWeight: '900',
        color: COLORS.textDark,
        letterSpacing: -1,
    },
    searchBar: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: '#FFFFFF',
        borderRadius: 15,
        paddingHorizontal: 15,
        paddingVertical: 12,
        marginBottom: 20,
        borderWidth: 1,
        borderColor: 'rgba(50, 130, 184, 0.1)',
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.05,
        shadowRadius: 5,
        elevation: 2,
    },
    searchText: {
        marginLeft: 10,
        fontSize: 16,
        color: '#999',
        flex: 1,
    },
    listContainer: {
        paddingBottom: 100,
    },
    sectionTitle: {
        fontSize: 18,
        fontWeight: '800',
        color: COLORS.textDark,
        marginBottom: 15,
        marginTop: 10,
    },
    historyItem: {
        flexDirection: 'row',
        backgroundColor: '#FFFFFF',
        borderRadius: 20,
        padding: 15,
        marginBottom: 12,
        alignItems: 'center',
        borderWidth: 1,
        borderColor: 'rgba(50, 130, 184, 0.1)',
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.06,
        shadowRadius: 8,
        elevation: 3,
    },
    iconContainer: {
        width: 50,
        height: 50,
        borderRadius: 15,
        backgroundColor: 'rgba(50, 130, 184, 0.1)',
        justifyContent: 'center',
        alignItems: 'center',
        marginRight: 15,
    },
    infoContainer: {
        flex: 1,
    },
    locationName: {
        fontSize: 17,
        fontWeight: '700',
        color: COLORS.textDark,
    },
    dateText: {
        fontSize: 13,
        color: COLORS.textGray,
        marginTop: 2,
    },
    metaContainer: {
        alignItems: 'flex-end',
    },
    distanceText: {
        fontSize: 14,
        fontWeight: '800',
        color: COLORS.primary,
    },
    timeText: {
        fontSize: 12,
        color: '#999',
        marginTop: 2,
    },
});
