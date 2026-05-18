import React, { useEffect, useRef } from 'react';
import { View, Text, TouchableOpacity, Animated, StatusBar, Easing, StyleSheet } from 'react-native';
import MicIllustration from '../../assets/illustrations/microphone.svg';
import OctagonBackground from '../../assets/illustrations/octagon.svg';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { RootStackParamList } from '../../navigation/AppNavigator';
import { useTheme } from '../../context/ThemeContext';
import styles from '../../styles/screens/permissions/permissionMicrophone';
import { Camera } from 'react-native-vision-camera';
import { setMetadata } from '../../database/userDatabase';
import AccessibleButton from '../../components/AccessibleButton';
import TTSService from '../../utils/TTSService';
import { scale } from '../../utils/responsive';
import VoiceCommandService from '../../utils/VoiceCommandService';
import LocationService from '../../utils/LocationService';

type Props = NativeStackScreenProps<RootStackParamList, 'PermissionMicrophone'>;

const PermissionMicrophoneScreen: React.FC<Props> = ({ navigation }) => {
  const { colors, isDark } = useTheme();
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const slideAnim = useRef(new Animated.Value(30)).current;
  const scaleAnim = useRef(new Animated.Value(1)).current;
  const iconScaleAnim = useRef(new Animated.Value(0)).current;
  const rotateAnim1 = useRef(new Animated.Value(0)).current;
  const rotateAnim2 = useRef(new Animated.Value(0)).current;
  const polygonRotateAnim = useRef(new Animated.Value(0)).current;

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
      Animated.spring(iconScaleAnim, {
        toValue: 1,
        friction: 5,
        tension: 40,
        delay: 200,
        useNativeDriver: true,
      }),
    ]).start();

    Animated.loop(
      Animated.timing(rotateAnim1, {
        toValue: 1,
        duration: 25000,
        easing: Easing.linear,
        useNativeDriver: true,
      })
    ).start();

    Animated.loop(
      Animated.timing(rotateAnim2, {
        toValue: 1,
        duration: 35000,
        easing: Easing.linear,
        useNativeDriver: true,
      })
    ).start();

    Animated.loop(
      Animated.timing(polygonRotateAnim, {
        toValue: 1,
        duration: 15000,
        easing: Easing.linear,
        useNativeDriver: true,
      })
    ).start();

    TTSService.speak("Voice Recognition. Enable microphone access to use voice commands and receive auditory feedback about your environment.");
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
    try {
      await Camera.requestMicrophonePermission();
      // Start the voice command service once permission is granted
      VoiceCommandService.startService();
    } catch (err) {
      console.warn(err);
    }
    // Start location tracking now too. App.tsx defers LocationService.init
    // until hasSeenPermissions is true, so without this call the user would
    // have to relaunch the app for GPS to actually start.
    try {
      LocationService.init();
    } catch (err) {
      console.warn('LocationService.init failed:', err);
    }
    await setMetadata(null, "hasSeenPermissions", "true");
    navigation.navigate('UserSelection', {});
  };

  const handleDeny = async () => {
    // Even if the user denies microphone, still start the location service
    // since location was approved on the previous screen. LocationService
    // gracefully handles denied permission internally.
    try {
      LocationService.init();
    } catch (err) {
      console.warn('LocationService.init failed:', err);
    }
    await setMetadata(null, "hasSeenPermissions", "true");
    navigation.navigate('UserSelection', {});
  };

  const rotate1 = rotateAnim1.interpolate({
    inputRange: [0, 1],
    outputRange: ['0deg', '360deg'],
  });

  const rotate2 = rotateAnim2.interpolate({
    inputRange: [0, 1],
    outputRange: ['360deg', '0deg'],
  });

  const polygonRotate = polygonRotateAnim.interpolate({
    inputRange: [0, 1],
    outputRange: ['0deg', '360deg'],
  });

  return (
    <View style={[styles.wrapper, { backgroundColor: colors.background }]}>
      <StatusBar barStyle={isDark ? "light-content" : "dark-content"} backgroundColor={colors.background} />
      <View style={styles.decorationContainer}>
        <Animated.View style={[styles.decorativeCircle1, { transform: [{ rotate: rotate1 }] }]} />
        <Animated.View style={[styles.decorativeCircle2, { transform: [{ rotate: rotate2 }] }]} />
      </View>

      <Animated.View style={[
        styles.illustrationContainer,
        {
          opacity: fadeAnim,
          transform: [
            { translateY: slideAnim },
            { scale: iconScaleAnim }
          ]
        }
      ]}>
        <View style={styles.iconWrapper}>
          <Animated.View style={[
            StyleSheet.absoluteFill,
            {
              justifyContent: 'center',
              alignItems: 'center',
              transform: [{ rotate: polygonRotate }]
            }
          ]}>
            <OctagonBackground
              width={scale(260)}
              height={scale(260)}
            />
          </Animated.View>
          <MicIllustration
            width={scale(180)}
            height={scale(180)}
            style={styles.illustration}
          />
        </View>
      </Animated.View>

      <Animated.View style={[
        styles.contentContainer,
        {
          opacity: fadeAnim,
          transform: [{ translateY: slideAnim }]
        }
      ]}>
        <Text style={[styles.title, { color: colors.textDark }]}>Voice Recognition</Text>
        <Text style={[styles.subtitle, { color: colors.textGray }]}>
          Enable microphone access to use voice commands and receive auditory feedback about your environment.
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
          <AccessibleButton
            label="Enable Microphone"
            activeOpacity={0.9}
            onPressIn={onPressIn}
            onPressOut={onPressOut}
            style={[styles.primaryButton, { backgroundColor: colors.primary, shadowColor: colors.primary }]}
            onPress={handleAllow}
          >
            <Text style={[styles.primaryButtonText, { color: colors.textLight }]}>Enable Mic</Text>
          </AccessibleButton>
        </Animated.View>

        <AccessibleButton
          label="Not Now"
          style={[styles.secondaryButton, { borderColor: colors.primary }]}
          onPress={handleDeny}
        >
          <Text style={[styles.secondaryButtonText, { color: colors.primary }]}>Not Now</Text>
        </AccessibleButton>
      </Animated.View>
    </View>
  );
};

export default PermissionMicrophoneScreen;