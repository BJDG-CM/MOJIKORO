import type { Body } from "matter-js";
import type { DictionaryEntry, KanjiInfo } from "../dictionary/types";
import type { PhysicsProfile } from "../semantics/physicsMapping";

export interface CompositionNode {
  text: string;
  children?: CompositionNode[];
}

export interface LanguageObject {
  id: string;
  text: string;
  kind: "character" | "word" | "component";
  dictionaryEntry?: DictionaryEntry;
  kanjiInfo?: KanjiInfo;
  composition: CompositionNode;
  physicsProfile: PhysicsProfile;
  knownWord: boolean;
  bornAt: number;
  safeUntil: number;
}

export type LanguageBody = Body & { plugin: { language?: LanguageObject } };

export function getLanguageObject(body: Body): LanguageObject | undefined {
  return (body as LanguageBody).plugin.language;
}
