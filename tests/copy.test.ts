import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";

describe("landing page copy", () => {
  const html = readFileSync("src/pages/index.astro", "utf8");
  it("does not call the owner a student, which the resume does not say", () => {
    expect(html).not.toMatch(/\bstudent\b/i);
  });
  it("makes no unsupported present-tense CTF claim", () => {
    expect(html).not.toMatch(/still play/i);
  });
  it("states the degree with its dates as on the resume", () => {
    expect(html).toContain("2022–2026");
  });
});
