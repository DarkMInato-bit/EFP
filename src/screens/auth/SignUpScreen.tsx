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
import { COLORS } from "../../styles/theme/theme";

type Props = NativeStackScreenProps<RootStackParamList, "SignUp">;

const SignUpScreen: React.FC<Props> = ({ navigation, route }) => {
  const insets = useSafeAreaInsets();

  const passwordInputStyle = {
    flex: 1,
    height: 50,
    paddingHorizontal: 0,
    marginBottom: 0,
    marginLeft: 14,
    color: COLORS.textDark,
  };

  const [fullname, setFullname] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [userType, setUserType] = useState<string | null>(null);
  const [isPasswordVisible, setIsPasswordVisible] = useState(false);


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
      Alert.alert("Error", err?.message || "Could not create account. Email may already be used.");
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
              Create Account
            </Text>
            <Text style={{ fontSize: 18, color: COLORS.textGray, marginTop: 4 }}>Join See Beyond Sight</Text>
          </View>

          <View style={styles.card}>
            <TextInput
              placeholder="Full name"
              placeholderTextColor="#9b9b9b"
              value={fullname}
              onChangeText={setFullname}
              style={styles.input}
            />

            <TextInput
              placeholder="Email (optional)"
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
                style={styles.showHideButton}
              >
                <MaterialIcons
                  name={isPasswordVisible ? "visibility-off" : "visibility"}
                  size={24}
                  color={COLORS.primary}
                />
              </TouchableOpacity>
            </View>

            <TouchableOpacity
              onPress={() =>
                navigation.navigate("UserSelection", {
                  from: "SignUp",
                  fullname,
                  email,
                  password,
                  userType: userType ?? undefined,
                })
              }
              style={styles.profileSelector}
            >
              <Text style={{ color: COLORS.textDark, fontSize: 15 }}>
                Selected profile:{" "}
                <Text style={{ fontWeight: "800", color: COLORS.primary }}>
                  {userType || "None (tap to select)"}
                </Text>
              </Text>
            </TouchableOpacity>


            <TouchableOpacity
              style={styles.bigSignUpBtn}
              onPress={handleSignUp}
            >
              <Text style={common.primaryButtonText}>Sign Up →</Text>
            </TouchableOpacity>

            <View style={{ alignItems: "center", marginTop: 15 }}>
              <Text style={styles.footerText}>
                Already have an account?{" "}
                <Text
                  style={{ color: COLORS.primary, fontWeight: "800" }}
                  onPress={() => navigation.navigate("SignIn")}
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