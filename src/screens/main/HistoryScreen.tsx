import React, { useEffect, useState } from 'react';
import { View, Text, TouchableOpacity, ScrollView, StatusBar } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useIsFocused } from '@react-navigation/native';
import { BottomTabScreenProps } from '@react-navigation/bottom-tabs';
import { MainTabParamList } from '../../navigation/MainTabNavigator';
import MaterialIcons from 'react-native-vector-icons/MaterialIcons';
import styles from '../../styles/screens/main/historyStyle';
import { getTrips, Trip } from '../../database/userDatabase';
import { useTheme } from '../../context/ThemeContext';
import AccessibleButton from '../../components/AccessibleButton';
import TTSService from '../../utils/TTSService';
import { useWalkthrough } from '../../context/WalkthroughContext';

type Props = BottomTabScreenProps<MainTabParamList, 'HistoryTab'>;

const HistoryScreen: React.FC<Props> = ({ navigation }) => {
    const insets = useSafeAreaInsets();
    const { colors, isDark } = useTheme();
    const isFocused = useIsFocused();
    const [trips, setTrips] = useState<Trip[]>([]);
    const { isWalkthroughActive } = useWalkthrough();

    useEffect(() => {
        if (isFocused) {
            loadTrips();
            if (!isWalkthroughActive) {
                TTSService.speak("History Screen. You can review your past trip logs here.");
            }
        }
        return () => {
            TTSService.stop();
        };
    }, [isFocused, isWalkthroughActive]);

    const loadTrips = async () => {
        try {
            const allTrips = await getTrips();
            setTrips(allTrips);
        } catch (e) {
            console.error('Failed to load trips:', e);
        }
    };

    const renderTripItem = (item: Trip) => (
        <AccessibleButton
            key={item.id.toString()}
            label={`Trip to ${item.location}, on ${item.date}, at ${item.time}. Distance: ${item.distance}`}
            style={[styles.historyItem, { backgroundColor: colors.surface }]}
        >
            <View style={[styles.iconContainer, { backgroundColor: colors.secondarySurface }]}>
                <MaterialIcons name="navigation" size={24} color={colors.primary} />
            </View>
            <View style={styles.infoContainer}>
                <Text style={[styles.locationName, { color: colors.textDark }]} numberOfLines={1}>{item.location}</Text>
                <Text style={[styles.dateText, { color: colors.textGray }]}>{item.date} • {item.time}</Text>
            </View>
            <View style={styles.metaContainer}>
                <Text style={[styles.distanceText, { color: colors.primary }]}>{item.distance}</Text>
                <Text style={[styles.timeText, { color: colors.textGray }]}>Completed</Text>
            </View>
        </AccessibleButton>
    );

    return (
        <View style={[styles.wrapper, { paddingTop: insets.top + 20, backgroundColor: colors.background }]}>
            <StatusBar barStyle={isDark ? "light-content" : "dark-content"} backgroundColor={colors.background} />
            <View style={styles.header}>
                <Text style={[styles.title, { color: colors.textDark }]}>History</Text>
                <AccessibleButton label="Filter Logs">
                    <MaterialIcons name="filter-list" size={28} color={colors.textDark} />
                </AccessibleButton>
            </View>

            <ScrollView
                showsVerticalScrollIndicator={false}
                contentContainerStyle={[
                    styles.listContainer,
                    { paddingBottom: Math.max(insets.bottom, 20) + 90 }
                ]}
            >
                <Text style={[styles.sectionTitle, { color: colors.textGray }]}>Navigation Log</Text>
                {trips.length > 0 ? (
                    trips.map(renderTripItem)
                ) : (
                    <View style={{ padding: 40, alignItems: 'center' }}>
                        <MaterialIcons name="history-toggle-off" size={60} color={colors.border} />
                        <Text style={{ color: colors.textGray, fontSize: 16, marginTop: 10 }}>No history found yet</Text>
                    </View>
                )}
            </ScrollView>
        </View>
    );
};

export default HistoryScreen;