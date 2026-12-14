import { describe, it, expect, vi, afterEach } from "vitest";
import { onRequestGet } from "../functions/api/trail";

const trace = { icao: "896464", timestamp: 1000, trace: [[0, 22.0, 88.0, 3000, 200, 90, 0], [30, 22.1, 88.1, 3000, 200, 90, 0], [60, 22.2, 88.2, 3000, 200, 90, 0]] };
const call = (qs: string) => onRequestGet({ request: new Request(`https://x.test/api/trail${qs}`) });

afterEach(() => vi.unstubAllGlobals());

describe("GET /api/trail", () => {
  it("rejects a missing or malformed hex without calling out", async () => {
    const f = vi.fn();
    vi.stubGlobal("fetch", f);
    for (const qs of ["", "?hex=", "?hex=zzzzzz", "?hex=89646", "?hex=8964644", "?hex=../../etc", "?hex=896464/../x"]) {
      expect((await call(qs)).status).toBe(400);
    }
    expect(f).not.toHaveBeenCalled();
  });
  it("fetches the trace for that hex from adsb.lol's folder for its last two characters", async () => {
    const f = vi.fn(async () => new Response(JSON.stringify(trace)));
    vi.stubGlobal("fetch", f);
    const res = await call("?hex=896464");
    expect(res.status).toBe(200);
    expect((f.mock.calls[0] as unknown as [string])[0]).toBe("https://adsb.lol/data/traces/64/trace_recent_896464.json");
    expect(res.headers.get("Cache-Control")).toBe("public, max-age=20");
    expect(await res.json()).toHaveLength(3);
  });
  it("accepts upper case hex", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => new Response(JSON.stringify(trace))));
    expect((await call("?hex=89646A")).status).toBe(200);
  });
  it("answers 200 with an empty list when the feed has no trace for the aircraft (no console-error noise)", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => new Response("nope", { status: 404 })));
    const res = await call("?hex=896464");
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual([]);
  });
  it("returns 503 when the feed is unreachable or sends invalid JSON", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => { throw new TypeError("network"); }));
    expect((await call("?hex=896464")).status).toBe(503);
    vi.stubGlobal("fetch", vi.fn(async () => new Response("<html>")));
    expect((await call("?hex=896464")).status).toBe(503);
  });
});
