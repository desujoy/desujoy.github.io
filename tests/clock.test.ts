import { describe, it, expect } from "vitest";
import { formatTime } from "../src/lib/clock";

describe("formatTime", () => {
  it("formats Kolkata time in 12-hour form", () => {
    const out = formatTime(new Date("2026-12-14T17:16:00Z"), "Asia/Kolkata");
    expect(out).toContain("10:46");
    expect(out).toContain("PM");
  });
  it("formats the same instant in UTC", () => {
    const out = formatTime(new Date("2026-12-14T17:16:00Z"), "UTC");
    expect(out).toContain("5:16");
    expect(out).toContain("PM");
  });
});
