import React from 'react';
import { View, Text, TouchableOpacity, ImageBackground, ScrollView, Platform, StyleSheet } from 'react-native';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { RootStackParamList } from '../navigation/AppNavigator';
import MaterialIcons from 'react-native-vector-icons/MaterialIcons';
import styles from '../styles/mapviewstyle';
import { COLORS } from '../styles/globalStyles';
import { navBarStyles } from '../styles/navbar'; // Assuming a shared nav bar style

type Props = NativeStackScreenProps<RootStackParamList, 'MapView'>;

// Reusable Nav Bar Styles (since I can't modify external files easily, defining it here)
// In a real app, this would be imported from globalStyles or a component style file
const navStyles = StyleSheet.create({
  navBar: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    flexDirection: 'row',
    justifyContent: 'space-around',
    alignItems: 'center',
    backgroundColor: COLORS.primary,
    height: 70,
    paddingBottom: Platform.OS === 'ios' ? 20 : 0,
    borderTopLeftRadius: 25,
    borderTopRightRadius: 25,
  },
  navCenterButton: {
    backgroundColor: COLORS.textLight,
    borderRadius: 40,
    width: 65,
    height: 65,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 30, 
    borderWidth: 5,
    borderColor: COLORS.primary,
  },
});


const MapViewScreen: React.FC<Props> = ({ navigation }) => {
  
  const handleStartNavigation = () => {
    navigation.navigate('Navigation');
  };
  
  const renderCategory = (name: string, icon: string, color: string) => (
    <View style={styles.categoryBadge}>
      <MaterialIcons name={icon} size={16} color={color} />
      <Text style={styles.categoryText}>{name}</Text>
    </View>
  );

  const renderNavBar = () => (
    <View style={navStyles.navBar}>
      <TouchableOpacity style={navBarStyles.navItem} onPress={() => navigation.navigate('Home')}>
        <MaterialIcons name="home" size={24} color={COLORS.textLight} />
      </TouchableOpacity>
      <TouchableOpacity style={navBarStyles.navItem}>
        <MaterialIcons name="schedule" size={24} color={COLORS.textLight} />
      </TouchableOpacity>
      <TouchableOpacity 
        style={navStyles.navCenterButton}
        onPress={() => {}} 
      >
        <MaterialIcons name="camera-alt" size={30} color={COLORS.primary} />
      </TouchableOpacity>
      <TouchableOpacity style={navBarStyles.navItem}>
        <MaterialIcons name="explore" size={24} color={COLORS.textLight} />
      </TouchableOpacity>
      <TouchableOpacity 
        style={navBarStyles.navItem} 
        onPress={() => navigation.navigate('Profile')}
      >
        <MaterialIcons name="person" size={24} color={COLORS.textLight} />
      </TouchableOpacity>
    </View>
  );

  return (
    <View style={styles.wrapper}>
      {/* Placeholder Image for Map Background */}
      <ImageBackground 
        source={{ uri: 'https://placehold.co/1000x1600/F0F0F0/888?text=Placeholder+Map+View' }} 
        style={styles.mapImage} 
      />

      <View style={styles.overlayContainer}>
        <View style={styles.topBar}>
          <TouchableOpacity style={styles.destinationInput}>
            <Text style={styles.destinationText}>Destination.</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.locationIcon}>
            <MaterialIcons name="near-me" size={24} color={COLORS.primary} />
          </TouchableOpacity>
        </View>

        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.categoriesContainer}>
          {renderCategory('Sports', 'sports-basketball', 'red')}
          {renderCategory('Music', 'music-note', 'blue')}
          {renderCategory('Food', 'restaurant', 'green')}
          {renderCategory('Events', 'event', 'orange')}
        </ScrollView>
      </View>
      
      <TouchableOpacity style={styles.bottomButton} onPress={handleStartNavigation}>
        <Text style={styles.bottomButtonText}>Start Navigation</Text>
      </TouchableOpacity>
      
      {renderNavBar()}
    </View>
  );
};

export default MapViewScreen;