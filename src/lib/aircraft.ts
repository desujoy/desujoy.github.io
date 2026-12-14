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

const toRad = Math.PI / 180;
const unit = (lat: number, lon: number): [number, number, number] => [Math.cos(lat * toRad) * Math.cos(lon * toRad), Math.cos(lat * toRad) * Math.sin(lon * toRad), Math.sin(lat * toRad)];

/** Distance in km from a point to the great-circle arc between two airports. */
function kmFromArc(a: RouteAirport, b: RouteAirport, pos: { lat: number; lon: number }): number {
  const A = unit(a.lat, a.lon), B = unit(b.lat, b.lon), P = unit(pos.lat, pos.lon);
  const dot = (u: number[], v: number[]) => u[0] * v[0] + u[1] * v[1] + u[2] * v[2];
  const omega = Math.acos(Math.max(-1, Math.min(1, dot(A, B))));
  let best = Infinity;
  const steps = Math.max(2, Math.ceil((omega * 6371) / 25)); // a point every ~25 km along the arc
  for (let i = 0; i <= steps; i++) {
    const f = i / steps;
    const w = omega === 0 ? [0, 0] : [Math.sin((1 - f) * omega) / Math.sin(omega), Math.sin(f * omega) / Math.sin(omega)];
    const q = omega === 0 ? A : [w[0] * A[0] + w[1] * B[0], w[0] * A[1] + w[1] * B[1], w[0] * A[2] + w[1] * B[2]];
    best = Math.min(best, Math.acos(Math.max(-1, Math.min(1, dot(q, P)))) * 6371);
  }
  return best;
}

const legKm = (a: RouteAirport, b: RouteAirport) => {
  const A = unit(a.lat, a.lon), B = unit(b.lat, b.lon);
  return Math.acos(Math.max(-1, Math.min(1, A[0] * B[0] + A[1] * B[1] + A[2] * B[2]))) * 6371;
};

/**
 * "ORG-DST" for the leg of the route the plane is on: the consecutive airport pair whose great-circle arc passes closest to it.
 * Null when the plane is too far from that arc: it is not flying this route (a stale or reused callsign), and no route is
 * better than a wrong one. Long flights detour a lot around closed airspace and weather, so the allowance grows with the
 * leg: 10% of its length, between 150 and 600 km.
 */
export function routeLeg(airports: RouteAirport[], pos: { lat: number; lon: number }): string | null {
  if (airports.length < 2) return null;
  let best = 0;
  let bestKm = Infinity;
  for (let i = 0; i < airports.length - 1; i++) {
    const d = kmFromArc(airports[i], airports[i + 1], pos);
    if (d < bestKm) { bestKm = d; best = i; }
  }
  const allowance = Math.max(150, Math.min(600, legKm(airports[best], airports[best + 1]) * 0.1));
  return bestKm > allowance ? null : `${airports[best].code}-${airports[best + 1].code}`;
}

const airportOf = (a: unknown, iata: string, icao: string, lat: string, lon: string): RouteAirport | null => {
  const o = (a ?? {}) as Record<string, unknown>;
  const code = (typeof o[iata] === "string" && o[iata]) || (typeof o[icao] === "string" && o[icao]) || "";
  const la = o[lat], lo = o[lon];
  return code && typeof la === "number" && typeof lo === "number" ? { code: code as string, lat: la, lon: lo } : null;
};

/** Reads an adsbdb.com callsign answer: origin and destination with coordinates (IATA code, falling back to ICAO). */
export function parseAdsbdbRoute(json: unknown): RouteAirport[] {
  const fr = (json as { response?: { flightroute?: { origin?: unknown; destination?: unknown } } } | null)?.response?.flightroute;
  const out = [fr?.origin, fr?.destination].map((a) => airportOf(a, "iata_code", "icao_code", "latitude", "longitude"));
  return out.every((a) => a) ? (out as RouteAirport[]) : [];
}

/** Reads a hexdb.io route answer ("OMDB-VTBS"): the ICAO codes, in order. */
export function parseHexdbRoute(json: unknown): string[] {
  const r = (json as { route?: unknown } | null)?.route;
  return typeof r === "string" && /^[A-Z0-9]{3,4}(-[A-Z0-9]{3,4})+$/.test(r) ? r.split("-") : [];
}

/** Reads a hexdb.io airport answer: IATA code (ICAO if none) and coordinates. */
export function parseHexdbAirport(json: unknown): RouteAirport | null {
  return airportOf(json, "iata", "icao", "latitude", "longitude");
}
