export type Track = { title: string; artist: string };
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

const toTrack = (l: any): Track | null => {
  const m = l?.track_metadata;
  return m?.track_name ? { title: m.track_name, artist: m.artist_name ?? "" } : null;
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
    .map((r) => ({ title: r.track_name, artist: r.artist_name ?? "", count: Number(r.listen_count) || 0 }));

  return { nowPlaying, lastPlayed, top };
}

export function headingFor(state: MusicState): "Now playing" | "Last played" | null {
  if (state.nowPlaying) return "Now playing";
  if (state.lastPlayed) return "Last played";
  return null;
}
