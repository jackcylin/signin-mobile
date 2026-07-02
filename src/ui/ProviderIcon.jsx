import { View } from "react-native";
import { SvgXml } from "react-native-svg";
import { markSvg } from "./provider-icons.js";

// One provider brand mark. `multicolor` yields the full-color mark (label formats,
// on a white chip); otherwise the mono glyph is recolored to `fill` (icon-only
// contrast). `chipStyle` wraps the mark in the white chip for label formats.
export function ProviderIcon({ name, size, multicolor, fill, chipStyle }) {
  const xml = markSvg(name, { multicolor, fill });
  if (!xml) return null;
  const mark = (
    <SvgXml xml={xml} width={size} height={size} testID={`hiko-icon-${name}`} />
  );
  return chipStyle ? <View style={chipStyle}>{mark}</View> : mark;
}
