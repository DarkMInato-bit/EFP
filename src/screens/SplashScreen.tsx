// src/screens/SplashScreen.tsx
import React, { useEffect } from "react";
import { View, Image, StatusBar } from "react-native";
import common from "../styles/commonStyles";
import { NativeStackScreenProps } from "@react-navigation/native-stack";
import { RootStackParamList } from "../navigation/AppNavigator";

type Props = NativeStackScreenProps<RootStackParamList, "Splash">;

const SplashScreen: React.FC<Props> = ({ navigation }) => {
  useEffect(() => {
    const t = setTimeout(() => navigation.replace("Intro"), 1500);
    return () => clearTimeout(t);
  }, [navigation]);

  return (
    <View style={common.containerCenter}>
      <StatusBar barStyle="dark-content" backgroundColor="#fff" />
      <Image source={require("../assets/logo.png")} style={common.logo} />
    </View>
  );
};

export default SplashScreen;