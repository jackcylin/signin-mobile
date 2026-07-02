# HIKO Sign-In — Android reference sample (Jetpack Compose)

A small, open-source Jetpack Compose app showing native sign-in through
[HIKO Social Login Plus](https://apps.shopify.com/): config-driven social buttons
plus email one-time-code. **Fork it, restyle the source, and lift the pieces into
your app.** It's a reference — not a packaged SDK.

> **Status:** the source is complete and mirrors the verified iOS sample, but it
> has **not been compiled on the machine it was authored on** (no Android SDK
> there). Build it in Android Studio, which will generate the Gradle wrapper and
> resolve dependencies. Expect to fix at most minor version/import nits.

## What it demonstrates

- Fetch the shop's enabled providers from the broker (`/headless/config`)
- Social sign-in and email OTP via **Chrome Custom Tabs** (the system browser)
- Capturing the `hikodemo://callback` redirect with a `RedirectActivity`
- Persisting the opaque `hiko_session` in `EncryptedSharedPreferences` (Keystore)
- A customer query through the broker (`/headless/customer`)

## Run it

Requires **Android Studio** (Koala+ / AGP 8.5) and **JDK 17**.

```sh
# Open the android/ folder in Android Studio and press Run, or from the CLI once
# the Gradle wrapper exists:
gradle wrapper            # first time, if you don't use Android Studio
./gradlew installDebug    # build + install on a running emulator/device
```

## Configure

- **`app/src/main/java/software/hiko/signinsample/Config.kt`** — set `SHOP`,
  `CONFIG_SERVER`, and `APP_REDIRECT`. The redirect scheme/host must match the
  `RedirectActivity` intent-filter in `AndroidManifest.xml` and be allowlisted for
  the shop on the broker.

## Restyle

- **`Theme.kt`** — all colors, sizes, and shape. The composables read only from
  `Theme`, so this is the only file you edit to rebrand.
- **Brand icons** are vector drawables in `res/drawable/` (`ic_google`, …). Add a
  provider by dropping in `ic_<name>.xml` and mapping it in
  `ProviderButton.BRAND_ICONS`; providers without an icon fall back to a text button.

## Layout

```
app/src/main/
  AndroidManifest.xml
  java/software/hiko/signinsample/
    Config.kt · Theme.kt · MainActivity.kt · RedirectActivity.kt
    auth/  HikoAuth.kt        (ViewModel: state + login/logout/query)
           HikoConfig.kt      (/headless/config model + loader)
           AuthSession.kt     (Custom Tabs + token parse)
           TokenStore.kt      (EncryptedSharedPreferences)
    ui/    SignInScreen.kt · ProviderButton.kt · SignedInScreen.kt
  res/drawable/               (brand marks)
```

> Email one-time-code routing needs the broker's `method=email` support live on the
> `CONFIG_SERVER` you point at. Social login works against any HIKO broker.
