import React, { useState } from "react";
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  Alert,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StatusBar,
} from "react-native";
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import styles from "../../styles/screens/auth/signInStyles";
import common from "../../styles/components/commonStyles";
import Logo from "../../assets/logo.svg";
import { NativeStackScreenProps } from "@react-navigation/native-stack";
import { RootStackParamList } from "../../navigation/AppNavigator";
import { resetPassword, findUserByEmail } from "../../database/userDatabase";
import MaterialIcons from 'react-native-vector-icons/MaterialIcons';
import { TYPOGRAPHY, SPACING } from "../../styles/theme/theme";
import { scale, iconSize } from "../../utils/responsive";
import { useTheme } from "../../context/ThemeContext";
import AccessibleButton from "../../components/AccessibleButton";
import AccessibleInput from "../../components/AccessibleInput";
import TTSService from "../../utils/TTSService";
import { useEffect } from "react";

type Props = NativeStackScreenProps<RootStackParamList, "ResetPassword">;

const ResetPasswordScreen: React.FC<Props> = ({ navigation }) => {
  const insets = useSafeAreaInsets();
  const { colors, isDark } = useTheme();

  const [email, setEmail] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [isNewPasswordVisible, setIsNewPasswordVisible] = useState(false);
  const [isConfirmPasswordVisible, setIsConfirmPasswordVisible] = useState(false);

  useEffect(() => {
    TTSService.speak("Reset Password Screen. Please provide your email and your new password to secure your account.");
  }, []);

  const handleReset = async () => {
    if (!email || !newPassword || !confirmPassword) {
      Alert.alert("Validation", "Please fill in all fields.");
      return;
    }

    if (newPassword !== confirmPassword) {
      Alert.alert("Validation", "Passwords do not match.");
      return;
    }

    try {
      const user = await findUserByEmail(email);
      if (!user) {
        Alert.alert("Error", "No account found with this email.");
        return;
      }

      await resetPassword(email, newPassword);
      Alert.alert("Success", "Password has been reset successfully.", [
        { text: "OK", onPress: () => navigation.navigate("SignIn") },
      ]);
    } catch (err: any) {
      console.error("Reset error:", err);
      Alert.alert("Error", err?.message || "Failed to reset password.");
    }
  };

  const passwordInputStyle = {
    flex: 1,
    paddingHorizontal: SPACING.md,
    color: colors.textDark,
  };

  const showHideButtonStyle = {
    paddingRight: SPACING.md,
    paddingVertical: scale(5),
  };

  return (
    <KeyboardAvoidingView
      style={{ flex: 1, backgroundColor: colors.background }}
      behavior={Platform.OS === "ios" ? "padding" : undefined}
    >
      <StatusBar barStyle={isDark ? "light-content" : "dark-content"} backgroundColor={colors.background} />
      <ScrollView contentContainerStyle={{ flexGrow: 1, paddingBottom: insets.bottom + 20 }}>
        <View style={[styles.wrapper, { paddingTop: insets.top + 20 }]}>
          <View style={{ alignItems: "center", marginTop: 20, marginBottom: 10 }}>
            <Logo style={common.logo} />
            <Text style={{ fontSize: 32, fontWeight: "900", color: colors.textDark, letterSpacing: -0.5 }}>
              Reset Password
            </Text>
            <Text style={{ fontSize: 16, color: colors.textGray, marginTop: 4 }}>Secure your account</Text>
          </View>

          <View style={[styles.card, { backgroundColor: colors.surface }]}>
            <AccessibleInput
              label="Email Field. Enter your registered email address."
              placeholder="Email"
              placeholderTextColor="#9b9b9b"
              value={email}
              onChangeText={setEmail}
              keyboardType="email-address"
              autoCapitalize="none"
              style={[styles.input, { color: colors.textDark, borderBottomColor: colors.border }]}
            />

            <View style={styles.passwordContainer}>
              <AccessibleInput
                label="New Password Field. Enter your new password."
                placeholder="New Password"
                placeholderTextColor="#9b9b9b"
                value={newPassword}
                onChangeText={setNewPassword}
                secureTextEntry={!isNewPasswordVisible}
                style={passwordInputStyle}
              />
              <AccessibleButton
                label={isNewPasswordVisible ? "Hide Password" : "Show Password"}
                onPress={() => setIsNewPasswordVisible(!isNewPasswordVisible)}
                style={showHideButtonStyle}
              >
                <MaterialIcons
                  name={isNewPasswordVisible ? "visibility-off" : "visibility"}
                  size={iconSize(24)}
                  color={colors.primary}
                />
              </AccessibleButton>
            </View>

            <View style={styles.passwordContainer}>
              <AccessibleInput
                label="Confirm Password Field. Re-enter your new password to confirm."
                placeholder="Confirm Password"
                placeholderTextColor="#9b9b9b"
                value={confirmPassword}
                onChangeText={setConfirmPassword}
                secureTextEntry={!isConfirmPasswordVisible}
                style={passwordInputStyle}
              />
              <AccessibleButton
                label={isConfirmPasswordVisible ? "Hide Password" : "Show Password"}
                onPress={() => setIsConfirmPasswordVisible(!isConfirmPasswordVisible)}
                style={showHideButtonStyle}
              >
                <MaterialIcons
                  name={isConfirmPasswordVisible ? "visibility-off" : "visibility"}
                  size={iconSize(24)}
                  color={colors.primary}
                />
              </AccessibleButton>
            </View>

            <AccessibleButton
              label="Reset Password"
              style={[styles.signInBtn, { backgroundColor: colors.primary }]}
              onPress={handleReset}
            >
              <Text style={[common.primaryButtonText, { color: colors.textLight }]}>Reset Password →</Text>
            </AccessibleButton>

            <View style={{ alignItems: "center", marginTop: 18 }}>
              <Text style={{ color: colors.textGray }}>
                Remembered your password?{" "}
                <Text
                  style={{ color: colors.primary, fontWeight: "800" }}
                  onPress={() => {
                    TTSService.speak("Go to Sign In");
                    navigation.navigate("SignIn");
                  }}
                >
                  Sign In
                </Text>
              </Text>
            </View>
          </View>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
};

export default ResetPasswordScreen;