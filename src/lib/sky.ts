const RAD = Math.PI / 180;
const mod = (x: number, m: number) => ((x % m) + m) % m;

/** Where the sun is for an observer: altitude in degrees above the horizon, hour angle in radians (negative = morning). */
export function sunPosition(date: Date, lat: number, lon: number): { altitude: number; hourAngle: number } {
  const n = date.getTime() / 86_400_000 + 2440587.5 - 2451545.0; // days since J2000
  const L = mod(280.46 + 0.9856474 * n, 360);
  const g = mod(357.528 + 0.9856003 * n, 360) * RAD;
  const lambda = (L + 1.915 * Math.sin(g) + 0.02 * Math.sin(2 * g)) * RAD; // ecliptic longitude
  const eps = (23.439 - 0.0000004 * n) * RAD;
  const dec = Math.asin(Math.sin(eps) * Math.sin(lambda));
  const ra = Math.atan2(Math.cos(eps) * Math.sin(lambda), Math.cos(lambda));
  const gmst = mod(18.697374558 + 24.06570982441908 * n, 24) * 15; // degrees
  let h = mod(gmst + lon - ra / RAD + 180, 360) - 180; // -180..180
  h *= RAD;
  const sinAlt = Math.sin(lat * RAD) * Math.sin(dec) + Math.cos(lat * RAD) * Math.cos(dec) * Math.cos(h);
  return { altitude: Math.asin(Math.max(-1, Math.min(1, sinAlt))) / RAD, hourAngle: h };
}

// Glow colour by sun altitude: pale blue by day, gold and rose around the horizon, violet then indigo as night falls.
// Stops are spaced so no channel moves more than a few units per half degree: the tone never jumps.
const STOPS: { alt: number; r: number; g: number; b: number; a: number }[] = [
  { alt: 90, r: 150, g: 195, b: 255, a: 0.5 },
  { alt: 30, r: 165, g: 205, b: 255, a: 0.55 },
  { alt: 10, r: 255, g: 214, b: 150, a: 0.75 },
  { alt: 0, r: 255, g: 170, b: 120, a: 0.95 },
  { alt: -4, r: 255, g: 120, b: 150, a: 0.9 },
  { alt: -10, r: 150, g: 110, b: 220, a: 0.75 },
  { alt: -16, r: 70, g: 80, b: 190, a: 0.55 },
  { alt: -26, r: 40, g: 55, b: 150, a: 0.45 },
  { alt: -90, r: 40, g: 55, b: 150, a: 0.45 },
];

export function skyColor(altitude: number): { r: number; g: number; b: number; a: number } {
  const alt = Math.max(-90, Math.min(90, altitude));
  let i = 0;
  while (i < STOPS.length - 2 && alt < STOPS[i + 1].alt) i++;
  const hi = STOPS[i], lo = STOPS[i + 1];
  const t = hi.alt === lo.alt ? 0 : (hi.alt - alt) / (hi.alt - lo.alt);
  const mix = (a: number, b: number) => a + (b - a) * t;
  return { r: Math.round(mix(hi.r, lo.r)), g: Math.round(mix(hi.g, lo.g)), b: Math.round(mix(hi.b, lo.b)), a: Math.round(mix(hi.a, lo.a) * 1000) / 1000 };
}

/** 0 until the sun is 6 degrees below the horizon (civil twilight), fully 1 at 18 degrees below (astronomical night). */
export function starLevel(altitude: number): number {
  return Math.max(0, Math.min(1, (-6 - altitude) / 12));
}

export function skyPhase(altitude: number, rising: boolean): string {
  if (altitude >= 45) return "Midday";
  if (altitude >= 6) return rising ? "Morning" : "Afternoon";
  if (altitude >= 0) return rising ? "Sunrise" : "Golden hour";
  if (altitude >= -6) return rising ? "Dawn" : "Sunset";
  if (altitude >= -18) return rising ? "Before dawn" : "Dusk";
  return "Night";
}
