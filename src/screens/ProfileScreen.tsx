import React, { useState } from 'react';
import { View, Text, TouchableOpacity, Image, TextInput, Platform, StyleSheet } from 'react-native';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { RootStackParamList } from '../navigation/AppNavigator';
import MaterialIcons from 'react-native-vector-icons/MaterialIcons';
import styles from '../styles/editProfilestyle';
import { COLORS } from '../styles/globalStyles';
// 💡 CORRECT IMPORT: Importing the centralized styles
import { navBarStyles } from '../styles/navbar';

type Props = NativeStackScreenProps<RootStackParamList, 'Profile'>;

// ❌ REMOVED: Deleted the problematic inline navStyles definition here

const ProfileScreen: React.FC<Props> = ({ navigation }) => {
  const [name, setName] = useState('Ashfak Sayem');
  const [email, setEmail] = useState('abc@email.com');
  const [password, setPassword] = useState('*********');

  const handleConfirm = () => {
    // Logic to save profile changes
    // ⚠️ NOTE: Use a custom modal instead of alert() in React Native apps
    alert('Profile updated!'); 
  };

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
        onPress={() => navigation.navigate('Navigation')}
      >
        <MaterialIcons name="camera-alt" size={30} color={COLORS.primary} />
      </TouchableOpacity>
      <TouchableOpacity style={navBarStyles.navItem}>
        <MaterialIcons name="explore" size={24} color={COLORS.textLight} />
      </TouchableOpacity>
      <TouchableOpacity 
        style={navBarStyles.navItem} 
        onPress={() => {}} // Active screen
      >
        <MaterialIcons name="person" size={24} color={COLORS.textLight} />
      </TouchableOpacity>
    </View>
  );

  return (
    <View style={styles.wrapper}>
      <View style={styles.header}>
        <Text style={styles.title}>Profile</Text>
        <Image 
          source={{ uri: 'https://placehold.co/100x100/A0A0A0/FFF?text=Avatar' }} 
          style={styles.profileImage}
        />
        <Text style={styles.name}>{name}</Text>
        
        <TouchableOpacity style={styles.editButton}>
          <MaterialIcons name="edit" size={18} color={COLORS.primary} />
          <Text style={styles.editButtonText}>Edit Profile</Text>
        </TouchableOpacity>
      </View>

      <View style={styles.formCard}>
        <View style={styles.inputGroup}>
          <MaterialIcons name="person" size={20} color="#777" style={styles.inputIcon} />
          <TextInput
            style={styles.textInput}
            value={name}
            onChangeText={setName}
            placeholder="Edit name"
          />
        </View>

        <View style={styles.inputGroup}>
          <MaterialIcons name="email" size={20} color="#777" style={styles.inputIcon} />
          <TextInput
            style={styles.textInput}
            value={email}
            onChangeText={setEmail}
            keyboardType="email-address"
            placeholder="abc@email.com"
          />
        </View>

        <View style={styles.inputGroup}>
          <MaterialIcons name="lock" size={20} color="#777" style={styles.inputIcon} />
          <TextInput
            style={styles.textInput}
            value={password}
            onChangeText={setPassword}
            secureTextEntry
            placeholder="Edit password"
          />
        </View>

        <TouchableOpacity style={styles.confirmButton} onPress={handleConfirm}>
          <Text style={styles.confirmButtonText}>Confirm</Text>
        </TouchableOpacity>
      </View>
      
      {renderNavBar()}
    </View>
  );
};

export default ProfileScreen;

function alert(arg0: string) {
    throw new Error('Function not implemented.');
}
