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
  Image,
} from "react-native";
import signInStyles from "../styles/signInStyles";
import common from "../styles/commonStyles";
import { NativeStackScreenProps } from "@react-navigation/native-stack";
import { RootStackParamList } from "../navigation/AppNavigator";
import { resetPassword, findUserByEmail } from "../database/userDatabase";

type Props = NativeStackScreenProps<RootStackParamList, "ResetPassword">;

const ResetPasswordScreen: React.FC<Props> = ({ navigation }) => {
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
      style={{ flex: 1, backgroundColor: "#fff" }}
      behavior={Platform.OS === "ios" ? "padding" : undefined}
    >
      <ScrollView contentContainerStyle={{ flexGrow: 1 }}>
        <View style={signInStyles.wrapper}>
          <View style={{ alignItems: "center", marginTop: 40 }}>
            <Image
              source={require("../assets/logo.png")}
              style={common.logo}
            />
            <Text style={common.titleLarge}>Reset Password</Text>
          </View>

          <View style={{ marginTop: 24 }}>
            <TextInput
              placeholder="Email"
              placeholderTextColor="#9b9b9b"
              value={email}
              onChangeText={setEmail}
              keyboardType="email-address"
              autoCapitalize="none"
              style={signInStyles.input}
            />
            <TextInput
              placeholder="New Password"
              placeholderTextColor="#9b9b9b"
              value={newPassword}
              onChangeText={setNewPassword}
              secureTextEntry
              style={signInStyles.input}
            />
            <TextInput
              placeholder="Confirm Password"
              placeholderTextColor="#9b9b9b"
              value={confirmPassword}
              onChangeText={setConfirmPassword}
              secureTextEntry
              style={signInStyles.input}
            />

            <TouchableOpacity
              style={[common.primaryButton, signInStyles.signInBtn]}
              onPress={handleReset}
            >
              <Text style={common.primaryButtonText}>Reset Password →</Text>
            </TouchableOpacity>

            <View style={{ alignItems: "center", marginTop: 18 }}>
              <Text style={{ color: "#333" }}>
                Remembered your password?{" "}
                <Text
                  style={common.textButton}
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
