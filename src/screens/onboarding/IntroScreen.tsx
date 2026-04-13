import React from "react";
import { View, Text, TouchableOpacity, StyleSheet } from "react-native";
import { NativeStackScreenProps } from "@react-navigation/native-stack";
import { RootStackParamList } from "../../navigation/AppNavigator";
import Logo from "../../assets/logo.svg";
import { useTheme } from "../../context/ThemeContext";
import AccessibleButton from "../../components/AccessibleButton";
import TTSService from "../../utils/TTSService";
import { useEffect } from "react";
import { setMetadata } from "../../database/userDatabase";

type Props = NativeStackScreenProps<RootStackParamList, "Intro">;

const IntroScreen: React.FC<Props> = ({ navigation }) => {
  const { colors, isDark } = useTheme();

  useEffect(() => {
    TTSService.speak("Intro Screen. Welcome to See Beyond Sight. Empowering your journey with advanced vision assistance.");
  }, []);

  const handleGetStarted = async () => {
    await setMetadata(null, "hasSeenIntro", "true");
    navigation.navigate("PermissionLocation");
  };

  return (
    <View style={[styles.wrapper, { backgroundColor: colors.background }]}>
      <View style={styles.content}>
        <Logo width={220} height={220} />
        <View style={styles.textContainer}>
          <Text style={[styles.welcome, { color: colors.textGray }]}>Welcome to</Text>
          <Text style={[styles.title, { color: colors.textDark }]}>See Beyond Sight</Text>
          <Text style={[styles.subtitle, { color: colors.textDark }]}>Empowering your journey with advanced vision assistance.</Text>
        </View>

        <AccessibleButton
          label="Get Started"
          style={[styles.getStartedBtn, { backgroundColor: colors.primary, shadowColor: colors.primary }]}
          onPress={handleGetStarted}
        >
          <Text style={[styles.btnText, { color: colors.textLight }]}>Get Started →</Text>
        </AccessibleButton>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  wrapper: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    paddingHorizontal: 25,
  },
  content: {
    alignItems: "center",
    width: "100%",
  },
  textContainer: {
    alignItems: "center",
    marginTop: 20,
  },
  welcome: {
    fontSize: 22,
    fontWeight: "600",
  },
  title: {
    fontSize: 36,
    fontWeight: "900",
    marginTop: 4,
    letterSpacing: -1,
  },
  subtitle: {
    fontSize: 16,
    textAlign: "center",
    marginTop: 15,
    lineHeight: 24,
    opacity: 0.7,
    paddingHorizontal: 20,
  },
  getStartedBtn: {
    width: "100%",
    paddingVertical: 18,
    borderRadius: 20,
    marginTop: 50,
    alignItems: "center",
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.3,
    shadowRadius: 10,
    elevation: 8,
  },
  btnText: {
    fontSize: 20,
    fontWeight: "800",
  },
});

export default IntroScreen;