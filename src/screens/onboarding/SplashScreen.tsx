// src/screens/SplashScreen.tsx
import React, { useEffect, useRef } from "react";
import { View, Text, StyleSheet, Animated, StatusBar } from "react-native";
import { NativeStackScreenProps } from "@react-navigation/native-stack";
import { RootStackParamList } from "../../navigation/AppNavigator";
import common from "../../styles/components/commonStyles";
import Logo from "../../assets/logo.svg";
// Removed database imports for UI-only version
import { useTheme } from "../../context/ThemeContext";
// import TTSService from "../../utils/TTSService";

type Props = NativeStackScreenProps<RootStackParamList, "Splash">;

const SplashScreen: React.FC<Props> = ({ navigation }) => {
  const { colors, isDark } = useTheme();
  const fadeAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    const initializeApp = () => {
      // TTSService removed

      // Simple timeout for UI transition in this mock version
      setTimeout(() => {
        navigation.replace("Intro");
      }, 2000);
    };

    initializeApp();

    Animated.timing(fadeAnim, {
      toValue: 1,
      duration: 1000,
      useNativeDriver: true,
    }).start();
  }, [navigation]);

  return (
    <View style={{ flex: 1, backgroundColor: colors.background, justifyContent: 'center', alignItems: 'center' }}>
      <StatusBar barStyle={isDark ? "light-content" : "dark-content"} backgroundColor={colors.background} />
      <Animated.View style={{ opacity: fadeAnim, transform: [{ scale: fadeAnim.interpolate({ inputRange: [0, 1], outputRange: [0.8, 1] }) }] }}>
        <Logo width={280} height={280} />
      </Animated.View>
    </View>
  );
};

export default SplashScreen;