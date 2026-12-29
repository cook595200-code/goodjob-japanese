# WORK_REPORT.md — '참 잘했어요 일본어' 제작·검증 최종 보고서

> **프로젝트**: 참 잘했어요 일본어 (2편 일본어판 · `goodjob-japanese`)  
> **작업 경로**: `C:\Users\USER\goodjob-japanese`  
> **기술 스택**: 순수 HTML5 · CSS3 · Vanilla JS · Web Speech API(`ko-KR` + `ja-JP`) · `localStorage` · PWA Service Worker  
> **배포 준비 상태**: 로컬 Git 커밋 완료 (`git push` 미실행 · `CNAME` 미생성 · 100% 상대 경로 `./`)

---

## 1. 구현 완료 내역

### 1-1. 감성 UX & 이중 언어 TTS
- **기계식 문구 0건**: "학습을 시작합니다", "정답입니다", "오답입니다", "완료되었습니다"를 UI·TTS 전체에서 완전 배제.
- **이중 언어 음성 출력**:
  - 모든 안내·격려·칭찬: 다정한 한국어 엄마 구어체(`ko-KR`, `pitch: 1.05`, `rate: 0.88`).
  - 문제 글자 발음 호명: 또렷한 일본어 원어민 발음(`ja-JP`, `rate: 0.85`).
  - 표지 `[공책 펼치기 (눌러서 시작)]` 클릭 시 오디오 잠금 해제 + 한국어 인사 + 페이지 펼침 애니메이션.
  - 단원 첫 문제: `ko-KR` *"첫 번째 글자야, 들어봐."* → `400ms` 쉼 → `ja-JP` 글자 발음.
- **한글 발음 안내 토글**: `'아' 소리가 나는 글자야` 형태의 다정한 발음 안내를 표시하되 목차·연습 화면 토글로 언제든 숨김 가능(`localStorage` 저장). 정답 일본어 글자 모양은 풀이 중 절대 비노출.

### 1-2. 92자 커리큘럼 & 50음도 진도 벽보
- **1부 히라가나 청음 46자 (`あ~ん`)**: 50음도 10줄 (아·카·사·타·나·하·마·야·라·와+응) + 10문제 묶음 종합 시험.
- **2부 가타카나 청음 46자 (`ア~ン`)**: 50음도 10줄 + 10문제 묶음 종합 시험.
- **단원 완료 성적표**: 100점 환산 점수 + 빨간 한국식 **'참 잘했어요'** 도장 + 직접 쓴 글씨 썸네일 공책 + `[이어서 다음 줄 쓰기]` 자동 연결.
- **나의 50음도 진도 벽보**: 히라가나 46자 / 가타카나 46자 탭 전환, 완료 칸 색상·도장 표시, `localStorage`(`goodjob_japanese_v1`) 영구 저장.

### 1-3. 원고지 캔버스 & Press & Hold '살짝 힌트' & 일본어 필순 채점 엔진
- 정사각형 원고지 2겹 캔버스(`#1A1A1A`, `devicePixelRatio`, `touch-action: none`).
- **Press & Hold '살짝 힌트'**: 누르는 동안만 연한 회색 밑그림 + 획순 번호(`①②③`) 표시, 손 떼는 즉시 소거, `contextmenu`/`selectstart`/`user-select`/`-webkit-touch-callout` 완전 차단.
- **92자 로컬 벡터 채점 엔진 (`js/strokeEngine.js`)**:
  - `シ`(위→아래 점 2개 + `↗` 올려 긋기) vs `ツ`(좌→우 점 2개 + `↙` 내려 긋기), `ソ`(↙) vs `ン`(↗) 방향 벡터 및 점 배치 정밀 구분.
  - 히라가나 둥근 루프(`あ`, `ぬ`, `め`, `れ`, `わ` 등) 및 손글씨 변형(`き` 3획/4획, `さ` 2획/3획 등) 유연 보정.
  - 3단계 빨간 색연필 연출(`◎` 10점 / `△` 7점 + 움직이는 화살표 가이드 / `/` 0점 → 따라쓰기 5점).

### 1-4. 스토어·PWA 규격 및 에셋
- `manifest.json`, `sw.js`, `privacy.html`, `capacitor.config.json`(`com.goodjob.japanese`), `.github/workflows/deploy.yml`.
- `icons/icon.svg` 기반 고해상도 PNG 4종 렌더링 완료:
  - `icons/icon-192.png` (192×192)
  - `icons/icon-512.png` (512×512)
  - `icons/icon-maskable-512.png` (512×512)
  - `icons/apple-touch-icon.png` (180×180)

---

## 2. 자체 전수 검증 결과

| 검증 항목 | 세부 내용 | 결과 |
| :--- | :--- | :---: |
| JS 문법 검사 (`node --check`) | `kanaData.js`, `strokeEngine.js`, `app.js`, `sw.js` | **통과 (오류 0건)** |
| 정적 규칙 검사 | 금지 기계어 0건, `CNAME` 파일 미존재, 상대 경로 `./` | **통과** |
| 92자 전수 단위 테스트 | 히라가나 46자 + 가타카나 46자 표준 필순 `perfect` 채점 | **92 / 92 통과** |
| 4,140쌍 교차 행렬 테스트 | 히라가나 46×45 + 가타카나 46×45 타 문자 오탐(`perfect`) 검사 | **0건 (오탐 없음)** |
| `シ`/`ツ` & `ソ`/`ン` 구분 | 상호 혼동(`wrong`) 및 마지막 획 역방향(`order`/`wrong`) 구분 | **전항목 통과** |
| 손글씨 변형 & 획순 바뀜 | `き` 3획 / `さ` 2획 유연 처리, `も` 가로선 먼저(`order` 7점) | **전항목 통과** |
| 헤드리스 Edge 모바일 E2E (`390×844`, DPR 2) | 콘솔 에러 0건, 정적 에셋 14종 HTTP 200, 표지→로비 `ko-KR` 인사, 첫 문제 `ko-KR`→400ms→`ja-JP`, Press & Hold 힌트(`45,216px`→`0px`)·롱프레스 차단, 아행 완주→100점 성적표→카행 연결, `シ`/`ツ` 채점 구분, 50음도 벽보 탭, 10문제 종합 시험 | **43 / 43 통과** |

### 검증 중 발견 및 즉시 수정한 버그
- **손글씨 변형(`variants`) 교차 오탐 버그 수정**: 최초 4,140쌍 교차 행렬 검증에서 `き`/`さ`/`そ`의 연결형 변형 분기가 동일 문자군 교차 검증(`isConfusedWithOtherChar`)을 건너뛰어 5건의 오탐이 발견됨 → 변형 분기에도 `overrideTargetStrokes` 기반 교차 검증을 적용해 **4,140쌍 오탐 0건** 및 **92/92 전수 통과** 달성.

---

## 3. 갤럭시 실기 회귀 조사 — 원인 분석 및 패치 내역 (2026-12-30)

### 3-1. 수정 전 원인 분석 (3부작 공통 발견)
1. **하단 액션 버튼 잘림 / 세로 스크롤 발생 원인**:
   - `.canvas-frame`이 `width: 100%; aspect-ratio: 1 / 1; max-height: 390px`로 설정되어 있고 상단에 한글 발음 안내 행까지 포함되어 있어, 갤럭시 실기(`360~412px`)에서 하단 버튼 3개가 뷰포트 아래로 밀려남.
2. **모바일 '살짝 힌트 꾹 누르기' 오작동 원인**:
   - `pointerdown`·`touchstart`·`mousedown` 중복 등록으로 인한 안드로이드 이벤트 충돌 및 `setPointerCapture` 누락 + `pointerleave` 즉시 종료로 손가락 미세 이동 시 힌트가 꺼지는 문제 발견.
   - 캔버스 측 `contextmenu` 및 `-webkit-touch-callout: none` 보강 필요.

### 3-2. 적용된 패치 및 실기 규격 재검증 결과
- `css/style.css`: `#view-practice` `100dvh` 한 화면 고정 + `.canvas-frame` `min(86vw, 100%, calc(100dvh - 350px), 420px)` 정사각형 축소 + `.btn-hint > * { pointer-events: none; }` + 힌트·캔버스 양쪽 `touch-action: none; user-select: none; -webkit-touch-callout: none;`
- `js/app.js`: `PointerEvent` 전용 분기(`setPointerCapture` + `hintPointerId` 가드 플래그, 중복 이벤트 제거) + `ResizeObserver` DPR 동기화 + 캔버스 `contextmenu`/`selectstart` 차단
- `sw.js`: 캐시 버전 `goodjob-japanese-v3` 갱신
- **3개 모바일 뷰포트 실측 E2E 결과 (콘솔 에러 0건)**:
  - `360×800`: 캔버스 `310×310`, 하단 버튼 바닥 `788 / 800px`, 힌트 `35,683px → 0px`, `あ(◎)` 통과
  - `412×915`: 캔버스 `354×354`, 하단 버튼 바닥 `903 / 915px`, 힌트 `45,216px → 0px`, `あ(◎)` 통과
  - `360×640`(주소창 포함): 캔버스 `290×290`, 하단 버튼 바닥 `628 / 640px`, 힌트 `32,104px → 0px`, `あ(◎)` 통과


---

## 추가 고도화: Google Play 독립 패키징 & AdMob 스위치 어댑터 (v7)
- **독립 패키지명 확정**: `com.terry.goodjob.japanese` (`capacitor.config.json`, `package.json`, `scripts/prepare-web.js`, `scripts/build-android.ps1`)
- **AdMob 1순위 어댑터 (`js/adManager.js`)**:
  - 기본 `ADS_ENABLED: false` (1단계 무료·무광고·외부 호출 0건)
  - `@capacitor-community/admob` 1순위 + Web AdSense 보조
  - 아동·가족 안전 필터(`tagForChildDirectedTreatment: true`, `maxAdContentRating: 'G'`, `npa: true`) 내장
  - 받아쓰기 필기 화면(`#view-practice`) 광고 영구 차단(`ALLOWED_SLOTS = ['lobby', 'result']`)
- **음성 호흡·문서 갱신**: 쉼표 호흡 `250ms` 통일, `privacy.html` 가족/AdMob 정책 보강, `sw.js` `v7` 갱신, `PLAYSTORE_ADMOB_GUIDE.md` 작성 및 옵시디언 동기화 완료
- **«확인필요» 항목**: 실제 Android `.apk`/`.aab` 바이너리 컴파일·서명 및 실기기 TTS 목소리 품질
