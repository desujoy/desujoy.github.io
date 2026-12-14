import { describe, it, expect } from "vitest";
import { profile } from "../src/data/profile";
import { experience } from "../src/data/experience";
import { projects } from "../src/data/projects";
import { education } from "../src/data/education";
import { skillGroups } from "../src/data/skills";
import { achievements } from "../src/data/achievements";

const HERO = "I build backends and cloud infrastructure, with a cybersecurity foundation.";

describe("resume data", () => {
  it("lists the three internships newest first", () => {
    expect(experience.map((e) => e.company)).toEqual(["Kirat IT Solutions", "KwkJob AI", "Visakwik"]);
  });
  it("gives every experience at least 4 bullets", () => {
    for (const e of experience) expect(e.bullets.length).toBeGreaterThanOrEqual(4);
  });
  it("never publishes the phone number or home address", () => {
    const all = JSON.stringify({ profile, experience, projects, education, skillGroups, achievements });
    expect(all).not.toMatch(/\+91[\s-]?\d{10}/);
    expect(all).not.toMatch(/\b\d{10}\b/);
    expect(all).not.toContain("Bally");
    expect(all).not.toContain("Howrah");
  });
  it("uses the resume CGPA", () => {
    expect(education[0].score).toContain("9.01");
  });
  it("features the four chosen projects in order", () => {
    expect(projects.filter((p) => p.featured).map((p) => p.slug)).toEqual([
      "sigremove", "simple-file-vault", "keysafe-vault", "docsec",
    ]);
  });
  it("uses the exact hero line", () => {
    expect(profile.hero).toBe(HERO);
  });
  it("has the four skill groups", () => {
    expect(skillGroups.map((g) => g.label)).toEqual(["Languages", "Backend", "Cloud & DevOps", "Automation"]);
  });
});
