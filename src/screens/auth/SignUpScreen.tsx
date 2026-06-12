import React, { useEffect, useState } from "react";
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
import Logo from "../../assets/logo.svg";
import styles from "../../styles/screens/auth/signUpStyles";
import common from "../../styles/components/commonStyles";
import { NativeStackScreenProps } from "@react-navigation/native-stack";
import { RootStackParamList } from "../../navigation/AppNavigator";
import { createUser } from "../../database/userDatabase";
import MaterialIcons from 'react-native-vector-icons/MaterialIcons';
import { useTheme } from "../../context/ThemeContext";
import { SPACING, COMPONENT_SIZES } from "../../styles/theme/theme";
import AccessibleButton from "../../components/AccessibleButton";
import AccessibleInput from "../../components/AccessibleInput";
import TTSService from "../../utils/TTSService";

type Props = NativeStackScreenProps<RootStackParamList, "SignUp">;

const SignUpScreen: React.FC<Props> = ({ navigation, route }) => {
  const insets = useSafeAreaInsets();
  const { colors, isDark } = useTheme();

  const passwordInputStyle = {
    flex: 1,
    paddingHorizontal: SPACING.md,
    color: colors.textDark,
  };

  const [fullname, setFullname] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [userType, setUserType] = useState<string | null>(null);
  const [isPasswordVisible, setIsPasswordVisible] = useState(false);

  useEffect(() => {
    TTSService.speak("Sign Up Screen. Create your account to join See Beyond Sight.");
  }, []);


  useEffect(() => {
    if (route.params) {
      const { userType, fullname, email, password } = route.params as any;
      if (userType) setUserType(userType);
      if (fullname) setFullname(fullname);
      if (email) setEmail(email);
      if (password) setPassword(password);
    }
  }, [route.params?.userType]);

  const handleSignUp = async () => {
    if (!fullname || !password) {
      Alert.alert("Validation", "Please fill required fields (full name and password).");
      return;
    }
    if (!userType) {
      Alert.alert("Validation", "Please select a user type before proceeding.");
      return;
    }
    try {
      await createUser({ fullname, email: email || null, password, userType });
      Alert.alert("Success", "Your account has been created.", [
        { text: "OK", onPress: () => navigation.navigate("SignIn") },
      ]);
    } catch (err: any) {
      console.warn(err);
      const friendlyMsg = err?.message || "Could not create account. Email may already be used.";
      TTSService.speak(friendlyMsg, 'critical');
      Alert.alert("Error", friendlyMsg);
    }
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
              Create Account
            </Text>
            <Text style={{ fontSize: 18, color: colors.textGray, marginTop: 4 }}>Join See Beyond Sight</Text>
          </View>

          <View style={[styles.card, { backgroundColor: colors.surface }]}>
            <AccessibleInput
              label="Full Name Field. Enter your full name."
              placeholder="Full name"
              placeholderTextColor="#9b9b9b"
              value={fullname}
              onChangeText={setFullname}
              style={[styles.input, { color: colors.textDark, borderBottomColor: colors.border }]}
            />

            <AccessibleInput
              label="Email Field. Enter your email address if you want to use it for recovery."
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
                label="Password Field. Create a strong password."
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
                style={styles.showHideButton}
              >
                <MaterialIcons
                  name={isPasswordVisible ? "visibility-off" : "visibility"}
                  size={24}
                  color={colors.primary}
                />
              </AccessibleButton>
            </View>

            <AccessibleButton
              label={userType ? `Selected profile: ${userType}` : "Selected profile: None. Tap to select profile type."}
              onPress={() =>
                navigation.navigate("UserSelection", {
                  from: "SignUp",
                  fullname,
                  email,
                  password,
                  userType: userType ?? undefined,
                })
              }
              style={[styles.profileSelector, { borderBottomColor: colors.border }]}
            >
              <Text style={{ color: colors.textDark, fontSize: 15 }}>
                Selected profile:{" "}
                <Text style={{ fontWeight: "800", color: colors.primary }}>
                  {userType || "None (tap to select)"}
                </Text>
              </Text>
            </AccessibleButton>


            <AccessibleButton
              label="Sign Up"
              style={[styles.bigSignUpBtn, { backgroundColor: colors.primary }]}
              onPress={handleSignUp}
            >
              <Text style={[common.primaryButtonText, { color: colors.textLight }]}>Sign Up →</Text>
            </AccessibleButton>

            <View style={{ alignItems: "center", marginTop: 15 }}>
              <Text style={[styles.footerText, { color: colors.textGray }]}>
                Already have an account?{" "}
                <Text
                  style={{ color: colors.primary, fontWeight: "800" }}
                  onPress={() => {
                    TTSService.speak("Go to Sign In");
                    navigation.navigate("SignIn");
                  }}
                >
                  Sign in
                </Text>
              </Text>
            </View>
          </View>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
};

export default SignUpScreen;