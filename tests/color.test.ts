import { describe, it, expect } from "vitest";
import { contrast, readableOn } from "../src/lib/color";

describe("contrast", () => {
  it("is 21 for black on white and 1 for identical colours", () => {
    expect(contrast("000000", "ffffff")).toBeCloseTo(21, 1);
    expect(contrast("336699", "336699")).toBeCloseTo(1, 5);
  });
  it("accepts a leading # and is symmetric", () => {
    expect(contrast("#ffffff", "000000")).toBeCloseTo(contrast("000000", "#ffffff"), 5);
  });
});

describe("readableOn", () => {
  const dark = "111114", light = "ffffff";
  it("keeps a colour that is already readable", () => {
    expect(readableOn("00ADD8", dark)).toBe("#00add8"); // Go blue on dark
    expect(readableOn("3776AB", light)).toBe("#3776ab"); // Python blue on white
  });
  it("lightens a too-dark brand colour on a dark background (Rust and Kafka are near black)", () => {
    for (const hex of ["000000", "231F20"]) {
      const out = readableOn(hex, dark);
      expect(contrast(out, dark)).toBeGreaterThanOrEqual(3);
    }
  });
  it("darkens a too-pale brand colour on a light background", () => {
    const out = readableOn("FFE873", light);
    expect(contrast(out, light)).toBeGreaterThanOrEqual(3);
    expect(out).not.toBe("#ffe873");
  });
  it("stays close to the brand hue when it adjusts (blue stays blue)", () => {
    const out = readableOn("1A3C8C", dark);
    const [r, g, b] = [1, 3, 5].map((i) => parseInt(out.slice(i, i + 2), 16));
    expect(b).toBeGreaterThan(r);
    expect(contrast(out, dark)).toBeGreaterThanOrEqual(3);
  });
});
