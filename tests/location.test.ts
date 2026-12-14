import { describe, it, expect } from "vitest";
import { profile } from "../src/data/profile";

const decimals = (n: number) => (String(n).split(".")[1] ?? "").length;

describe("map location", () => {
  it("has city-level coordinates for Kolkata", () => {
    const { lat, lng } = profile.location.coords;
    expect(lat).toBeGreaterThan(22.4);
    expect(lat).toBeLessThan(22.7);
    expect(lng).toBeGreaterThan(88.2);
    expect(lng).toBeLessThan(88.5);
  });
  it("is rounded to 2 decimals (about 1 km) so it never pinpoints a home", () => {
    const { lat, lng } = profile.location.coords;
    expect(decimals(lat)).toBeLessThanOrEqual(2);
    expect(decimals(lng)).toBeLessThanOrEqual(2);
  });
});
