# Mobile Passwordless — Phase 3 Design

**Date:** 2026-07-02
**Repos:** `signin-mobile` (SDK/demo) + `../signin` (broker)
**Status:** spec — implementation pending scope confirmation

## Scope

Headless **Email OTP** and **WhatsApp** sign-in for the mobile widget. **Passkey
is deferred** to its own effort: it needs native WebAuthn (`navigator.credentials`
is unreachable without a WebView) plus Apple associated-domains / RP-ID+origin
binding — infra beyond a JS+broker change.

`marketing` opt-in stays out (not delivered headlessly; Phase 2 note). The terms
`consent` gate from Phase 2 also guards OTP/WhatsApp starts.

## Why broker work is required

Per the broker map, OTP/WhatsApp today are **redirect + cookie** flows driven by
broker-hosted pages (`/oidc/passwordless`, `/oidc/whatsapp`); the real handlers
(`/oidc/otp/*`, `/oidc/whatsapp/*`) are public JSON but need an `op_state` that is
only minted inside `/oidc/authorize`, and they complete by returning a Shopify
`redirect_url` + SSO cookie — **not** the opaque `hiko_session` the headless SDK
uses. So each method needs a thin **headless wrapper** that (a) mints `op_state`
and (b) completes by issuing a `hiko_session`.

## Broker changes (`../signin`)

New headless routes (public + CORS, mirroring `app/routes/headless/*`), reusing
existing server modules — no new auth logic, only headless transport + session
issuance:

| Route | Body | Returns | Reuses |
|---|---|---|---|
| `POST /headless/otp/start` | `{ shop, email }` | `{ op_state }` | login-state mint (`authorize.jsx:81-92`), `hint.server.js` |
| `POST /headless/otp/send` | `{ op_state }` | `{ ok: true }` | `sendOtp` (`otp.server.js`) — thin pass-through of `/oidc/otp/send` |
| `POST /headless/otp/verify` | `{ op_state, code }` | `{ hiko_session }` \| `{ error }` | `verifyOtp` + `createSession` (`headless/session.server.js`, as `headless/callback.jsx:123-130`) |
| `POST /headless/whatsapp/start` | `{ shop }` | `{ op_state }` | same mint |
| `POST /headless/whatsapp/send` | `{ op_state, phone }` | `{ ok }` \| `{ error }` | `sendWhatsappOtp` |
| `POST /headless/whatsapp/verify` | `{ op_state, phone, code }` | `{ hiko_session }` \| `{ needsEmail: true }` \| `{ error }` | `verifyWhatsappOtp` + `createSession` |

Key adaptation vs. the web routes: verify calls **do the token exchange server-side
and return `hiko_session`** instead of a `redirect_url`/SSO cookie. The WhatsApp
"new phone, no remembered email" branch (`whatsapp/verify.jsx:63`) returns
`{ needsEmail: true }` for the client to collect an email, rather than redirecting
to `/oidc/collect-email`.

Broker tests: Vitest per route (op_state mint; send ok/error; verify → session;
invalid_code / op_state_invalid; whatsapp needsEmail).

## Mobile SDK changes (`signin-mobile`)

**`src/auth.js`** — new methods alongside `login()`, each finishing like `login()`
does on success (persist token via `storage.save`, `emit()`):
- `otpStart(email) → op_state`, `otpSend(op_state)`, `otpVerify(op_state, code) → bool`
- `whatsappStart() → op_state`, `whatsappSend(op_state, phone)`, `whatsappVerify(op_state, phone, code) → { ok } | { needsEmail }`

**UI** (gated by `config.passwordless.otp` / `.whatsapp`):
- `OtpForm.jsx` — email field → code-entry step. This is the email/OTP entry point
  the web widget shows; **the `divider` config becomes meaningful now** (separates
  social buttons from the email field), so render it here per `styles.divider`.
- WhatsApp: rendered as a button in the provider row (the config already lists it
  among providers when enabled) → `WhatsappForm.jsx` (phone → code, with the
  `needsEmail` follow-up).
- `HikoSignin.jsx` composes: social buttons → divider → OTP email form; WhatsApp
  button routes into its form. Consent gate guards all starts.

Mobile tests: `auth.js` OTP/WhatsApp methods (mocked fetch, incl. error/needsEmail);
`OtpForm`/`WhatsappForm` step transitions; `HikoSignin` gating by `passwordless`
config + consent.

## Verification

Requires the broker running with the new routes (local `shopify app dev` tunnel or
a deploy). Drive email OTP end-to-end on the simulator: enter email → receive code
→ verify → signed-in state. WhatsApp similarly with a test number.

## Deferred: passkey

Native WebAuthn via an Expo/RN passkey module + Apple associated-domains
entitlement + broker RP-ID/`expectedOrigin` config for the app bundle. Server
verification (`webauthn.server.js`, `/oidc/passkey/*`) is reusable; the native +
provisioning work is the blocker. Own spec.
