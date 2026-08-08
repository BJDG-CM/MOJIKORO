import type { DictionaryEntry, KanjiInfo } from "../src/dictionary/types";

interface RawKana { text?: string; common?: boolean }
interface RawKanji { text?: string; common?: boolean }
interface RawSense { partOfSpeech?: string[]; gloss?: Array<{ lang?: string; text?: string }> }
export interface RawJmdictWord { kanji?: RawKanji[]; kana?: RawKana[]; sense?: RawSense[] }

export function normalizeJmdictWord(raw: RawJmdictWord, tags: Record<string, string> = {}): DictionaryEntry[] {
  const kanji = (raw.kanji ?? []).filter((item) => item.text);
  const kana = (raw.kana ?? []).filter((item) => item.text);
  const surfaces = [...new Set([...kanji.map((item) => item.text!), ...kana.map((item) => item.text!)])];
  const readings = [...new Set(kana.map((item) => item.text!))].slice(0, 4);
  const senses = raw.sense ?? [];
  const pos = [...new Set(senses.flatMap((sense) => sense.partOfSpeech ?? []).map((tag) => tags[tag] ?? tag))].slice(0, 4);
  const glosses = [...new Set(senses.flatMap((sense) => sense.gloss ?? []).filter((gloss) => !gloss.lang || gloss.lang === "eng").map((gloss) => gloss.text).filter((text): text is string => Boolean(text)))].slice(0, 3);
  const common = [...kanji, ...kana].some((item) => item.common === true);
  return surfaces.map((word) => ({ word, readings, pos, glosses, common }));
}

interface RawKanjidicCharacter {
  literal?: string;
  misc?: { strokeCounts?: number[] };
  readingMeaning?: { groups?: Array<{ readings?: Array<{ type?: string; value?: string }>; meanings?: Array<{ lang?: string; value?: string }> }> };
}

export function normalizeKanji(raw: RawKanjidicCharacter): KanjiInfo | undefined {
  if (!raw.literal) return undefined;
  const groups = raw.readingMeaning?.groups ?? [];
  const meanings = [...new Set(groups.flatMap((group) => group.meanings ?? []).filter((meaning) => !meaning.lang || meaning.lang === "en").map((meaning) => meaning.value).filter((value): value is string => Boolean(value)))].slice(0, 6);
  const readings = [...new Set(groups.flatMap((group) => group.readings ?? []).filter((reading) => reading.type === "ja_on" || reading.type === "ja_kun").map((reading) => reading.value).filter((value): value is string => Boolean(value)))].slice(0, 8);
  return { literal: raw.literal, strokeCount: raw.misc?.strokeCounts?.[0] ?? null, meanings, readings };
}
