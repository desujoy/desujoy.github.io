import { describe, it, expect } from "vitest";
import { sunPosition, skyColor, starLevel, skyPhase } from "../src/lib/sky";

const KOLKATA = { lat: 22.65, lon: 88.34 };
const at = (iso: string) => sunPosition(new Date(iso), KOLKATA.lat, KOLKATA.lon);
/** altitude samples every 10 minutes across a full day starting at `startIso` (UTC) */
const day = (startIso: string) => Array.from({ length: 145 }, (_, i) => at(new Date(Date.parse(startIso) + i * 600_000).toISOString()).altitude);

describe("sunPosition", () => {
  it("peaks almost overhead at the June solstice (90 - |lat - 23.44| degrees)", () => {
    const max = Math.max(...day("2026-06-20T12:00:00Z"));
    expect(max).toBeGreaterThan(87.5);
    expect(max).toBeLessThan(90);
  });
  it("peaks about 44 degrees at the December solstice (90 - lat - 23.44)", () => {
    const max = Math.max(...day("2026-12-20T12:00:00Z"));
    expect(max).toBeGreaterThan(42.5);
    expect(max).toBeLessThan(45.5);
  });
  it("bottoms out near -44 degrees at the June solstice (lat + 23.44 - 90)", () => {
    const min = Math.min(...day("2026-06-20T12:00:00Z"));
    expect(min).toBeGreaterThan(-46);
    expect(min).toBeLessThan(-42);
  });
  it("is dark before dawn and bright after, around local sunrise (about 04:55 IST in June)", () => {
    expect(at("2026-06-20T22:30:00Z").altitude).toBeLessThan(0); // 04:00 IST
    expect(at("2026-06-21T01:00:00Z").altitude).toBeGreaterThan(10); // 06:30 IST
  });
  it("has a negative hour angle in the morning (sun in the east) and a positive one in the afternoon", () => {
    expect(at("2026-06-21T01:00:00Z").hourAngle).toBeLessThan(0);
    expect(at("2026-06-21T10:00:00Z").hourAngle).toBeGreaterThan(0);
  });
  it("puts solar noon close to 11:50 IST in June (hour angle about 0 at 06:20 UTC)", () => {
    expect(Math.abs(at("2026-06-21T06:10:00Z").hourAngle)).toBeLessThan(0.05); // radians, about 12 minutes
  });
});

describe("skyColor", () => {
  it("is cool and blue in full daylight, warm at sunrise or sunset, deep blue at night", () => {
    const d = skyColor(60), s = skyColor(0), n = skyColor(-40);
    expect(d.b).toBeGreaterThan(d.r);
    expect(s.r).toBeGreaterThan(s.b);
    expect(s.r).toBeGreaterThan(s.g);
    expect(n.b).toBeGreaterThan(n.r);
  });
  it("always returns whole 0-255 channels and a strength between 0 and 1", () => {
    for (let alt = -90; alt <= 90; alt += 1) {
      const c = skyColor(alt);
      for (const v of [c.r, c.g, c.b]) { expect(Number.isInteger(v)).toBe(true); expect(v).toBeGreaterThanOrEqual(0); expect(v).toBeLessThanOrEqual(255); }
      expect(c.a).toBeGreaterThanOrEqual(0);
      expect(c.a).toBeLessThanOrEqual(1);
    }
  });
  it("changes smoothly: no visible jump between neighbouring altitudes", () => {
    let prev = skyColor(-90);
    for (let alt = -89.5; alt <= 90; alt += 0.5) {
      const c = skyColor(alt);
      expect(Math.max(Math.abs(c.r - prev.r), Math.abs(c.g - prev.g), Math.abs(c.b - prev.b))).toBeLessThanOrEqual(12);
      expect(Math.abs(c.a - prev.a)).toBeLessThanOrEqual(0.05);
      prev = c;
    }
  });
});

describe("starLevel", () => {
  it("is 0 in daylight and twilight, 1 in full night, and ramps in between", () => {
    expect(starLevel(30)).toBe(0);
    expect(starLevel(0)).toBe(0);
    expect(starLevel(-6)).toBe(0);
    expect(starLevel(-12)).toBeCloseTo(0.5, 6);
    expect(starLevel(-18)).toBe(1);
    expect(starLevel(-40)).toBe(1);
  });
  it("never decreases as the sky gets darker", () => {
    let prev = starLevel(90);
    for (let alt = 89; alt >= -90; alt--) { const v = starLevel(alt); expect(v).toBeGreaterThanOrEqual(prev); prev = v; }
  });
});

describe("skyPhase", () => {
  it("names the time of day from the sun's height and direction", () => {
    expect(skyPhase(60, true)).toBe("Midday");
    expect(skyPhase(20, true)).toBe("Morning");
    expect(skyPhase(20, false)).toBe("Afternoon");
    expect(skyPhase(3, true)).toBe("Sunrise");
    expect(skyPhase(3, false)).toBe("Golden hour");
    expect(skyPhase(-3, true)).toBe("Dawn");
    expect(skyPhase(-3, false)).toBe("Sunset");
    expect(skyPhase(-12, true)).toBe("Before dawn");
    expect(skyPhase(-12, false)).toBe("Dusk");
    expect(skyPhase(-30, true)).toBe("Night");
    expect(skyPhase(-30, false)).toBe("Night");
  });
});
