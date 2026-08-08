const segmenter = typeof Intl.Segmenter === "function" ? new Intl.Segmenter("ja", { granularity: "grapheme" }) : null;

export function splitGraphemes(text: string): string[] {
  const normalized = text.normalize("NFC");
  return segmenter ? [...segmenter.segment(normalized)].map((item) => item.segment) : Array.from(normalized);
}
