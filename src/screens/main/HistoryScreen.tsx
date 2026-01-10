import React, { useEffect, useState } from 'react';
import { View, Text, TouchableOpacity, ScrollView, StatusBar } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useIsFocused } from '@react-navigation/native';
import { BottomTabScreenProps } from '@react-navigation/bottom-tabs';
import { MainTabParamList } from '../../navigation/MainTabNavigator';
import MaterialIcons from 'react-native-vector-icons/MaterialIcons';
import styles from '../../styles/screens/main/historyStyle';
import { getTrips, Trip } from '../../database/userDatabase';
import { COLORS } from '../../styles/theme/theme';

type Props = BottomTabScreenProps<MainTabParamList, 'HistoryTab'>;

const HistoryScreen: React.FC<Props> = ({ navigation }) => {
    const insets = useSafeAreaInsets();
    const isFocused = useIsFocused();
    const [trips, setTrips] = useState<Trip[]>([]);

    useEffect(() => {
        if (isFocused) {
            loadTrips();
        }
    }, [isFocused]);

    const loadTrips = async () => {
        try {
            const allTrips = await getTrips();
            setTrips(allTrips);
        } catch (e) {
            console.error('Failed to load trips:', e);
        }
    };

    const renderTripItem = (item: Trip) => (
        <View key={item.id.toString()} style={styles.historyItem}>
            <View style={styles.iconContainer}>
                <MaterialIcons name="navigation" size={24} color={COLORS.primary} />
            </View>
            <View style={styles.infoContainer}>
                <Text style={styles.locationName} numberOfLines={1}>{item.location}</Text>
                <Text style={styles.dateText}>{item.date} • {item.time}</Text>
            </View>
            <View style={styles.metaContainer}>
                <Text style={styles.distanceText}>{item.distance}</Text>
                <Text style={styles.timeText}>Completed</Text>
            </View>
        </View>
    );

    return (
        <View style={[styles.wrapper, { paddingTop: insets.top + 20 }]}>
            <StatusBar barStyle="dark-content" backgroundColor={COLORS.background} />
            <View style={styles.header}>
                <Text style={styles.title}>History</Text>
                <TouchableOpacity>
                    <MaterialIcons name="filter-list" size={28} color={COLORS.textDark} />
                </TouchableOpacity>
            </View>

            <ScrollView
                showsVerticalScrollIndicator={false}
                contentContainerStyle={[
                    styles.listContainer,
                    { paddingBottom: Math.max(insets.bottom, 20) + 90 }
                ]}
            >
                <Text style={styles.sectionTitle}>Navigation Log</Text>
                {trips.length > 0 ? (
                    trips.map(renderTripItem)
                ) : (
                    <View style={{ padding: 40, alignItems: 'center' }}>
                        <MaterialIcons name="history-toggle-off" size={60} color="#ccc" />
                        <Text style={{ color: COLORS.textGray, fontSize: 16, marginTop: 10 }}>No history found yet</Text>
                    </View>
                )}
            </ScrollView>
        </View>
    );
};

export default HistoryScreen;
