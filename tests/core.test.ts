import { describe, expect, it } from "vitest";
import { classifyCharacter } from "../src/japanese/classify";
import { splitGraphemes } from "../src/japanese/graphemes";
import { hashText, randomIndexFromSeed, shardFor } from "../src/dictionary/DictionaryService";
import { profileFromGlosses } from "../src/semantics/semanticRules";
import { makePhysicsProfile, strokeMassMultiplier } from "../src/semantics/physicsMapping";
import { orderedMergeCandidates } from "../src/gameplay/composition";
import { normalizeJmdictWord, normalizeKanji } from "../scripts/normalize";

describe("Japanese text logic", () => {
  it("classifies scripts", () => {
    expect(classifyCharacter("あ")).toBe("hiragana");
    expect(classifyCharacter("カ")).toBe("katakana");
    expect(classifyCharacter("鬱")).toBe("kanji");
    expect(classifyCharacter("A")).toBe("latin");
    expect(classifyCharacter("7")).toBe("number");
  });
  it("splits Unicode graphemes without separating combining marks", () => {
    expect(splitGraphemes("か\u3099🍵")).toEqual(["が", "🍵"]);
  });
});

describe("deterministic gameplay", () => {
  it("hashes and selects shards deterministically", () => {
    expect(hashText("電車")).toBe(hashText("電車"));
    expect(Number.parseInt(shardFor("電車", 64), 16)).toBeLessThan(64);
  });
  it("maps a random seed into the complete dictionary index", () => {
    expect(randomIndexFromSeed(464_361, 464_362)).toBe(464_361);
    expect(randomIndexFromSeed(464_362, 464_362)).toBe(0);
    expect(randomIndexFromSeed(0xffff_ffff, 464_362)).toBeLessThan(464_362);
  });
  it("orders merge candidates by world position", () => {
    expect(orderedMergeCandidates("電", 20, "車", 50)).toEqual(["電車", "車電"]);
    expect(orderedMergeCandidates("電", 80, "車", 10)).toEqual(["車電", "電車"]);
  });
  it("matches semantic keywords and clamps physical values", () => {
    const semantic = profileFromGlosses(["a fast, explosive burst"]);
    expect(semantic.energy).toBe(1);
    const profile = makePhysicsProfile("火", { word: "火", readings: ["ひ"], pos: ["noun"], glosses: ["fire; flame"], common: true });
    expect(profile.heat).toBeGreaterThan(0);
    expect(profile.restitution).toBeGreaterThanOrEqual(.04);
    expect(strokeMassMultiplier(40)).toBeLessThanOrEqual(1.65);
  });
});

describe("dictionary normalization", () => {
  it("keeps all surfaces with compact metadata", () => {
    const entries = normalizeJmdictWord({
      kanji: [{ text: "電車", common: true }], kana: [{ text: "でんしゃ" }],
      sense: [{ partOfSpeech: ["n"], gloss: [{ lang: "eng", text: "train" }] }],
    }, { n: "noun" });
    expect(entries.map((entry) => entry.word)).toEqual(["電車", "でんしゃ"]);
    expect(entries[0]).toMatchObject({ readings: ["でんしゃ"], glosses: ["train"], pos: ["noun"], common: true });
  });
  it("extracts Kanjidic strokes, meanings, and Japanese readings", () => {
    expect(normalizeKanji({ literal: "電", misc: { strokeCounts: [13] }, readingMeaning: { groups: [{ readings: [{ type: "ja_on", value: "デン" }, { type: "pinyin", value: "dian4" }], meanings: [{ lang: "en", value: "electricity" }] }] } })).toEqual({
      literal: "電", strokeCount: 13, meanings: ["electricity"], readings: ["デン"],
    });
  });
});
