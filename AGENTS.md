# AGENTS.md — '참 잘했어요 일본어' 작업 규칙 및 시리즈 아키텍처 지침

이 문서는 **‘참 잘했어요 일본어’ (2편 일본어판)** 웹앱의 개발·검증·문서화·배포 준비 시 반드시 준수해야 할 절대 규칙과 아키텍처 원칙을 정의합니다.

---

## 1. 안전 및 격리 규칙

1. **독립 작업 폴더**: 모든 생성·수정·삭제 작업은 `C:\Users\USER\goodjob-japanese` 내부에서만 수행한다. 다른 형제 폴더(`goodjob-hangul`, `moms-hangul-dictation`, `goodjob-english` 등)는 절대 수정·삭제하지 않는다.
2. **원격 푸시 절대 금지**: 로컬 `git init -b main`, `git add .`, `git commit`까지만 완료하고 `git push`는 절대 실행하지 않는다.
3. **GitHub Pages 호환 & CNAME 금지**:
   - `CNAME` 파일은 절대 생성하지 않는다.
   - 모든 HTML, CSS, JS, Manifest, Service Worker 리소스 경로는 반드시 상대 경로(`./`)를 사용한다.
4. **무료 · 온디바이스 원칙**:
   - 유료 API, 외부 백엔드, 무거운 프레임워크/번들러를 금지한다.
   - 순수 `HTML5`, `CSS3`, `Vanilla JS`, 브라우저 내장 `Web Speech API (speechSynthesis)`, `localStorage`, `Service Worker`만 사용한다.

---

## 2. '참 잘했어요 일본어' 6대 UX 불변 규칙

1. **기계식 문구 0건 원칙**:
   - "학습을 시작합니다", "정답입니다", "오답입니다", "완료되었습니다" 등 기계식 문구를 UI와 TTS 전체에서 배제한다.
2. **이중 언어 TTS 규칙**:
   - 안내·격려·칭찬: 다정한 한국어 엄마 구어체(`ko-KR`, `pitch: 1.05`, `rate: 0.88`).
   - 문제 글자 발음 호명: 또렷한 일본어 원어민 발음(`ja-JP`, `rate: 0.85`).
   - 단원 첫 문제: `ko-KR` *"첫 번째 글자야, 들어봐."* 출력 완료/지연 후 `400ms` 쉬고 `ja-JP` 글자 발음 호명.
3. **정답 글자 모양 비노출 & 선택적 한글 발음 안내**:
   - 풀이 중 정답 일본어 글자 모양은 절대 화면에 노출하지 않는다(Press & Hold 힌트 누르는 순간 및 오답 따라쓰기 모드 제외).
   - `'아' 소리가 나는 글자야` 형태의 한글 발음 안내는 설정 토글로 숨김/표시 가능해야 한다.
4. **Press & Hold '살짝 힌트'**:
   - 토글 금지. 누르고 있는 동안에만 연한 회색 밑그림 + 획순 번호(`①②③`)를 표시하고 손을 떼는 즉시 지운다.
   - `contextmenu`, `selectstart`, `user-select: none`, `-webkit-touch-callout: none`으로 모바일 롱프레스 방해를 원천 차단한다.
5. **일본어 표준 필순 & 핵심 혼동 문자 방향 구분**:
   - 히라가나 46자 + 가타카나 46자 = 92자 전체의 표준 필순 벡터를 검증한다.
   - `シ`(↗) vs `ツ`(↙), `ソ`(↙) vs `ン`(↗)의 진행 방향 각도와 점 배치를 반드시 구분한다.
   - 히라가나 둥근 루프와 손글씨 변형(`き` 3획/4획, `さ` 2획/3획 등)은 유연하게 보정하거나 친절한 `△`(7점)로 안내한다.
6. **스토어 심사 필수 규격**:
   - `manifest.json` (`standalone`, `portrait`, PNG 192/512/maskable + SVG), `sw.js`, `privacy.html`, `capacitor.config.json` (`com.goodjob.japanese`), `env(safe-area-inset-*)`를 빠짐없이 갖춘다.

---

## 3. 모듈 구조 및 데이터 키 규약

- **`js/kanaData.js`** (`window.KanaData` / CommonJS export):
  - `HIRAGANA_ROWS` (10줄 46자), `KATAKANA_ROWS` (10줄 46자), `HIRAGANA` (46), `KATAKANA` (46), `ALL_KANA` (92).
  - `MOM_VOICES` (한국어 다정 구어체 멘트 뱅크).
  - `getRow(script, rowIndex)`, `getExamItems(script, count)` (10문제 종합 시험 생성기).
- **`js/strokeEngine.js`** (`window.StrokeEngine` / CommonJS export):
  - 비례 정규화(`normalizeStrokes`), 방향성 폴리라인 유사도(`strokeSimilarity`), 역방향/순서 바뀜 탐색, `シ`/`ツ` & `ソ`/`ン` 방향 벡터 규칙, 손글씨 변형 템플릿 매칭, 정적 힌트/빨간 점선 화살표 가이드 렌더러.
- **`js/app.js`** (`window.GoodJobJapaneseApp`):
  - `localStorage` 키: `goodjob_japanese_v1` (진도, 최고 점수, 도장, 이어하기 위치, 한글 발음 안내 토글 상태).
  - 이중 TTS 큐(`ko-KR` → `400ms` → `ja-JP`), 2단 표지 진입, 고해상도 원고지 캔버스, Press & Hold 힌트, 3단계 빨간 색연필 채점, 성적표, 50음도 진도 벽보(히라가나/가타카나 탭).
