import { useState } from "react";
import { View, TextInput, Pressable, Text, StyleSheet } from "react-native";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

// Email one-time-code entry point. Collects the address natively; submitting opens
// the broker's passwordless page (OTP + passkey) in the auth session. Mirrors the
// web widget's .hs-email field with a trailing arrow button.
export function EmailForm({ onSubmit }) {
  const [email, setEmail] = useState("");
  const valid = EMAIL_RE.test(email.trim());

  return (
    <View style={styles.field}>
      <TextInput
        testID="hiko-email-input"
        style={styles.input}
        placeholder="Email address"
        placeholderTextColor="#8a8a8a"
        autoCapitalize="none"
        autoCorrect={false}
        keyboardType="email-address"
        textContentType="emailAddress"
        value={email}
        onChangeText={setEmail}
        onSubmitEditing={() => valid && onSubmit(email.trim())}
      />
      <Pressable
        testID="hiko-email-submit"
        style={[styles.submit, !valid && styles.submitDisabled]}
        disabled={!valid}
        onPress={() => onSubmit(email.trim())}
        accessibilityRole="button"
        accessibilityLabel="Continue with email"
      >
        <Text style={styles.arrow}>→</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  field: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    paddingRight: 4,
    borderWidth: 1,
    borderColor: "#8a8a8a",
    borderRadius: 8,
    backgroundColor: "#fff",
  },
  input: { flex: 1, minWidth: 0, paddingVertical: 9, paddingHorizontal: 12, fontSize: 15, color: "#1a1a1a" },
  submit: {
    width: 32,
    height: 32,
    borderRadius: 6,
    backgroundColor: "#c7d6b5",
    alignItems: "center",
    justifyContent: "center",
  },
  submitDisabled: { opacity: 0.5 },
  arrow: { color: "#1a1a1a", fontSize: 18, lineHeight: 20 },
});
