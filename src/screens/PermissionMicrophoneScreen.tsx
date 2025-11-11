import React from 'react';
import { View, Text, TouchableOpacity } from 'react-native';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { RootStackParamList } from '../navigation/AppNavigator';
import MaterialIcons from 'react-native-vector-icons/MaterialIcons';
import styles from '../styles/permissionMicrophone';
import { globalStyles } from '../styles/globalStyles';

type Props = NativeStackScreenProps<RootStackParamList, 'PermissionMicrophone'>;

const PermissionMicrophoneScreen: React.FC<Props> = ({ navigation }) => {
  
  const handleAllow = () => {
    // All permissions asked, navigate to the main Home screen
    navigation.navigate('Home');
  };

  const handleDeny = () => {
    navigation.navigate('Home');
  };

  return (
    <View style={styles.wrapper}>
      <View style={styles.card}>
        <MaterialIcons name="mic" size={50} color={globalStyles.buttonPrimary.backgroundColor} style={styles.icon} />
        <Text style={styles.message}>Allow App to access your microphone?</Text>
        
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

export default PermissionMicrophoneScreen;