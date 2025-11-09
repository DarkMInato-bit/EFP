// src/styles/signInStyles.ts
import { StyleSheet } from "react-native";

export default StyleSheet.create({
  wrapper: {
    flex: 1,
    backgroundColor: "#fff",
    paddingHorizontal: 20,
    paddingTop: 40,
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
  signInBtn: {
    marginTop: 12,
    borderRadius: 12,
    paddingVertical: 12,
    alignItems: "center",
  },
});
