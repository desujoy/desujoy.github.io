export type Aircraft = {
  id: string;
  callsign: string;
  lat: number;
  lon: number;
  /** degrees clockwise from true north */
  track: number;
  /** ground speed in knots */
  gsKt: number;
  altFt: number;
  type: string;
};

/** Normalises an adsb.lol (`ac`) or adsb.fi (`aircraft`) response. Drops grounded aircraft and ones without a position. */
export function parseAircraft(json: unknown): Aircraft[] {
  const root = json as { ac?: unknown; aircraft?: unknown } | null;
  const list = root && typeof root === "object" ? (Array.isArray(root.ac) ? root.ac : Array.isArray(root.aircraft) ? root.aircraft : []) : [];
  const out: Aircraft[] = [];
  for (const a of list as Record<string, unknown>[]) {
    if (!a || typeof a.lat !== "number" || typeof a.lon !== "number") continue;
    if (a.alt_baro === "ground") continue;
    out.push({
      id: String(a.hex ?? `${a.lat},${a.lon}`),
      callsign: typeof a.flight === "string" ? a.flight.trim() : "",
      lat: a.lat,
      lon: a.lon,
      track: typeof a.track === "number" ? a.track : 0,
      gsKt: typeof a.gs === "number" ? a.gs : 0,
      altFt: typeof a.alt_baro === "number" ? a.alt_baro : 0,
      type: typeof a.t === "string" ? a.t : "",
    });
  }
  return out;
}

/** Web-mercator offset from `center`, in pixels of a 256px-tile map at `zoom` (east = +x, south = +y). */
export function project(lat: number, lon: number, center: { lat: number; lon: number }, zoom = 11, tile = 256) {
  const world = tile * 2 ** zoom;
  const px = (lng: number) => ((lng + 180) / 360) * world;
  const py = (la: number) => {
    const s = Math.sin((la * Math.PI) / 180);
    return (0.5 - Math.log((1 + s) / (1 - s)) / (4 * Math.PI)) * world;
  };
  return { x: px(lon) - px(center.lon), y: py(lat) - py(center.lat) };
}

const KT_TO_MS = 0.514444;
const M_PER_DEG_LAT = 111320;

/** Dead-reckons the position `seconds` ahead along the current track at the current ground speed. */
export function advance(a: Pick<Aircraft, "lat" | "lon" | "track" | "gsKt">, seconds: number) {
  const d = a.gsKt * KT_TO_MS * seconds;
  const rad = (a.track * Math.PI) / 180;
  const lat = a.lat + (d * Math.cos(rad)) / M_PER_DEG_LAT;
  const lon = a.lon + (d * Math.sin(rad)) / (M_PER_DEG_LAT * Math.cos((a.lat * Math.PI) / 180));
  return { lat, lon };
}

export type Pt = { x: number; y: number };
export type TrailSegment = { from: Pt; to: Pt; alpha: number };

/**
 * Turns a recorded path (oldest first, the plane's current position last) into the fading trail behind it:
 * segments walk back from the head until `maxLen` px is used up, each fading with its distance from the head.
 */
export function trailSegments(points: Pt[], maxLen: number): TrailSegment[] {
  const out: TrailSegment[] = [];
  let used = 0;
  for (let i = points.length - 1; i > 0 && used < maxLen; i--) {
    const from = points[i];
    let to = points[i - 1];
    const len = Math.hypot(to.x - from.x, to.y - from.y);
    if (len === 0) continue;
    const take = Math.min(len, maxLen - used);
    if (take < len) to = { x: from.x + ((to.x - from.x) * take) / len, y: from.y + ((to.y - from.y) * take) / len };
    out.push({ from, to, alpha: 1 - (used + take / 2) / maxLen });
    used += take;
  }
  return out;
}

/**
 * Reads a tar1090 `trace_recent_<hex>.json` (rows: [secondsSinceTimestamp, lat, lon, ...]) into the positions flown
 * during the last `windowSec` seconds (measured from the newest row), oldest first, at least `minGapSec` apart.
 */
export function parseTrace(json: unknown, windowSec: number, minGapSec: number): { lat: number; lon: number }[] {
  const rows = (json as { trace?: unknown } | null)?.trace;
  if (!Array.isArray(rows)) return [];
  const valid = rows.filter((r): r is [number, number, number] => Array.isArray(r) && typeof r[0] === "number" && typeof r[1] === "number" && typeof r[2] === "number");
  if (!valid.length) return [];
  const newest = valid[valid.length - 1][0];
  const out: { lat: number; lon: number }[] = [];
  let lastT = -Infinity;
  for (const [t, lat, lon] of valid) {
    if (t < newest - windowSec || t - lastT < minGapSec) continue;
    out.push({ lat, lon });
    lastT = t;
  }
  return out;
}

/** Drops trailing points that are ahead of `ref` for a plane flying on `trackDeg` (screen coordinates, y down). */
export function dropAhead(points: Pt[], ref: Pt, trackDeg: number): Pt[] {
  const rad = (trackDeg * Math.PI) / 180;
  const hx = Math.sin(rad), hy = -Math.cos(rad);
  const out = points.slice();
  while (out.length && (out[out.length - 1].x - ref.x) * hx + (out[out.length - 1].y - ref.y) * hy > 0) out.pop();
  return out;
}

export type RouteAirport = { code: string; lat: number; lon: number };

/** Reads the airports (in route order) from a vrs-standing-data route file: IATA code, falling back to ICAO. */
export function parseRoute(json: unknown): RouteAirport[] {
  const list = (json as { _airports?: unknown } | null)?._airports;
  if (!Array.isArray(list)) return [];
  const out: RouteAirport[] = [];
  for (const a of list as Record<string, unknown>[]) {
    const code = (typeof a?.iata === "string" && a.iata) || (typeof a?.icao === "string" && a.icao) || "";
    if (!code || typeof a.lat !== "number" || typeof a.lon !== "number") continue;
    out.push({ code, lat: a.lat, lon: a.lon });
  }
  return out;
}

/** "ORG-DST" for the leg of the route the plane is on: the consecutive airport pair whose line passes closest to it. */
export function routeLeg(airports: RouteAirport[], pos: { lat: number; lon: number }): string | null {
  if (airports.length < 2) return null;
  const k = Math.cos((pos.lat * Math.PI) / 180);
  let best = 0;
  let bestDist = Infinity;
  for (let i = 0; i < airports.length - 1; i++) {
    const ax = airports[i].lon * k, ay = airports[i].lat;
    const bx = airports[i + 1].lon * k, by = airports[i + 1].lat;
    const px = pos.lon * k, py = pos.lat;
    const len2 = (bx - ax) ** 2 + (by - ay) ** 2;
    const t = len2 === 0 ? 0 : Math.max(0, Math.min(1, ((px - ax) * (bx - ax) + (py - ay) * (by - ay)) / len2));
    const d = Math.hypot(px - (ax + t * (bx - ax)), py - (ay + t * (by - ay)));
    if (d < bestDist) { bestDist = d; best = i; }
  }
  return `${airports[best].code}-${airports[best + 1].code}`;
}
