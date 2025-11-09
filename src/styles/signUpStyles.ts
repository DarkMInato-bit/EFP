// src/styles/signUpStyles.ts
import { StyleSheet } from "react-native";

export default StyleSheet.create({
  wrapper: {
    flex: 1,
    backgroundColor: "#fff",
    paddingHorizontal: 20,
    paddingTop: 40,
  },
  formCard: {
    borderRadius: 18,
    padding: 14,
    marginTop: 20,
  },
  input: {
    height: 56,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: "#e6e1e1",
    paddingHorizontal: 14,
    marginBottom: 14,
    fontSize: 16,
    color: "#333",
  },
  bigSignUpBtn: {
    marginTop: 24,
    borderRadius: 18,
    paddingVertical: 14,
    alignItems: "center",
  },
  footerText: {
    marginTop: 18,
    fontSize: 16,
    textAlign: "center",
  },
});
