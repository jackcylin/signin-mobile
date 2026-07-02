import { useEffect, useRef, useState } from "react";
import { View, Text, Pressable, ActivityIndicator } from "react-native";
import { useHikoAuth } from "./useHikoAuth.js";
import { SocialButton } from "./SocialButton.jsx";
import { ConsentBox } from "./ConsentBox.jsx";
import { resolveContainer } from "./resolve-button-style.js";

export function HikoSignin({ shop, configServer, appRedirect, onLogin, onLogout }) {
  const { auth, isLoggedIn, customer, login, logout } = useHikoAuth({
    shop,
    configServer,
    appRedirect,
  });
  const [providers, setProviders] = useState(null);
  const [styles, setStyles] = useState(null);
  const [consent, setConsent] = useState(null);
  const [consentChecked, setConsentChecked] = useState(false);
  const [consentError, setConsentError] = useState(false);
  const [error, setError] = useState(false);
  const loginFiredRef = useRef(false);
  const prevLoggedInRef = useRef(false);

  useEffect(() => {
    let active = true;
    auth
      .loadConfig()
      .then((cfg) => {
        if (!active) return;
        setProviders(cfg?.providers ?? []);
        setStyles(cfg?.styles ?? null);
        const c = cfg?.consent ?? null;
        setConsent(c);
        // Pre-tick per defaultChecked when the consent gate is enabled.
        setConsentChecked(c?.enabled ? c.defaultChecked !== false : false);
      })
      .catch(() => active && setError(true));
    return () => {
      active = false;
    };
  }, [auth]);

  // Mandatory terms-consent gate: block sign-in and surface the error when the
  // consent box is enabled but unticked.
  const guardedLogin = (name) => {
    if (consent?.enabled && !consentChecked) {
      setConsentError(true);
      return;
    }
    login(name);
  };
  const toggleConsent = (next) => {
    setConsentChecked(next);
    if (next) setConsentError(false);
  };

  // onLogin fires once when logged in with a real customer; onLogout fires on
  // every logged-in → logged-out transition (independent of onLogin).
  useEffect(() => {
    if (isLoggedIn && customer && !loginFiredRef.current) {
      loginFiredRef.current = true;
      onLogin?.(customer);
    }
    if (!isLoggedIn && prevLoggedInRef.current) {
      onLogout?.();
    }
    prevLoggedInRef.current = isLoggedIn;
    if (!isLoggedIn) loginFiredRef.current = false;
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
      <View style={resolveContainer(styles)}>
        {providers.map((name) => (
          <SocialButton
            key={name}
            name={name}
            styles={styles}
            onPress={guardedLogin}
          />
        ))}
      </View>
      {consent?.enabled ? (
        <ConsentBox
          checked={consentChecked}
          onToggle={toggleConsent}
          error={consentError}
          shop={shop}
        />
      ) : null}
    </View>
  );
}
