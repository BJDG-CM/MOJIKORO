import "./styles.css";
import { DictionaryService } from "./dictionary/DictionaryService";
import { LanguageWorld } from "./physics/world";
import type { LanguageObject } from "./physics/languageBody";
import { splitGraphemes } from "./japanese/graphemes";

type Locale = "ja" | "ko" | "en";
type MessageKey = keyof typeof copy.ko;

const copy = {
  ja: {
    tagline: "文字が、ころころ。", character: "文字", word: "単語", placeholder: "ことばを入力…", throw: "投げる",
    reset: "リセット", gravity: "重力", shake: "ゆらす", pause: "止める", play: "つづける", about: "紹介・出典",
    aboutText: "日本語そのものが素材になる、小さな物理の遊び場です。ぶつけて本物の単語を作り、もっと強く投げて元のかけらに戻してみましょう。",
    dataCredit: "辞書データ：EDRDG の JMdict、KANJIDIC2、KRADFILE/RADKFILE · jmdict-simplified 変換版",
    loading: "辞書の重さを量っています…", ready: "文字をつかんで、投げてみよう", error: "辞書データを作るには npm run data:build を実行してください。",
    limit: "お部屋がいっぱいです。静かな文字から片づけます。", merged: "新しいことばが生まれました", broken: "ことばがかけらに戻りました",
    reading: "読み", meaning: "意味", partOfSpeech: "品詞", strokes: "画数", mass: "質量", bounce: "弾み", unknown: "辞書にないことば",
    language: "言語", close: "閉じる", keyboard: "かなキーボード", hideKeyboard: "キーボードを閉じる", hiragana: "ひらがな", katakana: "カタカナ", delete: "一字消す", clear: "すべて消す", small: "小文字",
    playTitle: "まずは、これ！", combineTip: "文字を重ねて離すと合体", splitTip: "単語をダブルクリックで分解", traitTitle: "文字の性格", heavy: "重い", bouncy: "はずむ", floating: "浮く", warm: "熱い", cold: "冷たい", slippery: "すべる", sticky: "結ぶ", energetic: "速い",
    notWord: "その並びは、まだことばになりません", cantBreak: "この文字は、これ以上分けられません", recipeReady: "文字をつかんで、相手に重ねてみよう",
    random: "辞書からランダムに呼ぶ", randomLoading: "46万語の辞書から選んでいます…", randomSummoned: "どんな性格のことばかな？",
  },
  ko: {
    tagline: "글자가, 데굴데굴.", character: "글자", word: "단어", placeholder: "일본어를 입력하세요…", throw: "던지기",
    reset: "처음으로", gravity: "중력", shake: "흔들기", pause: "멈춤", play: "계속", about: "소개 · 출처",
    aboutText: "일본어 자체가 재료가 되는 작은 물리 놀이터입니다. 세게 부딪혀 진짜 단어를 만들고, 더 세게 던져 다시 깨뜨려 보세요.",
    dataCredit: "사전 데이터: EDRDG의 JMdict, KANJIDIC2, KRADFILE/RADKFILE · jmdict-simplified 변환본",
    loading: "사전의 무게를 재는 중…", ready: "글자를 잡아 던져 보세요", error: "사전 데이터를 만들려면 npm run data:build를 실행해 주세요.",
    limit: "공간이 꽉 찼어요. 잠잠한 글자부터 정리할게요.", merged: "새 단어가 태어났어요", broken: "말이 조각으로 돌아갔어요",
    reading: "읽기", meaning: "뜻", partOfSpeech: "품사", strokes: "획", mass: "질량", bounce: "탄성", unknown: "사전에 없는 말",
    language: "언어", close: "닫기", keyboard: "가나 키보드", hideKeyboard: "키보드 닫기", hiragana: "히라가나", katakana: "가타카나", delete: "한 글자 지우기", clear: "모두 지우기", small: "작은 글자",
    playTitle: "이것부터 해봐요!", combineTip: "글자를 겹쳐 놓으면 합성", splitTip: "단어를 더블클릭하면 분리", traitTitle: "글자의 성격", heavy: "무거움", bouncy: "통통 튐", floating: "떠오름", warm: "뜨거움", cold: "차가움", slippery: "미끄러움", sticky: "달라붙음", energetic: "빠름",
    notWord: "이 순서는 아직 단어가 아니에요", cantBreak: "이 글자는 더 나눌 수 없어요", recipeReady: "글자를 잡아 서로 겹쳐 보세요",
    random: "사전에서 무작위 소환", randomLoading: "46만 개 표기 중 하나를 고르는 중…", randomSummoned: "이번 단어는 어떤 성격일까요?",
  },
  en: {
    tagline: "Let the letters roll.", character: "Character", word: "Word", placeholder: "Type something in Japanese…", throw: "Throw",
    reset: "Reset", gravity: "Gravity", shake: "Shake", pause: "Pause", play: "Resume", about: "About · credits",
    aboutText: "A tiny physics playground where Japanese itself is the material. Collide pieces to craft real words, then throw them harder to break them apart.",
    dataCredit: "Dictionary data: JMdict, KANJIDIC2, KRADFILE/RADKFILE by EDRDG · converted with jmdict-simplified",
    loading: "Weighing the dictionary…", ready: "Grab a character and give it a throw", error: "Run npm run data:build to prepare the dictionary data.",
    limit: "The room is full. Making space from the quietest pieces.", merged: "A new word was born", broken: "The word returned to its pieces",
    reading: "Reading", meaning: "Meaning", partOfSpeech: "Part of speech", strokes: "strokes", mass: "Mass", bounce: "Bounce", unknown: "Not found in the dictionary",
    language: "Language", close: "Close", keyboard: "Kana keyboard", hideKeyboard: "Hide keyboard", hiragana: "Hiragana", katakana: "Katakana", delete: "Delete one", clear: "Clear all", small: "Small kana",
    playTitle: "Try this first!", combineTip: "Overlap and release to combine", splitTip: "Double-click a word to split", traitTitle: "Material traits", heavy: "Heavy", bouncy: "Bouncy", floating: "Floating", warm: "Hot", cold: "Cold", slippery: "Slippery", sticky: "Binding", energetic: "Fast",
    notWord: "That order is not a word yet", cantBreak: "This character cannot split any further", recipeReady: "Grab one piece and overlap it with another",
    random: "Summon from the dictionary", randomLoading: "Choosing from 464,000 dictionary forms…", randomSummoned: "What kind of personality did this word get?",
  },
} as const;

const app = document.querySelector<HTMLElement>("#app")!;
app.innerHTML = `
  <section class="shell">
    <header class="topbar">
      <a class="brand" href="#" aria-label="MOJIKORO home">
        <span class="brand-mark" aria-hidden="true">ころ</span>
        <span><strong>文字コロ</strong><small>MOJIKORO</small></span>
      </a>
      <p class="tagline" data-i18n="tagline"></p>
      <div class="top-actions">
        <button class="round-button about-button" type="button" data-i18n="about"></button>
        <div class="language-switch" role="group" data-i18n-aria="language">
          <button type="button" data-locale="ja" aria-pressed="false">日本語</button>
          <span aria-hidden="true">・</span>
          <button type="button" data-locale="ko" aria-pressed="true">한국어</button>
          <span aria-hidden="true">・</span>
          <button type="button" data-locale="en" aria-pressed="false">EN</button>
        </div>
      </div>
    </header>

    <section class="sandbox" aria-label="Japanese language physics sandbox">
      <canvas id="world"></canvas>
      <div class="paper-speckles" aria-hidden="true"></div>
      <div class="controls" aria-label="Sandbox controls">
        <button type="button" data-action="reset"><span aria-hidden="true">↺</span><span data-i18n="reset"></span></button>
        <label class="gravity-control"><span data-i18n="gravity"></span><input type="range" min="0" max="1.7" value="1" step="0.1" aria-label="Gravity" /></label>
        <button type="button" data-action="shake"><span aria-hidden="true">〰</span><span data-i18n="shake"></span></button>
        <button type="button" data-action="pause"><span aria-hidden="true">Ⅱ</span><span data-i18n="pause"></span></button>
      </div>
      <aside class="play-dock">
        <div class="play-dock-heading"><span class="mini-seal" aria-hidden="true">遊</span><h2 data-i18n="playTitle"></h2></div>
        <div class="play-guide">
          <p><b aria-hidden="true">⊕</b><span data-i18n="combineTip"></span></p>
          <p><b aria-hidden="true">↯</b><span data-i18n="splitTip"></span></p>
        </div>
        <div class="recipe-list" aria-label="Example recipes">
          <button type="button" data-recipe="電|車"><span>電 ＋ 車</span><small>→ 電車</small></button>
          <button type="button" data-recipe="火|山"><span>火 ＋ 山</span><small>→ 火山</small></button>
          <button type="button" data-recipe="日|本"><span>日 ＋ 本</span><small>→ 日本</small></button>
          <button type="button" data-recipe="自|動|車"><span>自 ＋ 動 ＋ 車</span><small>→ 自動車</small></button>
        </div>
        <p class="trait-title" data-i18n="traitTitle"></p>
        <div class="trait-legend">
          <span><b>重</b><i data-i18n="heavy"></i></span><span><b>跳</b><i data-i18n="bouncy"></i></span>
          <span><b>浮</b><i data-i18n="floating"></i></span><span><b>熱</b><i data-i18n="warm"></i></span>
          <span><b>冷</b><i data-i18n="cold"></i></span><span><b>滑</b><i data-i18n="slippery"></i></span>
          <span><b>結</b><i data-i18n="sticky"></i></span><span><b>速</b><i data-i18n="energetic"></i></span>
        </div>
      </aside>
      <p class="status" role="status" data-i18n="loading"></p>
      <aside class="inspector" aria-live="polite" hidden></aside>

      <form class="composer">
        <section class="kana-keyboard" hidden>
          <div class="keyboard-head">
            <div class="script-switch" role="group" aria-label="Kana script">
              <button type="button" data-script="hiragana" aria-pressed="true" data-i18n="hiragana"></button>
              <button type="button" data-script="katakana" aria-pressed="false" data-i18n="katakana"></button>
            </div>
            <div class="keyboard-tools">
              <button type="button" data-key-action="clear" data-i18n="clear"></button>
              <button type="button" data-key-action="close" aria-label="Close keyboard">×</button>
            </div>
          </div>
          <div class="kana-grid"></div>
          <div class="modifier-row">
            <button type="button" data-modifier="dakuten" aria-label="Dakuten">゛</button>
            <button type="button" data-modifier="handakuten" aria-label="Handakuten">゜</button>
            <button type="button" data-modifier="small" data-i18n="small"></button>
            <button type="button" data-kana="ー">ー</button>
            <button type="button" data-kana="、">、</button>
            <button type="button" data-kana="。">。</button>
            <button class="delete-key" type="button" data-key-action="delete" data-i18n-aria="delete">⌫</button>
          </div>
        </section>
        <div class="mode-switch" role="group" aria-label="Spawn mode">
          <button type="button" data-mode="character" aria-pressed="true" data-i18n-aria="character"><span aria-hidden="true">字</span></button>
          <button type="button" data-mode="word" aria-pressed="false" data-i18n-aria="word"><span aria-hidden="true">語</span></button>
        </div>
        <label class="input-wrap">
          <span aria-hidden="true">あ</span>
          <input maxlength="32" autocomplete="off" spellcheck="false" data-i18n-placeholder="placeholder" />
        </label>
        <button class="keyboard-toggle" type="button" aria-expanded="false" data-i18n-aria="keyboard"><span aria-hidden="true">かな</span></button>
        <button class="random-button" type="button" data-action="random" data-i18n-aria="random"><span aria-hidden="true">🎲</span></button>
        <button class="throw-button" type="submit"><span data-i18n="throw"></span><span aria-hidden="true">↗</span></button>
      </form>
    </section>
  </section>

  <dialog class="about-dialog">
    <button class="dialog-close" type="button" aria-label="Close">×</button>
    <div class="seal" aria-hidden="true">文</div>
    <p class="eyebrow">文字コロ · MOJIKORO</p>
    <h2 data-i18n="tagline"></h2>
    <p data-i18n="aboutText"></p>
    <p class="credit" data-i18n="dataCredit"></p>
    <a href="https://www.edrdg.org/" target="_blank" rel="noreferrer">EDRDG</a>
    <a href="https://github.com/scriptin/jmdict-simplified" target="_blank" rel="noreferrer">jmdict-simplified</a>
  </dialog>
`;

const storedLocale = localStorage.getItem("mojikoro-locale");
let locale: Locale = storedLocale === "ja" || storedLocale === "en" ? storedLocale : "ko";
let mode: "character" | "word" = "character";
let kanaScript: "hiragana" | "katakana" = "hiragana";
let lastInspected: LanguageObject | null = null;
let world: LanguageWorld | undefined;
let statusTimer = 0;

const translate = (): void => {
  document.documentElement.lang = locale;
  document.querySelectorAll<HTMLElement>("[data-i18n]").forEach((element) => {
    const key = element.dataset.i18n as MessageKey;
    element.textContent = copy[locale][key];
  });
  document.querySelectorAll<HTMLInputElement>("[data-i18n-placeholder]").forEach((element) => {
    element.placeholder = copy[locale][element.dataset.i18nPlaceholder as MessageKey];
  });
  document.querySelectorAll<HTMLElement>("[data-i18n-aria]").forEach((element) => {
    element.setAttribute("aria-label", copy[locale][element.dataset.i18nAria as MessageKey]);
  });
  document.querySelectorAll<HTMLButtonElement>("[data-locale]").forEach((button) => {
    button.setAttribute("aria-pressed", String(button.dataset.locale === locale));
  });
  if (lastInspected) renderInspector(lastInspected);
};

const showStatus = (key: MessageKey, hold = 2200): void => {
  const element = document.querySelector<HTMLElement>(".status")!;
  window.clearTimeout(statusTimer);
  element.textContent = copy[locale][key];
  element.classList.add("visible");
  if (hold) statusTimer = window.setTimeout(() => element.classList.remove("visible"), hold);
};

const renderInspector = (object: LanguageObject, x?: number, y?: number): void => {
  lastInspected = object;
  const panel = document.querySelector<HTMLElement>(".inspector")!;
  const entry = object.dictionaryEntry;
  const info = object.kanjiInfo;
  const rows = [
    entry?.readings.length ? `<div><dt>${copy[locale].reading}</dt><dd>${entry.readings.slice(0, 2).join(" · ")}</dd></div>` : "",
    entry?.glosses.length ? `<div><dt>${copy[locale].meaning}</dt><dd>${entry.glosses.slice(0, 3).join("; ")}</dd></div>` : "",
    entry?.pos.length ? `<div><dt>${copy[locale].partOfSpeech}</dt><dd>${entry.pos.slice(0, 3).join(" · ")}</dd></div>` : "",
    info?.strokeCount ? `<div><dt>${copy[locale].strokes}</dt><dd>${info.strokeCount}</dd></div>` : "",
    `<div><dt>${copy[locale].mass}</dt><dd>${object.physicsProfile.density.toFixed(4)}</dd></div>`,
    `<div><dt>${copy[locale].bounce}</dt><dd>${object.physicsProfile.restitution.toFixed(2)}</dd></div>`,
  ].join("");
  panel.innerHTML = `<button type="button" aria-label="${copy[locale].close}">×</button><h3>${escapeHtml(object.text)}</h3>${entry ? "" : `<p class="unknown">${copy[locale].unknown}</p>`}<dl>${rows}</dl>`;
  panel.hidden = false;
  const sandbox = document.querySelector<HTMLElement>(".sandbox")!;
  panel.style.left = `${Math.max(12, Math.min(sandbox.clientWidth - 260, (x ?? sandbox.clientWidth * .68) + 14))}px`;
  panel.style.top = `${Math.max(72, Math.min(sandbox.clientHeight - 260, (y ?? 130) - 36))}px`;
  panel.querySelector("button")?.addEventListener("click", () => { panel.hidden = true; lastInspected = null; });
};

const escapeHtml = (value: string): string => value.replace(/[&<>"']/g, (character) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[character]!);

document.querySelectorAll<HTMLButtonElement>("[data-locale]").forEach((button) => button.addEventListener("click", () => {
  locale = button.dataset.locale as Locale;
  localStorage.setItem("mojikoro-locale", locale);
  translate();
}));

document.querySelectorAll<HTMLButtonElement>("[data-mode]").forEach((button) => button.addEventListener("click", () => {
  mode = button.dataset.mode as typeof mode;
  document.querySelectorAll<HTMLButtonElement>("[data-mode]").forEach((item) => item.setAttribute("aria-pressed", String(item === button)));
}));

document.querySelector<HTMLFormElement>(".composer")!.addEventListener("submit", (event) => {
  event.preventDefault();
  const input = document.querySelector<HTMLInputElement>(".composer input")!;
  const value = input.value.trim();
  if (!value || !world) return;
  void world.spawn(value, mode === "word");
  input.value = "";
  input.focus();
});

const kanaSets = {
  hiragana: splitGraphemes("あいうえおかきくけこさしすせそたちつてとなにぬねのはひふへほまみむめもやゆよらりるれろわをん"),
  katakana: splitGraphemes("アイウエオカキクケコサシスセソタチツテトナニヌネノハヒフヘホマミムメモヤユヨラリルレロワヲン"),
};
const dakutenMap: Record<string, string> = Object.fromEntries([
  ...splitGraphemes("かきくけこさしすせそたちつてとはひふへほ").map((key, index) => [key, splitGraphemes("がぎぐげござじずぜぞだぢづでどばびぶべぼ")[index]]),
  ...splitGraphemes("カキクケコサシスセソタチツテトハヒフヘホ").map((key, index) => [key, splitGraphemes("ガギグゲゴザジズゼゾダヂヅデドバビブベボ")[index]]),
]);
const handakutenMap: Record<string, string> = Object.fromEntries([
  ...splitGraphemes("はひふへほ").map((key, index) => [key, splitGraphemes("ぱぴぷぺぽ")[index]]),
  ...splitGraphemes("ハヒフヘホ").map((key, index) => [key, splitGraphemes("パピプペポ")[index]]),
]);
const smallKanaMap: Record<string, string> = Object.fromEntries([
  ...splitGraphemes("あいうえおつやゆよわアイウエオツヤユヨワカケ").map((key, index) => [key, splitGraphemes("ぁぃぅぇぉっゃゅょゎァィゥェォッャュョヮヵヶ")[index]]),
]);
const kanaGrid = document.querySelector<HTMLElement>(".kana-grid")!;
const kanaPanel = document.querySelector<HTMLElement>(".kana-keyboard")!;
const keyboardToggle = document.querySelector<HTMLButtonElement>(".keyboard-toggle")!;
const composerInput = document.querySelector<HTMLInputElement>(".composer input")!;

const renderKanaKeys = (): void => {
  kanaGrid.innerHTML = kanaSets[kanaScript].map((kana) => `<button type="button" data-kana="${kana}">${kana}</button>`).join("");
};
const insertText = (text: string): void => {
  const start = composerInput.selectionStart ?? composerInput.value.length;
  const end = composerInput.selectionEnd ?? start;
  composerInput.setRangeText(text, start, end, "end");
  composerInput.focus();
};
const transformPreviousKana = (mapping: Record<string, string>): void => {
  const cursor = composerInput.selectionStart ?? composerInput.value.length;
  if (cursor === 0) return;
  const before = composerInput.value.slice(0, cursor);
  const previous = splitGraphemes(before).at(-1);
  if (!previous || !mapping[previous]) return;
  composerInput.setRangeText(mapping[previous], cursor - previous.length, cursor, "end");
  composerInput.focus();
};
const closeKeyboard = (): void => {
  kanaPanel.hidden = true;
  keyboardToggle.setAttribute("aria-expanded", "false");
  keyboardToggle.setAttribute("aria-label", copy[locale].keyboard);
};

keyboardToggle.addEventListener("click", () => {
  const shouldOpen = kanaPanel.hidden;
  kanaPanel.hidden = !shouldOpen;
  keyboardToggle.setAttribute("aria-expanded", String(shouldOpen));
  keyboardToggle.setAttribute("aria-label", copy[locale][shouldOpen ? "hideKeyboard" : "keyboard"]);
  if (shouldOpen) composerInput.focus();
});
document.querySelectorAll<HTMLButtonElement>("[data-script]").forEach((button) => button.addEventListener("click", () => {
  kanaScript = button.dataset.script as typeof kanaScript;
  document.querySelectorAll<HTMLButtonElement>("[data-script]").forEach((item) => item.setAttribute("aria-pressed", String(item === button)));
  renderKanaKeys();
}));
kanaPanel.addEventListener("click", (event) => {
  const button = (event.target as HTMLElement).closest<HTMLButtonElement>("button");
  if (!button) return;
  if (button.dataset.kana) insertText(button.dataset.kana);
  if (button.dataset.modifier === "dakuten") transformPreviousKana(dakutenMap);
  if (button.dataset.modifier === "handakuten") transformPreviousKana(handakutenMap);
  if (button.dataset.modifier === "small") transformPreviousKana(smallKanaMap);
  if (button.dataset.keyAction === "delete") {
    const start = composerInput.selectionStart ?? composerInput.value.length;
    const end = composerInput.selectionEnd ?? start;
    if (start !== end) composerInput.setRangeText("", start, end, "end");
    else if (start > 0) {
      const previous = splitGraphemes(composerInput.value.slice(0, start)).at(-1);
      if (previous) composerInput.setRangeText("", start - previous.length, start, "end");
    }
    composerInput.focus();
  }
  if (button.dataset.keyAction === "clear") { composerInput.value = ""; composerInput.focus(); }
  if (button.dataset.keyAction === "close") closeKeyboard();
});
renderKanaKeys();

document.querySelector<HTMLButtonElement>("[data-action=reset]")!.addEventListener("click", () => world?.reset());
document.querySelector<HTMLButtonElement>("[data-action=shake]")!.addEventListener("click", () => world?.shake());
document.querySelector<HTMLButtonElement>("[data-action=random]")!.addEventListener("click", () => void world?.spawnRandom());
document.querySelector<HTMLInputElement>(".gravity-control input")!.addEventListener("input", (event) => world?.setGravity(Number((event.target as HTMLInputElement).value)));
document.querySelector<HTMLButtonElement>("[data-action=pause]")!.addEventListener("click", (event) => {
  const paused = world?.togglePause() ?? false;
  const button = event.currentTarget as HTMLButtonElement;
  button.querySelector<HTMLElement>("[data-i18n]")!.textContent = copy[locale][paused ? "play" : "pause"];
  button.querySelector<HTMLElement>("[aria-hidden]")!.textContent = paused ? "▶" : "Ⅱ";
});
document.querySelectorAll<HTMLButtonElement>("[data-recipe]").forEach((button) => button.addEventListener("click", () => {
  const parts = button.dataset.recipe?.split("|").filter(Boolean) ?? [];
  if (parts.length) void world?.spawnRecipe(parts);
}));

const dialog = document.querySelector<HTMLDialogElement>(".about-dialog")!;
document.querySelector(".about-button")!.addEventListener("click", () => dialog.showModal());
dialog.querySelector(".dialog-close")!.addEventListener("click", () => dialog.close());
dialog.addEventListener("click", (event) => { if (event.target === dialog) dialog.close(); });

translate();

const start = async (): Promise<void> => {
  const dictionary = new DictionaryService();
  try {
    await dictionary.initialize();
    world = new LanguageWorld(document.querySelector<HTMLCanvasElement>("#world")!, dictionary, {
      onInspect: (object, x, y) => {
        if (object) renderInspector(object, x, y);
        else { document.querySelector<HTMLElement>(".inspector")!.hidden = true; lastInspected = null; }
      },
      onNotice: (key) => showStatus(key),
    });
    world.reset();
    showStatus("ready", 2800);
  } catch (error) {
    console.error(error);
    showStatus("error", 0);
  }
};

void start();
