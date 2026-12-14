import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";

const base = readFileSync("src/layouts/Base.astro", "utf8");
const notFound = readFileSync("src/pages/404.astro", "utf8");

describe("search and social previews", () => {
  it("describes the preview image to Open Graph consumers", () => {
    for (const p of ["og:image:width", "og:image:height", "og:image:alt", "og:site_name", "og:locale"]) {
      expect(base, p).toContain(`property="${p}"`);
    }
  });
  it("gives Twitter/X its own title, description, image and alt", () => {
    for (const n of ["twitter:title", "twitter:description", "twitter:image", "twitter:image:alt"]) {
      expect(base, n).toContain(`name="${n}"`);
    }
  });
  it("sets the browser chrome colour for both themes and names the author", () => {
    expect(base).toMatch(/name="theme-color"[^>]*media="\(prefers-color-scheme: dark\)"/);
    expect(base).toMatch(/name="theme-color"[^>]*media="\(prefers-color-scheme: light\)"/);
    expect(base).toContain('name="author"');
  });
  it("describes the owner as a Person in structured data, on the home page only, without a phone number or exact location", () => {
    expect(base).toContain("application/ld+json");
    expect(base).toContain('"@type": "Person"');
    expect(base).toMatch(/path === "\/"/);
    expect(base).not.toMatch(/telephone|GeoCoordinates|\bgeo\b|latitude/i);
  });
  it("keeps the 404 page out of search results", () => {
    expect(notFound).toMatch(/noindex/);
  });
});
