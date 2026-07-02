import { View, Text, StyleSheet } from "react-native";

// A labelled rule ("or") separating the social buttons from the email/OTP entry.
// Mirrors the web widget's .hs-divider.
export function Divider({ label = "or" }) {
  return (
    <View style={styles.row} accessibilityRole="none">
      <View style={styles.line} />
      <Text style={styles.label}>{label}</Text>
      <View style={styles.line} />
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: "row", alignItems: "center", gap: 12, marginVertical: 16 },
  line: { flex: 1, height: 1, backgroundColor: "#e5e7eb" },
  label: { color: "#6b7280", fontSize: 14 },
});
