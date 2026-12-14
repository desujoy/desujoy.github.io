import { describe, it, expect } from "vitest";
import { readFileSync, readdirSync } from "node:fs";
import { sitemapXml, pagePaths } from "../src/lib/sitemap";

describe("sitemap", () => {
  it("lists every page directly in one urlset, with trailing slashes and absolute URLs", () => {
    const xml = sitemapXml("https://example.com", ["/", "/projects/", "/resume/"]);
    expect(xml).toContain("<urlset");
    expect(xml).not.toContain("<sitemapindex");
    expect(xml.match(/<loc>[^<]+<\/loc>/g)).toEqual([
      "<loc>https://example.com/</loc>",
      "<loc>https://example.com/projects/</loc>",
      "<loc>https://example.com/resume/</loc>",
    ]);
  });
  it("derives page paths from src/pages, skipping the 404 page", () => {
    const files = ["404.astro", "index.astro", "education.astro", "experience.astro"];
    expect(pagePaths(files)).toEqual(["/", "/education/", "/experience/"]);
  });
  it("covers every page file that exists", () => {
    const files = readdirSync("src/pages").filter((f) => f.endsWith(".astro"));
    expect(pagePaths(files).length).toBe(files.length - 1);
  });
  it("is served as /sitemap.xml, referenced by robots.txt, and the old index URLs redirect to it", () => {
    expect(readFileSync("src/pages/sitemap.xml.ts", "utf8")).toContain("sitemapXml");
    expect(readFileSync("public/robots.txt", "utf8")).toContain("Sitemap: https://sujoyde.pages.dev/sitemap.xml");
    const redirects = readFileSync("public/_redirects", "utf8");
    expect(redirects).toContain("/sitemap-index.xml /sitemap.xml 301");
    expect(redirects).toContain("/sitemap-0.xml /sitemap.xml 301");
  });
});
