import { classifyCharacter } from "../japanese/classify";
import { splitGraphemes } from "../japanese/graphemes";
import { analyzePhonetics } from "../japanese/phonetics";
import { hashText } from "../dictionary/DictionaryService";
import type { DictionaryEntry, KanjiInfo } from "../dictionary/types";
import { profileFromGlosses } from "./semanticRules";

export interface PhysicsProfile {
  density: number;
  friction: number;
  frictionAir: number;
  restitution: number;
  floatiness: number;
  attraction: number;
  energy: number;
  heat: number;
}

const clamp = (value: number, min: number, max: number) => Math.max(min, Math.min(max, value));

export function strokeMassMultiplier(strokes: number): number {
  return clamp(0.78 + Math.sqrt(Math.max(1, strokes)) * 0.13, 0.9, 1.65);
}

export function makePhysicsProfile(text: string, entry?: DictionaryEntry, kanjiLookup?: (literal: string) => KanjiInfo | undefined): PhysicsProfile {
  const graphemes = splitGraphemes(text);
  const types = graphemes.map(classifyCharacter);
  const kanjiStrokes = graphemes.map((c) => kanjiLookup?.(c)?.strokeCount).filter((n): n is number => typeof n === "number");
  const averageStrokes = kanjiStrokes.length ? kanjiStrokes.reduce((a, b) => a + b, 0) / kanjiStrokes.length : 5;
  const mainType = types.includes("kanji") ? "kanji" : types[0] ?? "other";
  const base = mainType === "hiragana"
    ? { density: .0013, friction: .18, restitution: .42, frictionAir: .012 }
    : mainType === "katakana"
      ? { density: .0019, friction: .08, restitution: .38, frictionAir: .009 }
      : mainType === "kanji"
        ? { density: .0023 * strokeMassMultiplier(averageStrokes), friction: .34, restitution: .18, frictionAir: .014 }
        : { density: .0018, friction: .2, restitution: .3, frictionAir: .01 };
  const semantic = profileFromGlosses(entry?.glosses ?? []);
  const reading = entry?.readings[0] ?? text;
  const sound = analyzePhonetics(reading);
  const variation = ((hashText(text) % 1000) / 999 - .5) * .08;
  return {
    density: clamp(base.density * (1 + semantic.heaviness * .34 + sound.weight + variation), .0008, .006),
    friction: clamp(base.friction * (1 - semantic.slipperiness * .72), .015, .72),
    frictionAir: clamp(base.frictionAir + semantic.stability * .008 - semantic.energy * .003, .003, .035),
    restitution: clamp(base.restitution + semantic.bounce * .35 + sound.bounce + variation, .04, .82),
    floatiness: clamp(semantic.floatiness, -1, 1),
    attraction: clamp(semantic.attraction, -1, 1),
    energy: clamp(semantic.energy + sound.impulse, -1, 1),
    heat: clamp(semantic.heat, -1, 1),
  };
}
