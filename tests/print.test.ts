import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";

const resume = readFileSync("src/pages/resume.astro", "utf8");
const print = resume.match(/@media print \{[\s\S]*?\n  \}/)?.[0] ?? "";

describe("printing the resume page", () => {
  it("prints black on white in either theme, not on the light theme's grey page tint", () => {
    expect(print).toMatch(/:root\[data-theme="light"\]/);
    expect(print).toMatch(/--bg: #fff/);
  });
  it("never strands a section heading at the bottom of a page, and keeps each entry whole", () => {
    expect(print).toMatch(/h2\.label[^}]*break-after:\s*avoid/);
    expect(print).toMatch(/\.entry[^}]*break-inside:\s*avoid/);
  });
});
