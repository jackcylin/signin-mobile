import { brandColor, isLightColor, darken, hasIcon } from "./provider-icons.js";

// Mirror of the broker's STYLE_DEFAULTS (../signin widget-config.server.js) so the
// widget renders correctly even if `styles` arrives absent or partial.
export const STYLE_DEFAULTS = {
  theme: "color",
  shape: "rounded",
  format: "icontext",
  buttonSize: "small",
  iconSize: "large",
  divider: true,
};

const THEMES = ["color", "dark", "light"];
const SHAPES = ["pill", "rounded", "square"];
const FORMATS = ["icontext", "center", "right", "text", "icon"];
const SIZES = ["small", "medium", "large"];
const WEIGHTS = ["400", "500", "600", "700"];

const RADIUS = { pill: 999, rounded: 8, square: 0 };
// rem→px at a 16px root, from ../signin hiko-signin.js render() + styles.js.
const SIZE = {
  small: { padV: 8, padH: 12, font: 14, iconPad: 5 },
  medium: { padV: 11, padH: 16, font: 16, iconPad: 8 },
  large: { padV: 15, padH: 20, font: 18, iconPad: 11 },
};
const ICON_SIZE = { small: 16, medium: 20, large: 26 };
const JUSTIFY = {
  icontext: "flex-start",
  center: "center",
  right: "space-between",
  text: "center",
};

const pick = (val, list, dflt) => (list.includes(val) ? val : dflt);
const isHex = (v) => /^#([0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/.test(String(v ?? "").trim());
const clampPx = (v, max) => {
  const n = Math.round(Number(v));
  return Number.isFinite(n) && n > 0 ? Math.min(n, max) : 0;
};
const isPlainWhite = (hex) => /^#(fff|ffffff)$/i.test(String(hex));

// The button-list container: a column for label formats, a centered wrapping row
// for the icon-only format. Mirrors .hs-social.
export function resolveContainer(styles) {
  const format = pick(styles?.format, FORMATS, STYLE_DEFAULTS.format);
  return format === "icon"
    ? { flexDirection: "row", flexWrap: "wrap", gap: 8, justifyContent: "center" }
    : { flexDirection: "column", rowGap: 8 };
}

// Resolve one provider button's presentation from the server `styles` config.
// Pure — no rendering — so the whole mapping is unit-testable. Returns the RN
// style objects plus the flags SocialButton needs to lay out icon + label.
export function resolveButtonStyle(styles, name) {
  const s = styles ?? {};
  const theme = pick(s.theme, THEMES, STYLE_DEFAULTS.theme);
  const shape = pick(s.shape, SHAPES, STYLE_DEFAULTS.shape);
  const format = pick(s.format, FORMATS, STYLE_DEFAULTS.format);
  const buttonSize = pick(s.buttonSize, SIZES, STYLE_DEFAULTS.buttonSize);
  const iconSizeKey = pick(s.iconSize, SIZES, STYLE_DEFAULTS.iconSize);
  const size = SIZE[buttonSize];

  const iconOnly = format === "icon";
  const known = hasIcon(name);
  // Icon-only hides the label — unless the provider has no mark, in which case we
  // fall back to the label so the button is never blank.
  const showLabel = !iconOnly || !known;
  const showIcon = format !== "text" && known;
  const iconSide = format === "right" ? "right" : "left";

  const brand = brandColor(name);
  const bgOverride = isHex(s.bgColor) ? s.bgColor.trim() : "";
  const borderWidth = clampPx(s.borderWidth, 8);
  const buttonHeight = clampPx(s.buttonHeight, 96);

  // Theme base: button background, label/icon text color, optional border.
  let bg;
  let textColor;
  let borderColor = "";
  let borderPx = 0;
  if (theme === "dark") {
    bg = "#1a1a1a";
    textColor = "#ffffff";
  } else if (theme === "light") {
    bg = "#ffffff";
    textColor = brand || "#111111";
    borderColor = "#e5e7eb";
    borderPx = 1;
  } else {
    bg = brand;
    textColor = "#ffffff";
  }

  // Light-brand-color fix (color theme, no custom bg): a light brand (Kakao/
  // Snapchat yellow) makes white text unreadable — use dark text + an on-brand
  // border, unless an explicit border override is set.
  if (theme === "color" && !bgOverride && isLightColor(brand)) {
    textColor = "#1a1a1a";
    if (!borderWidth) {
      borderColor = darken(brand, 0.3);
      borderPx = 1;
    }
  }

  // Custom background override: sets the button color and a contrasting text color.
  if (bgOverride) {
    bg = bgOverride;
    textColor = isLightColor(bgOverride) ? "#1a1a1a" : "#ffffff";
  }

  // Explicit border override beats the theme/brand border.
  if (borderWidth) {
    borderColor = isHex(s.borderColor) ? s.borderColor.trim() : "#cccccc";
    borderPx = borderWidth;
  }

  // Icon mark: label formats sit on a white chip → full color. Icon-only sits on
  // the button background → contrast mono (or full color on a plain-white button).
  let iconMulticolor = true;
  let iconFill = null;
  if (iconOnly) {
    if (isPlainWhite(bg)) {
      iconMulticolor = true;
    } else {
      iconMulticolor = false;
      iconFill = isLightColor(bg) ? "#1f1f1f" : "#ffffff";
    }
  }
  const iconSize = clampPx(s.iconPx, 48) || ICON_SIZE[iconSizeKey];

  const button = {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: bg,
    borderRadius: RADIUS[shape],
  };
  if (iconOnly) {
    button.justifyContent = "center";
    button.paddingVertical = size.iconPad;
    button.paddingHorizontal = size.iconPad;
    button.aspectRatio = 1;
  } else {
    button.justifyContent = JUSTIFY[format];
    button.paddingVertical = size.padV;
    button.paddingHorizontal = size.padH;
    button.columnGap = 8;
  }
  if (borderPx) {
    button.borderWidth = borderPx;
    button.borderColor = borderColor;
  }
  if (buttonHeight) button.minHeight = buttonHeight;

  const label = {
    fontSize: clampPx(s.labelPx, 32) || size.font,
    color: isHex(s.labelColor) ? s.labelColor.trim() : textColor,
  };
  if (WEIGHTS.includes(String(s.labelWeight))) label.fontWeight = String(s.labelWeight);

  const chip = iconOnly
    ? null
    : { backgroundColor: "#ffffff", borderRadius: 6, padding: 3 };

  return {
    button,
    label,
    chip,
    iconSize,
    iconFill,
    iconMulticolor,
    showIcon,
    showLabel,
    iconSide,
  };
}
