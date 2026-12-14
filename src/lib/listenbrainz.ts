export type Track = { title: string; artist: string; art?: string };
export type MusicState = {
  nowPlaying: Track | null;
  lastPlayed: Track | null;
  top: (Track & { count: number })[];
};

const BASE = "https://api.listenbrainz.org";
const TIMEOUT_MS = 5000;

async function getJson(url: string, fetchFn: typeof fetch): Promise<any | null> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);
  try {
    const res = await fetchFn(url, { signal: controller.signal });
    if (!res.ok || res.status === 204) return null;
    return await res.json();
  } finally {
    clearTimeout(timer);
  }
}

/** The 250px front cover on the Cover Art Archive, or undefined unless both ids look right (a number and a UUID). */
export function coverUrl(caaId: unknown, releaseMbid: unknown): string | undefined {
  const id = typeof caaId === "number" ? caaId : NaN;
  if (!Number.isInteger(id) || id <= 0) return undefined;
  if (typeof releaseMbid !== "string" || !/^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(releaseMbid)) return undefined;
  return `https://coverartarchive.org/release/${releaseMbid}/${id}-250.jpg`;
}

const toTrack = (l: any): Track | null => {
  const m = l?.track_metadata;
  if (!m?.track_name) return null;
  const art = coverUrl(m.mbid_mapping?.caa_id, m.mbid_mapping?.caa_release_mbid);
  return { title: m.track_name, artist: m.artist_name ?? "", ...(art ? { art } : {}) };
};

export async function getMusicState(user: string, fetchFn: typeof fetch = fetch): Promise<MusicState> {
  const u = encodeURIComponent(user);
  const [playing, listens, stats] = await Promise.allSettled([
    getJson(`${BASE}/1/user/${u}/playing-now`, fetchFn),
    getJson(`${BASE}/1/user/${u}/listens?count=1`, fetchFn),
    getJson(`${BASE}/1/stats/user/${u}/recordings?range=all_time&count=5`, fetchFn),
  ]);
  const val = (r: PromiseSettledResult<any>) => (r.status === "fulfilled" ? r.value : null);

  const nowPlaying = toTrack(val(playing)?.payload?.listens?.[0]);
  const lastPlayed = toTrack(val(listens)?.payload?.listens?.[0]);
  const recordings: any[] = val(stats)?.payload?.recordings ?? [];
  const top = recordings
    .filter((r) => r?.track_name)
    .map((r) => {
      const art = coverUrl(r.caa_id, r.caa_release_mbid);
      return { title: r.track_name, artist: r.artist_name ?? "", count: Number(r.listen_count) || 0, ...(art ? { art } : {}) };
    });

  return { nowPlaying, lastPlayed, top };
}

export function headingFor(state: MusicState): "Now playing" | "Last played" | null {
  if (state.nowPlaying) return "Now playing";
  if (state.lastPlayed) return "Last played";
  return null;
}
