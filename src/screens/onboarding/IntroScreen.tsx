import React from "react";
import { View, Text, TouchableOpacity, StyleSheet } from "react-native";
import { NativeStackScreenProps } from "@react-navigation/native-stack";
import { RootStackParamList } from "../../navigation/AppNavigator";
import Logo from "../../assets/logo.svg";
import { COLORS } from "../../styles/theme/theme";

type Props = NativeStackScreenProps<RootStackParamList, "Intro">;

const IntroScreen: React.FC<Props> = ({ navigation }) => {
  return (
    <View style={styles.wrapper}>
      <View style={styles.content}>
        <Logo width={220} height={220} />
        <View style={styles.textContainer}>
          <Text style={styles.welcome}>Welcome to</Text>
          <Text style={styles.title}>See Beyond Sight</Text>
          <Text style={styles.subtitle}>Empowering your journey with advanced vision assistance.</Text>
        </View>

        <TouchableOpacity
          style={styles.getStartedBtn}
          onPress={() => navigation.navigate("PermissionLocation")}
        >
          <Text style={styles.btnText}>Get Started →</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  wrapper: {
    flex: 1,
    backgroundColor: COLORS.background,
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
    color: COLORS.textGray,
  },
  title: {
    fontSize: 36,
    fontWeight: "900",
    color: COLORS.textDark,
    marginTop: 4,
    letterSpacing: -1,
  },
  subtitle: {
    fontSize: 16,
    color: COLORS.textDark,
    textAlign: "center",
    marginTop: 15,
    lineHeight: 24,
    opacity: 0.7,
    paddingHorizontal: 20,
  },
  getStartedBtn: {
    backgroundColor: COLORS.primary,
    width: "100%",
    paddingVertical: 18,
    borderRadius: 20,
    marginTop: 50,
    alignItems: "center",
    shadowColor: COLORS.primary,
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.3,
    shadowRadius: 10,
    elevation: 8,
  },
  btnText: {
    color: "#FFFFFF",
    fontSize: 20,
    fontWeight: "800",
  },
});

export default IntroScreen;