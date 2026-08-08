# 文字コロ / MOJIKORO

[日本語](README.md) · [한국어](README.ko.md) · [English](README.en.md)

**[ブラウザーで遊ぶ](https://bjdg-cm.github.io/MOJIKORO/)**

文字がころころ転がるように、日本語の文字や単語をつかみ、投げ、ぶつけ、合成し、砕くことができる 2D 物理サンドボックスです。`電 + 車 → 電車` のように、JMdict がクラフト可能な語彙を決め、KANJIDIC2 の画数が漢字の重さに影響します。

## 特徴

- Matter.js の物理演算と独自 Canvas 描画によるドラッグ、投擲、衝突、回転
- 文字モードと単語モード、韓国語・英語の UI 切り替え
- 衝突時の辞書検索による単語合成と、強い衝撃による再分解
- KRADFILE が利用可能な場合の漢字部品への分解
- 英語の語義、品詞、読み、音韻、画数から生成される控えめで決定的な物性
- 64 シャードの遅延読み込み辞書とメモリキャッシュ
- デスクトップ、タッチ端末、画面サイズ変更への対応

## セットアップ

Node.js 20 以降を推奨します。

Windows では `MOJIKORO.bat` をダブルクリックするだけで、ローカルサーバーと既定のウェブブラウザーが開きます。表示されたターミナルを閉じるとサーバーも終了します。

```bash
npm install
npm run data:build
npm run test
npm run dev
```

本番ビルドは `npm run build` で作成します。`data/raw/` ではリリース番号を含むファイル名をそのまま使用できます。

必要なデータ:

- `jmdict-eng*.json`（full English 版を優先）
- `kanjidic*.json`
- `kradfile*.json`（任意）
- `radkfile*.json`（任意）

`npm run data:build` は実際の JSON 構造を読み、UI とゲームに必要な範囲だけを正規化します。JMdict の各表記を決定的ハッシュで 64 個に分割し、`public/data/dict/` に書き出します。KANJIDIC2 と部品情報は小さな別インデックスになります。元データはブラウザ用バンドルに含まれません。

## 操作

下部から日本語を入力し、文字または単語として投げます。物体はドラッグして放すと投げられ、短くクリックすると辞書と物性を確認できます。十分な速度で実在する語の部品同士を衝突させると合成され、さらに強い衝撃で分解されます。

## クレジット

辞書データとライセンスの詳細は [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md) を参照してください。
