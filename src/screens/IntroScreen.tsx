// src/screens/IntroScreen.tsx
import React from "react";
import { View, Text, Image, TouchableOpacity } from "react-native";
import common from "../styles/commonStyles";
import { NativeStackScreenProps } from "@react-navigation/native-stack";
import { RootStackParamList } from "../navigation/AppNavigator";

type Props = NativeStackScreenProps<RootStackParamList, "Intro">;

const IntroScreen: React.FC<Props> = ({ navigation }) => {
  return (
    <View style={common.containerCenter}>
      <Image source={require("../assets/logo.png")} style={common.logo} />
      <Text style={[common.titleLarge, { marginTop: 10 }]}>Welcome to</Text>
      <Text style={[common.titleLarge, { color: "#c81b1b", marginTop: 8 }]}>See Beyond Sight</Text>

      <TouchableOpacity
        style={[common.primaryButton, { width: "80%", marginTop: 36 }]}
        onPress={() => navigation.navigate("UserSelection")}
      >
        <Text style={common.primaryButtonText}>Get Started</Text>
      </TouchableOpacity>
    </View>
  );
};

export default IntroScreen;