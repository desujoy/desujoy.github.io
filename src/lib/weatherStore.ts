import { WEATHER_CYCLE, weatherKind, type Weather, type WeatherKind } from "./weather";

export type WeatherState = { kind: WeatherKind; isDay: boolean; tempC: number; preview: boolean };

const REFRESH_MS = 15 * 60_000;
const PREVIEW_MS = 45_000; // a preview hands the page back to the real weather after this much idle time

let live: Weather | null = null;
let previewKind: WeatherKind | null = null;
let started = false;
let previewTimer = 0;
const subscribers = new Set<(s: WeatherState | null) => void>();

/** What the page should show: the previewed sky if one was picked, otherwise the real, live weather. */
export function current(): WeatherState | null {
  if (!live) return null;
  return previewKind
    ? { kind: previewKind, isDay: live.isDay, tempC: live.tempC, preview: true }
    : { kind: weatherKind(live.code), isDay: live.isDay, tempC: live.tempC, preview: false };
}

const emit = () => { const s = current(); for (const cb of subscribers) cb(s); };

async function fetchLive() {
  try {
    const res = await fetch("/api/weather");
    if (!res.ok) return;
    const w = (await res.json()) as Partial<Weather>;
    if (typeof w.tempC !== "number" || typeof w.code !== "number" || typeof w.isDay !== "boolean") return;
    live = { tempC: w.tempC, code: w.code, isDay: w.isDay };
    emit();
  } catch {
    /* no weather: the chip and background simply stay as they are */
  }
}

/** Kinds to preview, in cycle order, starting just after the real weather (so every click changes the sky). */
export function previewOrder(realKind: WeatherKind): WeatherKind[] {
  const i = WEATHER_CYCLE.indexOf(realKind);
  return [...WEATHER_CYCLE.slice(i + 1), ...WEATHER_CYCLE.slice(0, i)];
}

/** Next sky in the preview; after the last one it returns to the real weather. */
export function cyclePreview() {
  if (!live) return;
  const order = previewOrder(weatherKind(live.code));
  const next = previewKind === null ? 0 : order.indexOf(previewKind) + 1;
  previewKind = next >= order.length ? null : order[next];
  clearTimeout(previewTimer);
  if (previewKind) previewTimer = window.setTimeout(() => { previewKind = null; emit(); }, PREVIEW_MS);
  emit();
}

export function subscribe(cb: (s: WeatherState | null) => void): () => void {
  subscribers.add(cb);
  if (!started) {
    started = true;
    void fetchLive();
    setInterval(() => { if (!document.hidden) void fetchLive(); }, REFRESH_MS);
  }
  const s = current();
  if (s) cb(s);
  return () => subscribers.delete(cb);
}
