import React, { useState, useEffect } from 'react';
import { View, Text, TouchableOpacity, Image, TextInput, Alert, ScrollView } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { RootStackParamList } from '../../navigation/AppNavigator';
import MaterialIcons from 'react-native-vector-icons/MaterialIcons';
import styles from '../../styles/screens/auth/editProfilestyle';
import { useTheme } from '../../context/ThemeContext';
import { findUserByEmail, getSessionEmail, updateUser } from '../../database/userDatabase';
import AccessibleButton from '../../components/AccessibleButton';
import AccessibleInput from '../../components/AccessibleInput';
import TTSService from '../../utils/TTSService';
import { scale, iconSize } from '../../utils/responsive';
import { SPACING } from '../../styles/theme/theme';

type Props = NativeStackScreenProps<RootStackParamList, 'EditProfile'>;

const EditProfileScreen: React.FC<Props> = ({ navigation }) => {
    const insets = useSafeAreaInsets();
    const { colors, isDark } = useTheme();
    const [name, setName] = useState('');
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [isPasswordVisible, setIsPasswordVisible] = useState(false);

    useEffect(() => {
        loadUserData();
        TTSService.speak("Edit Profile Screen. You can update your full name and password here.");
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
        <ScrollView style={[styles.wrapper, { backgroundColor: colors.background }]} contentContainerStyle={{ paddingTop: insets.top + 20, paddingBottom: 40 }}>
            <View style={styles.header}>
                <View style={{ flexDirection: 'row', width: '100%', alignItems: 'center', marginBottom: 20 }}>
                    <AccessibleButton label="Go back" onPress={() => navigation.goBack()}>
                        <MaterialIcons name="arrow-back" size={28} color={colors.textDark} />
                    </AccessibleButton>
                    <Text style={[styles.title, { marginBottom: 0, marginLeft: 20, color: colors.textDark }]}>Edit Profile</Text>
                </View>
            </View>

            <View style={[styles.formCard, { backgroundColor: colors.surface }]}>
                <Text style={{ fontSize: 14, color: colors.textGray, marginBottom: 8, marginLeft: 4, fontWeight: '600' }}>Full Name</Text>
                <View style={[styles.inputGroup, { backgroundColor: colors.secondarySurface, borderColor: colors.border }]}>
                    <MaterialIcons name="person" size={20} color={colors.primary} style={styles.inputIcon} />
                    <AccessibleInput
                        label="Full Name Field. Update your name."
                        style={[styles.textInput, { color: colors.textDark }]}
                        value={name}
                        onChangeText={setName}
                        placeholder="Enter your name"
                        placeholderTextColor="#9b9b9b"
                    />
                </View>

                <Text style={{ fontSize: 14, color: colors.textGray, marginBottom: 8, marginLeft: 4, fontWeight: '600', marginTop: 10 }}>Email Address</Text>
                <View style={[styles.inputGroup, { backgroundColor: colors.secondarySurface, borderColor: colors.border, opacity: 0.7 }]}>
                    <MaterialIcons name="email" size={20} color={colors.primary} style={styles.inputIcon} />
                    <AccessibleInput
                        label="Email Address Field. This field is read only."
                        style={[styles.textInput, { color: colors.textGray }]}
                        value={email}
                        editable={false}
                        placeholder="abc@email.com"
                        placeholderTextColor="#9b9b9b"
                    />
                </View>

                <Text style={{ fontSize: 14, color: colors.textGray, marginBottom: 8, marginLeft: 4, fontWeight: '600', marginTop: 10 }}>Password</Text>
                <View style={[styles.inputGroup, { backgroundColor: colors.secondarySurface, borderColor: colors.border, paddingRight: 0 }]}>
                    <MaterialIcons name="lock" size={20} color={colors.primary} style={styles.inputIcon} />
                    <AccessibleInput
                        label="Password Field. Update your password."
                        style={[styles.textInput, { color: colors.textDark }]}
                        value={password}
                        onChangeText={setPassword}
                        secureTextEntry={!isPasswordVisible}
                        placeholder="Enter password"
                        placeholderTextColor="#9b9b9b"
                    />
                    <AccessibleButton
                        label={isPasswordVisible ? "Hide Password" : "Show Password"}
                        onPress={() => setIsPasswordVisible(!isPasswordVisible)}
                        style={{ paddingRight: SPACING.md, paddingVertical: scale(5) }}
                    >
                        <MaterialIcons
                            name={isPasswordVisible ? "visibility-off" : "visibility"}
                            size={iconSize(22)}
                            color={colors.primary}
                        />
                    </AccessibleButton>
                </View>

                <AccessibleButton
                    label="Save Changes"
                    style={[styles.confirmButton, { backgroundColor: colors.primary }]}
                    onPress={handleConfirm}
                >
                    <Text style={[styles.confirmButtonText, { color: colors.textLight }]}>Save Changes</Text>
                </AccessibleButton>
            </View>
        </ScrollView>
    );
};

export default EditProfileScreen;
