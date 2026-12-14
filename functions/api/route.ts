import { parseRoute } from "../../src/lib/aircraft";

// Where a flight is going, from adsb.lol's public route "standing data" (schedule based, so not every callsign has one).
// Proxied so the browser never contacts the source; the callsign is validated so only that one URL shape is fetched.
const none = () => Response.json([], { headers: { "Cache-Control": "public, max-age=86400" } });

export async function onRequestGet(context: { request: Request }): Promise<Response> {
  const raw = new URL(context.request.url).searchParams.get("callsign") ?? "";
  if (!/^[a-z0-9]{2,8}$/i.test(raw)) return new Response("callsign must be 2-8 letters or digits", { status: 400 });
  const callsign = raw.toUpperCase();
  try {
    const res = await fetch(`https://vrs-standing-data.adsb.lol/routes/${callsign.slice(0, 2)}/${callsign}.json`, {
      headers: { "User-Agent": "sujoyde-portfolio" },
      signal: AbortSignal.timeout(5000),
    });
    // "No route known" is a normal answer: 200 with an empty list (a 404 would print red errors in visitors' consoles)
    if (res.status === 404) return none();
    if (!res.ok) throw new Error(`source ${res.status}`);
    const airports = parseRoute(await res.json());
    return airports.length < 2 ? none() : Response.json(airports, { headers: { "Cache-Control": "public, max-age=86400" } });
  } catch {
    return new Response("Route source unavailable", { status: 503 });
  }
}
