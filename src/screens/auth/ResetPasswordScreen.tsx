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
import { COLORS } from "../../styles/theme/theme";

type Props = NativeStackScreenProps<RootStackParamList, "ResetPassword">;

const ResetPasswordScreen: React.FC<Props> = ({ navigation }) => {
  const insets = useSafeAreaInsets();

  const [email, setEmail] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");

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

  return (
    <KeyboardAvoidingView
      style={{ flex: 1, backgroundColor: COLORS.background }}
      behavior={Platform.OS === "ios" ? "padding" : undefined}
    >
      <StatusBar barStyle="dark-content" backgroundColor={COLORS.background} />
      <ScrollView contentContainerStyle={{ flexGrow: 1, paddingBottom: insets.bottom + 20 }}>
        <View style={[styles.wrapper, { paddingTop: insets.top + 20 }]}>
          <View style={{ alignItems: "center", marginTop: 20, marginBottom: 10 }}>
            <Logo style={common.logo} />
            <Text style={{ fontSize: 32, fontWeight: "900", color: COLORS.textDark, letterSpacing: -0.5 }}>
              Reset Password
            </Text>
            <Text style={{ fontSize: 16, color: COLORS.textGray, marginTop: 4 }}>Secure your account</Text>
          </View>

          <View style={styles.card}>
            <TextInput
              placeholder="Email"
              placeholderTextColor="#9b9b9b"
              value={email}
              onChangeText={setEmail}
              keyboardType="email-address"
              autoCapitalize="none"
              style={styles.input}
            />
            <TextInput
              placeholder="New Password"
              placeholderTextColor="#9b9b9b"
              value={newPassword}
              onChangeText={setNewPassword}
              secureTextEntry
              style={styles.input}
            />
            <TextInput
              placeholder="Confirm Password"
              placeholderTextColor="#9b9b9b"
              value={confirmPassword}
              onChangeText={setConfirmPassword}
              secureTextEntry
              style={styles.input}
            />

            <TouchableOpacity
              style={styles.signInBtn}
              onPress={handleReset}
            >
              <Text style={common.primaryButtonText}>Reset Password →</Text>
            </TouchableOpacity>

            <View style={{ alignItems: "center", marginTop: 18 }}>
              <Text style={{ color: COLORS.textGray }}>
                Remembered your password?{" "}
                <Text
                  style={{ color: COLORS.primary, fontWeight: "800" }}
                  onPress={() => navigation.navigate("SignIn")}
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