// import React, { useEffect, useState, useCallback } from 'react';
// import { View, Text, StyleSheet, ActivityIndicator } from 'react-native';
// import { BottomTabScreenProps } from '@react-navigation/bottom-tabs';
// import { MainTabParamList } from '../../navigation/MainTabNavigator';
// import MaterialIcons from 'react-native-vector-icons/MaterialIcons';
// import { useIsFocused } from '@react-navigation/native';
// import { Camera, useCameraDevice, useFrameProcessor } from 'react-native-vision-camera';
// import { useSafeAreaInsets } from 'react-native-safe-area-context';
// import { runAtTargetFps } from 'react-native-vision-camera';
// import styles from '../../styles/screens/main/navigationStyles';
// import { useTheme } from '../../context/ThemeContext';
// import { saveTrip } from '../../database/userDatabase';
// import TTSService from '../../utils/TTSService';
// import AccessibleButton from '../../components/AccessibleButton';
// import BoundingBoxOverlay from '../../components/BoundingBoxOverlay';
// import { useObjectDetection, Detection } from '../../hooks/useObjectDetection';

// type Props = BottomTabScreenProps<MainTabParamList, 'NavigationTab'>;

// const NavigationScreen: React.FC<Props> = ({ navigation, route }) => {
//   const insets = useSafeAreaInsets();
//   const { colors, isDark } = useTheme();
//   const params = route.params;
//   const destinationText = params ? `Navigating to Plan Set` : 'Navigation Started';
//   const device = useCameraDevice('back');
//   const [hasPermission, setHasPermission] = useState(false);
//   const isFocused = useIsFocused();
//   const isActive = isFocused && hasPermission && !!device;

//   // Object detection
//   const [detections, setDetections] = useState<Detection[]>([]);
//   const { modelState, processFrame, detectionsShared } = useObjectDetection(setDetections);

//   // Frame processor - runs on worklet thread
//   const frameProcessor = useFrameProcessor(
//     (frame) => {
//       'worklet';
//       // Limit detection FPS to avoid overwhelming the device
//       runAtTargetFps(10, () => {
//         'worklet';
//         processFrame(frame);
//       });
//     },
//     [processFrame]
//   );

//   // Request permissions and save trip
//   useEffect(() => {
//     const init = async () => {
//       // Permissions
//       const status = await Camera.requestCameraPermission();
//       setHasPermission(status === 'granted');

//       // Save Trip dynamically if params exist
//       if (params) {
//         TTSService.speak("Navigation started. Please keep your camera straight.");
//         const now = new Date();
//         const dateStr = now.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
//         const timeStr = now.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', hour12: false });

//         try {
//           await saveTrip({
//             location: `Trip to ${params.end.latitude.toFixed(4)}, ${params.end.longitude.toFixed(4)}`,
//             date: dateStr,
//             time: timeStr,
//             distance: 'Calculated'
//           });
//         } catch (e) {
//           console.error('Failed to save trip:', e);
//         }
//       }
//     };
//     init();
//   }, [params]);

//   return (
//     <View style={[styles.wrapper, { backgroundColor: colors.background }]}>
//       {/* Camera Feed */}
//       {device != null && hasPermission ? (
//         <Camera
//           style={StyleSheet.absoluteFill}
//           device={device}
//           isActive={isActive}
//           frameProcessor={modelState === 'loaded' ? frameProcessor : undefined}
//           pixelFormat="rgb"
//         />
//       ) : (
//         <View style={[StyleSheet.absoluteFill, { backgroundColor: 'black', justifyContent: 'center', alignItems: 'center' }]}>
//           <Text style={{ color: 'white' }}>Camera Loading...</Text>
//         </View>
//       )}

//       {/* Bounding Box Overlay */}
//       <BoundingBoxOverlay detections={detections} />

//       {/* Model Loading Indicator */}
//       {modelState === 'loading' && (
//         <View style={styles.loadingOverlay}>
//           <ActivityIndicator size="large" color="#FFFFFF" />
//           <Text style={styles.loadingText}>Loading detection model...</Text>
//         </View>
//       )}

//       {modelState === 'error' && (
//         <View style={styles.loadingOverlay}>
//           <MaterialIcons name="error-outline" size={40} color="#FF3B30" />
//           <Text style={styles.loadingText}>Failed to load model</Text>
//         </View>
//       )}

//       {/* Overlay and UI */}
//       <View style={[styles.overlay, { paddingTop: insets.top + 20, paddingBottom: Math.max(insets.bottom, 20) + 120 }]}>
//         <View style={styles.header}>
//           <Text style={styles.title}>{destinationText}</Text>
//           <AccessibleButton
//             label="Repeat current instruction"
//             style={styles.speakerIcon}
//             onPress={() => TTSService.speak("Navigation active. Keep your camera pointed forward.")}
//           >
//             <MaterialIcons name="volume-up" size={30} color={colors.textLight} />
//           </AccessibleButton>
//         </View>

//         <View style={styles.footer}>
//           <Text style={styles.instructionText}>
//             {modelState === 'loaded'
//               ? `Detecting objects • ${detections.length} found`
//               : 'Keep your camera straight'}
//           </Text>
//         </View>
//       </View>
//     </View>
//   );
// };

// export default NavigationScreen;
import React, { useEffect, useState, useCallback } from 'react';
import { View, Text, StyleSheet, ActivityIndicator } from 'react-native';
import { BottomTabScreenProps } from '@react-navigation/bottom-tabs';
import { MainTabParamList } from '../../navigation/MainTabNavigator';
import MaterialIcons from 'react-native-vector-icons/MaterialIcons';
import { useIsFocused } from '@react-navigation/native';
import { Camera, useCameraDevice, useFrameProcessor } from 'react-native-vision-camera';
import { runAtTargetFps } from 'react-native-vision-camera';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import styles from '../../styles/screens/main/navigationStyles';
import { useTheme } from '../../context/ThemeContext';
import { saveTrip } from '../../database/userDatabase';
import TTSService from '../../utils/TTSService';
import AccessibleButton from '../../components/AccessibleButton';
import BoundingBoxOverlay from '../../components/BoundingBoxOverlay';
import { useObjectDetection, Detection } from '../../hooks/useObjectDetection';
import { NavigationEngine } from '../../utils/NavigationEngine';

type Props = BottomTabScreenProps<MainTabParamList, 'NavigationTab'>;

const NavigationScreen: React.FC<Props> = ({ navigation, route }) => {
  const insets = useSafeAreaInsets();
  const { colors, isDark } = useTheme();
  const params = route.params;
  const destinationText = params ? 'Navigating to Plan Set' : 'Navigation Started';

  // ✅ Use back camera
  const device = useCameraDevice('back');
  const [hasPermission, setHasPermission] = useState(false);
  const isFocused = useIsFocused();
  const isActive = isFocused && hasPermission && !!device;

  // Navigation Engine hookup
  const engineRef = React.useRef(new NavigationEngine());
  const [instruction, setInstruction] = useState('Keep your camera straight');

  // Object detection state
  const [detections, setDetections] = useState<Detection[]>([]);

  // Wrapper around setDetections to also process navigation instructions
  const handleDetections = useCallback((d: Detection[]) => {
    setDetections(d);

    // Only process navigation logic if navigation is active (params exist)
    if (params) {
      const newInstruction = engineRef.current.generateInstruction(d);
      if (newInstruction) {
        setInstruction(newInstruction);
        TTSService.speak(newInstruction);
      }

    }
  }, [params]);

  const { modelState, processFrame, detectionsShared } = useObjectDetection(handleDetections);

  // ✅ Frame processor on worklet thread
  const frameProcessor = useFrameProcessor(
    (frame) => {
      'worklet';
      // Limit detection FPS to avoid overwhelming the device
      runAtTargetFps(5, () => {
        'worklet';
        processFrame(frame);
      });
    },
    [processFrame]
  );

  // Permissions + trip saving
  useEffect(() => {
    const init = async () => {
      const status = await Camera.requestCameraPermission();
      setHasPermission(status === 'granted');

      if (params) {
        TTSService.speak('Navigation started. Please keep your camera straight.');

        const now = new Date();
        const dateStr = now.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
        const timeStr = now.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', hour12: false });

        // ✅ Safe access to nested params
        const lat = params?.end?.latitude?.toFixed(4) ?? 'Unknown';
        const lng = params?.end?.longitude?.toFixed(4) ?? 'Unknown';

        try {
          await saveTrip({
            location: `Trip to ${lat}, ${lng}`,
            date: dateStr,
            time: timeStr,
            distance: 'Calculated',
          });
        } catch (e) {
          console.error('Failed to save trip:', e);
        }
      } else {
        TTSService.speak('Navigation started. Keep your camera pointed forward.');
      }
    };

    init();
  }, [params]);

  return (
    <View style={[styles.wrapper, { backgroundColor: colors.background }]}>

      {/* ── Camera Feed ─────────────────────────────────────── */}
      {device != null && hasPermission ? (
        <Camera
          style={StyleSheet.absoluteFill}
          device={device}
          isActive={isActive}
          pixelFormat="rgb"
          frameProcessor={modelState === 'loaded' ? frameProcessor : undefined}
        />
      ) : (
        <View style={[StyleSheet.absoluteFill, {
          backgroundColor: 'black',
          justifyContent: 'center',
          alignItems: 'center'
        }]}>
          <Text style={{ color: 'white' }}>Camera Loading...</Text>
        </View>
      )}

      {/* ── Bounding Box Overlay ─────────────────────────────── */}
      <BoundingBoxOverlay detections={detections} />

      {/* ── Model State Indicators ───────────────────────────── */}
      {modelState === 'loading' && (
        <View style={styles.loadingOverlay}>
          <ActivityIndicator size="large" color="#FFFFFF" />
          <Text style={styles.loadingText}>Loading detection model...</Text>
        </View>
      )}

      {modelState === 'error' && (
        <View style={styles.loadingOverlay}>
          <MaterialIcons name="error-outline" size={40} color="#FF3B30" />
          <Text style={styles.loadingText}>Failed to load model</Text>
        </View>
      )}

      {/* ── UI Overlay ───────────────────────────────────────── */}
      <View style={[
        styles.overlay,
        {
          paddingTop: insets.top + 20,
          paddingBottom: Math.max(insets.bottom, 20) + 120,
        }
      ]}>
        <View style={styles.header}>
          <Text style={styles.title}>{destinationText}</Text>
          <AccessibleButton
            label="Repeat current instruction"
            style={styles.speakerIcon}
            onPress={() => TTSService.speak('Navigation active. Keep your camera pointed forward.')}
          >
            <MaterialIcons name="volume-up" size={30} color={colors.textLight} />
          </AccessibleButton>
        </View>

        <View style={styles.footer}>
          <Text style={styles.instructionText}>
            {modelState === 'loaded' ? instruction : 'Keep your camera straight'}
          </Text>
        </View>
      </View>

    </View>
  );
};

export default NavigationScreen;