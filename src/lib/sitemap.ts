// One flat sitemap listing every page directly (an index file that only points at another file is easy to mistake for an empty one).

const escapeXml = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

/** "index.astro" -> "/", "projects.astro" -> "/projects/"; the 404 page is left out. */
export function pagePaths(files: string[]): string[] {
  return files
    .filter((f) => f.endsWith(".astro") && f !== "404.astro")
    .map((f) => f.replace(/\.astro$/, ""))
    .map((name) => (name === "index" ? "/" : `/${name}/`))
    .sort((a, b) => (a === "/" ? -1 : b === "/" ? 1 : a.localeCompare(b)));
}

export function sitemapXml(site: string, paths: string[]): string {
  const origin = site.replace(/\/$/, "");
  const urls = paths.map((p) => `  <url><loc>${escapeXml(origin + p)}</loc></url>`).join("\n");
  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls}\n</urlset>\n`;
}
