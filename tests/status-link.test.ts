import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";
import { profile } from "../src/data/profile";

const page = readFileSync("src/pages/index.astro", "utf8");

describe("the Open to work status", () => {
  it("is a mailto link to the public email, the same address as the footer's Email link", () => {
    expect(page).toMatch(/<a class="status" href=\{`mailto:\$\{profile\.email\}`\}/);
    expect(profile.links.find((l) => l.label === "Email")?.href).toBe(`mailto:${profile.email}`);
  });
  it("has an accessible name that says what a click does, not just the visible label", () => {
    expect(page).toMatch(/<a class="status"[^>]*aria-label=/);
  });
  it("shows the mail icon and the Reach out label that the hover reveals", () => {
    expect(page).toContain("Reach out");
    expect(page).toMatch(/lucide:mail/);
  });
});
