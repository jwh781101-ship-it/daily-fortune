# 🥠 오늘의 포춘쿠키 (daily-fortune)

하루에 한 번 포춘쿠키를 깨뜨려 **오늘의 운세 · 오늘의 명언 · 행운 포인트**를 확인하는 공개 웹앱입니다.
빌드 도구 없이 정적 파일만으로 동작하며, GitHub Pages에서 바로 서비스됩니다.

- 라이브: https://jwh781101-ship-it.github.io/daily-fortune/
- 모바일 우선(390×844) · PC에서는 중앙 정렬된 종이 카드 형태
- 가입·로그인·서버 저장 없음 — 결과는 브라우저(localStorage)에만 저장

## 주요 기능

| 기능 | 설명 |
| --- | --- |
| 포춘쿠키 인터랙션 | 황금빛 쿠키를 누르면 흔들리며 반으로 갈라지고, 안에서 운세 쪽지가 펼쳐집니다 (SVG + CSS, `prefers-reduced-motion` 대응) |
| 하루 1회 | 한국 시간(KST) 0시에 새 쿠키. 같은 날 다시 열면 같은 쪽지, 남은 시간 카운트다운 표시 |
| 오늘의 운세 | 종합 운세 120종 + 재물·연애/대인·일/공부·건강 한 줄씩 |
| 오늘의 명언 | 명언 122종 + 출처 + 한 줄 코멘트 |
| 행운 포인트 | 행운의 색 24종 · 행운의 숫자 · 오늘의 한 행동 39종 |
| 공유 | Canvas로 1080×1350 PNG 카드 생성 → 저장 / Web Share |
| 보관함 | 최근 30일 쪽지를 기기에 보관, 펼쳐서 다시 보기 |
| 기본기 | `manifest.webmanifest`, 아이콘(192/512/maskable), OG 메타, `privacy.html`, `404.html`, `robots.txt`, `sitemap.xml`, FAQ |

## 파일 구조

```
index.html            화면 (닫힌 쿠키 · 결과 · FAQ · 보관함)
styles.css            전체 스타일 (골드/크림 · 종이 질감)
app.js                날짜 계산·시드 난수·저장·애니메이션·보관함·공유
card.js               1080×1350 포춘 카드 PNG 렌더러 (Canvas)
data/fortunes.js      운세 120종 + 항목별 한 줄 + 행운 색/행동
data/quotes.js        명언 122종 + 출처 + 코멘트
privacy.html          개인정보처리방침
manifest.webmanifest  PWA 매니페스트
icon-*.png            앱 아이콘 / og-image.jpg  OG 이미지
```

## 동작 방식

- **날짜**: `Intl.DateTimeFormat`의 `Asia/Seoul` 기준으로 `YYYY-MM-DD` 키를 만듭니다. 한국은 서머타임이 없어 자정 계산은 `UTC+9` 고정 오프셋으로 처리합니다.
- **결과 고정**: 기기마다 무작위 `uid`를 만들고 `hash(날짜|uid)` 시드로 항목을 뽑습니다. 같은 날 같은 기기에서는 항상 같은 결과가 나오고, 기기가 다르면 다른 결과가 나옵니다.
- **저장**: `localStorage`의 `dailyFortune.v2`에 `{uid, sound, days:{날짜: {fi, qi, ci, ai, mi, li, wi, hi, num, t}}}` 형태로 저장합니다. 최근 30일만 남기고 자동 정리합니다.
- **공유 카드**: 웹폰트(Gowun Batang) 로드를 기다린 뒤 Canvas에 그립니다. iOS에서는 `navigator.share`로 공유 시트를 열어 "이미지 저장"을 선택할 수 있습니다.

## 콘텐츠 수정

`data/fortunes.js`, `data/quotes.js`의 배열에 항목을 추가하면 됩니다.
항목 수가 바뀌어도 이미 저장된 기록은 인덱스로 보관되므로 과거 쪽지가 깨질 수 있습니다. 큰 변경 시 `localStorage` 키의 버전(`daily-fortune.v2` → `v3`)을 올려 초기화하는 편이 안전합니다.

## 로컬 실행

```bash
cd projects/daily-fortune
python3 -m http.server 8765      # http://127.0.0.1:8765
```

`file://`로 열면 localStorage·폰트 동작이 브라우저마다 달라질 수 있어 로컬 서버 사용을 권장합니다.

## 배포

`main` 브랜치 루트(`/`)를 GitHub Pages 소스로 사용합니다. 별도 빌드 단계가 없습니다.

```bash
git add -A && git commit -m "..." && git push
```

## 참고

- 운세·명언은 재미를 위한 콘텐츠이며, 미래 예측이나 의학적·재무적 조언이 아닙니다.
- 명언은 널리 알려진 구절을 한국어로 다듬어 실었습니다. 출처 표기는 일반적으로 통용되는 귀속을 따랐습니다.
- 광고: `index.html`의 `#ad-slot` 자리에 AdSense 단위를 넣을 수 있도록 자리만 비워 두었습니다. 도입 시 `privacy.html`의 광고 조항을 갱신하세요.
