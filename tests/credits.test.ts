import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";

const read = (p: string) => readFileSync(new URL(`../${p}`, import.meta.url), "utf8");

// The map tiles are OpenStreetMap data (ODbL), the weather is Open-Meteo (CC BY 4.0) and the flights are adsb.lol (ODbL):
// all require credit. The credit may live anywhere visible on the page, but it must not be dropped.
describe("data credits", () => {
  const footer = read("src/components/Footer.astro");
  it("credits OpenStreetMap with a link to its copyright page", () => {
    expect(footer).toContain("https://www.openstreetmap.org/copyright");
    expect(footer).toMatch(/OpenStreetMap contributors/);
  });
  it("credits Open-Meteo and adsb.lol", () => {
    expect(footer).toContain("https://open-meteo.com");
    expect(footer).toContain("https://adsb.lol");
  });
  it("shows the credits on the home page, where the map, weather and flights appear", () => {
    expect(read("src/layouts/Base.astro")).toMatch(/<Footer[^>]*credits=\{path === "\/"\}/);
  });
  it("no longer puts a credit chip over the map itself", () => {
    expect(read("src/components/widgets/MapCard.astro")).not.toContain('class="credit"');
  });
});
