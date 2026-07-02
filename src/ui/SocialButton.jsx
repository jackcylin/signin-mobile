import { Pressable, Text } from "react-native";
import { ProviderIcon } from "./ProviderIcon.jsx";
import { resolveButtonStyle } from "./resolve-button-style.js";
import { providerBrand } from "./provider-icons.js";

// One social sign-in button, styled from the server `styles` config. Keeps the
// stable `hiko-provider-<name>` testID and calls onPress(name).
export function SocialButton({ name, styles, onPress, disabled }) {
  const st = resolveButtonStyle(styles, name);
  const label = `Continue with ${providerBrand(name)}`;

  const icon = st.showIcon ? (
    <ProviderIcon
      name={name}
      size={st.iconSize}
      multicolor={st.iconMulticolor}
      fill={st.iconFill}
      chipStyle={st.chip}
    />
  ) : null;
  const text = st.showLabel ? (
    <Text style={st.label} numberOfLines={1}>
      {label}
    </Text>
  ) : null;

  return (
    <Pressable
      testID={`hiko-provider-${name}`}
      onPress={() => onPress(name)}
      disabled={disabled}
      style={st.button}
      accessibilityRole="button"
      accessibilityLabel={label}
    >
      {st.iconSide === "right" ? (
        <>
          {text}
          {icon}
        </>
      ) : (
        <>
          {icon}
          {text}
        </>
      )}
    </Pressable>
  );
}
