import React, { useEffect, useState } from "react";
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  Image,
  Alert,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
} from "react-native";
import signUpStyles from "../styles/signUpStyles";
import common from "../styles/commonStyles";
import { NativeStackScreenProps } from "@react-navigation/native-stack";
import { RootStackParamList } from "../navigation/AppNavigator";
import { initUserTable, createUser } from "../database/userDatabase";

type Props = NativeStackScreenProps<RootStackParamList, "SignUp">;

const SignUpScreen: React.FC<Props> = ({ navigation, route }) => {
  const routeAny: any = route;
  const initialType: string = routeAny.params?.userType ?? "Blind";

  const [fullname, setFullname] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [userType] = useState(initialType);

  useEffect(() => {
    initUserTable().catch((e) => {
      console.warn("DB init error", e);
    });
  }, []);

  const handleSignUp = async () => {
    if (!fullname || !password) {
      Alert.alert("Validation", "Please fill required fields (full name and password).");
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
    <KeyboardAvoidingView style={{ flex: 1, backgroundColor: "#fff" }} behavior={Platform.OS === "ios" ? "padding" : undefined}>
      <ScrollView contentContainerStyle={{ flexGrow: 1 }}>
        <View style={signUpStyles.wrapper}>
          <View style={{ alignItems: "center", marginTop: 6 }}>
            <Image source={require("../assets/logo.png")} style={common.logo} />
            <Text style={{ fontSize: 28, fontWeight: "700", color: "#111" }}>SignUp</Text>
          </View>

          <View style={{ marginTop: 24 }}>
            <TextInput placeholder="Full name" placeholderTextColor="#9b9b9b" value={fullname} onChangeText={setFullname} style={signUpStyles.input} />
            <TextInput placeholder="Email (optional)" placeholderTextColor="#9b9b9b" value={email} onChangeText={setEmail} keyboardType="email-address" autoCapitalize="none" style={signUpStyles.input} />
            <TextInput placeholder="Your password" placeholderTextColor="#9b9b9b" value={password} onChangeText={setPassword} secureTextEntry style={signUpStyles.input} />
            <Text style={{ marginTop: 8, color: "#555" }}>Selected profile: <Text style={{ fontWeight: "700" }}>{userType}</Text></Text>

            <TouchableOpacity style={[common.primaryButton, signUpStyles.bigSignUpBtn]} onPress={handleSignUp}>
              <Text style={common.primaryButtonText}>Sign Up →</Text>
            </TouchableOpacity>

            <View style={{ alignItems: "center", marginTop: 18 }}>
              <Text style={signUpStyles.footerText}>
                Already have an account?{" "}
                <Text style={{ color: "#c81b1b", fontWeight: "700" }} onPress={() => navigation.navigate("SignIn")}>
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