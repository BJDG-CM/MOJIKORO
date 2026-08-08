# 文字コロ / MOJIKORO

[日本語](README.md) · [한국어](README.ko.md) · [English](README.en.md)

**[브라우저에서 플레이](https://bjdg-cm.github.io/MOJIKORO/)**

문자가 데굴데굴 굴러다니듯 일본어 글자와 단어를 집고, 던지고, 부딪치고, 합성하고, 깨뜨리는 2D 물리 샌드박스입니다. `電 + 車 → 電車`처럼 JMdict가 만들 수 있는 단어를 결정하고, KANJIDIC2의 획수가 한자의 무게에 영향을 줍니다.

## 주요 기능

- Matter.js 물리와 직접 그리는 Canvas를 이용한 드래그, 던지기, 충돌, 회전
- 글자·단어 생성 모드와 한국어·영어 UI 전환
- 충돌 중 사전 검색을 통한 단어 합성, 강한 충격에 의한 분해
- KRADFILE 데이터가 있을 때 한자를 실제 구성요소로 분해
- 영어 뜻, 품사, 읽기, 음운, 획수에서 계산되는 절제된 결정론적 물성
- 64개 샤드로 나눈 지연 로딩 사전과 메모리 캐시
- 데스크톱·터치·화면 크기 변경 지원

## 설치와 실행

Node.js 20 이상을 권장합니다.

Windows에서는 `MOJIKORO.bat`를 더블클릭하면 로컬 서버가 실행되고 기본 웹브라우저에서 사이트가 바로 열립니다. 함께 열린 터미널 창을 닫으면 서버도 종료됩니다.

```bash
npm install
npm run data:build
npm run test
npm run dev
```

프로덕션 빌드는 `npm run build`로 만듭니다. `data/raw/`의 파일명에는 릴리스 버전이 포함되어도 됩니다.

필수·선택 데이터:

- `jmdict-eng*.json` — full English 버전을 우선 사용
- `kanjidic*.json`
- `kradfile*.json` — 선택
- `radkfile*.json` — 선택

`npm run data:build`는 실제 JSON 구조를 읽고 UI와 게임에 필요한 정보만 정규화합니다. JMdict의 모든 표기형을 결정론적 해시로 64개 샤드에 나누어 `public/data/dict/`에 저장하며, KANJIDIC2와 구성요소 정보는 별도 소형 인덱스로 만듭니다. 원본 데이터는 브라우저 번들에 포함되지 않습니다.

## 조작법

아래 입력창에서 일본어를 글자 또는 단어로 던지세요. 물체를 끌었다 놓으면 던질 수 있고, 짧게 클릭하면 사전 정보와 물성을 확인할 수 있습니다. 실제 단어가 되는 조각끼리 충분히 빠르게 충돌하면 합쳐지고, 더 강한 충격을 받으면 다시 깨집니다.

## 출처

사전 데이터와 라이선스는 [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md)를 확인하세요.
