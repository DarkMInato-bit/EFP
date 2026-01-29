import React, { useState } from 'react';
import { View, Text, TouchableOpacity, Image, StyleSheet } from 'react-native';
import { BottomTabScreenProps } from '@react-navigation/bottom-tabs';
import { MainTabParamList } from '../../navigation/MainTabNavigator';
import MaterialIcons from 'react-native-vector-icons/MaterialIcons';
import MapLibreGL from '@maplibre/maplibre-react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import styles from '../../styles/screens/main/mapviewstyle';
import { useTheme } from '../../context/ThemeContext';
import AccessibleButton from '../../components/AccessibleButton';
import TTSService from '../../utils/TTSService';
import { useEffect } from 'react';

// Set off-line tile server or a public style URL if available. 
// For now, using a default style.
MapLibreGL.setAccessToken(null);

type Props = BottomTabScreenProps<MainTabParamList, 'MapTab'>;

interface Location {
  latitude: number;
  longitude: number;
}

const MapViewScreen: React.FC<Props> = ({ navigation }) => {
  const insets = useSafeAreaInsets();
  const { colors, isDark } = useTheme();
  const [startLocation, setStartLocation] = useState<Location | null>(null);
  const [endLocation, setEndLocation] = useState<Location | null>(null);
  const [selectionMode, setSelectionMode] = useState<'start' | 'end'>('start');

  useEffect(() => {
    TTSService.speak("Map Screen. Long press on the map to set your starting point and destination. Press the buttons at the top to toggle between start and end selection.");
  }, []);

  const handleMapPress = (event: any) => {
    const { geometry } = event;
    const [longitude, latitude] = geometry.coordinates;
    const newLocation = { latitude, longitude };

    if (selectionMode === 'start') {
      TTSService.speak("Start location set.");
      setStartLocation(newLocation);
      setSelectionMode('end');
      TTSService.speak("Now, long press for destination.");
    } else {
      TTSService.speak("Destination set.");
      setEndLocation(newLocation);
      setSelectionMode('start');
    }
  };

  const handleStartNavigation = () => {
    if (startLocation && endLocation) {
      navigation.navigate('NavigationTab', {
        start: startLocation,
        end: endLocation,
      });
    } else {
      // In a real app, show a toast or alert
      console.log('Please select both start and end locations');
    }
  };

  const clearLocations = () => {
    setStartLocation(null);
    setEndLocation(null);
    setSelectionMode('start');
  };

  return (
    <View style={styles.wrapper}>
      {/* 1. Body: Interactive Map (Fill back) */}
      <MapLibreGL.MapView
        style={styles.map}
        // @ts-ignore
        styleURL="https://demotiles.maplibre.org/style.json"
        onLongPress={handleMapPress}
      >
        <MapLibreGL.Camera
          zoomLevel={10}
          centerCoordinate={[74.3587, 31.5204]}
        />

        {startLocation && (
          <MapLibreGL.PointAnnotation
            id="startMarker"
            coordinate={[startLocation.longitude, startLocation.latitude]}
          >
            <View style={[styles.marker, { backgroundColor: colors.primary }]} />
          </MapLibreGL.PointAnnotation>
        )}

        {endLocation && (
          <MapLibreGL.PointAnnotation
            id="endMarker"
            coordinate={[endLocation.longitude, endLocation.latitude]}
          >
            <View style={[styles.marker, { backgroundColor: colors.secondary }]} />
          </MapLibreGL.PointAnnotation>
        )}
      </MapLibreGL.MapView>

      {/* UI Overlay Container (Flexbox based) */}
      <View
        style={[
          styles.overlayContainer,
          {
            paddingTop: insets.top + 10,
            paddingBottom: Math.max(insets.bottom, 20) + 120 // Increased from 90 to move button higher
          }
        ]}
        pointerEvents="box-none"
      >
        <View pointerEvents="box-none">
          <View style={styles.topBar}>
            <AccessibleButton
              label={startLocation ? 'Start point is set. Tap to re-select.' : 'Tap to select start point, then long press on map.'}
              style={[styles.destinationInput, { backgroundColor: colors.surface, borderColor: colors.border }, selectionMode === 'end' && { borderColor: colors.primary, borderWidth: 2 }]}
              onPress={() => setSelectionMode('start')}
            >
              <Text style={[styles.destinationText, { color: colors.textDark }]} numberOfLines={1}>
                {startLocation ? 'Start Set' : 'Select Start (Long Press)'}
              </Text>
            </AccessibleButton>
            <AccessibleButton
              label="Clear locations"
              style={[styles.locationIcon, { backgroundColor: colors.surface }]}
              onPress={() => {
                TTSService.speak("Locations cleared.");
                clearLocations();
              }}
            >
              <MaterialIcons name="refresh" size={24} color={colors.primary} />
            </AccessibleButton>
          </View>

          <View style={styles.topBar}>
            <AccessibleButton
              label={endLocation ? 'Destination is set. Tap to re-select.' : 'Tap to select destination, then long press on map.'}
              style={[styles.destinationInput, { backgroundColor: colors.surface, borderColor: colors.border }, selectionMode === 'start' && { borderColor: colors.primary, borderWidth: 2 }]}
              onPress={() => setSelectionMode('end')}
            >
              <Text style={[styles.destinationText, { color: colors.textDark }]} numberOfLines={1}>
                {endLocation ? 'End Set' : 'Select End (Long Press)'}
              </Text>
            </AccessibleButton>
            {/* Spacer to maintain symmetry */}
            <View style={[styles.locationIcon, { opacity: 0 }]} pointerEvents="none" />
          </View>
        </View>

        {/* This spacer pushes the footer to the bottom using flexbox logic */}
        <View style={{ flex: 1 }} pointerEvents="none" />

        <AccessibleButton
          label="Start Navigation"
          style={[
            styles.bottomButton,
            { backgroundColor: colors.primary },
            (!startLocation || !endLocation) && { opacity: 0.5 }
          ]}
          onPress={handleStartNavigation}
          disabled={!startLocation || !endLocation}
        >
          <Text style={[styles.bottomButtonText, { color: colors.textLight }]}>Start Navigation</Text>
        </AccessibleButton>
      </View>
    </View>
  );
};

export default MapViewScreen;