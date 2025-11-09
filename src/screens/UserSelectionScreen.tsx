// src/screens/UserSelectionScreen.tsx
import React, { useState } from "react";
import { View, Text, TouchableOpacity } from "react-native";
import common from "../styles/commonStyles";
import signUpStyles from "../styles/signUpStyles";
import { NativeStackScreenProps } from "@react-navigation/native-stack";
import { RootStackParamList } from "../navigation/AppNavigator";

type Props = NativeStackScreenProps<RootStackParamList, "UserSelection">;

const UserSelectionScreen: React.FC<Props> = ({ navigation }) => {
  const [selected, setSelected] = useState<"Blind" | "Low Vision" | "Blurred Vision">("Blind");

  return (
    <View style={signUpStyles.wrapper}>
      <Text style={[common.titleLarge, { textAlign: "center" }]}>Customize Your{"\n"}<Text style={{ color: "#c81b1b" }}>Guidance</Text></Text>
      <Text style={[common.subtitle, { marginTop: 8 }]}>Please select your current visual status.</Text>

      <View style={{ marginTop: 20, borderRadius: 12, borderWidth: 2, borderColor: "#c81b1b", padding: 14 }}>
        {(["Blind", "Low Vision", "Blurred Vision"] as const).map((t) => {
          const isSelected = selected === t;
          return (
            <TouchableOpacity
              key={t}
              onPress={() => setSelected(t)}
              style={{
                backgroundColor: isSelected ? "#c81b1b" : "transparent",
                borderColor: "#c81b1b",
                borderWidth: isSelected ? 0 : 2,
                paddingVertical: 18,
                borderRadius: 8,
                marginBottom: 12,
                alignItems: "center",
              }}
            >
              <Text style={{ color: isSelected ? "#fff" : "#111", fontSize: 20, fontWeight: "700" }}>{t}</Text>
            </TouchableOpacity>
          );
        })}
      </View>

      <TouchableOpacity
        style={[common.primaryButton, { marginTop: 24 }]}
        onPress={() => {
          // pass selected type to sign up
          navigation.navigate("SignUp", { userType: selected } as any);
        }}
      >
        <Text style={common.primaryButtonText}>Continue →</Text>
      </TouchableOpacity>
    </View>
  );
};

export default UserSelectionScreen;