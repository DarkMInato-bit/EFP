import React, { useState } from "react";
import { View, Text, TouchableOpacity } from "react-native";
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import common from "../../styles/components/commonStyles";
import signUpStyles from "../../styles/screens/auth/signUpStyles";
import { NativeStackScreenProps } from "@react-navigation/native-stack";
import { RootStackParamList } from "../../navigation/AppNavigator";
import { useTheme } from "../../context/ThemeContext";
import AccessibleButton from "../../components/AccessibleButton";
import TTSService from "../../utils/TTSService";
import { useEffect } from "react";

type Props = NativeStackScreenProps<RootStackParamList, "UserSelection">;

const UserSelectionScreen: React.FC<Props> = ({ navigation, route }) => {
  const insets = useSafeAreaInsets();
  const { colors, isDark } = useTheme();
  const params: any = route.params || {};
  const [selected, setSelected] = useState<"Blind" | "Low Vision" | "Blurred Vision">(
    params?.userType || "Blind"
  );

  useEffect(() => {
    TTSService.speak("Customize Your Guidance Screen. Please select your visual status to help us tailor the instructions for you.");
  }, []);

  return (
    <View style={[signUpStyles.wrapper, { paddingTop: insets.top + 20, backgroundColor: colors.background }]}>
      <Text style={{ fontSize: 32, fontWeight: "900", color: colors.textDark, textAlign: "center", marginTop: 20 }}>
        Customize Your{"\n"}
        <Text style={{ color: colors.primary }}>Guidance</Text>
      </Text>
      <Text style={{ fontSize: 16, color: colors.textGray, textAlign: "center", marginTop: 8 }}>
        Please select your current visual status.
      </Text>

      <View style={[signUpStyles.card, { marginTop: 30, padding: 15, backgroundColor: colors.surface }]}>
        {(["Blind", "Low Vision", "Blurred Vision"] as const).map((t) => {
          const isSelected = selected === t;
          return (
            <AccessibleButton
              key={t}
              label={t}
              onPress={() => setSelected(t)}
              style={{
                backgroundColor: isSelected ? colors.primary : colors.secondarySurface,
                borderColor: isSelected ? colors.primary : colors.border,
                borderWidth: 1.5,
                paddingVertical: 18,
                borderRadius: 15,
                marginBottom: 12,
                alignItems: "center",
                elevation: isSelected ? 4 : 0,
                shadowColor: colors.primary,
                shadowOpacity: isSelected ? 0.3 : 0,
                shadowRadius: 5,
                shadowOffset: { width: 0, height: 4 },
              }}
            >
              <Text
                style={{
                  color: isSelected ? colors.textLight : colors.textDark,
                  fontSize: 18,
                  fontWeight: "800",
                }}
              >
                {t}
              </Text>
            </AccessibleButton>
          );
        })}

        <AccessibleButton
          label="Continue"
          style={[signUpStyles.bigSignUpBtn, { marginTop: 10, backgroundColor: colors.primary }]}
          onPress={() => {
            navigation.navigate("SignUp", {
              userType: selected,
              fullname: params.fullname,
              email: params.email,
              password: params.password,
            });
          }}
        >
          <Text style={[common.primaryButtonText, { color: colors.textLight }]}>Continue →</Text>
        </AccessibleButton>
      </View>
    </View>
  );
};
export default UserSelectionScreen;