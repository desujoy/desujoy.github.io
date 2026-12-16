import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";

const src = readFileSync("src/pages/index.astro", "utf8");

describe("hero highlight is cross-browser", () => {
  it("never mixes a text-clipped layer with other layers in one background-clip list (Firefox paints the ink as a full white box)", () => {
    const lists = [...src.matchAll(/background-clip:\s*([^;]+);/g)].map((m) => m[1]);
    expect(lists.length).toBeGreaterThan(0);
    for (const list of lists) {
      if (list.includes("text")) expect(list.includes(",")).toBe(false);
    }
  });

  it("wraps each highlighted phrase in an inner span: the mark paints the blue, the span paints the ink", () => {
    expect(src).toMatch(/<mark><span>\{p\.text\}<\/span><\/mark>/);
  });
});
