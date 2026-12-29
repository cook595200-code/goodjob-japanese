# WIKI.md — '참 잘했어요 일본어' 기술 백과사전

**참 잘했어요 일본어** (`goodjob-japanese`)의 이중 언어 TTS 구조, 92자 필순 데이터 모델, 방향 벡터 채점 알고리즘, 캔버스 및 PWA 오프라인 설계를 정리한 기술 문서입니다.

---

## 1. 시스템 아키텍처 개요

```text
index.html (5개 뷰: 표지 / 목차 / 받아쓰기 / 성적표 / 50음도 벽보)
   ├── css/style.css         (공책 표지 · 3D 펼침 · 원고지 · safe-area-inset)
   ├── js/kanaData.js        (히라가나 46 + 가타카나 46 = 92자 필순 + 엄마 멘트 뱅크)
   ├── js/strokeEngine.js    (비례 정규화 · 방향 벡터 채점 · シ/ツ · ソ/ン 규칙 · 가이드 렌더러)
   └── js/app.js             (이중 TTS 큐 · Press & Hold 힌트 · 캔버스 · localStorage · SW)
```

- **Zero Dependency**: 프레임워크·번들러·외부 API 없이 정적 파일만으로 즉시 실행됩니다.
- **100% 상대 경로(`./`)**: GitHub Pages 서브패스(`https://<user>.github.io/goodjob-japanese/`)와 Capacitor 앱 웹뷰 모두에서 수정 없이 동작합니다.

---

## 2. 이중 언어 TTS 시퀀서 (`ko-KR` + `ja-JP`)

| 발화 상황 | 언어 | 속도(`rate`) | 음높이(`pitch`) | 동작 규칙 |
| :--- | :--- | :---: | :---: | :--- |
| 표지 `[공책 펼치기]` | `ko-KR` | `0.88` | `1.05` | 사용자 제스처 안에서 오디오 잠금 해제 + 다정한 인사 |
| 단원 1번 문제 | `ko-KR` → 400ms → `ja-JP` | `0.88` / `0.85` | `1.05` / `1.00` | *"첫 번째 글자야, 들어봐."* 후 `400ms` 쉬고 일본어 발음 |
| 단원 2번~끝 문제 / `[다시 듣기]` | `ja-JP` | `0.85` | `1.00` | 해당 글자의 원어민 발음만 또렷하게 호명 |
| 채점 피드백(`◎`/`△`) & 완주 성적표 | `ko-KR` | `0.88` | `1.05` | 다정한 한국어 엄마 구어체 랜덤 멘트 |
| 오답(`/`) 전환 | `ko-KR` → 320ms → `ja-JP` | `0.88` / `0.85` | `1.05` / `1.00` | 다정한 격려 후 일본어 발음을 한 번 더 들려줌 |

- `speechRunId` 토큰 기반 시퀀서를 사용해 화면 이동·재출제 시 이전 발화 타이머를 즉시 취소(race condition 차단)합니다.
- 음성팩이 미설치된 환경에서도 체인이 멈추지 않도록 `onstart` 감지 기반 안전 폴백 타이머를 내장했습니다.

---

## 3. 일본어 92자 표준 필순 & 로컬 벡터 채점 엔진

### 3-1. 커리큘럼 구성 (총 92자)
- **1부 히라가나 청음 46자 (`あ~ん`)**: 50음도 10줄 (아·카·사·타·나·하·마·야·라·와+응) + 10문제 묶음 종합 시험.
- **2부 가타카나 청음 46자 (`ア~ン`)**: 50음도 10줄 + 10문제 묶음 종합 시험.
- 모든 템플릿은 일본 문부과학성 표준 필순을 따르며 `0~100` 정사각형 원고지 좌표계에 폴리라인으로 정의되어 있습니다.

### 3-2. 5단계 채점 파이프라인 (`StrokeEngine.evaluate`)
1. **비례 정규화 (`normalizeStrokes`)**: 긴 축을 80단위로 맞춘 종횡비 보존 정규화 + 각 획 32점 등간격 리샘플링(`resamplePoints`).
2. **핵심 혼동 문자 방향 벡터 규칙 (`checkDirectionRule`)**:
   - `シ` vs `ツ`: 가장 긴 획의 진행 각도(`atan2`: `↗` `-35°±52°` vs `↙` `+132°±52°`)와 나머지 두 점의 중심 좌표 배열(세로 정렬 vs 가로 정렬)을 동시 검증.
   - `ソ` vs `ン`: 긴 빗금의 진행 방향(`↙` vs `↗`)을 엄격히 검증.
   - 반대 글자 형태로 쓴 경우 `wrong`(/) + 구별 설명, 점 배치는 맞고 마지막 획만 반대로 그은 경우 `order`(△)로 친절히 교정.
3. **표준 필순 매칭 (`evaluateAgainstTemplate`)**:
   - 위치 평균 거리(`posDist`) + 4스텝 스무딩 접선 코사인 유사도(`dirCos`) + 시작→끝 현 각도차(`chordDiff`)를 결합.
   - 정순·정방향 통과 시 `perfect`(◎, 10점).
   - 획 방향 역전 또는 획순 순열 바뀜(`N <= 4`, 최대 24가지 순열 탐색) 시 `order`(△, 7점).
4. **손글씨 변형 & 둥근 루프 유연 보정**:
   - 히라가나 루프 문자(`loopFriendly: true`: `あ`, `お`, `す`, `な`, `ぬ`, `ね`, `の`, `は`, `ほ`, `ま`, `み`, `む`, `め`, `ゆ`, `よ`, `る`, `れ`, `わ`)는 곡률 편차를 넉넉히 허용.
   - 연결/분리 변형(`き` 3획, `さ` 2획, `り` 1획, `そ` 2획, `ふ` 3획, `ヲ` 2획)을 공식 `variants`로 검사하되, 타 문자 오탐 방지를 위해 동일 문자군 교차 검증(`isConfusedWithOtherChar`)을 함께 수행.
5. **교차 혼동 방지 (`isConfusedWithOtherChar`)**:
   - 동일 문자군 46자 전체와 방향성 유사도 및 Chamfer 점구름 유사도를 비교해 다른 글자와 뚜렷이 더 가까우면 오답(`/`) 처리 → **4,140쌍 교차 행렬 오탐 0건** 달성.

---

## 4. Press & Hold '살짝 힌트' & 원고지 캔버스

- **2겹 고해상도 캔버스**: `#guide-canvas`(밑그림·화살표 애니메이션)와 `#draw-canvas`(먹물 필기, `#1A1A1A`)를 `devicePixelRatio`(최대 3×)로 스케일링.
- **Press & Hold 전용 설계**: `pointerdown`/`touchstart`/`mousedown`에서만 `isHintHolding = true`로 가이드 픽셀을 렌더링하고, `pointerup`/`pointerleave`/`pointercancel`/`touchend`/`mouseup`/`blur`/`visibilitychange`/`click`에서 즉시 `clearRect`로 0픽셀 소거.
- 모바일 롱프레스 방해 차단을 위해 CSS `user-select: none; -webkit-touch-callout: none; touch-action: none` 및 JS `contextmenu`/`selectstart` `preventDefault()`를 적용했습니다.

---

## 5. `localStorage` 데이터 스키마 (`goodjob_japanese_v1`)

```json
{
  "chars": { "あ": { "status": "perfect", "bestScore": 10 } },
  "rowBest": { "hiragana": { "0": 100 }, "katakana": {} },
  "rowStamps": { "hiragana": { "0": true }, "katakana": {} },
  "examBest": { "hiragana": null, "katakana": null },
  "lastPosition": { "mode": "row", "script": "hiragana", "rowIndex": 1 },
  "showKoPronHint": true
}
```
