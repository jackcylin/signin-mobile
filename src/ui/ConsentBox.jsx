import { View, Text, Pressable, StyleSheet } from "react-native";
import * as WebBrowser from "expo-web-browser";

// Mandatory terms-consent gate, shown when `consent.enabled`. Mirrors the web
// widget: a pre-tickable checkbox with links to the shop's policy pages, and a
// red error when sign-in is attempted while unticked. The label uses the default
// copy (widgetText/i18n is deferred); the links open the shop's policy pages.
export function ConsentBox({ checked, onToggle, error, shop }) {
  const open = (path) =>
    WebBrowser.openBrowserAsync(`https://${shop}${path}`).catch(() => {});

  return (
    <View>
      <Pressable
        style={styles.row}
        onPress={() => onToggle(!checked)}
        accessibilityRole="checkbox"
        accessibilityState={{ checked }}
        testID="hiko-consent"
      >
        <View style={[styles.box, checked && styles.boxChecked]}>
          {checked ? <Text style={styles.check}>✓</Text> : null}
        </View>
        <Text style={styles.label}>
          I agree to the{" "}
          <Text
            style={styles.link}
            onPress={() => open("/policies/terms-of-service")}
          >
            Terms of Service
          </Text>{" "}
          and{" "}
          <Text
            style={styles.link}
            onPress={() => open("/policies/privacy-policy")}
          >
            Privacy Policy
          </Text>
        </Text>
      </Pressable>
      {error ? (
        <Text testID="hiko-consent-error" style={styles.error}>
          Please agree to the terms to continue.
        </Text>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: "row", alignItems: "flex-start", gap: 8, marginTop: 12 },
  box: {
    width: 20,
    height: 20,
    borderRadius: 4,
    borderWidth: 1,
    borderColor: "#8a8a8a",
    alignItems: "center",
    justifyContent: "center",
  },
  boxChecked: { backgroundColor: "#1a1a1a", borderColor: "#1a1a1a" },
  check: { color: "#fff", fontSize: 13, lineHeight: 16 },
  label: { flex: 1, color: "#4b5563", fontSize: 14 },
  link: { color: "#1a1a1a", textDecorationLine: "underline" },
  error: { color: "#b91c1c", fontSize: 13, marginTop: 6 },
});
