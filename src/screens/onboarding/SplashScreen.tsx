// src/screens/SplashScreen.tsx
import React, { useEffect, useRef } from "react";
import { View, Text, StyleSheet, Animated, StatusBar } from "react-native";
import { NativeStackScreenProps } from "@react-navigation/native-stack";
import { RootStackParamList } from "../../navigation/AppNavigator";
import common from "../../styles/components/commonStyles";
import Logo from "../../assets/logo.svg";
import { initUserTable, initSessionTable, initMetadataTable, initTripsTable, initNotificationsTable, getSessionEmail, getMetadata } from "../../database/userDatabase";
import { useTheme } from "../../context/ThemeContext";
import TTSService from "../../utils/TTSService";

type Props = NativeStackScreenProps<RootStackParamList, "Splash">;

const SplashScreen: React.FC<Props> = ({ navigation }) => {
  const { colors, isDark } = useTheme();
  const fadeAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    const initializeApp = async () => {
      try {
        TTSService.speak("Welcome to Eye For Blind");

        // Initialize tables
        await initUserTable();
        await initSessionTable();
        await initMetadataTable();
        await initTripsTable();
        await initNotificationsTable();

        // Check if user has seen permissions and intro
        const hasSeenPermissions = await getMetadata(null, "hasSeenPermissions");
        const hasSeenIntro = await getMetadata(null, "hasSeenIntro");

        // Check if user is logged in
        const sessionEmail = await getSessionEmail();

        setTimeout(() => {
          if (sessionEmail) {
            navigation.replace("Main", { screen: "HomeTab" });
          } else if (hasSeenPermissions === "true") {
            navigation.replace("SignIn");
          } else if (hasSeenIntro === "true") {
            navigation.replace("PermissionLocation");
          } else {
            navigation.replace("Intro");
          }
        }, 1500);

      } catch (error) {
        console.error("Failed to initialize database", error);
        // Fallback to Intro if something goes wrong
        setTimeout(() => navigation.replace("Intro"), 1500);
      }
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
      <Logo width={280} height={280} />
    </View>
  );
};

export default SplashScreen;