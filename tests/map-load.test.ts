import { describe, it, expect, vi, afterEach } from "vitest";
import { existsSync } from "node:fs";
import { mapImages, whenLoaded } from "../src/lib/mapLoad";

afterEach(() => vi.useRealTimers());

describe("mapImages", () => {
  it("lists the three zoom layers for the theme, widest first", () => {
    expect(mapImages("dark")).toEqual(["/map/india-dark.webp", "/map/kolkata-far-dark.webp", "/map/kolkata-dark.webp"]);
    expect(mapImages("light")).toEqual(["/map/india-light.webp", "/map/kolkata-far-light.webp", "/map/kolkata-light.webp"]);
  });
  it("only names files that exist in public/", () => {
    for (const t of ["dark", "light"] as const) for (const u of mapImages(t)) expect(existsSync(`public${u}`), u).toBe(true);
  });
});

describe("whenLoaded", () => {
  it("waits for every image, and is ok only when all of them loaded", async () => {
    const done: string[] = [];
    const load = vi.fn((u: string) => new Promise<void>((res) => setTimeout(() => { done.push(u); res(); }, u === "c" ? 30 : 10)));
    vi.useFakeTimers();
    const p = whenLoaded(["a", "b", "c"], load, 1000);
    await vi.advanceTimersByTimeAsync(15);
    expect(done).toEqual(["a", "b"]); // the third is still loading
    let settled = false;
    void p.then(() => (settled = true));
    await vi.advanceTimersByTimeAsync(1);
    expect(settled).toBe(false);
    await vi.advanceTimersByTimeAsync(20);
    expect(await p).toEqual({ ok: true });
    expect(load).toHaveBeenCalledTimes(3);
  });
  it("does not hang on an image that fails: it settles with ok false once the others are in", async () => {
    const load = async (u: string) => { if (u === "bad") throw new Error("404"); };
    expect(await whenLoaded(["a", "bad", "c"], load, 1000)).toEqual({ ok: false });
  });
  it("gives up after the time limit so the card never sits loading forever", async () => {
    vi.useFakeTimers();
    const never = () => new Promise<void>(() => {});
    const p = whenLoaded(["a"], never, 5000);
    await vi.advanceTimersByTimeAsync(4999);
    let settled = false;
    void p.then(() => (settled = true));
    await vi.advanceTimersByTimeAsync(0);
    expect(settled).toBe(false);
    await vi.advanceTimersByTimeAsync(2);
    expect(await p).toEqual({ ok: false });
  });
  it("is ok straight away for an empty list", async () => {
    expect(await whenLoaded([], async () => {}, 1000)).toEqual({ ok: true });
  });
});
