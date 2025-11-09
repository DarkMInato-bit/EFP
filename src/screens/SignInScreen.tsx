import React, { useEffect, useState } from "react";
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  Alert,
  Image,
  KeyboardAvoidingView,
  Platform,
  StatusBar,
} from "react-native";
import signInStyles from "../styles/signInStyles";
import common from "../styles/commonStyles";
import { NativeStackScreenProps } from "@react-navigation/native-stack";
import { RootStackParamList } from "../navigation/AppNavigator";
import { initUserTable, validateUser } from "../database/userDatabase";

type Props = NativeStackScreenProps<RootStackParamList, "SignIn">;

const SignInScreen: React.FC<Props> = ({ navigation }) => {
  useEffect(() => {
    // Wrap async call properly to avoid "void.catch" TypeScript error
    (async () => {
      try {
        await initUserTable();
      } catch (e: unknown) {
        console.warn("DB init error:", e);
      }
    })();
  }, []);

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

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
      Alert.alert("Welcome", `Hello ${user.fullname}`, [
        { text: "OK", onPress: () => navigation.navigate("Intro") },
      ]);
    } catch (err) {
      console.warn(err);
      Alert.alert("Error", "Sign in failed.");
    }
  };

  return (
    <KeyboardAvoidingView
      style={signInStyles.wrapper}
      behavior={Platform.OS === "ios" ? "padding" : undefined}
    >
      <StatusBar barStyle="dark-content" backgroundColor="#fff" />

      <View style={{ alignItems: "center",marginTop:6 }}>
        <Image source={require("../assets/logo.png")} style={common.logo} />
        <Text style={{ fontSize: 28, fontWeight: "700", color: "#111" }}>
          SignIn
        </Text>
      </View>

      <View style={{ marginTop: 20 }}>
        <TextInput
          placeholder="abc@email.com"
          placeholderTextColor="#9b9b9b"
          value={email}
          onChangeText={setEmail}
          keyboardType="email-address"
          autoCapitalize="none"
          style={signInStyles.input}
        />

        <TextInput
          placeholder="Your password"
          placeholderTextColor="#9b9b9b"
          value={password}
          onChangeText={setPassword}
          secureTextEntry
          style={signInStyles.input}
        />

        <TouchableOpacity
          onPress={() =>
            Alert.alert("Forgot Password", "Forgot password flow not implemented.")
          }
        >
          <Text style={{ color: "#1b1b1b", marginBottom: 10 }}>
            Forgot Password?
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[common.primaryButton, signInStyles.signInBtn]}
          onPress={handleSignIn}
        >
          <Text style={common.primaryButtonText}>Sign In →</Text>
        </TouchableOpacity>

        <View style={{ marginTop: 22, alignItems: "center" }}>
          <Text>
            Don&apos;t have an account?{" "}
            <Text
              style={{ color: "#c81b1b", fontWeight: "700" }}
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