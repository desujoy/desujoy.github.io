import { describe, it, expect } from "vitest";
import { readFileSync, existsSync } from "node:fs";

const header = readFileSync("src/components/Header.astro", "utf8");
const css = readFileSync("src/styles/global.css", "utf8");

describe("site header", () => {
  it("keeps the actions (resume + theme toggle) beside the nav, not inside it, so a phone can put them next to the brand and the links on one row", () => {
    const nav = header.match(/<nav[\s\S]*?<\/nav>/)?.[0] ?? "";
    expect(nav).not.toContain("ThemeToggle");
    expect(nav).not.toMatch(/resume/i);
    expect(header).toMatch(/<div class="right">[\s\S]*<nav[\s\S]*<\/nav>\s*<div class="actions">[\s\S]*<ThemeToggle \/>\s*<\/div>\s*<\/div>/);
  });
  it("offers the resume as a download button in the header, straight to the PDF", () => {
    expect(header).toMatch(/<a class="resume" href="\/SujoyDe_Resume\.pdf" download/);
    expect(header).toMatch(/aria-label="Download resume \(PDF\)"/);
  });
  it("lays the phone header out as brand + actions, then all links on one line that does not wrap", () => {
    const phone = css.match(/@media \(max-width: 600px\) \{[\s\S]*?\n\}/)?.[0] ?? "";
    expect(phone).toMatch(/grid-template-areas:\s*"brand actions"\s*"nav nav"/);
    expect(phone).toMatch(/flex-wrap:\s*nowrap/);
  });
});

describe("resume page is retired", () => {
  it("has no resume page; the old URL goes to the PDF", () => {
    expect(existsSync("src/pages/resume.astro")).toBe(false);
    const redirects = readFileSync("public/_redirects", "utf8");
    expect(redirects).toContain("/resume /SujoyDe_Resume.pdf 301");
    expect(redirects).toContain("/resume/ /SujoyDe_Resume.pdf 301");
  });
});
