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

// GitHub's calendar is Sunday-first weeks, and the strip draws 7 rows per column, so the days it gets must start on a Sunday
describe("whole weeks", () => {
  const sundayStart = Date.UTC(2026, 4, 24); // Sunday 24 May 2026
  const iso = (n: number) => new Date(sundayStart + n * 86400000).toISOString().slice(0, 10);
  const weeks = Array.from({ length: 30 }, (_, w) => ({
    contributionDays: Array.from({ length: w === 29 ? 3 : 7 }, (_, d) => day(iso(w * 7 + d), 1)), // the current week is only partly over
  }));
  const calendar = { data: { user: { contributionsCollection: { contributionCalendar: { weeks } } } } };

  it("shapeContributions can keep just the last N weeks", () => {
    const days = shapeContributions(fixture, 1);
    expect(days).toHaveLength(7);
    expect(days[0].date).toBe("2026-12-13");
  });
  it("the endpoint returns the last 26 whole weeks, so the first day is a Sunday and the grid rows line up", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => new Response(JSON.stringify(calendar), { status: 200 })));
    const days = (await (await onRequestGet({ env: { GITHUB_TOKEN: "x" } })).json()) as { date: string }[];
    expect(new Date(days[0].date + "T00:00:00Z").getUTCDay()).toBe(0);
    expect(days).toHaveLength(25 * 7 + 3); // 25 full weeks plus the partial current one
  });
});
