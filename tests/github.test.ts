import { describe, it, expect, vi, afterEach } from "vitest";
import { shapeContributions } from "../src/lib/github";
import { onRequestGet } from "../functions/api/github";

const day = (date: string, contributionCount: number) => ({ date, contributionCount });
const fixture = {
  data: { user: { contributionsCollection: { contributionCalendar: { weeks: [
    { contributionDays: [day("2026-12-06", 0), day("2026-12-07", 2), day("2026-12-08", 5), day("2026-12-09", 1), day("2026-12-10", 0), day("2026-12-11", 3), day("2026-12-12", 0)] },
    { contributionDays: [day("2026-12-13", 4), day("2026-12-14", 7), day("2026-12-15", 0), day("2026-12-16", 0), day("2026-12-17", 1), day("2026-12-18", 0), day("2026-12-19", 2)] },
  ] } } } },
};

afterEach(() => vi.unstubAllGlobals());

describe("shapeContributions", () => {
  it("flattens two weeks into 14 days in date order with counts", () => {
    const days = shapeContributions(fixture);
    expect(days).toHaveLength(14);
    expect(days[0]).toEqual({ date: "2026-12-06", count: 0 });
    expect(days[8]).toEqual({ date: "2026-12-14", count: 7 });
    expect([...days].map((d) => d.date)).toEqual([...days].map((d) => d.date).sort());
  });
  it("returns [] for malformed input", () => {
    expect(shapeContributions({})).toEqual([]);
    expect(shapeContributions(null)).toEqual([]);
  });
});

describe("onRequestGet", () => {
  it("returns 503 when GITHUB_TOKEN is missing", async () => {
    const res = await onRequestGet({ env: {} });
    expect(res.status).toBe(503);
  });
  it("returns 503 when GitHub answers with errors", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => new Response(JSON.stringify({ errors: [{ message: "Bad credentials" }] }), { status: 200 })));
    const res = await onRequestGet({ env: { GITHUB_TOKEN: "x" } });
    expect(res.status).toBe(503);
  });
  it("returns 200 with days and a cache header on success", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => new Response(JSON.stringify(fixture), { status: 200 })));
    const res = await onRequestGet({ env: { GITHUB_TOKEN: "x" } });
    expect(res.status).toBe(200);
    expect(res.headers.get("Cache-Control")).toBe("public, max-age=3600");
    expect(await res.json()).toHaveLength(14);
  });
});
