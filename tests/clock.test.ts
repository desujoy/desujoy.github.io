import { describe, it, expect } from "vitest";
import { formatTime, formatTimeParts, msToNextMinute } from "../src/lib/clock";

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

describe("formatTimeParts", () => {
  it("splits the clock into the time and its zone, so a small screen can show just the time", () => {
    expect(formatTimeParts(new Date("2026-12-14T17:16:00Z"), "Asia/Kolkata")).toEqual({ time: "10:46 PM", zone: "GMT+5:30" });
    expect(formatTimeParts(new Date("2026-12-14T17:16:00Z"), "UTC")).toEqual({ time: "5:16 PM", zone: "UTC" });
  });
  it("uses 12:xx for noon and midnight hours, never 0:xx", () => {
    expect(formatTimeParts(new Date("2026-12-14T06:30:00Z"), "UTC").time).toBe("6:30 AM");
    expect(formatTimeParts(new Date("2026-12-14T00:05:00Z"), "UTC").time).toBe("12:05 AM");
    expect(formatTimeParts(new Date("2026-12-14T12:05:00Z"), "UTC").time).toBe("12:05 PM");
  });
  it("is what formatTime is made of", () => {
    const d = new Date("2026-12-14T17:16:00Z");
    const p = formatTimeParts(d, "Asia/Kolkata");
    expect(formatTime(d, "Asia/Kolkata")).toBe(`${p.time} ${p.zone}`);
  });
});

describe("msToNextMinute", () => {
  it("is the time left until the clock's minute changes, so it flips exactly on the minute instead of lagging", () => {
    expect(msToNextMinute(new Date("2026-12-14T17:16:07.250Z"))).toBe(52_750);
    expect(msToNextMinute(new Date("2026-12-14T17:16:00.000Z"))).toBe(60_000);
    expect(msToNextMinute(new Date("2026-12-14T17:16:59.999Z"))).toBe(1);
  });
});
