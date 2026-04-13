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
import { useTensorflow } from "../../context/TensorflowContext";

type Props = NativeStackScreenProps<RootStackParamList, "Splash">;

const SplashScreen: React.FC<Props> = ({ navigation }) => {
  const { colors, isDark } = useTheme();
  const { state: modelState } = useTensorflow();
  const navigationAttempted = useRef(false);
  const fadeAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    const initializeApp = async () => {
      try {
        TTSService.speak("Welcome to Eye For Blind");

        // Initialize tables
        await Promise.all([
          initUserTable(),
          initSessionTable(),
          initMetadataTable(),
          initTripsTable(),
          initNotificationsTable()
        ]);

        // Check if user has seen permissions and intro
        const hasSeenPermissions = await getMetadata(null, "hasSeenPermissions");
        const hasSeenIntro = await getMetadata(null, "hasSeenIntro");

        // Check if user is logged in
        const sessionEmail = await getSessionEmail();

        // Wait for model or timeout (5 seconds max for model)
        let modelLoadingTimeout = false;
        const timeoutPromise = new Promise(resolve => setTimeout(() => {
          modelLoadingTimeout = true;
          resolve(true);
        }, 5000));

        const waitForModel = async () => {
          while (modelState === 'loading' && !modelLoadingTimeout) {
            await new Promise(resolve => setTimeout(() => resolve(undefined), 100));
          }
        };

        await Promise.race([waitForModel(), timeoutPromise]);

        if (navigationAttempted.current) return;
        navigationAttempted.current = true;

        if (sessionEmail) {
          navigation.replace("Main", { screen: "HomeTab" });
        } else if (hasSeenPermissions === "true") {
          navigation.replace("SignIn");
        } else if (hasSeenIntro === "true") {
          navigation.replace("PermissionLocation");
        } else {
          navigation.replace("Intro");
        }

      } catch (error) {
        console.error("Failed to initialize app", error);
        if (!navigationAttempted.current) {
          navigationAttempted.current = true;
          navigation.replace("Intro");
        }
      }
    };

    initializeApp();

    Animated.timing(fadeAnim, {
      toValue: 1,
      duration: 1000,
      useNativeDriver: true,
    }).start();
  }, [navigation, modelState]);

  return (
    <View style={{ flex: 1, backgroundColor: colors.background, justifyContent: 'center', alignItems: 'center' }}>
      <StatusBar barStyle={isDark ? "light-content" : "dark-content"} backgroundColor={colors.background} />
      <Logo width={280} height={280} />
    </View>
  );
};

export default SplashScreen;