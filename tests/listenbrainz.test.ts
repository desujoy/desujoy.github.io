import { describe, it, expect, vi, afterEach } from "vitest";
import { getMusicState } from "../src/lib/listenbrainz";

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json" } });
const listen = (title: string, artist: string) => ({ track_metadata: { track_name: title, artist_name: artist } });
const EMPTY = { nowPlaying: null, lastPlayed: null, top: [] };

function fakeFetch(routes: { playing?: () => Response; listens?: () => Response; stats?: () => Response }) {
  return vi.fn(async (input: RequestInfo | URL) => {
    const url = String(input);
    if (url.includes("/playing-now")) return routes.playing?.() ?? json({ payload: { count: 0, listens: [] } });
    if (url.includes("/stats/user/")) return routes.stats?.() ?? new Response(null, { status: 204 });
    if (url.includes("/listens")) return routes.listens?.() ?? json({ payload: { listens: [] } });
    throw new Error("unexpected url " + url);
  }) as unknown as typeof fetch;
}

afterEach(() => vi.useRealTimers());

describe("getMusicState", () => {
  it("returns nowPlaying when a track is playing", async () => {
    const f = fakeFetch({ playing: () => json({ payload: { count: 1, listens: [listen("Bairan", "BANJAARE")] } }) });
    const s = await getMusicState("sujoyde", f);
    expect(s.nowPlaying).toEqual({ title: "Bairan", artist: "BANJAARE" });
  });

  it("falls back to lastPlayed when nothing is playing", async () => {
    const f = fakeFetch({ listens: () => json({ payload: { listens: [listen("Another Love", "Tom Odell")] } }) });
    const s = await getMusicState("sujoyde", f);
    expect(s.nowPlaying).toBeNull();
    expect(s.lastPlayed).toEqual({ title: "Another Love", artist: "Tom Odell" });
  });

  it("treats a 204 from the stats endpoint as no top tracks and keeps the rest", async () => {
    const f = fakeFetch({ listens: () => json({ payload: { listens: [listen("A", "B")] } }) });
    const s = await getMusicState("sujoyde", f);
    expect(s.top).toEqual([]);
    expect(s.lastPlayed).toEqual({ title: "A", artist: "B" });
  });

  it("returns top tracks with listen counts", async () => {
    const f = fakeFetch({
      stats: () => json({ payload: { recordings: [{ track_name: "Little Bit Better", artist_name: "Caleb Hearn, ROSIE", listen_count: 40 }] } }),
    });
    const s = await getMusicState("sujoyde", f);
    expect(s.top).toEqual([{ title: "Little Bit Better", artist: "Caleb Hearn, ROSIE", count: 40 }]);
  });

  it("returns the empty state instead of throwing when fetch rejects", async () => {
    const f = vi.fn(async () => { throw new TypeError("network"); }) as unknown as typeof fetch;
    await expect(getMusicState("sujoyde", f)).resolves.toEqual(EMPTY);
  });

  it("keeps non-ASCII titles unchanged", async () => {
    const title = "森の小さなレストラン - Mori no chiisana restaurant";
    const f = fakeFetch({ playing: () => json({ payload: { count: 1, listens: [listen(title, "Aoi Teshima")] } }) });
    const s = await getMusicState("sujoyde", f);
    expect(s.nowPlaying?.title).toBe(title);
  });

  it("aborts requests that do not resolve within 5 seconds", async () => {
    vi.useFakeTimers();
    const hang = vi.fn((_u: RequestInfo | URL, init?: RequestInit) =>
      new Promise<Response>((_res, rej) => init?.signal?.addEventListener("abort", () => rej(new DOMException("aborted", "AbortError"))))
    ) as unknown as typeof fetch;
    const p = getMusicState("sujoyde", hang);
    await vi.advanceTimersByTimeAsync(5100);
    await expect(p).resolves.toEqual(EMPTY);
  });
});

import { headingFor } from "../src/lib/listenbrainz";

describe("headingFor", () => {
  const t = { title: "A", artist: "B" };
  it("says Now playing when a track is playing", () => {
    expect(headingFor({ nowPlaying: t, lastPlayed: null, top: [] })).toBe("Now playing");
  });
  it("says Last played when only a last-played track exists", () => {
    expect(headingFor({ nowPlaying: null, lastPlayed: t, top: [] })).toBe("Last played");
  });
  it("has no track heading when there is no track, even if top tracks exist", () => {
    expect(headingFor({ nowPlaying: null, lastPlayed: null, top: [{ ...t, count: 3 }] })).toBeNull();
  });
});
