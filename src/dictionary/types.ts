export interface DictionaryEntry {
  word: string;
  readings: string[];
  pos: string[];
  glosses: string[];
  common: boolean;
}

export interface KanjiInfo {
  literal: string;
  strokeCount: number | null;
  meanings: string[];
  readings: string[];
}

export interface DictionaryManifest {
  schemaVersion: number;
  shardCount: number;
  shardSizes: number[];
  entryCount: number;
  surfaceCount: number;
  source: string;
  sourceVersion: string;
  generatedAt: string;
}

export type DictionaryShard = Record<string, DictionaryEntry>;
