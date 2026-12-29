/**
 * 참 잘했어요 일본어 — 오프라인 지원 PWA Service Worker
 * 상대 경로(./) 기반 캐싱으로 GitHub Pages 서브패스 및 앱스토어 웹뷰 완벽 호환
 */
const CACHE_NAME = 'goodjob-japanese-v1';
const CORE_ASSETS = [
  './',
  './index.html',
  './privacy.html',
  './manifest.json',
  './css/style.css',
  './js/kanaData.js',
  './js/strokeEngine.js',
  './js/app.js',
  './icons/icon.svg',
  './icons/icon-192.png',
  './icons/icon-512.png',
  './icons/icon-maskable-512.png',
  './icons/apple-touch-icon.png'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(CORE_ASSETS)).then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k)))
    ).then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  if (event.request.method !== 'GET') return;

  const url = new URL(event.request.url);
  if (url.origin !== self.location.origin) {
    // 외부 웹폰트 등: 네트워크 우선, 실패 시 캐시 폴백
    event.respondWith(
      fetch(event.request)
        .then((res) => {
          const clone = res.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(event.request, clone));
          return res;
        })
        .catch(() => caches.match(event.request))
    );
    return;
  }

  // 앱 자체 정적 에셋: 캐시 우선 + 백그라운드 갱신(Stale-While-Revalidate)
  event.respondWith(
    caches.match(event.request).then((cached) => {
      const networkFetch = fetch(event.request)
        .then((res) => {
          if (res && res.status === 200) {
            const clone = res.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put(event.request, clone));
          }
          return res;
        })
        .catch(() => cached);
      return cached || networkFetch;
    })
  );
});
