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
import { TYPOGRAPHY, SPACING, COMPONENT_SIZES } from "../../styles/theme/theme";
import { scale, iconSize } from "../../utils/responsive";
import { useTheme } from "../../context/ThemeContext";
import AccessibleButton from "../../components/AccessibleButton";
import AccessibleInput from "../../components/AccessibleInput";
import TTSService from "../../utils/TTSService";

type Props = NativeStackScreenProps<RootStackParamList, "SignIn">;

const SignInScreen: React.FC<Props> = ({ navigation }) => {
  const insets = useSafeAreaInsets();
  const { colors, isDark } = useTheme();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [isPasswordVisible, setIsPasswordVisible] = useState(false);

  useEffect(() => {
    TTSService.speak("Sign In Screen. Please enter your email and password to continue.");
  }, []);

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
    paddingHorizontal: SPACING.md,
    color: colors.textDark,
  };

  const showHideButtonStyle = {
    paddingRight: SPACING.md,
    paddingVertical: scale(5),
  };

  return (
    <KeyboardAvoidingView
      style={[styles.wrapper, { backgroundColor: colors.background, paddingTop: insets.top + scale(20), paddingBottom: insets.bottom + scale(20) }]}
      behavior={Platform.OS === "ios" ? "padding" : undefined}
    >
      <StatusBar barStyle={isDark ? "light-content" : "dark-content"} backgroundColor={colors.background} />
      <View style={{ alignItems: "center", marginTop: 20, marginBottom: 10 }}>
        <Logo style={common.logo} />
        <Text style={{ fontSize: TYPOGRAPHY.h1, fontWeight: "900", color: colors.textDark, letterSpacing: -0.5 }}>
          See Beyond Sight
        </Text>
        <Text style={{ fontSize: TYPOGRAPHY.h6, color: colors.textGray, marginTop: scale(4) }}>Sign in to continue</Text>
      </View>

      <View style={[styles.card, { backgroundColor: colors.surface }]}>

        <AccessibleInput
          label="Email Field. Enter your registered email address."
          placeholder="Enter Your Email"
          placeholderTextColor="#9b9b9b"
          value={email}
          onChangeText={setEmail}
          keyboardType="email-address"
          autoCapitalize="none"
          style={styles.input}
        />

        <View style={styles.passwordContainer}>
          <AccessibleInput
            label="Password Field. Enter your password."
            placeholder="Your password"
            placeholderTextColor="#9b9b9b"
            value={password}
            onChangeText={setPassword}
            secureTextEntry={!isPasswordVisible}
            style={passwordInputStyle}
          />
          <AccessibleButton
            label={isPasswordVisible ? "Hide Password" : "Show Password"}
            onPress={() => setIsPasswordVisible(!isPasswordVisible)}
            style={showHideButtonStyle}
          >
            <MaterialIcons
              name={isPasswordVisible ? "visibility-off" : "visibility"}
              size={iconSize(24)}
              color={colors.primary}
            />
          </AccessibleButton>
        </View>

        <AccessibleButton
          label="Forgot Password?"
          onPress={() => navigation.navigate("ResetPassword")}
        >
          <Text
            style={{
              color: colors.primary,
              fontWeight: "700",
              marginBottom: 20,
              textAlign: "right",
            }}
          >
            Forgot Password?
          </Text>
        </AccessibleButton>

        <AccessibleButton
          label="Sign In"
          style={[styles.signInBtn, { backgroundColor: colors.primary }]}
          onPress={handleSignIn}
        >
          <Text style={[common.primaryButtonText, { color: colors.textLight }]}>Sign In →</Text>
        </AccessibleButton>

        <View style={{ marginTop: 22, alignItems: "center" }}>
          <Text style={{ color: colors.textGray }}>
            Don&apos;t have an account?{" "}
            <Text
              style={{ color: colors.primary, fontWeight: "800" }}
              onPress={() => {
                TTSService.speak("Go to Sign Up");
                navigation.navigate("SignUp" as any);
              }}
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