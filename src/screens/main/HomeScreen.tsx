import React, { useEffect, useState } from 'react';
import { View, Text, TouchableOpacity, ScrollView, StatusBar } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useIsFocused } from '@react-navigation/native';
import { BottomTabScreenProps } from '@react-navigation/bottom-tabs';
import { MainTabParamList } from '../../navigation/MainTabNavigator';
import MaterialIcons from 'react-native-vector-icons/MaterialIcons';
import styles from '../../styles/screens/main/homeStyle';
import { getRecentTrips, Trip } from '../../database/userDatabase';
import { TYPOGRAPHY, SPACING, COMPONENT_SIZES } from '../../styles/theme/theme';
import { scale, iconSize } from '../../utils/responsive';
import { useTheme } from '../../context/ThemeContext';
import AccessibleButton from '../../components/AccessibleButton';
import TTSService from '../../utils/TTSService';
import { useWalkthrough } from '../../context/WalkthroughContext';

type Props = BottomTabScreenProps<MainTabParamList, 'HomeTab'>;

const HomeScreen: React.FC<Props> = ({ navigation }) => {
  const insets = useSafeAreaInsets();
  const { colors, isDark } = useTheme();
  const isFocused = useIsFocused();
  const [history, setHistory] = useState<Trip[]>([]);
  const { isWalkthroughActive, checkAndTriggerFirstTime } = useWalkthrough();

  useEffect(() => {
    const handleFocus = async () => {
      if (isFocused) {
        loadHistory();
        const started = await checkAndTriggerFirstTime();
        if (!started && !isWalkthroughActive) {
          TTSService.speak("Home Dashboard. Here you can start the vision assistant, access the guided map, or view your recent travel history.");
        }
      }
    };

    handleFocus();

    return () => {
      TTSService.stop();
    };
  }, [isFocused, isWalkthroughActive]);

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
    <AccessibleButton
      key={item.id.toString()}
      label={`Trip to ${item.location}, dated ${item.date}, total distance ${item.distance}`}
      style={[styles.historyItem, { backgroundColor: colors.surface }]}
      activeOpacity={0.7}
    >
      <View style={[styles.historyIconContainer, { backgroundColor: colors.secondarySurface }]}>
        <MaterialIcons name="location-on" size={iconSize(24)} color={colors.primary} />
      </View>
      <View style={styles.historyInfo}>
        <Text style={[styles.historyLocation, { color: colors.textDark }]} numberOfLines={1}>{item.location}</Text>
        <Text style={[styles.historyDate, { color: colors.textGray }]}>{item.date}</Text>
      </View>
      <Text style={[styles.historyDistance, { color: colors.primary }]}>{item.distance}</Text>
    </AccessibleButton>
  );

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: colors.background }}
      contentContainerStyle={{
        paddingTop: insets.top + scale(20),
        paddingHorizontal: SPACING.md,
        paddingBottom: Math.max(insets.bottom, 20) + scale(90)
      }}
      showsVerticalScrollIndicator={false}
    >
      <StatusBar barStyle={isDark ? "light-content" : "dark-content"} backgroundColor={colors.background} />
      <View style={{ marginBottom: 30 }}>
        <Text style={{ fontSize: TYPOGRAPHY.h1, fontWeight: "900", color: colors.textDark, letterSpacing: -1 }}>
          Dashboard
        </Text>
        <Text style={{ fontSize: TYPOGRAPHY.h6, color: colors.textGray, marginTop: scale(4) }}>Select an option to start</Text>
      </View>

      <View style={[styles.optionsCard, { backgroundColor: colors.surface }]}>
        <AccessibleButton
          label="Start Assistant"
          style={[styles.buttonLarge, { backgroundColor: colors.primary }]}
          onPress={handleStartNavigation}
        >
          <Text style={[styles.buttonTextLarge, { color: colors.textLight }]}>Start Assistant</Text>
        </AccessibleButton>

        <AccessibleButton
          label="Guided Map"
          style={[styles.buttonLarge, { backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.primary }]}
          onPress={handleInsertLocation}
        >
          <Text style={[styles.buttonTextLarge, { color: colors.primary }]}>Guided Map</Text>
        </AccessibleButton>
      </View>

      <View style={styles.historySection}>
        <View style={styles.historyHeader}>
          <Text style={[styles.historyTitle, { color: colors.textDark }]}>Recent History</Text>
          <AccessibleButton
            label="View All History"
            onPress={() => navigation.navigate('HistoryTab')}
          >
            <Text style={[styles.viewAllText, { color: colors.primary }]}>View All</Text>
          </AccessibleButton>
        </View>

        {history.length > 0 ? (
          history.map(renderHistoryItem)
        ) : (
          <View style={{ padding: SPACING.md, backgroundColor: colors.surface, borderRadius: scale(20), alignItems: 'center' }}>
            <Text style={{ color: colors.textGray, fontSize: TYPOGRAPHY.bodySmall }}>No recent trips found</Text>
          </View>
        )}
      </View>
    </ScrollView>
  );
};

export default HomeScreen;