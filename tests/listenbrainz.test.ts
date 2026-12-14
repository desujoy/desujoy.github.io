import { describe, it, expect, vi, afterEach } from "vitest";
import { getMusicState, coverUrl } from "../src/lib/listenbrainz";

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

const RELEASE = "45f1e49b-fa11-4dfd-a048-92991a883978";

describe("coverUrl", () => {
  it("points at the 250px thumbnail on the Cover Art Archive", () => {
    expect(coverUrl(42041485577, RELEASE)).toBe(`https://coverartarchive.org/release/${RELEASE}/42041485577-250.jpg`);
  });
  it("is undefined without both ids, or with ids that are not a number and a UUID", () => {
    expect(coverUrl(undefined, RELEASE)).toBeUndefined();
    expect(coverUrl(42041485577, undefined)).toBeUndefined();
    expect(coverUrl(42041485577, "../../evil")).toBeUndefined();
    expect(coverUrl("12/../3" as unknown as number, RELEASE)).toBeUndefined();
    expect(coverUrl(-5, RELEASE)).toBeUndefined();
  });
});

describe("cover art on tracks", () => {
  const withArt = (title: string, artist: string) => ({ track_metadata: { track_name: title, artist_name: artist, mbid_mapping: { caa_id: 42041485577, caa_release_mbid: RELEASE } } });
  it("gives the playing and last-played track their cover when ListenBrainz knows it", async () => {
    const f = fakeFetch({
      playing: () => json({ payload: { count: 1, listens: [withArt("Little Bit Better", "Caleb Hearn")] } }),
      listens: () => json({ payload: { listens: [withArt("Another", "X")] } }),
    });
    const s = await getMusicState("sujoyde", f);
    expect(s.nowPlaying?.art).toBe(coverUrl(42041485577, RELEASE));
    expect(s.lastPlayed?.art).toBe(coverUrl(42041485577, RELEASE));
  });
  it("gives top tracks their cover from the stats fields", async () => {
    const f = fakeFetch({ stats: () => json({ payload: { recordings: [{ track_name: "T", artist_name: "A", listen_count: 3, caa_id: 42041485577, caa_release_mbid: RELEASE }] } }) });
    expect((await getMusicState("sujoyde", f)).top[0].art).toBe(coverUrl(42041485577, RELEASE));
  });
  it("leaves art out when there is no mapping, so a track without a cover is still fine", async () => {
    const f = fakeFetch({ playing: () => json({ payload: { count: 1, listens: [listen("Bairan", "BANJAARE")] } }) });
    const s = await getMusicState("sujoyde", f);
    expect(s.nowPlaying).toEqual({ title: "Bairan", artist: "BANJAARE" });
    expect("art" in (s.nowPlaying ?? {})).toBe(false);
  });
});
