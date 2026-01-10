import React, { useState } from "react";
import { View, Text, TouchableOpacity } from "react-native";
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import common from "../../styles/components/commonStyles";
import signUpStyles from "../../styles/screens/auth/signUpStyles";
import { NativeStackScreenProps } from "@react-navigation/native-stack";
import { RootStackParamList } from "../../navigation/AppNavigator";
import { COLORS } from "../../styles/theme/theme";

type Props = NativeStackScreenProps<RootStackParamList, "UserSelection">;

const UserSelectionScreen: React.FC<Props> = ({ navigation, route }) => {
  const insets = useSafeAreaInsets();
  const params: any = route.params || {};
  const [selected, setSelected] = useState<"Blind" | "Low Vision" | "Blurred Vision">(
    params?.userType || "Blind"
  );

  return (
    <View style={[signUpStyles.wrapper, { paddingTop: insets.top + 20, backgroundColor: COLORS.secondarySurface }]}>
      <Text style={{ fontSize: 32, fontWeight: "900", color: COLORS.textDark, textAlign: "center", marginTop: 20 }}>
        Customize Your{"\n"}
        <Text style={{ color: COLORS.primary }}>Guidance</Text>
      </Text>
      <Text style={{ fontSize: 16, color: COLORS.textGray, textAlign: "center", marginTop: 8 }}>
        Please select your current visual status.
      </Text>

      <View style={[signUpStyles.card, { marginTop: 30, padding: 15 }]}>
        {(["Blind", "Low Vision", "Blurred Vision"] as const).map((t) => {
          const isSelected = selected === t;
          return (
            <TouchableOpacity
              key={t}
              onPress={() => setSelected(t)}
              style={{
                backgroundColor: isSelected ? COLORS.primary : "#FAFAFA",
                borderColor: isSelected ? COLORS.primary : "#E0E0E0",
                borderWidth: 1.5,
                paddingVertical: 18,
                borderRadius: 15,
                marginBottom: 12,
                alignItems: "center",
                elevation: isSelected ? 4 : 0,
                shadowColor: COLORS.primary,
                shadowOpacity: isSelected ? 0.3 : 0,
                shadowRadius: 5,
                shadowOffset: { width: 0, height: 4 },
              }}
            >
              <Text
                style={{
                  color: isSelected ? "#fff" : COLORS.textDark,
                  fontSize: 18,
                  fontWeight: "800",
                }}
              >
                {t}
              </Text>
            </TouchableOpacity>
          );
        })}

        <TouchableOpacity
          style={[signUpStyles.bigSignUpBtn, { marginTop: 10 }]}
          onPress={() => {
            navigation.navigate("SignUp", {
              userType: selected,
              fullname: params.fullname,
              email: params.email,
              password: params.password,
            });
          }}
        >
          <Text style={common.primaryButtonText}>Continue →</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
};
export default UserSelectionScreen;