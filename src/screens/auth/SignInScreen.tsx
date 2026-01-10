import React, { useEffect, useState } from "react";
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  Alert,
  KeyboardAvoidingView,
  Platform,
  StatusBar,
} from "react-native";
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import styles from "../../styles/screens/auth/signInStyles";
import common from "../../styles/components/commonStyles";
import Logo from "../../assets/logo.svg";
import { NativeStackScreenProps } from "@react-navigation/native-stack";
import { RootStackParamList } from "../../navigation/AppNavigator";
import { validateUser, setSession } from "../../database/userDatabase";
import MaterialIcons from 'react-native-vector-icons/MaterialIcons';
import { COLORS, TYPOGRAPHY, SPACING, COMPONENT_SIZES } from "../../styles/theme/theme";
import { scale, iconSize } from "../../utils/responsive";

type Props = NativeStackScreenProps<RootStackParamList, "SignIn">;

const SignInScreen: React.FC<Props> = ({ navigation }) => {
  const insets = useSafeAreaInsets();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [isPasswordVisible, setIsPasswordVisible] = useState(false);

  const handleSignIn = async () => {
    if (!email || !password) {
      Alert.alert("Validation", "Please fill in your email and password.");
      return;
    }

    try {
      const user = await validateUser(email, password);
      if (!user) {
        Alert.alert("Sign in failed", "Invalid email or password.");
        return;
      }

      // Set the session for persistent login
      await setSession(user.email);

      Alert.alert("Welcome", `Hello ${user.fullname}`, [
        { text: "OK", onPress: () => navigation.navigate("Main", { screen: 'HomeTab' }) },
      ]);
    } catch (err) {
      console.warn(err);
      Alert.alert("Error", "Sign in failed.");
    }
  };

  const passwordInputStyle = {
    flex: 1,
    height: COMPONENT_SIZES.inputHeight,
    paddingHorizontal: 0,
    marginBottom: 0,
    marginLeft: SPACING.sm,
    color: COLORS.textDark,
  };

  const showHideButtonStyle = {
    paddingLeft: SPACING.sm,
    paddingVertical: scale(5),
  };

  return (
    <KeyboardAvoidingView
      style={[styles.wrapper, { paddingTop: insets.top + scale(20), paddingBottom: insets.bottom + scale(20) }]}
      behavior={Platform.OS === "ios" ? "padding" : undefined}
    >
      <StatusBar barStyle="dark-content" backgroundColor={COLORS.background} />
      <View style={{ alignItems: "center", marginTop: 20, marginBottom: 10 }}>
        <Logo style={common.logo} />
        <Text style={{ fontSize: TYPOGRAPHY.h1, fontWeight: "900", color: COLORS.textDark, letterSpacing: -0.5 }}>
          See Beyond Sight
        </Text>
        <Text style={{ fontSize: TYPOGRAPHY.h6, color: COLORS.textGray, marginTop: scale(4) }}>Sign in to continue</Text>
      </View>

      <View style={styles.card}>
        <View style={{ marginBottom: 10 }}>
          <Text style={{ fontSize: TYPOGRAPHY.h4, fontWeight: "800", color: COLORS.textDark }}>Sign In</Text>
        </View>

        <TextInput
          placeholder="abc@email.com"
          placeholderTextColor="#9b9b9b"
          value={email}
          onChangeText={setEmail}
          keyboardType="email-address"
          autoCapitalize="none"
          style={styles.input}
        />

        <View style={styles.passwordContainer}>
          <TextInput
            placeholder="Your password"
            placeholderTextColor="#9b9b9b"
            value={password}
            onChangeText={setPassword}
            secureTextEntry={!isPasswordVisible}
            style={passwordInputStyle}
          />
          <TouchableOpacity
            onPress={() => setIsPasswordVisible(!isPasswordVisible)}
            style={showHideButtonStyle}
          >
            <MaterialIcons
              name={isPasswordVisible ? "visibility-off" : "visibility"}
              size={iconSize(24)}
              color={COLORS.primary}
            />
          </TouchableOpacity>
        </View>

        <TouchableOpacity onPress={() => navigation.navigate("ResetPassword")}>
          <Text
            style={{
              color: COLORS.primary,
              fontWeight: "700",
              marginBottom: 20,
              textAlign: "right",
            }}
          >
            Forgot Password?
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.signInBtn}
          onPress={handleSignIn}
        >
          <Text style={common.primaryButtonText}>Sign In →</Text>
        </TouchableOpacity>

        <View style={{ marginTop: 22, alignItems: "center" }}>
          <Text style={{ color: COLORS.textGray }}>
            Don&apos;t have an account?{" "}
            <Text
              style={{ color: COLORS.primary, fontWeight: "800" }}
              onPress={() => navigation.navigate("SignUp" as any)}
            >
              Sign up
            </Text>
          </Text>
        </View>
      </View>
    </KeyboardAvoidingView>
  );
};

export default SignInScreen;