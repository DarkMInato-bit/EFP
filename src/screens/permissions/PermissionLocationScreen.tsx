import React, { useEffect, useRef } from 'react';
import { View, Text, TouchableOpacity, Animated, Image, PermissionsAndroid, Platform } from 'react-native';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { RootStackParamList } from '../../navigation/AppNavigator';
import { COLORS } from '../../styles/theme/theme';
import styles from '../../styles/screens/permissions/permissionLocation';

type Props = NativeStackScreenProps<RootStackParamList, 'PermissionLocation'>;

const PermissionLocationScreen: React.FC<Props> = ({ navigation }) => {
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const slideAnim = useRef(new Animated.Value(30)).current;
  const scaleAnim = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    Animated.parallel([
      Animated.timing(fadeAnim, {
        toValue: 1,
        duration: 800,
        useNativeDriver: true,
      }),
      Animated.spring(slideAnim, {
        toValue: 0,
        friction: 6,
        tension: 40,
        useNativeDriver: true,
      }),
    ]).start();
  }, []);

  const onPressIn = () => {
    Animated.spring(scaleAnim, {
      toValue: 0.96,
      useNativeDriver: true,
    }).start();
  };

  const onPressOut = () => {
    Animated.spring(scaleAnim, {
      toValue: 1,
      useNativeDriver: true,
    }).start();
  };

  const handleAllow = async () => {
    if (Platform.OS === 'android') {
      try {
        await PermissionsAndroid.request(
          PermissionsAndroid.PERMISSIONS.ACCESS_FINE_LOCATION,
          {
            title: "Location Permission",
            message: "Eye For Blind needs access to your location for navigation.",
            buttonNeutral: "Ask Me Later",
            buttonNegative: "Cancel",
            buttonPositive: "OK"
          }
        );
      } catch (err) {
        console.warn(err);
      }
    }
    // Navigate regardless of result for now to keep flow moving
    navigation.navigate('PermissionCamera');
  };

  const handleDeny = () => {
    navigation.navigate('PermissionCamera');
  };

  return (
    <View style={styles.wrapper}>
      <Animated.View style={[
        styles.illustrationContainer,
        {
          opacity: fadeAnim,
          transform: [{ translateY: slideAnim }]
        }
      ]}>
        <Image
          source={require('../../assets/illustrations/map-map-marker-svgrepo-com.svg')}
          style={styles.illustration}
        />
      </Animated.View>

      <Animated.View style={[
        styles.contentContainer,
        {
          opacity: fadeAnim,
          transform: [{ translateY: slideAnim }]
        }
      ]}>
        <Text style={styles.title}>Enable Location</Text>
        <Text style={styles.subtitle}>
          Allow See Beyond Sight to access your location to provide accurate real-time navigation and spatial awareness.
        </Text>
      </Animated.View>

      <Animated.View style={[
        styles.footer,
        {
          opacity: fadeAnim,
          transform: [{ translateY: slideAnim }]
        }
      ]}>
        <Animated.View style={{ transform: [{ scale: scaleAnim }] }}>
          <TouchableOpacity
            activeOpacity={0.9}
            onPressIn={onPressIn}
            onPressOut={onPressOut}
            style={styles.primaryButton}
            onPress={handleAllow}
          >
            <Text style={styles.primaryButtonText}>Allow Access</Text>
          </TouchableOpacity>
        </Animated.View>

        <TouchableOpacity style={styles.secondaryButton} onPress={handleDeny}>
          <Text style={styles.secondaryButtonText}>Not Now</Text>
        </TouchableOpacity>
      </Animated.View>
    </View>
  );
};

export default PermissionLocationScreen;