# Mobile Passwordless — Phase 3 Design (revised)

**Date:** 2026-07-02
**Repos:** `signin-mobile` (SDK/demo) + `../signin` (broker)

## Correction to the first draft

The first draft proposed native OTP/phone forms plus six new session-issuing
broker endpoints and native WebAuthn. Reading the broker showed that is
**over-engineered**. The headless mobile flow is already a **browser** OAuth run
in `ASWebAuthenticationSession`: `/headless/start` → Shopify authorize → the
broker's own `/oidc/authorize` IdP → back to `hikodemo://callback#hiko_session=`.
Social merely skips the broker chooser via a `provider` **hint**.

The hint system already supports the other methods:
- `createHint` accepts `kind: "email" | "whatsapp" | "social"` (`app/oidc/hint.server.js:10`).
- `/oidc/authorize` already routes `email` → `/oidc/passwordless` (OTP **and**
  passkey) and `whatsapp` → `/oidc/whatsapp`, minting `op_state`
  (`app/routes/oidc/authorize.jsx:81-107`).
- Both complete by minting a Shopify auth code → Shopify → the broker's
  `/headless/callback` → `hiko_session` (same chain as social).

So passwordless needs **no new session endpoints and no native WebAuthn**. Passkey
is delivered by the existing `/oidc/passwordless` page authenticating against the
**broker's** web origin inside the Safari-backed auth session (its associated
domains already work for the web widget).

## Scope

Deliver email OTP, WhatsApp, and passkey by routing the existing browser auth
session to the right broker page. Passkey rides the email/passwordless page (it is
credential-lookup keyed to the email), so there is no separate passkey entry.

## Broker change (`../signin`) — one file

`app/routes/headless/start.jsx`: accept a `method` param and mint the matching
hint (mirrors `proxy/select.jsx:23-40`), instead of only `kind: "social"`:
- `method=email` → require a valid `email` param → `createHint({ kind:"email", email, shop })`; 400 `invalid_email` otherwise.
- `method=whatsapp` → `createHint({ kind:"whatsapp", shop })`.
- otherwise → existing social (`provider`).
Set the `HINT_COOKIE` whenever a hint is minted (today it is set only when
`provider` is present). Everything downstream (`/oidc/authorize`, passwordless,
whatsapp, `/headless/callback`) is unchanged.

Broker test (Vitest): `method=email` with valid/invalid email; `method=whatsapp`;
social unchanged; each sets the hint cookie and 302s to Shopify authorize.

## Mobile change (`signin-mobile`)

**`src/auth.js`** — factor the session open/parse/store out of `login(provider)`
and add passwordless entries that reuse it, differing only in the start URL params:
- `login(provider)` → `&provider=` (unchanged; existing behavior/tests preserved)
- `loginWithEmail(email)` → `&method=email&email=`
- `loginWithWhatsapp()` → `&method=whatsapp`
Each opens the same `authSession`, parses `hiko_session`, persists, emits.

**UI (`HikoSignin.jsx`)**, gated by `config.passwordless`:
- `passwordless.otp` → an email `TextInput` + Continue (`EmailForm.jsx`) that calls
  `loginWithEmail`. Rendered under the social buttons behind a **divider** (the
  `styles.divider` config becomes meaningful now) via a small `Divider.jsx`.
- `passwordless.whatsapp` → a WhatsApp entry button calling `loginWithWhatsapp`.
- The consent gate guards all three starts.

Mobile tests: `auth.js` passwordless methods (mocked authSession asserts the start
URL params, and a success stores the token); `EmailForm` submit; `HikoSignin`
gating by `passwordless` config + consent; `Divider` shown only when configured.

No native rebuild: passwordless uses the existing `expo-web-browser` auth session
— no new native module.

## Verification

End-to-end needs the `start.jsx` change live on the broker the demo points at
(`CONFIG_SERVER`). Locally the change is unit-tested both sides; live on-device
verification is gated on deploying the broker change (same staging-deploy step as
before). Then: tap Email → enter address → browser OTP page → code → signed in;
passkey offered there when the account has one; WhatsApp similarly.

## Not in scope

A fully-native platform-authenticator passkey button (native WebAuthn + app
associated-domains) remains a future enhancement; passkey here works via the
passwordless page.
