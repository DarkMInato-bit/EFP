import React, { useEffect, useState } from 'react';
import { View, Text, TouchableOpacity, Image, StatusBar, ScrollView, Alert } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useIsFocused } from '@react-navigation/native';
import { BottomTabScreenProps } from '@react-navigation/bottom-tabs';
import { CompositeScreenProps } from '@react-navigation/native';
import { MainTabParamList } from '../../navigation/MainTabNavigator';
import { RootStackParamList } from '../../navigation/AppNavigator';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import MaterialIcons from 'react-native-vector-icons/MaterialIcons';
import styles from '../../styles/screens/main/profileStyle';
import { TYPOGRAPHY, SPACING } from '../../styles/theme/theme';
import { useTheme } from '../../context/ThemeContext';
import { getSessionEmail, findUserByEmail, User, clearSession, getUserStats } from '../../database/userDatabase';
import AccessibleButton from '../../components/AccessibleButton';
import TTSService from '../../utils/TTSService';
import { useWalkthrough } from '../../context/WalkthroughContext';

type Props = CompositeScreenProps<
  BottomTabScreenProps<MainTabParamList, 'ProfileTab'>,
  NativeStackScreenProps<RootStackParamList>
>;

const ProfileScreen: React.FC<Props> = ({ navigation }) => {
  const insets = useSafeAreaInsets();
  const { colors, isDark } = useTheme();
  const isFocused = useIsFocused();
  const [user, setUser] = useState<User | null>(null);
  const [stats, setStats] = useState({ trips: 0, distance: 0 });
  const { startWalkthrough, isWalkthroughActive } = useWalkthrough();

  useEffect(() => {
    if (isFocused) {
      loadUserData();
    }
  }, [isFocused]);

  useEffect(() => {
    if (!isWalkthroughActive) {
      if (isFocused && user) {
        TTSService.speak(`Profile Screen for ${user.fullname}. Your total trips are ${stats.trips}, and your total distance covered is ${stats.distance} kilometers.`);
      } else if (isFocused) {
        TTSService.speak("Profile Screen. You can manage your account settings and view your statistics here.");
      }
    }
  }, [isFocused, user, stats, isWalkthroughActive]);

  const loadUserData = async () => {
    try {
      const email = await getSessionEmail();
      if (email) {
        const userData = await findUserByEmail(email);
        setUser(userData);

        const userStats = await getUserStats(email);
        setStats(userStats);
      }
    } catch (e) {
      console.error('Failed to load user data:', e);
    }
  };

  const handleLogout = async () => {
    Alert.alert('Logout', 'Are you sure you want to log out?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Logout',
        style: 'destructive',
        onPress: async () => {
          await clearSession();
          navigation.reset({
            index: 0,
            routes: [{ name: 'SignIn' as any }],
          });
        }
      }
    ]);
  };

  const handleEditProfile = () => {
    navigation.navigate('EditProfile');
  };

  const handleNotifications = () => {
    navigation.navigate('Notifications');
  };

  const renderMenuItem = (icon: string, label: string, subLabel: string, isDestructive = false, onPress?: () => void) => (
    <AccessibleButton
      label={`${label}. ${subLabel}`}
      style={[styles.menuItem, { borderBottomColor: colors.border }]}
      activeOpacity={0.7}
      onPress={onPress}
    >
      <View style={[styles.menuIconContainer, isDestructive ? styles.logoutIcon : { backgroundColor: colors.secondarySurface }]}>
        <MaterialIcons name={icon} size={22} color={isDestructive ? colors.error : colors.primary} />
      </View>
      <View style={styles.menuTextContainer}>
        <Text style={[styles.menuLabel, { color: isDestructive ? colors.error : colors.textDark }]}>{label}</Text>
        <Text style={[styles.menuSubLabel, { color: colors.textGray }]}>{subLabel}</Text>
      </View>
      <MaterialIcons name="chevron-right" size={20} color={colors.border} style={styles.chevron} />
    </AccessibleButton>
  );

  return (
    <View style={[styles.wrapper, { backgroundColor: colors.background }]}>
      <StatusBar barStyle="light-content" backgroundColor={colors.primary} />
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={[
          styles.scrollContent,
          { paddingBottom: Math.max(insets.bottom, 20) + 90 }
        ]}
      >
        <View style={[styles.heroSection, { paddingTop: insets.top, backgroundColor: colors.primary }]}>
          <View style={styles.profileHeader}>
            <View style={styles.headerTextContainer}>
              <Text style={[styles.name, { color: colors.textLight }]}>{user?.fullname || 'User'}</Text>
              <Text style={[styles.userHandle, { color: 'rgba(255,255,255,0.7)' }]}>{user?.email ? `@${user.email.split('@')[0]}` : '@username'}</Text>
            </View>
          </View>
        </View>

        <View style={styles.statsRow}>
          <View style={[styles.statCard, { width: '45%', backgroundColor: colors.surface }]}>
            <Text style={[styles.statValue, { color: colors.primary }]}>{stats.trips}</Text>
            <Text style={[styles.statLabel, { color: colors.textGray }]}>Trips Total</Text>
          </View>
          <View style={[styles.statCard, { width: '45%', backgroundColor: colors.surface }]}>
            <Text style={[styles.statValue, { color: colors.primary }]}>{stats.distance}</Text>
            <Text style={[styles.statLabel, { color: colors.textGray }]}>Km Done</Text>
          </View>
        </View>

        <View style={styles.section}>
          <Text style={[styles.sectionHeader, { color: colors.textGray }]}>Account Settings</Text>
          <View style={[styles.menuCard, { backgroundColor: colors.surface }]}>
            {renderMenuItem('person-outline', 'Personal Info', 'Manage your profile data', false, handleEditProfile)}
            {renderMenuItem('notifications-none', 'Notifications', 'Manage alerts & sounds', false, handleNotifications)}
            {renderMenuItem('play-circle-outline', 'Replay App Tour', 'Launch the voice and visual guide of the application\'s screens and commands', false, () => {
              startWalkthrough();
            })}
          </View>
        </View>

        <View style={styles.section}>
          <Text style={[styles.sectionHeader, { color: colors.textGray }]}>Other</Text>
          <View style={[styles.menuCard, { backgroundColor: colors.surface }]}>
            {renderMenuItem('logout', 'Sign Out', 'Log out from your account', true, handleLogout)}
          </View>
        </View>
      </ScrollView>
    </View>
  );
};

export default ProfileScreen;