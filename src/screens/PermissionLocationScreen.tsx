import React from 'react';
import { View, Text, TouchableOpacity } from 'react-native';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { RootStackParamList } from '../navigation/AppNavigator';
import MaterialIcons from 'react-native-vector-icons/MaterialIcons';
import styles from '../styles/permissionLocation';
import { globalStyles } from '../styles/globalStyles';

type Props = NativeStackScreenProps<RootStackParamList, 'PermissionLocation'>;

const PermissionLocationScreen: React.FC<Props> = ({ navigation }) => {
  
  const handleAllow = () => {
    // Mock permission handling, navigate to the next permission screen
    navigation.navigate('PermissionCamera');
  };

  const handleDeny = () => {
    // If denied, maybe navigate to an explanation screen or close the app
    navigation.navigate('Home'); // For this flow, let's skip to Home
  };

  return (
    <View style={styles.wrapper}>
      <View style={styles.card}>
        <MaterialIcons name="location-pin" size={50} color={globalStyles.buttonPrimary.backgroundColor} style={styles.icon} />
        <Text style={styles.message}>App wants to access location?</Text>
        
        <TouchableOpacity style={globalStyles.buttonPrimary} onPress={handleAllow}>
          <Text style={globalStyles.buttonText}>Allow</Text>
        </TouchableOpacity>
        
        <View style={styles.buttonSpacer} />

        <TouchableOpacity style={styles.buttonSecondary} onPress={handleDeny}>
          <Text style={globalStyles.buttonText}>Don't Allow</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
};

export default PermissionLocationScreen;