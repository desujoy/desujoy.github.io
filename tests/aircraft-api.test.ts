import { describe, it, expect, vi, afterEach } from "vitest";
import { onRequestGet } from "../functions/api/aircraft";

const body = { ac: [{ hex: "a1", flight: "AB1", lat: 22.6, lon: 88.4, alt_baro: 9000, gs: 250, track: 45, t: "A20N" }] };
const ok = (b: unknown) => new Response(JSON.stringify(b), { status: 200 });

afterEach(() => vi.unstubAllGlobals());

describe("GET /api/aircraft", () => {
  it("returns parsed aircraft with a short cache header", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => ok(body)));
    const res = await onRequestGet({ request: new Request("https://x.test/api/aircraft") });
    expect(res.status).toBe(200);
    expect(res.headers.get("Cache-Control")).toBe("public, max-age=10");
    const data = await res.json();
    expect(data).toHaveLength(1);
    expect(data[0].callsign).toBe("AB1");
  });
  it("falls back to the second feed when the first fails", async () => {
    const f = vi.fn()
      .mockResolvedValueOnce(new Response("down", { status: 500 }))
      .mockResolvedValueOnce(ok({ aircraft: body.ac }));
    vi.stubGlobal("fetch", f);
    const res = await onRequestGet({ request: new Request("https://x.test/api/aircraft") });
    expect(res.status).toBe(200);
    expect(f).toHaveBeenCalledTimes(2);
  });
  it("returns 503 when every feed fails", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => { throw new TypeError("network"); }));
    const res = await onRequestGet({ request: new Request("https://x.test/api/aircraft") });
    expect(res.status).toBe(503);
  });
  it("returns 503 when a feed answers with invalid JSON", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => new Response("<html>", { status: 200 })));
    const res = await onRequestGet({ request: new Request("https://x.test/api/aircraft") });
    expect(res.status).toBe(503);
  });
  it("returns 200 with an empty list when the sky is empty", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => ok({ ac: [] })));
    const res = await onRequestGet({ request: new Request("https://x.test/api/aircraft") });
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual([]);
  });
});
