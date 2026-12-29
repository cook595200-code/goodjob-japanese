# 참 잘했어요 일본어 — Capacitor Android (.aab) 빌드 도우미 스크립트
# 사전 조건: Node.js, JDK 17, Android Studio & Android SDK 설치 완료
param(
  [switch]$ReleaseBundle
)

$ErrorActionPreference = 'Stop'
$root = Split-Path -Parent $PSScriptRoot
Set-Location $root

if (-not $env:ANDROID_HOME -and (Test-Path "$env:LOCALAPPDATA\Android\Sdk")) {
  $env:ANDROID_HOME = "$env:LOCALAPPDATA\Android\Sdk"
}

Write-Host '[1/4] Capacitor 패키지 설치 (npm install)...' -ForegroundColor Cyan
npm install

Write-Host '[2/4] 정적 웹 자산 www/ 복사 (npm run prepare:web)...' -ForegroundColor Cyan
npm run prepare:web

if (-not (Test-Path (Join-Path $root 'android'))) {
  Write-Host '[3/4] Android 프로젝트 생성 (npx cap add android)...' -ForegroundColor Cyan
  npx cap add android
} else {
  Write-Host '[3/4] Android 프로젝트 동기화 (npx cap sync android)...' -ForegroundColor Cyan
  npx cap sync android
}

if ($ReleaseBundle) {
  Write-Host '[4/4] Release AAB 빌드 (gradlew bundleRelease)...' -ForegroundColor Cyan
  Push-Location (Join-Path $root 'android')
  .\gradlew.bat bundleRelease
  Pop-Location
  Write-Host '완료: android\app\build\outputs\bundle\release\app-release.aab' -ForegroundColor Green
} else {
  Write-Host '[4/4] Android Studio에서 서명·빌드하려면 아래 명령을 실행하세요:' -ForegroundColor Yellow
  Write-Host '  npx cap open android' -ForegroundColor White
}
