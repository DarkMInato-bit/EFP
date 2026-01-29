import React, { useEffect, useState } from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { BottomTabScreenProps } from '@react-navigation/bottom-tabs';
import { MainTabParamList } from '../../navigation/MainTabNavigator';
import MaterialIcons from 'react-native-vector-icons/MaterialIcons';
import { useIsFocused } from '@react-navigation/native';
import { Camera, useCameraDevice } from 'react-native-vision-camera';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import styles from '../../styles/screens/main/navigationStyles';
import { useTheme } from '../../context/ThemeContext';
import { saveTrip } from '../../database/userDatabase';
import TTSService from '../../utils/TTSService';
import AccessibleButton from '../../components/AccessibleButton';

type Props = BottomTabScreenProps<MainTabParamList, 'NavigationTab'>;

const NavigationScreen: React.FC<Props> = ({ navigation, route }) => {
  const insets = useSafeAreaInsets();
  const { colors, isDark } = useTheme();
  const params = route.params;
  const destinationText = params ? `Navigating to Plan Set` : 'Navigation Started';
  const device = useCameraDevice('back');
  const [hasPermission, setHasPermission] = useState(false);
  const isFocused = useIsFocused();
  const isActive = isFocused && hasPermission && !!device;

  // Request permissions and save trip
  useEffect(() => {
    const init = async () => {
      // Permissions
      const status = await Camera.requestCameraPermission();
      setHasPermission(status === 'granted');

      // Save Trip dynamically if params exist
      if (params) {
        TTSService.speak("Navigation started. Please keep your camera straight.");
        const now = new Date();
        const dateStr = now.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
        const timeStr = now.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', hour12: false });

        try {
          await saveTrip({
            location: `Trip to ${params.end.latitude.toFixed(4)}, ${params.end.longitude.toFixed(4)}`, // Placeholder location name
            date: dateStr,
            time: timeStr,
            distance: 'Calculated' // In a real app, calculate real distance
          });
        } catch (e) {
          console.error('Failed to save trip:', e);
        }
      }
    };
    init();
  }, [params]);

  return (
    <View style={[styles.wrapper, { backgroundColor: colors.background }]}>
      {/* Camera Feed */}
      {device != null && hasPermission ? (
        <Camera
          style={StyleSheet.absoluteFill}
          device={device}
          isActive={isActive}
          photo={true}
        />
      ) : (
        <View style={[StyleSheet.absoluteFill, { backgroundColor: 'black', justifyContent: 'center', alignItems: 'center' }]}>
          <Text style={{ color: 'white' }}>Camera Loading...</Text>
        </View>
      )}

      {/* Overlay and UI */}
      <View style={[styles.overlay, { paddingTop: insets.top + 20, paddingBottom: Math.max(insets.bottom, 20) + 120 }]}>
        <View style={styles.header}>
          <Text style={styles.title}>{destinationText}</Text>
          <AccessibleButton
            label="Repeat current instruction"
            style={styles.speakerIcon}
            onPress={() => TTSService.speak("Navigation active. Keep your camera pointed forward.")}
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