import React, { useState, useEffect } from 'react';
import { View, Text, TouchableOpacity, Image, TextInput, Alert, ScrollView } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { RootStackParamList } from '../../navigation/AppNavigator';
import MaterialIcons from 'react-native-vector-icons/MaterialIcons';
import styles from '../../styles/screens/auth/editProfilestyle';
import { COLORS } from '../../styles/theme/theme';
import { findUserByEmail, getSessionEmail, updateUser } from '../../database/userDatabase';

type Props = NativeStackScreenProps<RootStackParamList, 'EditProfile'>;

const EditProfileScreen: React.FC<Props> = ({ navigation }) => {
    const insets = useSafeAreaInsets();
    const [name, setName] = useState('');
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');

    useEffect(() => {
        loadUserData();
    }, []);

    const loadUserData = async () => {
        try {
            const currentEmail = await getSessionEmail();
            if (currentEmail) {
                const userData = await findUserByEmail(currentEmail);
                if (userData) {
                    setName(userData.fullname);
                    setEmail(userData.email);
                    setPassword(userData.password);
                }
            }
        } catch (e) {
            console.error('Failed to load user data:', e);
        }
    };

    const handleConfirm = async () => {
        if (!name || !password) {
            Alert.alert('Validation', 'Name and password cannot be empty.');
            return;
        }

        try {
            await updateUser(email, { fullname: name, password: password });
            Alert.alert('Success', 'Profile updated!', [
                { text: 'OK', onPress: () => navigation.goBack() }
            ]);
        } catch (e) {
            console.error('Failed to update user:', e);
            Alert.alert('Error', 'Failed to update profile.');
        }
    };

    return (
        <ScrollView style={styles.wrapper} contentContainerStyle={{ paddingTop: insets.top + 20, paddingBottom: 40 }}>
            <View style={styles.header}>
                <View style={{ flexDirection: 'row', width: '100%', alignItems: 'center', marginBottom: 20 }}>
                    <TouchableOpacity onPress={() => navigation.goBack()}>
                        <MaterialIcons name="arrow-back" size={28} color={COLORS.textDark} />
                    </TouchableOpacity>
                    <Text style={[styles.title, { marginBottom: 0, marginLeft: 20 }]}>Edit Profile</Text>
                </View>
            </View>

            <View style={styles.formCard}>
                <Text style={{ fontSize: 14, color: COLORS.textGray, marginBottom: 8, marginLeft: 4, fontWeight: '600' }}>Full Name</Text>
                <View style={styles.inputGroup}>
                    <MaterialIcons name="person" size={20} color={COLORS.primary} style={styles.inputIcon} />
                    <TextInput
                        style={styles.textInput}
                        value={name}
                        onChangeText={setName}
                        placeholder="Enter your name"
                        placeholderTextColor="#9b9b9b"
                    />
                </View>

                <Text style={{ fontSize: 14, color: COLORS.textGray, marginBottom: 8, marginLeft: 4, fontWeight: '600', marginTop: 10 }}>Email Address</Text>
                <View style={styles.inputGroup}>
                    <MaterialIcons name="email" size={20} color={COLORS.primary} style={styles.inputIcon} />
                    <TextInput
                        style={[styles.textInput, { color: '#999' }]}
                        value={email}
                        editable={false}
                        placeholder="abc@email.com"
                        placeholderTextColor="#9b9b9b"
                    />
                </View>

                <Text style={{ fontSize: 14, color: COLORS.textGray, marginBottom: 8, marginLeft: 4, fontWeight: '600', marginTop: 10 }}>Password</Text>
                <View style={styles.inputGroup}>
                    <MaterialIcons name="lock" size={20} color={COLORS.primary} style={styles.inputIcon} />
                    <TextInput
                        style={styles.textInput}
                        value={password}
                        onChangeText={setPassword}
                        secureTextEntry
                        placeholder="Enter password"
                        placeholderTextColor="#9b9b9b"
                    />
                </View>

                <TouchableOpacity style={styles.confirmButton} onPress={handleConfirm}>
                    <Text style={styles.confirmButtonText}>Save Changes</Text>
                </TouchableOpacity>
            </View>
        </ScrollView>
    );
};

export default EditProfileScreen;
