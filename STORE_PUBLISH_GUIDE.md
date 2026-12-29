# STORE_PUBLISH_GUIDE.md — GitHub Pages · Google Play · App Store 발행 가이드

**참 잘했어요 일본어** (`com.goodjob.japanese`)를 웹(PWA) 및 모바일 앱스토어에 정식 출시하기 위한 단계별 실전 안내서입니다.

---

## 1. GitHub Pages 무료 배포 (PWA 웹앱)

본 프로젝트는 `CNAME` 없이 모든 리소스를 상대 경로(`./`)로 작성했으며 `.github/workflows/deploy.yml`이 이미 포함되어 있습니다.

1. GitHub에서 새 공개 저장소(예: `goodjob-japanese`)를 생성합니다.
2. 로컬 저장소(`C:\Users\USER\goodjob-japanese`)에서 원격을 연결하고 푸시합니다:
   ```powershell
   git remote add origin https://github.com/<내계정>/goodjob-japanese.git
   git push -u origin main
   ```
3. GitHub 저장소 **Settings → Pages → Build and deployment → Source**를 **GitHub Actions**로 선택합니다.
4. 배포 완료 후 `https://<내계정>.github.io/goodjob-japanese/`에서 접속 및 홈 화면 추가(PWA 설치)를 확인합니다.
   - 개인정보처리방침 URL: `https://<내계정>.github.io/goodjob-japanese/privacy.html`

---

## 2. Google Play 출시 (Capacitor 또는 Bubblewrap TWA)

### 방법 A: Capacitor 네이티브 패키징 (권장, 오프라인 완전 내장)
`capacitor.config.json`이 이미 `appId: "com.goodjob.japanese"`, `appName: "참 잘했어요 일본어"`, `webDir: "."`로 준비되어 있습니다.

```powershell
npm init -y
npm install @capacitor/core @capacitor/cli @capacitor/android
npx cap add android
npx cap sync android
npx cap open android
```
- Android Studio에서 **Build → Generate Signed Bundle / APK → Android App Bundle (.aab)** 생성.
- Google Play Console에서 개인정보처리방침 URL로 배포된 `privacy.html` 주소를 등록하고, 데이터 보안 설문에서 **“사용자 데이터를 수집하거나 공유하지 않음”**으로 체크합니다.

### 방법 B: Bubblewrap TWA (PWA 기반 초경량 배포)
```powershell
npm install -g @bubblewrap/cli
bubblewrap init --manifest=https://<내계정>.github.io/goodjob-japanese/manifest.json
bubblewrap build
```

---

## 3. Apple App Store 출시 (iOS / iPadOS)

macOS 및 Xcode 환경에서 Capacitor iOS 프로젝트를 생성합니다:

```bash
npm install @capacitor/ios
npx cap add ios
npx cap sync ios
npx cap open ios
```
- `icons/icon-512.png` 및 `icons/apple-touch-icon.png`를 바탕으로 AppIcon(1024×1024 투명 배경 없음)을 세팅합니다.
- `css/style.css`에 `env(safe-area-inset-top/bottom/left/right)`가 이미 적용되어 노치/다이나믹 아일랜드 기기에서 안전하게 표시됩니다.
- App Store Connect 심사 정보:
  - **개인정보 보호 정책 URL**: `https://<내계정>.github.io/goodjob-japanese/privacy.html`
  - **앱 개인정보 보호(영양 라벨)**: “이 앱에서 데이터를 수집하지 않음” 선택.
  - **연령 등급**: `4+` (교육, 광고·결제·외부 추적 없음).

---

## 4. 스토어 출시 전 최종 체크리스트

- [x] `manifest.json` (`standalone`, `portrait`, `icon-192.png`, `icon-512.png`, `icon-maskable-512.png`, `icon.svg`)
- [x] `icons/apple-touch-icon.png` (180×180)
- [x] `sw.js` 상대 경로 오프라인 캐시 동작
- [x] `privacy.html` 개인정보 미수집 및 `localStorage` 초기화 안내 완비
- [x] `capacitor.config.json` (`com.goodjob.japanese`) 준비 완료
- [x] `CNAME` 미존재 및 GitHub Actions 배포 워크플로우 완비
