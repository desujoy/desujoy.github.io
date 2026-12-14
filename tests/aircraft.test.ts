import { describe, it, expect } from "vitest";
import { parseAircraft, project, advance, trailSegments, parseTrace, dropAhead, parseRoute, routeLeg } from "../src/lib/aircraft";

describe("parseAircraft", () => {
  it("keeps airborne aircraft with a position and trims the callsign", () => {
    const out = parseAircraft({
      ac: [{ hex: "a1", flight: "AB123  ", lat: 22.5, lon: 88.3, alt_baro: 30000, gs: 400, track: 90, t: "A320" }],
    });
    expect(out).toEqual([{ id: "a1", callsign: "AB123", lat: 22.5, lon: 88.3, track: 90, gsKt: 400, altFt: 30000, type: "A320" }]);
  });
  it("drops aircraft on the ground and ones without a position", () => {
    const out = parseAircraft({
      ac: [
        { hex: "g", lat: 22.6, lon: 88.4, alt_baro: "ground", gs: 5, track: 10 },
        { hex: "n", flight: "NOPOS" },
        { hex: "ok", lat: 22.7, lon: 88.5, alt_baro: 5000, gs: 200, track: 180 },
      ],
    });
    expect(out.map((a) => a.id)).toEqual(["ok"]);
  });
  it("accepts the adsb.fi shape (`aircraft` key) and survives garbage", () => {
    expect(parseAircraft({ aircraft: [{ hex: "x", lat: 1, lon: 2, alt_baro: 100, gs: 1, track: 0 }] })).toHaveLength(1);
    expect(parseAircraft({})).toEqual([]);
    expect(parseAircraft(null)).toEqual([]);
    expect(parseAircraft("nope")).toEqual([]);
  });
  it("defaults a missing callsign to an empty string and missing speed/track to 0", () => {
    const [a] = parseAircraft({ ac: [{ hex: "q", lat: 1, lon: 1, alt_baro: 100 }] });
    expect(a.callsign).toBe("");
    expect(a.gsKt).toBe(0);
    expect(a.track).toBe(0);
  });
});

describe("project", () => {
  const c = { lat: 22.57, lon: 88.36 };
  it("puts the centre at the origin", () => {
    const p = project(c.lat, c.lon, c);
    expect(p.x).toBeCloseTo(0, 6);
    expect(p.y).toBeCloseTo(0, 6);
  });
  it("is one 256px tile per 360/2048 degrees of longitude at zoom 11, east positive", () => {
    const p = project(c.lat, c.lon + 360 / 2048, c);
    expect(p.x).toBeCloseTo(256, 3);
    expect(p.y).toBeCloseTo(0, 6);
  });
  it("puts points to the north above the centre (negative y)", () => {
    expect(project(c.lat + 0.1, c.lon, c).y).toBeLessThan(0);
    expect(project(c.lat - 0.1, c.lon, c).y).toBeGreaterThan(0);
  });
});

describe("advance", () => {
  const base = { id: "a", callsign: "", lat: 0, lon: 0, track: 0, gsKt: 600, altFt: 30000, type: "" };
  it("moves north at the right speed (600 kt for an hour is about 10 degrees of latitude)", () => {
    const p = advance(base, 3600);
    expect(p.lat).toBeCloseTo(9.98, 1);
    expect(p.lon).toBeCloseTo(0, 6);
  });
  it("moves east along the equator", () => {
    const p = advance({ ...base, track: 90 }, 3600);
    expect(p.lon).toBeCloseTo(9.98, 1);
    expect(p.lat).toBeCloseTo(0, 3);
  });
  it("does not move at zero seconds", () => {
    expect(advance(base, 0)).toEqual({ lat: 0, lon: 0 });
  });
});

describe("trailSegments", () => {
  it("returns nothing for fewer than two points", () => {
    expect(trailSegments([], 100)).toEqual([]);
    expect(trailSegments([{ x: 1, y: 1 }], 100)).toEqual([]);
  });
  it("walks from the head (last point) backwards and fades with distance from the head", () => {
    const segs = trailSegments([{ x: 0, y: 0 }, { x: 50, y: 0 }], 100);
    expect(segs).toEqual([{ from: { x: 50, y: 0 }, to: { x: 0, y: 0 }, alpha: 0.75 }]);
  });
  it("cuts the tail so the trail is never longer than maxLen", () => {
    const segs = trailSegments([{ x: 0, y: 0 }, { x: 200, y: 0 }], 100);
    expect(segs).toHaveLength(1);
    expect(segs[0].from).toEqual({ x: 200, y: 0 });
    expect(segs[0].to).toEqual({ x: 100, y: 0 });
    expect(segs[0].alpha).toBeCloseTo(0.5, 6);
  });
  it("follows the real, bent path through every recorded point", () => {
    const segs = trailSegments([{ x: 0, y: 0 }, { x: 30, y: 0 }, { x: 30, y: 40 }], 100);
    expect(segs.map((s) => [s.from, s.to])).toEqual([
      [{ x: 30, y: 40 }, { x: 30, y: 0 }],
      [{ x: 30, y: 0 }, { x: 0, y: 0 }],
    ]);
    expect(segs[0].alpha).toBeGreaterThan(segs[1].alpha);
  });
  it("skips zero-length steps (a plane that has not moved between fixes)", () => {
    const segs = trailSegments([{ x: 0, y: 0 }, { x: 10, y: 0 }, { x: 10, y: 0 }], 100);
    expect(segs).toHaveLength(1);
  });
});

describe("parseTrace", () => {
  // tar1090 trace rows: [secondsSinceTimestamp, lat, lon, altitude, groundSpeed, track, flags]
  const trace = (rows: unknown[]) => ({ icao: "a1", timestamp: 1000, trace: rows });
  it("returns positions oldest first", () => {
    const out = parseTrace(trace([[0, 22.0, 88.0, 3000, 200, 90, 0], [10, 22.1, 88.1, 3100, 200, 90, 0]]), 600, 0);
    expect(out).toEqual([{ lat: 22.0, lon: 88.0 }, { lat: 22.1, lon: 88.1 }]);
  });
  it("keeps only the last `windowSec` seconds, measured from the newest point", () => {
    const out = parseTrace(trace([[0, 1, 1, 0, 0, 0, 0], [100, 2, 2, 0, 0, 0, 0], [190, 3, 3, 0, 0, 0, 0], [200, 4, 4, 0, 0, 0, 0]]), 60, 0);
    expect(out.map((p) => p.lat)).toEqual([3, 4]);
  });
  it("thins out points closer together than `minGapSec`", () => {
    const rows = [[0, 1, 1], [1, 2, 2], [2, 3, 3], [6, 4, 4], [7, 5, 5], [12, 6, 6]];
    const out = parseTrace(trace(rows), 600, 5);
    expect(out.map((p) => p.lat)).toEqual([1, 4, 6]);
  });
  it("skips rows without a numeric position and survives garbage", () => {
    expect(parseTrace(trace([[0, null, null], [5, "x", 1], [9, 22, 88]]), 600, 0)).toEqual([{ lat: 22, lon: 88 }]);
    expect(parseTrace({}, 600, 0)).toEqual([]);
    expect(parseTrace(null, 600, 0)).toEqual([]);
    expect(parseTrace({ trace: "nope" }, 600, 0)).toEqual([]);
  });
});

describe("dropAhead", () => {
  it("removes trailing points that lie ahead of the reference along the heading (east)", () => {
    const kept = dropAhead([{ x: 0, y: 0 }, { x: 5, y: 0 }, { x: 12, y: 0 }], { x: 10, y: 0 }, 90);
    expect(kept).toEqual([{ x: 0, y: 0 }, { x: 5, y: 0 }]);
  });
  it("uses the heading, so for a northbound plane 'ahead' is up the screen (smaller y)", () => {
    const kept = dropAhead([{ x: 0, y: 10 }, { x: 0, y: -5 }], { x: 0, y: 0 }, 0);
    expect(kept).toEqual([{ x: 0, y: 10 }]);
  });
  it("keeps everything that is behind, and does not mutate its input", () => {
    const pts = [{ x: 0, y: 0 }, { x: 3, y: 0 }];
    expect(dropAhead(pts, { x: 10, y: 0 }, 90)).toEqual(pts);
    dropAhead([{ x: 20, y: 0 }], { x: 10, y: 0 }, 90);
    expect(pts).toHaveLength(2);
  });
});

describe("parseRoute", () => {
  it("reads the airports of a standing-data route, using the IATA code and falling back to ICAO", () => {
    const out = parseRoute({ _airports: [{ iata: "GAU", icao: "VEGT", lat: 26.1, lon: 91.5 }, { iata: "", icao: "VECC", lat: 22.65, lon: 88.44 }] });
    expect(out).toEqual([{ code: "GAU", lat: 26.1, lon: 91.5 }, { code: "VECC", lat: 22.65, lon: 88.44 }]);
  });
  it("skips airports without coordinates or any code, and survives garbage", () => {
    expect(parseRoute({ _airports: [{ iata: "AAA" }, { lat: 1, lon: 2 }, { iata: "BBB", lat: 1, lon: 2 }] })).toEqual([{ code: "BBB", lat: 1, lon: 2 }]);
    expect(parseRoute({})).toEqual([]);
    expect(parseRoute(null)).toEqual([]);
    expect(parseRoute({ _airports: "x" })).toEqual([]);
  });
});

describe("routeLeg", () => {
  const dxb = { code: "DXB", lat: 25.25, lon: 55.36 };
  const rgn = { code: "RGN", lat: 16.9, lon: 96.13 };
  const pnh = { code: "PNH", lat: 11.55, lon: 104.84 };
  it("is null for fewer than two airports", () => {
    expect(routeLeg([], { lat: 0, lon: 0 })).toBeNull();
    expect(routeLeg([dxb], { lat: 0, lon: 0 })).toBeNull();
  });
  it("is simply origin-destination for a two airport route", () => {
    expect(routeLeg([dxb, rgn], { lat: 22, lon: 80 })).toBe("DXB-RGN");
  });
  it("picks the leg the plane is flying on a multi-stop route", () => {
    expect(routeLeg([dxb, rgn, pnh], { lat: 22.7, lon: 88.0 })).toBe("DXB-RGN"); // over Bengal, heading to Yangon
    expect(routeLeg([dxb, rgn, pnh], { lat: 14, lon: 100.5 })).toBe("RGN-PNH");   // past Yangon, on to Phnom Penh
  });
});
