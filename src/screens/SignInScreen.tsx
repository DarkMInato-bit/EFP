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
// 1. Import the icon library
import MaterialIcons from 'react-native-vector-icons/MaterialIcons'; 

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
  // 2. Add state for password visibility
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
      Alert.alert("Welcome", `Hello ${user.fullname}`, [
        { text: "OK", onPress: () => navigation.navigate("Home") },
      ]);
    } catch (err) {
      console.warn(err);
      Alert.alert("Error", "Sign in failed.");
    }
  };
  
  const passwordInputStyle = {
    flex: 1,
    height: 50, // Assuming height from signInStyles.input
    paddingHorizontal: 0, // Reset padding as it's handled by the container
    marginBottom: 0, // Crucial: Remove margin from TextInput inside flex container
    marginLeft: 14, // Add left margin for spacing
    color: '#111', // Assuming text color
  };
  
  const showHideButtonStyle = {
    paddingLeft: 10,
    paddingVertical: 5,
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
        {/* Email Input */}
        <TextInput
          placeholder="abc@email.com"
          placeholderTextColor="#9b9b9b"
          value={email}
          onChangeText={setEmail}
          keyboardType="email-address"
          autoCapitalize="none"
          style={signInStyles.input}
        />

        {/* Password with toggle (New Container) */}
        <View style={signInStyles.passwordContainer}>
          <TextInput
            placeholder="Your password"
            placeholderTextColor="#9b9b9b"
            value={password}
            onChangeText={setPassword}
            // Use the state to control visibility
            secureTextEntry={!isPasswordVisible}
            // Use local style to make it stretch and remove vertical margin
            style={passwordInputStyle} 
          />
          <TouchableOpacity
            onPress={() => setIsPasswordVisible(!isPasswordVisible)}
            style={showHideButtonStyle}
          >
            {/* Icon logic */}
            <MaterialIcons 
              name={isPasswordVisible ? "visibility-off" : "visibility"} 
              size={24} 
              color="#c81b1b" 
            />
          </TouchableOpacity>
        </View>

        <TouchableOpacity onPress={() => navigation.navigate("ResetPassword")}>
          <Text
            style={{
            color: "#c81b1b",
            fontWeight: "600",
            marginBottom: 10,
            textAlign: "right",
          }}
          > 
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