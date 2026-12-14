import { describe, it, expect } from "vitest";
import { parseAircraft, project, advance } from "../src/lib/aircraft";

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
