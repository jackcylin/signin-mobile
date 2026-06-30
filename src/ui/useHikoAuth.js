import { useEffect, useMemo, useState } from "react";
import { createMobileAuth } from "../auth.js";
import { createAuthSession } from "../auth-session.js";
import { createStorage } from "../storage.js";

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
    const off = auth.onChange((a) => {
      setLoggedIn(a.isLoggedIn());
      setCustomer(a.getLastCustomer());
    });
    auth.restore();
    return off;
  }, [auth]);

  return {
    auth,
    isLoggedIn,
    customer,
    login: (provider) => auth.login(provider),
    logout: () => auth.logout(),
    query: (q, v) => auth.query(q, v),
    getToken: () => auth.getToken(),
  };
}
