import { parseAircraft } from "../../src/lib/aircraft";

// Live ADS-B feeds (free, no key). The browser cannot call them directly (no CORS headers), and proxying
// keeps visitors' IP addresses away from third parties and the request volume on the free feeds low.
const FEEDS = [
  "https://api.adsb.lol/v2/point/22.65/88.34/60",
  "https://opendata.adsb.fi/api/v2/lat/22.65/lon/88.34/dist/60",
];

async function fromFeed(url: string) {
  const res = await fetch(url, { headers: { "User-Agent": "sujoyde-portfolio" }, signal: AbortSignal.timeout(5000) });
  if (!res.ok) throw new Error(`feed ${res.status}`);
  return parseAircraft(await res.json());
}

export async function onRequestGet(context: { request: Request }): Promise<Response> {
  const cache = typeof caches !== "undefined" ? (caches as unknown as { default?: Cache }).default : undefined;
  const key = new Request(new URL("/api/aircraft", context.request.url).href);
  const hit = await cache?.match(key);
  if (hit) return hit;

  for (const feed of FEEDS) {
    try {
      const res = Response.json(await fromFeed(feed), { headers: { "Cache-Control": "public, max-age=10" } });
      await cache?.put(key, res.clone());
      return res;
    } catch {
      // try the next feed
    }
  }
  return new Response("No live aircraft feed available", { status: 503 });
}
