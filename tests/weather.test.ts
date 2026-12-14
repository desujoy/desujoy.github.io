import { describe, it, expect } from "vitest";
import { previewOrder } from "../src/lib/weatherStore";
import { getIcon } from "../src/lib/icons";
import { parseWeather, weatherKind, weatherIcon, WEATHER_ICONS, kindLabel, tintSky, effectsFor, WEATHER_CYCLE, type WeatherKind } from "../src/lib/weather";

describe("parseWeather", () => {
  it("reads the current conditions and rounds the temperature to a whole degree", () => {
    expect(parseWeather({ current: { temperature_2m: 28.6, weather_code: 2, is_day: 1 } })).toEqual({ tempC: 29, code: 2, isDay: true });
    expect(parseWeather({ current: { temperature_2m: 25.1, weather_code: 0, is_day: 0 } })).toEqual({ tempC: 25, code: 0, isDay: false });
  });
  it("keeps a negative or zero temperature (and never prints -0)", () => {
    expect(parseWeather({ current: { temperature_2m: -3.4, weather_code: 71, is_day: 1 } })?.tempC).toBe(-3);
    expect(Object.is(parseWeather({ current: { temperature_2m: -0.2, weather_code: 0, is_day: 1 } })?.tempC, -0)).toBe(false);
  });
  it("is null for anything that is not a usable reading", () => {
    for (const bad of [null, undefined, {}, "x", { current: {} }, { current: { temperature_2m: "hot", weather_code: 0, is_day: 1 } }, { current: { temperature_2m: 20, weather_code: null, is_day: 1 } }, { current: { temperature_2m: NaN, weather_code: 0, is_day: 1 } }]) {
      expect(parseWeather(bad)).toBeNull();
    }
  });
});

describe("weatherKind", () => {
  it.each([
    [0, "clear"], [1, "clear"], [2, "partly"], [3, "cloudy"], [45, "fog"], [48, "fog"],
    [51, "drizzle"], [55, "drizzle"], [57, "drizzle"], [61, "rain"], [65, "rain"], [67, "rain"], [80, "rain"], [82, "rain"],
    [71, "snow"], [75, "snow"], [77, "snow"], [85, "snow"], [86, "snow"], [95, "thunder"], [96, "thunder"], [99, "thunder"],
  ] as [number, WeatherKind][])("WMO code %i is %s", (code, kind) => expect(weatherKind(code)).toBe(kind));
  it("treats an unknown code as clear rather than inventing weather", () => {
    expect(weatherKind(1234)).toBe("clear");
  });
});

describe("weatherIcon and kindLabel", () => {
  // SVG icons (not emoji) so they take the text colour of the theme and keep their contrast in light and dark
  it("has a day and a night icon for every kind, and each one is a real icon", () => {
    for (const k of WEATHER_CYCLE) {
      for (const day of [true, false]) {
        const name = weatherIcon(k, day);
        expect(name.startsWith("lucide:")).toBe(true);
        expect(getIcon(name), `${name} should exist`).not.toBeNull();
      }
      expect(kindLabel(k).length).toBeGreaterThan(0);
    }
  });
  it("picks the obvious glyph", () => {
    expect(weatherIcon("clear", true)).toBe("lucide:sun");
    expect(weatherIcon("clear", false)).toBe("lucide:moon");
    expect(weatherIcon("partly", true)).toBe("lucide:cloud-sun");
    expect(weatherIcon("partly", false)).toBe("lucide:cloud-moon");
    expect(weatherIcon("cloudy", true)).toBe("lucide:cloud");
    expect(weatherIcon("fog", true)).toBe("lucide:cloud-fog");
    expect(weatherIcon("drizzle", true)).toBe("lucide:cloud-drizzle");
    expect(weatherIcon("rain", false)).toBe("lucide:cloud-rain");
    expect(weatherIcon("thunder", true)).toBe("lucide:cloud-lightning");
    expect(weatherIcon("snow", true)).toBe("lucide:snowflake");
  });
  it("lists every icon the page needs to pre-render, once each", () => {
    const used = new Set<string>();
    for (const k of WEATHER_CYCLE) { used.add(weatherIcon(k, true)); used.add(weatherIcon(k, false)); }
    expect([...WEATHER_ICONS].sort()).toEqual([...used].sort());
    expect(new Set(WEATHER_ICONS).size).toBe(WEATHER_ICONS.length);
  });
  it("cycles through every kind exactly once", () => {
    expect([...WEATHER_CYCLE].sort()).toEqual(["clear", "cloudy", "drizzle", "fog", "partly", "rain", "snow", "thunder"]);
  });
});

describe("tintSky", () => {
  const warm = { r: 255, g: 170, b: 120, a: 0.95 };
  const spread = (c: { r: number; g: number; b: number }) => Math.max(c.r, c.g, c.b) - Math.min(c.r, c.g, c.b);
  it("leaves a clear sky untouched", () => {
    expect(tintSky(warm, "clear")).toEqual(warm);
  });
  it("dims the glow more the heavier the weather gets", () => {
    const a = (k: WeatherKind) => tintSky(warm, k).a;
    expect(a("partly")).toBeLessThan(warm.a);
    expect(a("cloudy")).toBeLessThan(a("partly"));
    expect(a("rain")).toBeLessThan(a("cloudy"));
    expect(a("thunder")).toBeLessThan(a("cloudy"));
  });
  it("washes the colour out under cloud, so a golden sunset turns grey instead of staying orange", () => {
    expect(spread(tintSky(warm, "cloudy"))).toBeLessThan(spread(warm));
    expect(spread(tintSky(warm, "rain"))).toBeLessThanOrEqual(spread(tintSky(warm, "cloudy")));
  });
  it("always gives whole 0-255 channels and a strength between 0 and 1, for every kind", () => {
    for (const k of WEATHER_CYCLE) {
      const c = tintSky({ r: 255, g: 255, b: 255, a: 1 }, k);
      for (const v of [c.r, c.g, c.b]) { expect(Number.isInteger(v)).toBe(true); expect(v).toBeGreaterThanOrEqual(0); expect(v).toBeLessThanOrEqual(255); }
      expect(c.a).toBeGreaterThanOrEqual(0);
      expect(c.a).toBeLessThanOrEqual(1);
    }
  });
});

describe("effectsFor", () => {
  it("shows nothing for a clear sky", () => {
    expect(effectsFor("clear")).toEqual({ clouds: 0, fog: 0, rain: 0, snow: 0, flash: false });
  });
  it("matches each kind to its particular effects", () => {
    expect(effectsFor("partly").clouds).toBeGreaterThan(0);
    expect(effectsFor("partly").clouds).toBeLessThan(effectsFor("cloudy").clouds);
    expect(effectsFor("fog").fog).toBe(1);
    expect(effectsFor("drizzle").rain).toBeGreaterThan(0);
    expect(effectsFor("drizzle").rain).toBeLessThan(effectsFor("rain").rain);
    expect(effectsFor("snow").snow).toBe(1);
    expect(effectsFor("snow").rain).toBe(0);
  });
  it("only a thunderstorm flashes, and it also rains", () => {
    for (const k of WEATHER_CYCLE) expect(effectsFor(k).flash).toBe(k === "thunder");
    expect(effectsFor("thunder").rain).toBeGreaterThan(0);
  });
});

describe("previewOrder", () => {
  it("starts just after the real weather and never includes it, so every click changes the sky", () => {
    expect(previewOrder("clear")).toEqual(["partly", "cloudy", "fog", "drizzle", "rain", "thunder", "snow"]);
    expect(previewOrder("rain")).toEqual(["thunder", "snow", "clear", "partly", "cloudy", "fog", "drizzle"]);
    for (const k of WEATHER_CYCLE) {
      const o = previewOrder(k);
      expect(o).not.toContain(k);
      expect(o).toHaveLength(WEATHER_CYCLE.length - 1);
    }
  });
});
