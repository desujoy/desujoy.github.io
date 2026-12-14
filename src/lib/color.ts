const rgb = (hex: string): [number, number, number] => {
  const h = hex.replace("#", "");
  return [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16)) as [number, number, number];
};
const luminance = (hex: string) => {
  const [r, g, b] = rgb(hex).map((v) => {
    const c = v / 255;
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};

/** WCAG contrast ratio between two colours given as 6 hex digits (a leading # is fine). */
export function contrast(a: string, b: string): number {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
}

const toHex = (c: number[]) => "#" + c.map((v) => Math.round(v).toString(16).padStart(2, "0")).join("");

/**
 * The brand colour, nudged toward white (on a dark background) or black (on a light one) just far enough to reach
 * `min` contrast against `bg`: Rust's black stays visible on a dark card, a pale yellow stays visible on a white one.
 * A colour that is already readable is returned unchanged (lower-cased, with #).
 */
export function readableOn(hex: string, bg: string, min = 3): string {
  const base = rgb(hex);
  if (contrast(hex, bg) >= min) return toHex(base);
  const target = luminance(bg) < 0.5 ? 255 : 0;
  for (let t = 0.05; t <= 1.0001; t += 0.05) {
    const mixed = base.map((v) => v + (target - v) * t);
    if (contrast(toHex(mixed), bg) >= min) return toHex(mixed);
  }
  return toHex([target, target, target]);
}
