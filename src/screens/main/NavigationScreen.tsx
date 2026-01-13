import React, { useEffect, useState, useRef } from 'react';
import { View, Text, TouchableOpacity, StyleSheet, Animated } from 'react-native';
import { BottomTabScreenProps } from '@react-navigation/bottom-tabs';
import { MainTabParamList } from '../../navigation/MainTabNavigator';
import MaterialIcons from 'react-native-vector-icons/MaterialIcons';
import { useIsFocused } from '@react-navigation/native';
import { Camera, useCameraDevice, useCameraPermission } from 'react-native-vision-camera';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import styles from '../../styles/screens/main/navigationStyles';
import { useTheme } from '../../context/ThemeContext';
// import TTSService from '../../utils/TTSService';
import AccessibleButton from '../../components/AccessibleButton';

type Props = BottomTabScreenProps<MainTabParamList, 'NavigationTab'>;

const NavigationScreen: React.FC<Props> = ({ navigation, route }) => {
  const insets = useSafeAreaInsets();
  const { colors, isDark } = useTheme();
  const params = route.params;
  const destinationText = params ? `Navigating to Plan Set` : 'Navigation Started';
  const device = useCameraDevice('back');
  const { hasPermission } = useCameraPermission();
  const scanAnim = useRef(new Animated.Value(0)).current;
  const isFocused = useIsFocused();
  const isActive = isFocused && hasPermission;

  useEffect(() => {
    if (isActive) {
      Animated.loop(
        Animated.sequence([
          Animated.timing(scanAnim, {
            toValue: 1,
            duration: 2000,
            useNativeDriver: true,
          }),
          Animated.timing(scanAnim, {
            toValue: 0,
            duration: 2000,
            useNativeDriver: true,
          }),
        ])
      ).start();
    } else {
      scanAnim.stopAnimation();
    }
  }, [isActive]);

  // Permissions and Voice Feedback
  useEffect(() => {
    // Camera permission logic removed for UI-only prototype
  }, [params]);

  const scanLineStyle = {
    position: 'absolute' as 'absolute',
    left: 0,
    right: 0,
    height: 4,
    backgroundColor: colors.primary,
    opacity: 0.6,
    transform: [
      {
        translateY: scanAnim.interpolate({
          inputRange: [0, 1],
          outputRange: [150, 500],
        }),
      },
    ],
  };

  return (
    <View style={[styles.wrapper, { backgroundColor: colors.background }]}>
      {/* Camera Feed */}
      {device && hasPermission ? (
        <Camera
          style={StyleSheet.absoluteFill}
          device={device}
          isActive={isActive}
        />
      ) : (
        <View style={[StyleSheet.absoluteFill, { backgroundColor: '#1A1A1A', justifyContent: 'center', alignItems: 'center' }]}>
          <Text style={{ color: colors.textGray }}>No Camera Device or Permission</Text>
        </View>
      )}

      {/* Scanning Animation */}
      {isActive && <Animated.View style={scanLineStyle} />}

      {/* Overlay and UI */}
      <View style={[styles.overlay, { paddingTop: insets.top + 20, paddingBottom: Math.max(insets.bottom, 20) + 120 }]}>
        <View style={styles.header}>
          <Text style={styles.title}>{destinationText}</Text>
          <AccessibleButton
            label="Repeat current instruction"
            style={styles.speakerIcon}
            onPress={() => { /* TTSService removed */ }}
          >
            <MaterialIcons name="volume-up" size={30} color={colors.textLight} />
          </AccessibleButton>
        </View>

        <View style={styles.footer}>
          <Text style={styles.instructionText}>Keep your camera straight</Text>
        </View>
      </View>
    </View>
  );
};

export default NavigationScreen;