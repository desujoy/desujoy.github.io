import { describe, it, expect, vi, afterEach } from "vitest";
import { onRequestGet } from "../functions/api/route";

const route = { callsign: "IGO6729", _airport_codes_iata: "GAU-CCU", _airports: [{ iata: "GAU", icao: "VEGT", lat: 26.1, lon: 91.58 }, { iata: "CCU", icao: "VECC", lat: 22.65, lon: 88.44 }] };
const call = (qs: string) => onRequestGet({ request: new Request(`https://x.test/api/route${qs}`) });

afterEach(() => vi.unstubAllGlobals());

describe("GET /api/route", () => {
  it("rejects a missing or malformed callsign without calling out", async () => {
    const f = vi.fn();
    vi.stubGlobal("fetch", f);
    for (const qs of ["", "?callsign=", "?callsign=A", "?callsign=../../x", "?callsign=IGO 6729", "?callsign=ABCDEFGHIJ"]) {
      expect((await call(qs)).status).toBe(400);
    }
    expect(f).not.toHaveBeenCalled();
  });
  it("looks the callsign up in the standing data folder for its first two letters and returns the airports", async () => {
    const f = vi.fn(async () => new Response(JSON.stringify(route)));
    vi.stubGlobal("fetch", f);
    const res = await call("?callsign=igo6729");
    expect(res.status).toBe(200);
    expect((f.mock.calls[0] as unknown as [string])[0]).toBe("https://vrs-standing-data.adsb.lol/routes/IG/IGO6729.json");
    expect(res.headers.get("Cache-Control")).toBe("public, max-age=86400");
    expect(await res.json()).toEqual([{ code: "GAU", lat: 26.1, lon: 91.58 }, { code: "CCU", lat: 22.65, lon: 88.44 }]);
  });
  // "nothing known" is a normal answer, not an error: a 404 would show up as red noise in every visitor's console
  it("answers 200 with an empty list for a callsign with no known route", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => new Response("<html>Page not found</html>", { status: 404 })));
    const res = await call("?callsign=EVA067");
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual([]);
    expect(res.headers.get("Cache-Control")).toBe("public, max-age=86400");
  });
  it("answers 200 with an empty list when the file has no usable airports", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => new Response(JSON.stringify({ _airports: [] }))));
    const res = await call("?callsign=IGO6729");
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual([]);
  });
  it("returns 503 when the source is unreachable or sends invalid JSON", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => { throw new TypeError("network"); }));
    expect((await call("?callsign=IGO6729")).status).toBe(503);
    vi.stubGlobal("fetch", vi.fn(async () => new Response("<html>")));
    expect((await call("?callsign=IGO6729")).status).toBe(503);
  });
  describe("fallback providers", () => {
    const at = (map: Record<string, () => Response>) => vi.fn(async (u: string) => {
      for (const [k, v] of Object.entries(map)) if (u.includes(k)) return v();
      throw new TypeError("unexpected " + u);
    });
    const notFound = () => new Response("nope", { status: 404 });
    const adsbdb = { response: { flightroute: { origin: { iata_code: "MFM", latitude: 22.15, longitude: 113.59 }, destination: { iata_code: "KHI", latitude: 24.9, longitude: 67.16 } } } };
    it("asks adsbdb when the standing data has no route", async () => {
      const f = at({ "vrs-standing-data": notFound, "api.adsbdb.com/v0/callsign/PVV8652": () => new Response(JSON.stringify(adsbdb)) });
      vi.stubGlobal("fetch", f);
      const res = await call("?callsign=PVV8652");
      expect(await res.json()).toEqual([{ code: "MFM", lat: 22.15, lon: 113.59 }, { code: "KHI", lat: 24.9, lon: 67.16 }]);
    });
    it("asks hexdb (route, then each airport) when the first two have nothing", async () => {
      const f = at({
        "vrs-standing-data": notFound,
        "api.adsbdb.com": () => new Response(JSON.stringify({ response: "unknown callsign" })),
        "hexdb.io/api/v1/route/icao/PVV8652": () => new Response(JSON.stringify({ route: "OMDB-VTBS" })),
        "airport/icao/OMDB": () => new Response(JSON.stringify({ iata: "DXB", latitude: 25.25, longitude: 55.36 })),
        "airport/icao/VTBS": () => new Response(JSON.stringify({ iata: "BKK", latitude: 13.69, longitude: 100.75 })),
      });
      vi.stubGlobal("fetch", f);
      expect(await (await call("?callsign=PVV8652")).json()).toEqual([{ code: "DXB", lat: 25.25, lon: 55.36 }, { code: "BKK", lat: 13.69, lon: 100.75 }]);
    });
    it("answers 200 [] when every provider says it does not know the flight", async () => {
      vi.stubGlobal("fetch", at({ "vrs-standing-data": notFound, "api.adsbdb.com": () => new Response(JSON.stringify({ response: "unknown callsign" })), "hexdb.io": notFound }));
      const res = await call("?callsign=PVV8652");
      expect(res.status).toBe(200);
      expect(await res.json()).toEqual([]);
    });
    it("still answers from a fallback when the primary source is down", async () => {
      vi.stubGlobal("fetch", at({ "vrs-standing-data": () => new Response("boom", { status: 500 }), "api.adsbdb.com": () => new Response(JSON.stringify(adsbdb)) }));
      expect((await (await call("?callsign=PVV8652")).json() as unknown[]).length).toBe(2);
    });
  });
});
