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
import { COLORS } from '../../styles/theme/theme';
import { getSessionEmail, findUserByEmail, User, clearSession, getUserStats } from '../../database/userDatabase';

type Props = CompositeScreenProps<
  BottomTabScreenProps<MainTabParamList, 'ProfileTab'>,
  NativeStackScreenProps<RootStackParamList>
>;

const ProfileScreen: React.FC<Props> = ({ navigation }) => {
  const insets = useSafeAreaInsets();
  const isFocused = useIsFocused();
  const [user, setUser] = useState<User | null>(null);
  const [stats, setStats] = useState({ trips: 0, distance: 0 });

  useEffect(() => {
    if (isFocused) {
      loadUserData();
    }
  }, [isFocused]);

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
    <TouchableOpacity
      style={styles.menuItem}
      activeOpacity={0.7}
      onPress={onPress}
    >
      <View style={[styles.menuIconContainer, isDestructive && styles.logoutIcon]}>
        <MaterialIcons name={icon} size={22} color={isDestructive ? COLORS.error : COLORS.primary} />
      </View>
      <View style={styles.menuTextContainer}>
        <Text style={[styles.menuLabel, isDestructive && styles.logoutText]}>{label}</Text>
        <Text style={styles.menuSubLabel}>{subLabel}</Text>
      </View>
      <MaterialIcons name="chevron-right" size={20} color="#CCC" style={styles.chevron} />
    </TouchableOpacity>
  );

  return (
    <View style={styles.wrapper}>
      <StatusBar barStyle="light-content" backgroundColor={COLORS.primary} />
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={[
          styles.scrollContent,
          { paddingBottom: Math.max(insets.bottom, 20) + 90 }
        ]}
      >
        <View style={[styles.heroSection, { paddingTop: insets.top }]}>
          <View style={styles.profileHeader}>
            <View style={styles.headerTextContainer}>
              <Text style={styles.name}>{user?.fullname || 'User'}</Text>
              <Text style={styles.userHandle}>{user?.email ? `@${user.email.split('@')[0]}` : '@username'}</Text>
            </View>
          </View>
        </View>

        <View style={styles.statsRow}>
          <View style={[styles.statCard, { width: '45%' }]}>
            <Text style={styles.statValue}>{stats.trips}</Text>
            <Text style={styles.statLabel}>Trips Total</Text>
          </View>
          <View style={[styles.statCard, { width: '45%' }]}>
            <Text style={styles.statValue}>{stats.distance}</Text>
            <Text style={styles.statLabel}>Km Done</Text>
          </View>
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionHeader}>Account Settings</Text>
          <View style={styles.menuCard}>
            {renderMenuItem('person-outline', 'Personal Info', 'Manage your profile data', false, handleEditProfile)}
            {renderMenuItem('notifications-none', 'Notifications', 'Manage alerts & sounds', false, handleNotifications)}
          </View>
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionHeader}>Other</Text>
          <View style={styles.menuCard}>
            {renderMenuItem('logout', 'Sign Out', 'Log out from your account', true, handleLogout)}
          </View>
        </View>
      </ScrollView>
    </View>
  );
};

export default ProfileScreen;