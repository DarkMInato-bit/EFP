import React, { useEffect, useRef } from 'react';
import { View, Text, TouchableOpacity, Animated, StatusBar } from 'react-native';
import CameraIllustration from '../../assets/illustrations/camera-svgrepo-com.svg';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { RootStackParamList } from '../../navigation/AppNavigator';
import { useTheme } from '../../context/ThemeContext';
import styles from '../../styles/screens/permissions/permissionCamera';
import { Camera } from 'react-native-vision-camera';
import AccessibleButton from '../../components/AccessibleButton';
import TTSService from '../../utils/TTSService';

type Props = NativeStackScreenProps<RootStackParamList, 'PermissionCamera'>;

const PermissionCameraScreen: React.FC<Props> = ({ navigation }) => {
  const { colors, isDark } = useTheme();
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
    TTSService.speak("Camera Access. We need camera access to describe surroundings, identify objects, and read text for you through the lens.");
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
      await Camera.requestCameraPermission();
    } catch (err) {
      console.warn(err);
    }
    navigation.navigate('PermissionMicrophone');
  };

  const handleDeny = () => {
    navigation.navigate('PermissionMicrophone');
  };

  return (
    <View style={[styles.wrapper, { backgroundColor: colors.background }]}>
      <StatusBar barStyle={isDark ? "light-content" : "dark-content"} backgroundColor={colors.background} />
      <Animated.View style={[
        styles.illustrationContainer,
        {
          opacity: fadeAnim,
          transform: [{ translateY: slideAnim }]
        }
      ]}>
        <CameraIllustration
          width={250}
          height={250}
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
        <Text style={[styles.title, { color: colors.textDark }]}>Camera Access</Text>
        <Text style={[styles.subtitle, { color: colors.textGray }]}>
          We need camera access to describe surroundings, identify objects, and read text for you through the lens.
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
            label="Allow Camera"
            activeOpacity={0.9}
            onPressIn={onPressIn}
            onPressOut={onPressOut}
            style={[styles.primaryButton, { backgroundColor: colors.primary, shadowColor: colors.primary }]}
            onPress={handleAllow}
          >
            <Text style={[styles.primaryButtonText, { color: colors.textLight }]}>Allow Camera</Text>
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

export default PermissionCameraScreen;