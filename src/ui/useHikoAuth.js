import { useEffect, useMemo, useState } from "react";
import { createMobileAuth } from "../auth.js";
import { createAuthSession } from "../auth-session.js";
import { createStorage } from "../storage.js";

const DEFAULT_CUSTOMER_QUERY =
  "{ customer { firstName lastName emailAddress { emailAddress } } }";

export function useHikoAuth({ shop, configServer, appRedirect }) {
  const auth = useMemo(
    () =>
      createMobileAuth({
        shop,
        configServer,
        appRedirect,
        authSession: createAuthSession(),
        storage: createStorage(),
      }),
    [shop, configServer, appRedirect],
  );

  const [isLoggedIn, setLoggedIn] = useState(false);
  const [customer, setCustomer] = useState(null);

  useEffect(() => {
    let active = true;
    const off = auth.onChange((a) => {
      const loggedIn = a.isLoggedIn();
      setLoggedIn(loggedIn);
      setCustomer(a.getLastCustomer());
      // On login (or app-restart restore) the customer is not cached yet —
      // fetch it once so consumers get real data, not null.
      if (loggedIn && !a.getLastCustomer()) {
        a
          .query(DEFAULT_CUSTOMER_QUERY)
          .then((data) => {
            if (active) setCustomer(data?.customer ?? null);
          })
          .catch(() => {});
      }
    });
    auth.restore();
    return () => {
      active = false;
      off();
    };
  }, [auth]);

  return {
    auth,
    isLoggedIn,
    customer,
    login: (provider) => auth.login(provider),
    loginWithEmail: (email) => auth.loginWithEmail(email),
    loginWithWhatsapp: () => auth.loginWithWhatsapp(),
    logout: () => auth.logout(),
    query: (q, v) => auth.query(q, v),
    getToken: () => auth.getToken(),
  };
}
