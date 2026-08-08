import { mkdir, readFile, readdir, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { shardFor } from "../src/dictionary/DictionaryService";
import type { DictionaryEntry, DictionaryShard } from "../src/dictionary/types";
import { normalizeJmdictWord, normalizeKanji, type RawJmdictWord } from "./normalize";

const RAW_DIR = join(process.cwd(), "data", "raw");
const OUT_DIR = join(process.cwd(), "public", "data");
const SHARD_COUNT = 64;

const files = await readdir(RAW_DIR).catch(() => {
  throw new Error("data/raw/ is missing. Add jmdict-eng*.json and kanjidic*.json before running this command.");
});

function select(pattern: RegExp, label: string, optional = false): string | undefined {
  const matches = files.filter((name) => pattern.test(name)).sort((a, b) => {
    const commonA = /common/i.test(a) ? 1 : 0;
    const commonB = /common/i.test(b) ? 1 : 0;
    return commonA - commonB || b.localeCompare(a);
  });
  if (!matches.length && !optional) throw new Error(`Missing ${label}. Expected ${pattern} in data/raw/.`);
  return matches[0];
}

const jmdictFile = select(/^jmdict-eng.*\.json$/i, "full English JMdict (jmdict-eng*.json)")!;
const kanjidicFile = select(/^kanjidic.*\.json$/i, "Kanjidic (kanjidic*.json)")!;
const kradFile = select(/^kradfile.*\.json$/i, "KRADFILE", true);
const radkFile = select(/^radkfile.*\.json$/i, "RADKFILE", true);

console.log(`Reading ${jmdictFile}…`);
const jmdict = JSON.parse(await readFile(join(RAW_DIR, jmdictFile), "utf8")) as {
  version?: string;
  commonOnly?: boolean;
  tags?: Record<string, string>;
  words?: RawJmdictWord[];
};
if (!Array.isArray(jmdict.words)) throw new Error(`${jmdictFile} does not contain a words array.`);
if (jmdict.commonOnly) console.warn("Warning: the selected JMdict file is common-only. A full jmdict-eng file is preferred.");

const shards = Array.from({ length: SHARD_COUNT }, () => new Map<string, DictionaryEntry>());
for (const raw of jmdict.words) {
  for (const entry of normalizeJmdictWord(raw, jmdict.tags)) {
    const shard = shards[Number.parseInt(shardFor(entry.word, SHARD_COUNT), 16)];
    const previous = shard.get(entry.word);
    if (!previous || (!previous.common && entry.common) || entry.glosses.length > previous.glosses.length) shard.set(entry.word, entry);
  }
}

console.log(`Reading ${kanjidicFile}…`);
const kanjidic = JSON.parse(await readFile(join(RAW_DIR, kanjidicFile), "utf8")) as { characters?: unknown[] };
if (!Array.isArray(kanjidic.characters)) throw new Error(`${kanjidicFile} does not contain a characters array.`);
const kanjiOutput: Record<string, ReturnType<typeof normalizeKanji>> = {};
for (const raw of kanjidic.characters) {
  const info = normalizeKanji(raw as Parameters<typeof normalizeKanji>[0]);
  if (info) kanjiOutput[info.literal] = info;
}

const componentOutput: Record<string, string[]> = {};
if (kradFile) {
  const data = JSON.parse(await readFile(join(RAW_DIR, kradFile), "utf8")) as { kanji?: Record<string, string[]> };
  for (const [literal, components] of Object.entries(data.kanji ?? {})) componentOutput[literal] = [...new Set(components)];
} else if (radkFile) {
  const data = JSON.parse(await readFile(join(RAW_DIR, radkFile), "utf8")) as { radicals?: Record<string, { kanji?: string[] }> };
  for (const [radical, record] of Object.entries(data.radicals ?? {})) {
    for (const literal of record.kanji ?? []) (componentOutput[literal] ??= []).push(radical);
  }
}

await mkdir(join(OUT_DIR, "dict"), { recursive: true });
let surfaceCount = 0;
for (let index = 0; index < SHARD_COUNT; index++) {
  const sorted = [...shards[index].entries()].sort(([a], [b]) => a.localeCompare(b, "ja"));
  surfaceCount += sorted.length;
  const output = Object.fromEntries(sorted) as DictionaryShard;
  await writeFile(join(OUT_DIR, "dict", index.toString(16).padStart(2, "0") + ".json"), JSON.stringify(output));
}

const sortedKanji = Object.fromEntries(Object.entries(kanjiOutput).sort(([a], [b]) => a.localeCompare(b, "ja")));
const sortedComponents = Object.fromEntries(Object.entries(componentOutput).sort(([a], [b]) => a.localeCompare(b, "ja")));
await writeFile(join(OUT_DIR, "kanji.json"), JSON.stringify(sortedKanji));
await writeFile(join(OUT_DIR, "components.json"), JSON.stringify(sortedComponents));
await writeFile(join(OUT_DIR, "dict", "manifest.json"), JSON.stringify({
  schemaVersion: 1,
  shardCount: SHARD_COUNT,
  shardSizes: shards.map((shard) => shard.size),
  entryCount: jmdict.words.length,
  surfaceCount,
  source: "JMdict via jmdict-simplified",
  sourceVersion: jmdict.version ?? "unknown",
  generatedAt: new Date().toISOString(),
}, null, 2));

console.log(`Built ${surfaceCount.toLocaleString()} searchable surfaces in ${SHARD_COUNT} shards and ${Object.keys(sortedKanji).length.toLocaleString()} kanji records.`);
