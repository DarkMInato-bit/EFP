import React from 'react';
import { View, Text, TouchableOpacity, Platform, StyleSheet } from 'react-native';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { RootStackParamList } from '../navigation/AppNavigator';
import MaterialIcons from 'react-native-vector-icons/MaterialIcons';
import styles from '../styles/navigationStyles';
import { COLORS } from '../styles/globalStyles';
import { navBarStyles } from '../styles/navbar';

type Props = NativeStackScreenProps<RootStackParamList, 'Navigation'>;

const NavigationScreen: React.FC<Props> = ({ navigation }) => {
  
  const renderNavBar = () => (
    <View style={navBarStyles.navBar}>
      <TouchableOpacity style={navBarStyles.navItem} onPress={() => navigation.navigate('Home')}>
        <MaterialIcons name="home" size={24} color={COLORS.textLight} />
      </TouchableOpacity>
      <TouchableOpacity style={navBarStyles.navItem}>
        <MaterialIcons name="schedule" size={24} color={COLORS.textLight} />
      </TouchableOpacity>
      <TouchableOpacity 
        style={navBarStyles.navCenterButton}
        onPress={() => {}} 
      >
        {/* Active screen, camera button is centered in the navbar */}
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
    <View 
      style={styles.wrapper} // This style is set to a black background to simulate the live feed area
    >
      {/* 💡 CAMERA STREAMING PLACEMENT 
        In a real app, this is where you would place your camera module (e.g., <Camera /> or <ExpoCamera />).
        It should be styled to fill the container: style={{ flex: 1, ... }}
      */}
      
      <View style={styles.overlay}>
        <View style={styles.header}>
          <Text style={styles.title}>Navigation Started</Text>
          <TouchableOpacity style={styles.speakerIcon}>
            <MaterialIcons name="volume-up" size={30} color={COLORS.textLight} />
          </TouchableOpacity>
        </View>

        <View style={styles.footer}>
          <Text style={styles.instructionText}>Keep your camera straight</Text>
        </View>
      </View>
      
      {renderNavBar()}
    </View>
  );
};

export default NavigationScreen;