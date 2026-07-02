# Mobile Widget Display Parity — Phase 1 Design

**Date:** 2026-07-02
**Component:** `signin-mobile` — `HikoSignin` React Native widget

## Goal

Make the mobile `HikoSignin` widget render each provider button to match the
merchant's server-configured appearance, instead of the current unstyled
`Continue with {name}` text. This mirrors the web widget
(`../signin/app/hiko-signin/`) rendering, scoped to what `/headless/config`
actually delivers to headless clients.

## Scope

This is **Phase 1** of a larger "follow the server configuration display"
effort, decomposed because parts are blocked by missing broker transport:

| Phase | Scope | Status |
|---|---|---|
| **1. Display parity** (this spec) | Honor `styles` + provider brand icons | Fully unblocked — client-side only |
| 2. Consent | Marketing opt-in checkbox (`consent.enabled`) | Deferred — needs broker path to record consent |
| 3. Passwordless | OTP / passkey / WhatsApp entry points | Deferred — needs new headless broker endpoints |

**Also deferred out of Phase 1:** `widgetText` (locale-keyed label overrides) —
Phase 1 uses the default `Continue with {brand}` label. The `divider` config is
moot in Phase 1 because it only separates the social buttons from the email/OTP
field, which is Phase 3.

### What `/headless/config` delivers (the bound on Phase 1)

The broker payload (`../signin/app/routes/headless/config.jsx`) includes
`styles`, but **not** `order` or `providerIcons` (per-provider forced icon
variants). Consequences:

- Button order = the `providers` array order (already broker-sorted).
- Icon marks are **auto-selected** for contrast — no forced-variant/blend logic
  to port from the web `pickIconMark`.

## Architecture

The current `HikoSignin.jsx` mixes auth wiring with rendering. Keep it as the
**stateful container** (auth, config fetch, login/logout — unchanged except it
now also stores `styles`) and extract presentation into small, testable units
under `signin-mobile/src/ui/`:

| Unit | Purpose | Depends on |
|---|---|---|
| `provider-icons.js` | Brand data map `name → { color, label, path, pvb?, multi?, vb? }` + `isLightColor`, `darken`, `markSvg()` helpers. Vendored port of `../signin/app/hiko-signin/icons.js`. | — |
| `ProviderIcon.jsx` | Renders one brand glyph via `react-native-svg`'s `SvgXml`; white chip wrapper for label formats. | `react-native-svg`, `provider-icons` |
| `resolve-button-style.js` | **Pure function** `styles → { button, label, chip, iconSize, iconFill, showIcon, showLabel, iconSide }` RN style objects. | — |
| `SocialButton.jsx` | One `Pressable`: chip+icon+label laid out per `format`, colored per theme/overrides. | above three |
| `HikoSignin.jsx` | Stores full config (providers **+ styles**); maps providers → `SocialButton`. Auth logic unchanged. | above |

## Rendering rules

Faithful RN translation of `../signin/app/hiko-signin/hiko-signin.js` render()
+ `styles.js`, rem→px at 16px root.

### Button base (all formats)
`Pressable` = row, `alignItems:center`, `justifyContent` per-format, `gap:8`,
`borderRadius` per-shape, padding per-size. Label `Text` `numberOfLines={1}`.

### Theme → colors
| theme | button bg | label/text | border | icon (label formats) | icon (icon-only) |
|---|---|---|---|---|---|
| `color` (default) | brand `color` | `#fff` | none | full-color mark on white chip | full-color / contrast mono |
| `dark` | `#1a1a1a` | `#fff` | none | full-color on white chip | white mono |
| `light` | `#fff` | brand `color` (fallback `#111`) | `1px #e5e7eb` | full-color on white chip | dark mono |

**Light-brand-color fix** (color theme, no `bgColor` override,
`isLightColor(brand)` — e.g. Snapchat/Kakao yellow): text → `#1a1a1a`; add
`1px solid darken(brand,0.3)` unless a `borderWidth` override is set.

### Format → layout
- `icontext` → `justifyContent:flex-start` (icon left, label after)
- `center` → `center`
- `right` → `space-between`, icon rendered **after** label
- `text` → `center`, **no icon**
- `icon` → icon-only: buttons in `row` + `flexWrap`, square (`aspectRatio:1`),
  icon-pad, **no label**, icon chip transparent (mark on button bg)

### Size → px
| buttonSize | padding (v/h) | label font | icon-only pad |
|---|---|---|---|
| small | 8 / 12 | 14 | 5 |
| medium | 11 / 16 | 16 | 8 |
| large | 15 / 20 | 18 | 11 |

`iconSize`: small 16 / medium 20 / large 26 px. Icon **chip** (label formats) =
white, `borderRadius:6`, `padding:3`.

### Overrides (blank/0 = inherit)
- `bgColor` → button bg; text = `isLightColor(bgColor) ? #1a1a1a : #fff` (also
  recolors mono icons)
- `borderWidth` + `borderColor` (default `#cccccc`) → border
- `buttonHeight` → `minHeight`
- `iconPx` → overrides preset icon size
- `labelPx` / `labelWeight` (400–700) / `labelColor` → label typography

### Icon mark selection (auto only)
- **Label formats** → full-color brand mark (multicolor where `multi` defined) on
  the white chip.
- **Icon-only** → mono filled with the contrast color: dark bg → white; light bg
  → dark; plain-white bg → full color.

## Icons & `react-native-svg`

Use `react-native-svg`'s **`SvgXml`** to render the SVG *strings* the web
`icons.js` helpers already produce — giving full multicolor parity
(Google/Microsoft/Yandex/Snapchat) with no manual element translation.

- `provider-icons.js` vendors the `D` map (trimmed fields) + `isLightColor`,
  `darken`, and `markSvg(name, { fill, multicolor })` → SVG string:
  - label formats → multicolor mark (or brand-colored path when no `multi`)
  - icon-only → mono path filled with the computed `iconFill`
- `ProviderIcon.jsx` → `<SvgXml xml={markSvg(...)} width={size} height={size} />`,
  wrapped in the white chip `<View>` for label formats.
- **Dependency:** `react-native-svg` as a **peerDependency** of `signin-mobile`;
  installed in the demo via `npx expo install react-native-svg` (native module,
  must match the Expo SDK build). `SvgXml` is in the SDK 56 `react-native-svg`.
- **Vendoring tradeoff:** duplicates brand-mark data across repos. Brand paths
  change rarely → low drift risk, acceptable for Phase 1; a shared package can
  dedupe later. A header comment in `provider-icons.js` points at the source of
  truth.
- **Unknown providers** (not in the map): fall back to the text label so a button
  is never blank, even in icon-only format.

## Testing

Jest (`jest-expo`) + `@testing-library/react-native`; `react-native-svg` mocked.

- **`resolve-button-style.test.js`** (pure function — primary coverage): theme
  colors/border; light-brand fix (and its suppression); shape radii; each format
  layout; each size; every override; icon-fill selection; default fallback for
  missing/partial `styles`.
- **`markSvg` / provider-icons test:** mono fill applies the passed color;
  `multi` providers return multicolor markup; unknown provider → no mark.
- **`SocialButton.test.jsx`:** label shown for label/text formats, hidden in
  icon-only; icon hidden in `text`, shown otherwise; `onPress` fires with
  provider name.
- **`HikoSignin.test.jsx`** (existing — must keep passing): `hiko-provider-${name}`
  testID stays and press calls `login(name)`; extended to assert config `styles`
  flow through (e.g. `dark` theme → dark button bg).

## Backward compatibility & defaults

- `HikoSignin` public props unchanged; error ("Sign-in unavailable") and loading
  states unchanged.
- A `STYLE_DEFAULTS` mirror (theme `color`, shape `rounded`, format `icontext`,
  buttonSize `small`, iconSize `large`, divider `true`) makes the widget render
  correctly even if `styles` is absent or partial — the broker already applies
  defaults via `resolveStyles`, but the widget is defensive.
