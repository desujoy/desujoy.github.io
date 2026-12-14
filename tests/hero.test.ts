import { describe, it, expect } from "vitest";
import { highlightHero } from "../src/lib/hero";
import { profile } from "../src/data/profile";

const PHRASES = ["backends", "cloud infrastructure", "cybersecurity"];

describe("highlightHero", () => {
  it("marks the three phrases and capitalises the first letter of each", () => {
    expect(highlightHero(profile.hero, PHRASES)).toEqual([
      { text: "I build " },
      { text: "Backends", hl: true },
      { text: " and " },
      { text: "Cloud infrastructure", hl: true },
      { text: ", with a " },
      { text: "Cybersecurity", hl: true },
      { text: " foundation." },
    ]);
  });
  it("only changes the first letter of the marked words: the words read the same otherwise", () => {
    const plain = highlightHero(profile.hero, PHRASES).map((s) => s.text).join("");
    expect(plain.toLowerCase()).toBe(profile.hero.toLowerCase());
  });
  it("ignores a phrase that is not in the text, and matches whole words only", () => {
    expect(highlightHero("I build backends.", ["rust"])).toEqual([{ text: "I build backends." }]);
    expect(highlightHero("a cybersecurity-focused thing", ["cyber"])).toEqual([{ text: "a cybersecurity-focused thing" }]);
  });
  it("matches regardless of case in the source and handles a phrase at the very start or end", () => {
    expect(highlightHero("Cloud first, always cloud", ["cloud"])).toEqual([
      { text: "Cloud", hl: true },
      { text: " first, always " },
      { text: "Cloud", hl: true },
    ]);
  });
});
