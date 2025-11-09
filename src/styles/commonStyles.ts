// src/styles/commonStyles.ts
import { StyleSheet } from "react-native";

export default StyleSheet.create({
  containerCenter: {
    flex: 1,
    backgroundColor: "#fff",
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 24,
  },
  logo: {
    width: 257,
    height: 300,
    resizeMode: "contain",
    marginBottom: 12,
  },
  titleLarge: {
    marginTop:150,
    fontSize: 36,
    fontWeight: "700",
    color: "#0B0A1A",
    textAlign: "center",
  },
  subtitle: {
    fontSize: 18,
    color: "#222",
    textAlign: "center",
    marginVertical: 8,
  },
  primaryButton: {
    backgroundColor: "#c81b1b",
    paddingVertical: 14,
    paddingHorizontal: 24,
    borderRadius: 14,
    alignItems: "center",
    justifyContent: "center",
    elevation: 3,
    shadowColor: "#000",
    shadowOpacity: 0.12,
    shadowRadius: 6,
    marginTop: 16,
  },
  primaryButtonText: {
    color: "#fff",
    fontSize: 20,
    fontWeight: "700",
  },
  textButton: {
    color: "#c81b1b",
    fontWeight: "700",
  },
});
