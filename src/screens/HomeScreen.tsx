import React from 'react';
import { View, Text, TouchableOpacity, Platform } from 'react-native';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { RootStackParamList } from '../navigation/AppNavigator';
import MaterialIcons from 'react-native-vector-icons/MaterialIcons';
import styles from '../styles/homeStyle';
import { COLORS } from '../styles/globalStyles';

type Props = NativeStackScreenProps<RootStackParamList, 'Home'>;

const HomeScreen: React.FC<Props> = ({ navigation }) => {
  
  const handleStartNavigation = () => {
    navigation.navigate('MapView');
  };

  const handleInsertLocation = () => {
    // This could navigate to a dedicated search/input screen, 
    // but for this flow, we'll navigate to the Map View where input happens.
    navigation.navigate('MapView'); 
  };
  
  // (Note: The NavBar logic is repeated on screens that need it for demonstration)
  const renderNavBar = () => (
    <View style={styles.navBar}>
      <TouchableOpacity style={styles.navItem}>
        <MaterialIcons name="home" size={24} color={COLORS.textLight} />
      </TouchableOpacity>
      <TouchableOpacity style={styles.navItem}>
        <MaterialIcons name="schedule" size={24} color={COLORS.textLight} />
      </TouchableOpacity>
      <TouchableOpacity 
        style={styles.navCenterButton}
        onPress={handleStartNavigation} // Camera button starts navigation flow
      >
        <MaterialIcons name="camera-alt" size={30} color={COLORS.primary} />
      </TouchableOpacity>
      <TouchableOpacity style={styles.navItem}>
        <MaterialIcons name="explore" size={24} color={COLORS.textLight} />
      </TouchableOpacity>
      <TouchableOpacity 
        style={styles.navItem} 
        onPress={() => navigation.navigate('Profile')}
      >
        <MaterialIcons name="person" size={24} color={COLORS.textLight} />
      </TouchableOpacity>
    </View>
  );

  return (
    <View style={styles.wrapper}>
      <Text style={styles.title}>Select an option</Text>
      
      <View style={styles.optionsCard}>
        <TouchableOpacity style={styles.buttonLarge} onPress={handleStartNavigation}>
          <Text style={styles.buttonTextLarge}>Start Navigation</Text>
        </TouchableOpacity>
        
        <TouchableOpacity style={styles.buttonLarge} onPress={handleInsertLocation}>
          <Text style={styles.buttonTextLarge}>Insert Location</Text>
        </TouchableOpacity>
      </View>

      {renderNavBar()}
    </View>
  );
};

export default HomeScreen;