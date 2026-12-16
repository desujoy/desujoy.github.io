import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";
import { education } from "../src/data/education";

const home = readFileSync("src/pages/index.astro", "utf8");

describe("home page education", () => {
  it("shows the latest education (the first entry) as a card linking to the education page", () => {
    expect(home).toContain('import { education } from "../data/education"');
    expect(home).toMatch(/const latest = education\[0\]/);
    expect(home).toMatch(/<Section title="Education"[^>]*>[\s\S]*href="\/education"[\s\S]*latest\.school/);
  });
  it("the latest entry is the university degree", () => {
    expect(education[0].school).toContain("VIT Bhopal");
  });
});
