import type { APIRoute } from "astro";
import { pagePaths, sitemapXml } from "../lib/sitemap";

export const GET: APIRoute = ({ site }) => {
  const files = Object.keys(import.meta.glob("./*.astro")).map((f) => f.replace("./", ""));
  return new Response(sitemapXml(site!.href, pagePaths(files)), { headers: { "Content-Type": "application/xml; charset=utf-8" } });
};
