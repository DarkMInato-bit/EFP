import React, { useEffect, useRef } from 'react';
import { View, Text, TouchableOpacity, Animated, Image } from 'react-native';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { RootStackParamList } from '../../navigation/AppNavigator';
import { COLORS } from '../../styles/theme/theme';
import styles from '../../styles/screens/permissions/permissionCamera';
import { Camera } from 'react-native-vision-camera';

type Props = NativeStackScreenProps<RootStackParamList, 'PermissionCamera'>;

const PermissionCameraScreen: React.FC<Props> = ({ navigation }) => {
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
    <View style={styles.wrapper}>
      <Animated.View style={[
        styles.illustrationContainer,
        {
          opacity: fadeAnim,
          transform: [{ translateY: slideAnim }]
        }
      ]}>
        <Image
          source={require('../../assets/illustrations/microphone-svgrepo-com.svg')}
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
        <Text style={styles.title}>Camera Access</Text>
        <Text style={styles.subtitle}>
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
          <TouchableOpacity
            activeOpacity={0.9}
            onPressIn={onPressIn}
            onPressOut={onPressOut}
            style={styles.primaryButton}
            onPress={handleAllow}
          >
            <Text style={styles.primaryButtonText}>Allow Camera</Text>
          </TouchableOpacity>
        </Animated.View>

        <TouchableOpacity style={styles.secondaryButton} onPress={handleDeny}>
          <Text style={styles.secondaryButtonText}>Not Now</Text>
        </TouchableOpacity>
      </Animated.View>
    </View>
  );
};

export default PermissionCameraScreen;