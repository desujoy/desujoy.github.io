/** The three zoom layers of the map banner for a theme, widest (all of India) first. */
export function mapImages(theme: "dark" | "light"): string[] {
  return [`/map/india-${theme}.webp`, `/map/kolkata-far-${theme}.webp`, `/map/kolkata-${theme}.webp`];
}

/**
 * Resolves when every image has loaded ({ ok: true }), or as soon as the picture is settled without that:
 * an image failed once the rest are in, or `timeoutMs` passed ({ ok: false }). It never rejects and never hangs,
 * so a banner waiting on it always ends up showing something.
 */
export function whenLoaded(urls: string[], load: (url: string) => Promise<void>, timeoutMs = 15000): Promise<{ ok: boolean }> {
  return new Promise((resolve) => {
    if (urls.length === 0) return resolve({ ok: true });
    let pending = urls.length;
    let ok = true;
    const timer = setTimeout(() => resolve({ ok: false }), timeoutMs);
    for (const url of urls) {
      load(url).then(
        () => undefined,
        () => { ok = false; },
      ).finally(() => {
        if (--pending === 0) { clearTimeout(timer); resolve({ ok }); }
      });
    }
  });
}

/** Loads and decodes one image in the browser, so it paints the instant it is shown. */
export async function loadImage(url: string): Promise<void> {
  const img = new Image();
  img.src = url;
  await img.decode();
}
