import type { DictionaryEntry, DictionaryManifest, DictionaryShard, KanjiInfo } from "./types";

export function hashText(text: string): number {
  let hash = 0x811c9dc5;
  for (const character of text.normalize("NFC")) {
    hash ^= character.codePointAt(0) ?? 0;
    hash = Math.imul(hash, 0x01000193);
  }
  return hash >>> 0;
}

export function shardFor(text: string, shardCount = 64): string {
  return (hashText(text) % shardCount).toString(16).padStart(2, "0");
}

export class DictionaryService {
  private manifest?: DictionaryManifest;
  private kanji = new Map<string, KanjiInfo>();
  private components = new Map<string, string[]>();
  private readonly shards = new Map<string, Promise<DictionaryShard>>();

  async initialize(): Promise<void> {
    try {
      const [manifest, kanji, components] = await Promise.all([
        this.fetchJson<DictionaryManifest>("/data/dict/manifest.json"),
        this.fetchJson<Record<string, KanjiInfo>>("/data/kanji.json"),
        this.fetchJson<Record<string, string[]>>("/data/components.json").catch(() => ({})),
      ]);
      this.manifest = manifest;
      this.kanji = new Map(Object.entries(kanji));
      this.components = new Map(Object.entries(components));
    } catch (error) {
      throw new Error(
        "Dictionary data is missing. Run `npm run data:build` after placing jmdict-eng*.json and kanjidic*.json in data/raw/.",
        { cause: error },
      );
    }
  }

  async lookupWord(surface: string): Promise<DictionaryEntry | undefined> {
    if (!this.manifest) return undefined;
    const normalized = surface.normalize("NFC");
    const shardId = shardFor(normalized, this.manifest.shardCount);
    let pending = this.shards.get(shardId);
    if (!pending) {
      pending = this.fetchJson<DictionaryShard>(`/data/dict/${shardId}.json`);
      this.shards.set(shardId, pending);
    }
    return (await pending)[normalized];
  }

  getKanji(literal: string): KanjiInfo | undefined {
    return this.kanji.get(literal);
  }

  getComponents(literal: string): string[] {
    return this.components.get(literal) ?? [];
  }

  private async fetchJson<T>(path: string): Promise<T> {
    const base = import.meta.env.BASE_URL.endsWith("/") ? import.meta.env.BASE_URL : `${import.meta.env.BASE_URL}/`;
    const resolvedPath = `${base}${path.replace(/^\//, "")}`;
    const response = await fetch(resolvedPath);
    if (!response.ok) throw new Error(`${resolvedPath}: ${response.status}`);
    return response.json() as Promise<T>;
  }
}
