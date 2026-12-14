export type WeatherKind = "clear" | "partly" | "cloudy" | "fog" | "drizzle" | "rain" | "thunder" | "snow";
export type Weather = { tempC: number; code: number; isDay: boolean };

/** The order the preview cycles through when the emoji is clicked (live weather comes after the last one). */
export const WEATHER_CYCLE: WeatherKind[] = ["clear", "partly", "cloudy", "fog", "drizzle", "rain", "thunder", "snow"];

const isNum = (v: unknown): v is number => typeof v === "number" && Number.isFinite(v);

/** Reads Open-Meteo's `current` block. Null when it is not a complete, usable reading. */
export function parseWeather(json: unknown): Weather | null {
  const c = (json as { current?: Record<string, unknown> } | null)?.current;
  if (!c || !isNum(c.temperature_2m) || !isNum(c.weather_code) || !isNum(c.is_day)) return null;
  return { tempC: Math.round(c.temperature_2m) || 0, code: c.weather_code, isDay: c.is_day === 1 }; // `|| 0` turns -0 into 0
}

/** WMO weather interpretation code -> the handful of skies this site knows how to show. */
export function weatherKind(code: number): WeatherKind {
  if (code === 2) return "partly";
  if (code === 3) return "cloudy";
  if (code === 45 || code === 48) return "fog";
  if (code >= 51 && code <= 57) return "drizzle";
  if ((code >= 61 && code <= 67) || (code >= 80 && code <= 82)) return "rain";
  if ((code >= 71 && code <= 77) || code === 85 || code === 86) return "snow";
  if (code >= 95 && code <= 99) return "thunder";
  return "clear"; // 0, 1 and anything unknown
}

// SVG line icons rather than emoji: they take the theme's text colour, so their contrast is right in light and dark.
const ICON: Record<WeatherKind, [day: string, night: string]> = {
  clear: ["lucide:sun", "lucide:moon"],
  partly: ["lucide:cloud-sun", "lucide:cloud-moon"],
  cloudy: ["lucide:cloud", "lucide:cloud"],
  fog: ["lucide:cloud-fog", "lucide:cloud-fog"],
  drizzle: ["lucide:cloud-drizzle", "lucide:cloud-drizzle"],
  rain: ["lucide:cloud-rain", "lucide:cloud-rain"],
  thunder: ["lucide:cloud-lightning", "lucide:cloud-lightning"],
  snow: ["lucide:snowflake", "lucide:snowflake"],
};
export const weatherIcon = (kind: WeatherKind, isDay: boolean): string => ICON[kind][isDay ? 0 : 1];
/** Every icon name above, once each: the page renders them all up front and shows the right one. */
export const WEATHER_ICONS: string[] = [...new Set(Object.values(ICON).flat())];

const LABEL: Record<WeatherKind, string> = { clear: "Clear", partly: "Partly cloudy", cloudy: "Cloudy", fog: "Fog", drizzle: "Drizzle", rain: "Rain", thunder: "Thunderstorm", snow: "Snow" };
export const kindLabel = (kind: WeatherKind): string => LABEL[kind];

// How each sky mutes the sun's glow: blend toward a grey of that weather, and dim.
const TINT: Record<WeatherKind, { mix: number; to: [number, number, number]; dim: number }> = {
  clear: { mix: 0, to: [0, 0, 0], dim: 1 },
  partly: { mix: 0.25, to: [150, 160, 175], dim: 0.85 },
  cloudy: { mix: 0.6, to: [150, 160, 175], dim: 0.6 },
  fog: { mix: 0.6, to: [205, 210, 220], dim: 0.7 },
  drizzle: { mix: 0.65, to: [120, 135, 160], dim: 0.55 },
  rain: { mix: 0.7, to: [105, 122, 150], dim: 0.5 },
  snow: { mix: 0.55, to: [200, 215, 235], dim: 0.7 },
  thunder: { mix: 0.7, to: [95, 85, 135], dim: 0.45 },
};

export function tintSky(c: { r: number; g: number; b: number; a: number }, kind: WeatherKind): { r: number; g: number; b: number; a: number } {
  const t = TINT[kind];
  const mix = (v: number, to: number) => Math.round(v + (to - v) * t.mix);
  return { r: mix(c.r, t.to[0]), g: mix(c.g, t.to[1]), b: mix(c.b, t.to[2]), a: Math.round(c.a * t.dim * 1000) / 1000 };
}

/** How much of each background effect a sky shows, 0 to 1 (flash: occasional lightning). */
export function effectsFor(kind: WeatherKind): { clouds: number; fog: number; rain: number; snow: number; flash: boolean } {
  const e = { clouds: 0, fog: 0, rain: 0, snow: 0, flash: false };
  switch (kind) {
    case "partly": e.clouds = 0.35; break;
    case "cloudy": e.clouds = 1; break;
    case "fog": e.clouds = 0.4; e.fog = 1; break;
    case "drizzle": e.clouds = 0.7; e.rain = 0.4; break;
    case "rain": e.clouds = 0.9; e.rain = 1; break;
    case "thunder": e.clouds = 1; e.rain = 1; e.flash = true; break;
    case "snow": e.clouds = 0.8; e.snow = 1; break;
  }
  return e;
}
