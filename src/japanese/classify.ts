export type CharacterType = "hiragana" | "katakana" | "kanji" | "latin" | "number" | "symbol" | "other";

export function classifyCharacter(character: string): CharacterType {
  const code = character.codePointAt(0) ?? 0;
  if ((code >= 0x3040 && code <= 0x309f) || code === 0x1b001) return "hiragana";
  if ((code >= 0x30a0 && code <= 0x30ff) || (code >= 0x31f0 && code <= 0x31ff) || (code >= 0xff66 && code <= 0xff9f)) return "katakana";
  if ((code >= 0x3400 && code <= 0x4dbf) || (code >= 0x4e00 && code <= 0x9fff) || (code >= 0x20000 && code <= 0x323af)) return "kanji";
  if (/\p{Script=Latin}/u.test(character)) return "latin";
  if (/\p{Number}/u.test(character)) return "number";
  if (/\p{Punctuation}|\p{Symbol}/u.test(character)) return "symbol";
  return "other";
}
