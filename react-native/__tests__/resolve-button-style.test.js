import {
  resolveButtonStyle,
  resolveContainer,
} from "../src/ui/resolve-button-style.js";

// facebook (#1877F2) is a dark brand; kakao (#FFCD00) is a light brand.
const btn = (styles, name = "facebook") => resolveButtonStyle(styles, name);

describe("theme → colors", () => {
  it("color theme uses the brand color with white text (default)", () => {
    const s = btn(undefined);
    expect(s.button.backgroundColor).toBe("#1877F2");
    expect(s.label.color).toBe("#ffffff");
    expect(s.button.borderWidth).toBeUndefined();
  });

  it("dark theme uses a dark button with white text", () => {
    const s = btn({ theme: "dark" });
    expect(s.button.backgroundColor).toBe("#1a1a1a");
    expect(s.label.color).toBe("#ffffff");
  });

  it("light theme uses a white button, brand text, and a light border", () => {
    const s = btn({ theme: "light" });
    expect(s.button.backgroundColor).toBe("#ffffff");
    expect(s.label.color).toBe("#1877F2");
    expect(s.button.borderWidth).toBe(1);
    expect(s.button.borderColor).toBe("#e5e7eb");
  });
});

describe("light-brand-color fix", () => {
  it("gives a light brand dark text and an on-brand border in the color theme", () => {
    const s = btn(undefined, "kakao");
    expect(s.label.color).toBe("#1a1a1a");
    expect(s.button.borderColor).toBe("#b39000"); // darken(#FFCD00, 0.3)
    expect(s.button.borderWidth).toBe(1);
  });

  it("is suppressed (border) when an explicit border override is set", () => {
    const s = btn({ borderWidth: 2, borderColor: "#123456" }, "kakao");
    expect(s.label.color).toBe("#1a1a1a"); // dark text still applies
    expect(s.button.borderColor).toBe("#123456"); // override wins
    expect(s.button.borderWidth).toBe(2);
  });

  it("is suppressed when a custom background is set", () => {
    const s = btn({ bgColor: "#000000" }, "kakao");
    expect(s.button.backgroundColor).toBe("#000000");
    expect(s.label.color).toBe("#ffffff");
    expect(s.button.borderWidth).toBeUndefined();
  });
});

describe("shape → radius", () => {
  it.each([
    ["pill", 999],
    ["rounded", 8],
    ["square", 0],
  ])("%s → %d", (shape, radius) => {
    expect(btn({ shape }).button.borderRadius).toBe(radius);
  });
});

describe("format → layout", () => {
  it("icontext: icon left, label shown, flex-start", () => {
    const s = btn({ format: "icontext" });
    expect(s.button.justifyContent).toBe("flex-start");
    expect(s.showIcon).toBe(true);
    expect(s.showLabel).toBe(true);
    expect(s.iconSide).toBe("left");
  });

  it("center: centered", () => {
    expect(btn({ format: "center" }).button.justifyContent).toBe("center");
  });

  it("right: space-between with the icon on the right", () => {
    const s = btn({ format: "right" });
    expect(s.button.justifyContent).toBe("space-between");
    expect(s.iconSide).toBe("right");
  });

  it("text: no icon", () => {
    const s = btn({ format: "text" });
    expect(s.showIcon).toBe(false);
    expect(s.showLabel).toBe(true);
  });

  it("icon: icon-only square, no label, no chip", () => {
    const s = btn({ format: "icon" });
    expect(s.showLabel).toBe(false);
    expect(s.showIcon).toBe(true);
    expect(s.chip).toBeNull();
    expect(s.button.aspectRatio).toBe(1);
  });

  it("icon-only falls back to a label for an unknown provider", () => {
    const s = resolveButtonStyle({ format: "icon" }, "madeup");
    expect(s.showLabel).toBe(true);
    expect(s.showIcon).toBe(false);
  });
});

describe("size → px", () => {
  it("small (default) padding/font/icon", () => {
    const s = btn(undefined);
    expect(s.button.paddingVertical).toBe(8);
    expect(s.button.paddingHorizontal).toBe(12);
    expect(s.label.fontSize).toBe(14);
    expect(s.iconSize).toBe(26); // iconSize default "large"
  });

  it("medium and large scale up", () => {
    expect(btn({ buttonSize: "medium" }).label.fontSize).toBe(16);
    const l = btn({ buttonSize: "large" });
    expect(l.button.paddingVertical).toBe(15);
    expect(l.label.fontSize).toBe(18);
  });

  it("iconSize preset maps small/medium/large", () => {
    expect(btn({ iconSize: "small" }).iconSize).toBe(16);
    expect(btn({ iconSize: "medium" }).iconSize).toBe(20);
  });
});

describe("overrides", () => {
  it("bgColor sets background and a contrasting text color", () => {
    expect(btn({ bgColor: "#ffffff" }).label.color).toBe("#1a1a1a");
    expect(btn({ bgColor: "#111111" }).label.color).toBe("#ffffff");
  });

  it("borderWidth + borderColor", () => {
    const s = btn({ borderWidth: 3, borderColor: "#abcdef" });
    expect(s.button.borderWidth).toBe(3);
    expect(s.button.borderColor).toBe("#abcdef");
  });

  it("buttonHeight → minHeight", () => {
    expect(btn({ buttonHeight: 60 }).button.minHeight).toBe(60);
  });

  it("iconPx overrides the preset icon size", () => {
    expect(btn({ iconPx: 40 }).iconSize).toBe(40);
  });

  it("label typography overrides", () => {
    const s = btn({ labelPx: 22, labelWeight: "700", labelColor: "#ff0000" });
    expect(s.label.fontSize).toBe(22);
    expect(s.label.fontWeight).toBe("700");
    expect(s.label.color).toBe("#ff0000");
  });

  it("ignores out-of-range / invalid overrides (broker already clamps)", () => {
    const s = btn({ borderWidth: 0, bgColor: "notahex", labelWeight: "999" });
    expect(s.button.borderWidth).toBeUndefined();
    expect(s.button.backgroundColor).toBe("#1877F2");
    expect(s.label.fontWeight).toBeUndefined();
  });
});

describe("icon fill selection (icon-only)", () => {
  it("dark button → white mono mark", () => {
    const s = btn({ format: "icon", theme: "dark" });
    expect(s.iconMulticolor).toBe(false);
    expect(s.iconFill).toBe("#ffffff");
  });

  it("plain-white button → full-color mark", () => {
    const s = btn({ format: "icon", theme: "light" });
    expect(s.iconMulticolor).toBe(true);
  });

  it("light (non-white) button → dark mono mark", () => {
    const s = resolveButtonStyle({ format: "icon" }, "kakao"); // yellow bg
    expect(s.iconMulticolor).toBe(false);
    expect(s.iconFill).toBe("#1f1f1f");
  });

  it("label formats always request the full-color mark on a chip", () => {
    const s = btn({ format: "icontext" });
    expect(s.iconMulticolor).toBe(true);
    expect(s.chip).toMatchObject({ backgroundColor: "#ffffff" });
  });
});

describe("resolveContainer", () => {
  it("defaults to a column", () => {
    expect(resolveContainer(undefined)).toMatchObject({ flexDirection: "column" });
  });

  it("icon-only wraps in a centered row", () => {
    expect(resolveContainer({ format: "icon" })).toMatchObject({
      flexDirection: "row",
      flexWrap: "wrap",
    });
  });
});
