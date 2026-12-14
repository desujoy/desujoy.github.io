import { parseTrace } from "../../src/lib/aircraft";

// The recent track of one aircraft (its last couple of minutes), from adsb.lol's public trace files.
// Proxied so the browser never contacts the feed, and `hex` is validated so only that one fixed URL shape is ever fetched.
export async function onRequestGet(context: { request: Request }): Promise<Response> {
  const hex = new URL(context.request.url).searchParams.get("hex") ?? "";
  if (!/^[0-9a-f]{6}$/i.test(hex)) return new Response("hex must be a 6 character ICAO address", { status: 400 });
  const id = hex.toLowerCase();
  try {
    const res = await fetch(`https://adsb.lol/data/traces/${id.slice(-2)}/trace_recent_${id}.json`, {
      headers: { "User-Agent": "sujoyde-portfolio" },
      signal: AbortSignal.timeout(5000),
    });
    // no trace for this aircraft is a normal answer: 200 with an empty list (a 404 would print red errors in visitors' consoles)
    if (res.status === 404) return Response.json([], { headers: { "Cache-Control": "public, max-age=20" } });
    if (!res.ok) throw new Error(`feed ${res.status}`);
    const points = parseTrace(await res.json(), 150, 3);
    return Response.json(points, { headers: { "Cache-Control": "public, max-age=20" } });
  } catch {
    return new Response("Trace feed unavailable", { status: 503 });
  }
}
