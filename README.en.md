# 文字コロ / MOJIKORO

[日本語](README.md) · [한국어](README.ko.md) · [English](README.en.md)

**[Play in your browser](https://bjdg-cm.github.io/MOJIKORO/)**

A 2D physics sandbox where Japanese characters roll around—*koro-koro*. Grab them, throw them, collide them, craft them, and break them apart. JMdict determines whether `電 + 車 → 電車` can exist, while KANJIDIC2 stroke counts influence the physical weight of kanji.

## Highlights

- Matter.js physics with custom Canvas rendering for dragging, throwing, collision, and rotation
- Character and word spawn modes with Korean and English UI
- Dictionary-backed collision crafting and high-impact breaking
- Data-backed kanji decomposition when KRADFILE is available
- Subtle deterministic properties derived from glosses, POS, readings, phonetics, and stroke counts
- 64 lazily loaded dictionary shards with in-memory caching
- Responsive desktop, touch, and resize support

## Setup

Node.js 20 or newer is recommended.

On Windows, double-click `MOJIKORO.bat` to start the local server and open the site directly in your default web browser. Close the accompanying terminal window to stop the server.

```bash
npm install
npm run data:build
npm run test
npm run dev
```

Run `npm run build` for a production bundle. Release versions may remain in filenames under `data/raw/`.

Expected data:

- `jmdict-eng*.json` — full English distribution preferred
- `kanjidic*.json`
- `kradfile*.json` — optional
- `radkfile*.json` — optional

`npm run data:build` reads the real JSON structure and keeps only gameplay and UI fields. It distributes every JMdict surface form across 64 deterministic shards under `public/data/dict/`; KANJIDIC2 and component data become separate compact indexes. Raw sources are never bundled for the browser.

## Playing

Use the bottom bar to throw Japanese text as separate characters or one word. Drag and release an object to throw it, or click briefly to inspect its dictionary and physical properties. Pieces that form a real word merge after a strong collision; a harder impact breaks them apart again.

## Credits

See [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md) for data attribution and license details.
