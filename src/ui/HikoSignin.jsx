import { useEffect, useRef, useState } from "react";
import { View, Text, Pressable, ActivityIndicator } from "react-native";
import { useHikoAuth } from "./useHikoAuth.js";

export function HikoSignin({ shop, configServer, appRedirect, onLogin, onLogout }) {
  const { auth, isLoggedIn, customer, login, logout } = useHikoAuth({
    shop,
    configServer,
    appRedirect,
  });
  const [providers, setProviders] = useState(null);
  const [error, setError] = useState(false);
  const notifiedRef = useRef(false);

  useEffect(() => {
    let active = true;
    auth
      .loadConfig()
      .then((cfg) => active && setProviders(cfg?.providers ?? []))
      .catch(() => active && setError(true));
    return () => {
      active = false;
    };
  }, [auth]);

  // Fire onLogin once when logged in with a real customer; onLogout once on
  // the logged-in → logged-out transition.
  useEffect(() => {
    if (isLoggedIn && customer && !notifiedRef.current) {
      notifiedRef.current = true;
      onLogin?.(customer);
    }
    if (!isLoggedIn && notifiedRef.current) {
      notifiedRef.current = false;
      onLogout?.();
    }
  }, [isLoggedIn, customer, onLogin, onLogout]);

  if (error) return <Text testID="hiko-error">Sign-in unavailable</Text>;

  if (isLoggedIn) {
    return (
      <View>
        <Text testID="hiko-signed-in">Signed in</Text>
        <Pressable testID="hiko-logout" onPress={() => logout()}>
          <Text>Log out</Text>
        </Pressable>
      </View>
    );
  }

  if (!providers) return <ActivityIndicator testID="hiko-loading" />;

  return (
    <View>
      {providers.map((name) => (
        <Pressable
          key={name}
          testID={`hiko-provider-${name}`}
          onPress={() => login(name)}
        >
          <Text>Continue with {name}</Text>
        </Pressable>
      ))}
    </View>
  );
}
