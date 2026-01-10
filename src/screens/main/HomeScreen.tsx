import React, { useEffect, useState } from 'react';
import { View, Text, TouchableOpacity, ScrollView, StatusBar } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useIsFocused } from '@react-navigation/native';
import { BottomTabScreenProps } from '@react-navigation/bottom-tabs';
import { MainTabParamList } from '../../navigation/MainTabNavigator';
import MaterialIcons from 'react-native-vector-icons/MaterialIcons';
import styles from '../../styles/screens/main/homeStyle';
import { getRecentTrips, Trip } from '../../database/userDatabase';
import { COLORS } from '../../styles/theme/theme';

type Props = BottomTabScreenProps<MainTabParamList, 'HomeTab'>;

const HomeScreen: React.FC<Props> = ({ navigation }) => {
  const insets = useSafeAreaInsets();
  const isFocused = useIsFocused();
  const [history, setHistory] = useState<Trip[]>([]);

  useEffect(() => {
    if (isFocused) {
      loadHistory();
    }
  }, [isFocused]);

  const loadHistory = async () => {
    try {
      const trips = await getRecentTrips();
      setHistory(trips);
    } catch (e) {
      console.error('Failed to load recent trips:', e);
    }
  };

  const handleStartNavigation = () => {
    navigation.navigate('NavigationTab' as any);
  };

  const handleInsertLocation = () => {
    navigation.navigate('MapTab' as any);
  };

  const renderHistoryItem = (item: Trip) => (
    <TouchableOpacity key={item.id.toString()} style={styles.historyItem} activeOpacity={0.7}>
      <View style={styles.historyIconContainer}>
        <MaterialIcons name="location-on" size={24} color={COLORS.primary} />
      </View>
      <View style={styles.historyInfo}>
        <Text style={styles.historyLocation} numberOfLines={1}>{item.location}</Text>
        <Text style={styles.historyDate}>{item.date}</Text>
      </View>
      <Text style={styles.historyDistance}>{item.distance}</Text>
    </TouchableOpacity>
  );

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: COLORS.background }}
      contentContainerStyle={{ paddingTop: insets.top + 20, paddingHorizontal: 20, paddingBottom: 100 }}
      showsVerticalScrollIndicator={false}
    >
      <StatusBar barStyle="dark-content" backgroundColor={COLORS.background} />
      <View style={{ marginBottom: 30 }}>
        <Text style={{ fontSize: 32, fontWeight: "900", color: COLORS.textDark, letterSpacing: -1 }}>
          Dashboard
        </Text>
        <Text style={{ fontSize: 18, color: COLORS.textGray, marginTop: 4 }}>Select an option to start</Text>
      </View>

      <View style={styles.optionsCard}>
        <TouchableOpacity style={styles.buttonLarge} onPress={handleStartNavigation}>
          <Text style={styles.buttonTextLarge}>Start Assistant</Text>
        </TouchableOpacity>

        <TouchableOpacity style={styles.buttonLarge} onPress={handleInsertLocation}>
          <Text style={styles.buttonTextLarge}>Guided Map</Text>
        </TouchableOpacity>
      </View>

      <View style={styles.historySection}>
        <View style={styles.historyHeader}>
          <Text style={styles.historyTitle}>Recent History</Text>
          <TouchableOpacity onPress={() => navigation.navigate('HistoryTab')}>
            <Text style={styles.viewAllText}>View All</Text>
          </TouchableOpacity>
        </View>

        {history.length > 0 ? (
          history.map(renderHistoryItem)
        ) : (
          <View style={{ padding: 20, backgroundColor: COLORS.surface, borderRadius: 20, alignItems: 'center' }}>
            <Text style={{ color: COLORS.textGray, fontSize: 14 }}>No recent trips found</Text>
          </View>
        )}
      </View>
    </ScrollView>
  );
};

export default HomeScreen;