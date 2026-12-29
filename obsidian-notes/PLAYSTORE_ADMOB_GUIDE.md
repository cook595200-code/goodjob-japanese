# Google Play 출시 & AdMob 수익화 가이드 — 참 잘했어요 일본어

> 대상 앱: **참 잘했어요 일본어** (`com.terry.goodjob.japanese`)  
> 시리즈 구성: 한글(`com.terry.goodjob.hangul`) · 일본어(`com.terry.goodjob.japanese`) · 영어(`com.terry.goodjob.english`) **독립 앱 3종**

---

## 1. 구글 플레이 개발자 계정 1개($25)로 3개 앱 각각 올리는 절차

Google Play Console 개인 개발자 계정은 **최초 1회 25달러** 결제 후, **하나의 계정 안에서 앱 개수 제한 없이** 한글·일본어·영어 3종을 각각 독립된 앱으로 등록·출시할 수 있습니다.

1. **개발자 계정 생성 및 본인 인증**
   - [Google Play Console](https://play.google.com/console) 접속 → 개인(Personal) 계정 선택 → 등록비 `$25` 결제 → 신분증·주소·전화번호 인증.
2. **독립 앱 3개 각각 만들기**
   - Play Console 좌측 **[모든 앱] → [앱 만들기]**를 3회 진행합니다.
   - 각 앱의 패키지명(`applicationId`)은 `capacitor.config.json`과 정확히 일치해야 합니다.
     - 1편: `참 잘했어요 한글` — `com.terry.goodjob.hangul`
     - 2편: `참 잘했어요 일본어` — `com.terry.goodjob.japanese`
     - 3편: `참 잘했어요 영어` — `com.terry.goodjob.english`
3. **스토어 등록정보 및 정책(1단계 무료·무광고 기준)**
   - **개인정보처리방침 URL**: `https://cook595200-code.github.io/goodjob-japanese/privacy.html` (GitHub Pages 발행 후 연결)
   - **앱 아이콘(512×512)**: `./icons/icon-512.png`
   - **모바일 스크린샷**: `C:\Users\USER\mobile-screenshots` 폴더의 PNG 활용(최소 2장, 권장 4장)
   - **광고 선언**: 1단계(`ADS_ENABLED: false`)에서는 **“아니요, 광고가 포함되어 있지 않습니다”** 선택
   - **데이터 보안**: 외부 서버 수집·공유 없음(온디바이스 저장만 사용)으로 제출
   - **타깃 연령층**: 가족/어린이 포함 시 Google Play 가족 정책 준수 체크

---

## 2. 개인 계정 필수 절차: 12명 × 14일 비공개 테스트(Closed Testing)

Google Play 개인 개발자 계정은 프로덕션(정식 출시) 전 **비공개 테스트 12명 × 14일 연속 유지** 조건을 통과해야 합니다. (3개 앱 각각 별도로 진행하거나 동시에 병행 가능)

1. **테스트 트랙 생성**
   - Play Console → **[테스트 → 비공개 테스트 → 트랙 관리]** → 서명된 `.aab` 파일 업로드 후 심사 제출.
2. **테스터 12명 이상 확보 (권장 15~20명)**
   - 가족·지인 구글 계정(Gmail)을 이메일 목록 또는 Google 그룹스로 등록합니다.
   - 중도 이탈을 대비해 최소 **15명 이상** 등록해 두는 것이 안전합니다.
3. **옵트인(Opt-in) 링크 배포 및 14일 연속 유지**
   - 비공개 테스트 심사 승인 후 발급되는 **웹 참여 링크**를 테스터에게 전달합니다.
   - 테스터가 링크를 눌러 **[테스터 되기]**를 클릭한 뒤, Play 스토어에서 앱을 설치하고 **14일 동안 삭제하지 않고** 가끔 실행해 주어야 합니다.
4. **프로덕션 액세스 신청 및 정식 출시**
   - 14일 연속 조건 충족 후 Play Console 대시보드의 **[프로덕션 액세스 신청]** 버튼 활성화 → 테스트 피드백 및 개선 내용 설문 작성 → 승인 완료 후 정식 출시!

---

## 3. Capacitor Android `.aab` 빌드 방법 (`«확인필요»`)

> **로컬 빌드 상태 (`«확인필요»`)**: 현재 PC에 JDK 17과 Android Studio 설치는 확인되었으나, npm 패키지 설치(`@capacitor/*`, `@capacitor-community/admob`), 서명 키(`.jks`) 생성 및 실제 `.apk`/`.aab` 바이너리 컴파일은 아직 실행하지 않았습니다.

로컬 PC에서 `.aab`를 생성하려면 아래 순서대로 실행합니다.

```powershell
cd C:\Users\USER\goodjob-japanese
.\scripts\build-android.ps1
npx cap open android
```

1. Android Studio가 열리면 Gradle 동기화가 끝날 때까지 대기합니다.
2. 상단 메뉴 **[Build → Generate Signed Bundle / APK → Android App Bundle (.aab)]** 선택.
3. 새 키스토어(`.jks`)를 안전한 별도 폴더(Git 저장소 밖!)에 생성·백업한 뒤 `release` 번들을 빌드합니다.
4. 생성된 `android/app/build/outputs/bundle/release/app-release.aab` 파일을 Play Console에 업로드합니다.

---

## 4. 트래픽 확보 후 AdMob ID만 넣어 광고 켜는 법 (3단계 전환)

본 앱에는 `@capacitor-community/admob` 1순위 + Web AdSense 보조 구조인 `js/adManager.js`가 이미 탑재되어 있으며, 현재는 **`ADS_ENABLED: false`** 로 완전 비활성(네트워크 호출 0건, 슬롯 숨김) 상태입니다.

### 안전 설계 원칙 (코드 강제 적용)
- **받아쓰기 필기 화면(`#view-practice`) 광고 영구 금지**: `ALLOWED_SLOTS = ['lobby', 'result']`로 제한되며, 필기 화면 진입 시 자동으로 `hideBanner()`를 호출합니다.
- **아동·가족 안전 필터 기본 내장**: `tagForChildDirectedTreatment: true`, `tagForUnderAgeOfConsent: true`, `maxAdContentRating: 'G'`, `npa: true` (비맞춤형 광고).

### 광고 활성화 4단계
1. **Google AdMob 콘솔 등록**: [AdMob](https://admob.google.com)에서 `참 잘했어요 일본어`(Android) 앱을 추가하고 **앱 ID(`ca-app-pub-...~...`)**와 **배너 광고 단위 ID(`ca-app-pub-.../...`)**를 발급받습니다.
2. **`android/app/src/main/AndroidManifest.xml`에 앱 ID 등록**:
   ```xml
   <meta-data
       android:name="com.google.android.gms.ads.APPLICATION_ID"
       android:value="ca-app-pub-실제앱ID~XXXXXXXXXX" />
   ```
3. **`js/adManager.js` 설정값 수정 (스위치 ON)**:
   ```js
   ADS_ENABLED: true,
   admob: {
     androidAppId: 'ca-app-pub-실제앱ID~XXXXXXXXXX',
     bannerAdId: 'ca-app-pub-실제배너단위ID/YYYYYYYYYY',
     interstitialAdId: 'ca-app-pub-실제전면단위ID/ZZZZZZZZZZ',
     initializeForTesting: false,
     testingDevices: []
   }
   ```
4. **재동기화 및 Play Console 선언 갱신**:
   - `npm run cap:sync` 실행 후 새 버전 `.aab` 빌드·업로드.
   - Play Console **[앱 콘텐츠 → 광고]**를 “예, 광고 포함”으로 변경하고, **[데이터 보안]**에 AdMob SDK 항목을 반영합니다.
