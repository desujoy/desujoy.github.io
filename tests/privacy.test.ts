import { describe, it, expect } from "vitest";
import { execSync } from "node:child_process";
import { readFileSync } from "node:fs";

// Files committed to the new site (the legacy single-page site is retired separately).
const LEGACY = /^(index\.html|index\.original\.html|assets\/|vendor\/|manifest\.json|sitemap\.xml|google98d7f256fd9a6f5d\.html)/;
const PHONE = /(\+91[\s-]?\d{10})|\b7044\d{6}\b/;

describe("privacy", () => {
  it("keeps the owner's phone number out of every new tracked text file", () => {
    const files = execSync("git ls-files -z", { encoding: "utf8" })
      .split("\0")
      .filter((f) => f && !LEGACY.test(f) && !/\.(png|jpe?g|ico|pdf|webp|lock)$/.test(f) && f !== "package-lock.json");
    const offenders = files.filter((f) => PHONE.test(readFileSync(f, "utf8")));
    expect(offenders).toEqual([]);
  });
});
