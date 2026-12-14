import { parseRoute, parseAdsbdbRoute, parseHexdbRoute, parseHexdbAirport, type RouteAirport } from "../../src/lib/aircraft";

// Where a flight is going. adsb.lol's public route "standing data" is asked first (schedule based, so not every callsign has one);
// then adsbdb.com, then hexdb.io. Proxied so the browser never contacts a source; the callsign is validated so only known URL shapes are fetched.
// The page checks every answer against where the plane really is, so a stale record is dropped there rather than shown.
const reply = (airports: RouteAirport[]) => Response.json(airports, { headers: { "Cache-Control": "public, max-age=86400" } });
const headers = { "User-Agent": "sujoyde-portfolio" };

// A provider returns its airports (empty = does not know this flight) or throws when it could not be asked.
async function getJson(url: string): Promise<unknown | null> {
  const res = await fetch(url, { headers, signal: AbortSignal.timeout(5000) });
  // "no route known" is a normal answer (a 404 would print red errors in visitors' consoles, so ours is a 200 []).
  if (res.status === 404) return null;
  if (!res.ok) throw new Error(`source ${res.status}`);
  return res.json();
}

const providers: ((callsign: string) => Promise<RouteAirport[]>)[] = [
  async (cs) => parseRoute(await getJson(`https://vrs-standing-data.adsb.lol/routes/${cs.slice(0, 2)}/${cs}.json`)),
  async (cs) => parseAdsbdbRoute(await getJson(`https://api.adsbdb.com/v0/callsign/${cs}`)),
  async (cs) => {
    const codes = parseHexdbRoute(await getJson(`https://hexdb.io/api/v1/route/icao/${cs}`));
    const airports = await Promise.all(codes.map(async (c) => parseHexdbAirport(await getJson(`https://hexdb.io/api/v1/airport/icao/${c}`))));
    return airports.every((a) => a) ? (airports as RouteAirport[]) : [];
  },
];

export async function onRequestGet(context: { request: Request }): Promise<Response> {
  const raw = new URL(context.request.url).searchParams.get("callsign") ?? "";
  if (!/^[a-z0-9]{2,8}$/i.test(raw)) return new Response("callsign must be 2-8 letters or digits", { status: 400 });
  const callsign = raw.toUpperCase();
  let answered = false;
  for (const ask of providers) {
    try {
      const airports = await ask(callsign);
      answered = true;
      if (airports.length >= 2) return reply(airports);
    } catch {
      /* this provider is down: try the next */
    }
  }
  return answered ? reply([]) : new Response("Route source unavailable", { status: 503 });
}
