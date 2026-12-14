import { readFileSync } from "node:fs";
import { join } from "node:path";
import * as simple from "simple-icons";

export type IconDef = { viewBox: string; body: string; mode: "fill" | "stroke" };

const brands = new Map<string, string>();
const colors = new Map<string, string>();
for (const value of Object.values(simple)) {
  const icon = value as { slug?: string; path?: string; hex?: string };
  if (icon && typeof icon === "object" && icon.slug && icon.path) {
    brands.set(icon.slug, icon.path);
    if (icon.hex) colors.set(icon.slug, icon.hex.toUpperCase());
  }
}

/** The official brand colour (6 hex digits), or null for icons that are not brands. */
export function brandColor(name: string): string | null {
  if (name === "aws") return "FF9900"; // drawn as a generic cloud, but it is AWS orange
  return colors.get(name) ?? null;
}

// Brands Simple Icons no longer ships (removed at the owners' request) are drawn here.
const custom: Record<string, IconDef> = {
  linkedin: {
    viewBox: "0 0 24 24",
    mode: "fill",
    body:
      '<rect x="3" y="9" width="4" height="12" rx="1"/><circle cx="5" cy="5" r="2.2"/>' +
      '<path d="M10 9h4v1.7c.6-1.1 1.9-2 3.7-2 3 0 4.3 1.8 4.3 5V21h-4v-6c0-1.5-.6-2.4-1.9-2.4S14 13.5 14 15v6h-4z"/>',
  },
};

function lucide(name: string): IconDef | null {
  if (!/^[a-z0-9-]+$/.test(name)) return null;
  try {
    const svg = readFileSync(join(process.cwd(), "node_modules", "lucide-static", "icons", `${name}.svg`), "utf8");
    const inner = svg.replace(/^[\s\S]*?<svg[^>]*>/, "").replace(/<\/svg>\s*$/, "").trim();
    return inner ? { viewBox: "0 0 24 24", mode: "stroke", body: inner } : null;
  } catch {
    return null;
  }
}

export function getIcon(name: string): IconDef | null {
  if (name.startsWith("lucide:")) return lucide(name.slice("lucide:".length));
  if (name === "aws") return lucide("cloud"); // neutral cloud glyph; the AWS mark is not in Simple Icons
  if (custom[name]) return custom[name];
  const path = brands.get(name);
  return path ? { viewBox: "0 0 24 24", mode: "fill", body: `<path d="${path}"/>` } : null;
}

const RULES: [RegExp, string][] = [
  [/^aws\b|amazon/i, "aws"],
  [/kafka/i, "apachekafka"],
  [/airflow/i, "apacheairflow"],
  [/postgres/i, "postgresql"],
  [/kubernetes|\bk8s\b/i, "kubernetes"],
  [/^typescript$/i, "typescript"],
  [/^javascript$/i, "javascript"],
  [/^python$/i, "python"],
  [/^go$/i, "go"],
  [/^rust$/i, "rust"],
  [/^c\+\+$/i, "cplusplus"],
  [/^bash$/i, "gnubash"],
  [/docker/i, "docker"],
  [/terraform/i, "terraform"],
  [/argo/i, "argo"],
  [/redis/i, "redis"],
  [/mongo/i, "mongodb"],
  [/django/i, "django"],
  [/fastapi/i, "fastapi"],
  [/node\.?js/i, "nodedotjs"],
  [/next\.?js/i, "nextdotjs"],
  [/^react$/i, "react"],
  [/github actions/i, "githubactions"],
  [/gemini/i, "googlegemini"],
  [/qdrant/i, "qdrant"],
  [/^astro$/i, "astro"],
  [/cloudflare/i, "cloudflare"],
  [/solidity/i, "solidity"],
  [/webassembly/i, "webassembly"],
  [/graphql/i, "graphql"],
];

export function iconNameForLabel(label: string): string | null {
  const hit = RULES.find(([re]) => re.test(label.trim()));
  return hit && getIcon(hit[1]) ? hit[1] : null;
}
