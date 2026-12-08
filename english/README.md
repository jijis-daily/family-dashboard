# Quokka Buddy 🦘

쿼카 캐릭터와 함께하는 무료 영어 회화 · 어휘 복습 웹앱입니다.
서버 없이 GitHub Pages에서 정적으로 동작하며, 학습 기록은 그 기기의 브라우저(localStorage)에만 저장됩니다.

- 주소: https://jijis-daily.github.io/family-dashboard/english/
- 기술: HTML + CSS + 바닐라 JS, Web Speech API(`webkitSpeechRecognition`), `speechSynthesis`
- 외부 라이브러리 없음 (폰트만 Google Fonts, 없으면 시스템 폰트로 대체)

## 파일 구성

| 파일 | 설명 |
| --- | --- |
| `index.html` | 화면 뼈대 (홈 · 대화 · 단어장 · 복습) |
| `style.css` | 디자인 (크림 `#FFFDF7` + 하늘 `#E8F4FD` / `#2B8CEE`, 390px 모바일 우선) |
| `data.js` | **학습 콘텐츠** — 5개 테마의 어휘와 대화 5턴 |
| `app.js` | 대화 진행, 음성인식/TTS, 단어장 저장, 복습 퀴즈 |
| `assets/quokka-hello.mp4` | 히어로 · 응원 모달의 쿼카 애니메이션 (5초, 2.3MB) |
| `assets/quokka-pose.jpg` | 영상 로딩 전 포스터 (fallback) |
| `assets/quokka-avatar.png` | 말풍선·상단 프로필용 얼굴 컷 |

## 콘텐츠 수정 방법

`data.js`의 `THEMES`만 고치면 앱에 바로 반영됩니다.

```js
{
  id: 'zoo', emoji: '🦘', title: '호주 동물원', en: 'Zoo & Animals',
  vocab: [{ w: 'koala', ko: '코알라', ex: 'The koala is sleeping.' }, ...],
  turns: [{
    q: 'What animals do you want to see?',   // 쿼카가 하는 영어 질문
    qKo: '동물원에서 어떤 동물을 보고 싶어?',   // 힌트에 보이는 한국어
    sample: 'I want to see koalas!',          // 정답 예시(힌트·듣기)
    sampleKo: '나는 코알라를 보고 싶어요!',
    expect: [['koala'], ['kangaroo']],        // 이 중 한 묶음이 모두 나오면 정답
    words: ['koala', 'kangaroo']              // 놓치면 틀린 단어장에 저장할 단어
  }]
}
```

- `expect`의 안쪽 배열은 **모두** 들어 있어야 하고, 바깥 배열은 **하나라도** 맞으면 정답입니다.
- `'|'`로 발음 인식 변형을 묶을 수 있습니다. 예: `['let us|let\'s|lets']`
- 단어는 3글자 이상이면 어미 변화도 인정합니다(`koala` → `koalas`).

## 동작 규칙

- 별: 대화 정답 +2, 씬 클리어 +10, 복습 정답 +1, 3회 연속 정답 졸업 +5, 하루 목표(3번 말하기) 달성 선물 +5
- 틀린 단어장: 대화에서 목표 단어를 놓치거나, 힌트·"모르겠어요"를 쓰거나, 퀴즈에서 틀리면 자동 저장 (뜻 · 예문 · 발음 · 틀린 횟수)
- 복습: 플래시카드 / 듣고 뜻 맞히기 / 따라 말하기, 3번 연속 정답이면 졸업
- 마이크를 쓸 수 없는 환경에서는 `⌨️ 입력`과 힌트 단어 칩으로 똑같이 진행됩니다.
- 학습 기록 초기화: 앱 상단 ☰ → 학습 기록 지우기

## 배포

`main` 브랜치에 푸시하면 1분 안에 반영됩니다.
CSS·JS를 고친 뒤 화면이 예전 그대로라면 `index.html`의 `?v=5` 숫자를 올려 주세요 (브라우저 캐시 10분).
`english/` 폴더만 사용하며, 상위 `index.html`(가족 대시보드)은 건드리지 않습니다.
