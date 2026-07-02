import {
  markSvg,
  providerBrand,
  brandColor,
  hasIcon,
  isLightColor,
  darken,
} from "../src/ui/provider-icons.js";

describe("markSvg", () => {
  it("returns the full-color mark for a multicolor provider", () => {
    const svg = markSvg("google", { multicolor: true });
    expect(svg).toContain("<svg");
    expect(svg).toContain("#EA4335"); // one of Google's four colors
  });

  it("returns the brand-colored path for a single-color provider", () => {
    expect(markSvg("facebook", { multicolor: true })).toContain('fill="#1877F2"');
  });

  it("recolors the mono glyph to the requested fill", () => {
    expect(markSvg("facebook", { fill: "#ffffff" })).toContain('fill="#ffffff"');
  });

  it("returns an empty string for an unknown provider", () => {
    expect(markSvg("madeup", { multicolor: true })).toBe("");
  });
});

describe("provider metadata", () => {
  it("providerBrand strips the 'Continue with' prefix", () => {
    expect(providerBrand("facebook")).toBe("Facebook");
    expect(providerBrand("line")).toBe("LINE");
  });

  it("providerBrand echoes the raw name for an unknown provider", () => {
    expect(providerBrand("madeup")).toBe("madeup");
  });

  it("brandColor / hasIcon", () => {
    expect(brandColor("facebook")).toBe("#1877F2");
    expect(brandColor("madeup")).toBe("#444444");
    expect(hasIcon("google")).toBe(true);
    expect(hasIcon("madeup")).toBe(false);
  });
});

describe("color helpers", () => {
  it("isLightColor", () => {
    expect(isLightColor("#FFCD00")).toBe(true); // kakao yellow
    expect(isLightColor("#1877F2")).toBe(false); // facebook blue
  });

  it("darken mixes toward black", () => {
    expect(darken("#FFCD00", 0.3)).toBe("#b39000");
  });
});
