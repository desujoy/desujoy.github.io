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
