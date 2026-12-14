export type HeroPart = { text: string; hl?: true };

const escape = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

/**
 * Splits the hero line into plain and highlighted parts. Each phrase is matched as whole words, in any case,
 * and shown with a capital first letter on every word; the stored hero text is left as it is. A phrase that is not in the text is ignored.
 */
export function highlightHero(hero: string, phrases: string[]): HeroPart[] {
  if (!phrases.length) return [{ text: hero }];
  const re = new RegExp(`\\b(${[...phrases].sort((a, b) => b.length - a.length).map(escape).join("|")})\\b`, "gi");
  const parts: HeroPart[] = [];
  let last = 0;
  for (const m of hero.matchAll(re)) {
    const at = m.index ?? 0;
    if (at > last) parts.push({ text: hero.slice(last, at) });
    parts.push({ text: m[0].replace(/(^|\s)(\p{L})/gu, (_, sp: string, c: string) => sp + c.toUpperCase()), hl: true });
    last = at + m[0].length;
  }
  if (last < hero.length) parts.push({ text: hero.slice(last) });
  return parts.length ? parts : [{ text: hero }];
}
