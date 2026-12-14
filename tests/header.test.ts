import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";

const header = readFileSync("src/components/Header.astro", "utf8");
const css = readFileSync("src/styles/global.css", "utf8");

describe("site header", () => {
  it("keeps the theme toggle beside the nav, not inside it, so a phone can put it next to the brand and the links on one row", () => {
    const nav = header.match(/<nav[\s\S]*?<\/nav>/)?.[0] ?? "";
    expect(nav).not.toContain("ThemeToggle");
    expect(header).toMatch(/<div class="right">[\s\S]*<nav[\s\S]*<\/nav>\s*<ThemeToggle \/>\s*<\/div>/);
  });
  it("lays the phone header out as brand + toggle, then all links on one line that does not wrap", () => {
    const phone = css.match(/@media \(max-width: 600px\) \{[\s\S]*?\n\}/)?.[0] ?? "";
    expect(phone).toMatch(/grid-template-areas:\s*"brand toggle"\s*"nav nav"/);
    expect(phone).toMatch(/flex-wrap:\s*nowrap/);
  });
});
