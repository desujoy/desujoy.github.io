import { describe, it, expect } from "vitest";
import { execSync } from "node:child_process";
import { readFileSync } from "node:fs";

// Every tracked text file, including the archived old site in legacy/ (its phone number was redacted when it moved there).
const PHONE = /(\+91[\s-]?\d{10})|\b7044\d{6}\b/;

describe("privacy", () => {
  it("keeps the owner's phone number out of every tracked text file, legacy copy included", () => {
    const files = execSync("git ls-files -z", { encoding: "utf8" })
      .split("\0")
      .filter((f) => f && !/\.(png|jpe?g|ico|pdf|webp|lock)$/.test(f) && f !== "package-lock.json");
    const offenders = files.filter((f) => PHONE.test(readFileSync(f, "utf8")));
    expect(offenders).toEqual([]);
  });
});
