# SKILL.md — '참 잘했어요 일본어' 재사용 개발·검증 스킬 명세

이 문서는 **참 잘했어요 시리즈(한글·일본어·향후 영어/중국어)**에서 반복 재사용할 수 있는 핵심 기술 스킬 4가지를 표준화한 레퍼런스입니다.

---

## Skill 1: 이중 언어 TTS 시퀀서 (`ko-KR` 엄마 안내 + `ja-JP` 원어민 발음)

### 적용 목적
- 한국어 사용자가 외국어 문자를 들을 때, 딱딱한 기계음 대신 다정한 한국어 안내(`ko-KR`, `pitch: 1.05`, `rate: 0.88`)와 정확한 원어민 발음(`ja-JP`, `rate: 0.85`)을 매끄럽게 이어서 재생.

### 핵심 패턴
1. **오디오 잠금 해제**: 첫 표지 `[공책 펼치기]` 클릭 핸들러 안에서 첫 `speechSynthesis.speak()` 실행.
2. **토큰 기반 체이닝 (`speechRunId`)**: `[{ lang: 'ko-KR', text: '첫 번째 글자야, 들어봐.' }, { pauseMs: 400 }, { lang: 'ja-JP', text: item.speech }]` 순차 재생 중 새 발화 요청 시 `speechRunId++` 및 기존 타이머 일괄 정리.
3. **안전 폴백**: 음성 엔진이 없거나 `onend`가 발생하지 않는 환경에서도 체인이 끊기지 않도록 `onstart` 감시 폴백 타이머 적용.

---

## Skill 2: 일본어 방향 벡터 필순 채점기 (`シ/ツ` · `ソ/ン` 정밀 구분)

### 적용 목적
- 모양이 거의 같지만 획을 긋는 방향(올려 긋기 `↗` vs 내려 긋기 `↙`)과 점 배치로 글자가 갈리는 일본어 가타카나를 외부 AI API 없이 로컬 벡터 연산만으로 정확히 채점.

### 핵심 패턴
1. **방향성 폴리라인 메트릭**: 등간격 32점 리샘플링 후 위치 거리(`posDist`) + 접선 코사인(`dirCos`) + 시작→끝 각도차(`chordDiff`) 결합.
2. **방향 규칙 가드 (`directionRule`)**: 가장 긴 빗금의 `atan2` 각도가 `↗`인지 `↙`인지 판별하고, 점 2개의 중심 좌표가 세로 정렬(`シ`)인지 가로 정렬(`ツ`)인지 교차 검증.
3. **교차 오탐 차단**: 표준 템플릿과 손글씨 변형(`variants`) 모두 동일 문자군 46자 전체 대비 상대 마진(`isConfusedWithOtherChar`)을 통과해야만 `perfect` 승인.

---

## Skill 3: 토글 없는 Press & Hold '살짝 힌트'

### 적용 목적
- 학습자가 밑그림을 계속 켜두고 베끼지 않도록, 버튼을 누르고 있는 순간에만 힌트를 보여주고 손을 떼면 흔적 없이 사라지게 구현.

### 체크리스트
- [x] `pointerdown` / `touchstart` / `mousedown` → 가이드 렌더링
- [x] `pointerup` / `pointerleave` / `pointercancel` / `touchend` / `touchcancel` / `mouseup` / `mouseleave` / `blur` / `visibilitychange` / `click` → 즉시 `clearRect`
- [x] `contextmenu`, `selectstart` `preventDefault()` + CSS `user-select: none; -webkit-touch-callout: none; touch-action: none`

---

## Skill 4: 무의존 PWA & 헤드리스 Edge CDP 검증 파이프라인

### 핵심 절차
1. `icons/icon.svg` → 헤드리스 Edge CDP(`--headless=new --no-sandbox`)로 `192×192`, `512×512`, `512×512 maskable`, `180×180 apple-touch-icon` PNG 4종 렌더링.
2. Node.js 단위 테스트: 92자 전수 `perfect` + 4,140쌍 교차 행렬 오탐 0건 + `シ`/`ツ` & `ソ`/`ン` 역방향·혼동 테스트 + `き`/`さ` 변형 테스트.
3. 모바일 뷰포트(`390×844`, `DPR 2`) 실브라우저 E2E: 정적 에셋 HTTP 200, 콘솔 에러 0건, 이중 TTS 로그 간격, 힌트 픽셀 표시/소거, 실필기 완주 및 성적표/벽보 검증.
