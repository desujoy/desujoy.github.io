import { describe, it, expect, vi, afterEach } from "vitest";
import { onRequestGet } from "../functions/api/weather";

const upstream = { current: { temperature_2m: 25.1, weather_code: 0, is_day: 1 } };
const call = () => onRequestGet();

afterEach(() => vi.unstubAllGlobals());

describe("GET /api/weather", () => {
  it("returns the current conditions for the map centre with a short cache", async () => {
    const f = vi.fn(async () => new Response(JSON.stringify(upstream)));
    vi.stubGlobal("fetch", f);
    const res = await call();
    expect(res.status).toBe(200);
    expect(res.headers.get("Cache-Control")).toBe("public, max-age=600");
    expect(await res.json()).toEqual({ tempC: 25, code: 0, isDay: true });
    const url = new URL((f.mock.calls[0] as unknown as [string])[0]);
    expect(url.hostname).toBe("api.open-meteo.com");
    expect(url.searchParams.get("latitude")).toBe("22.65");
    expect(url.searchParams.get("longitude")).toBe("88.34");
  });
  it("returns 503 when the weather source fails, answers badly or sends something unusable", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => new Response("down", { status: 500 })));
    expect((await call()).status).toBe(503);
    vi.stubGlobal("fetch", vi.fn(async () => { throw new TypeError("network"); }));
    expect((await call()).status).toBe(503);
    vi.stubGlobal("fetch", vi.fn(async () => new Response("<html>")));
    expect((await call()).status).toBe(503);
    vi.stubGlobal("fetch", vi.fn(async () => new Response(JSON.stringify({ current: {} }))));
    expect((await call()).status).toBe(503);
  });
});
