import { useState } from "react";
import { SafeAreaView, View, Text, Button, StyleSheet } from "react-native";
import { HikoSignin } from "signin-mobile";

// Fill in a *.myshopify.com that has HIKO installed + providers configured.
const SHOP = "store-with-products.myshopify.com";
// The HIKO broker. Default is production; point at a local/dev broker if you
// need the Task 10 custom-scheme redirect change for the login step.
const CONFIG_SERVER = "https://signin.uat.hiko.software";
const APP_REDIRECT = "hikodemo://callback";

export default function App() {
  const [customer, setCustomer] = useState(null);

  return (
    <SafeAreaView style={styles.root}>
      <Text style={styles.title}>HIKO sign-in demo</Text>
      <HikoSignin
        shop={SHOP}
        configServer={CONFIG_SERVER}
        appRedirect={APP_REDIRECT}
        onLogin={(c) => setCustomer(c)}
        onLogout={() => setCustomer(null)}
      />
      {customer ? (
        <View style={styles.card}>
          <Text>Signed in as {customer.firstName ?? "(unknown)"}</Text>
        </View>
      ) : null}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, padding: 24, gap: 16, justifyContent: "center" },
  title: { fontSize: 20, fontWeight: "600" },
  card: { padding: 12, borderRadius: 8, backgroundColor: "#eef" },
});
