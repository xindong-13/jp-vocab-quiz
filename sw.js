/* 日文單字選擇題 — Service Worker
   讓 App 加到手機主畫面後可以離線使用。
   改過程式之後執行 bump-version.ps1（版本號 +1），手機下次開啟就會提示更新。 */

const VERSION = 'jq-v3';
const ASSETS = [
  './',
  './index.html',
  './manifest.json',
  './icons/icon-192.png',
  './icons/icon-512.png',
  './icons/apple-touch-icon.png',
  './icons/favicon-64.png',
];

/* 先裝好但不急著上場，等使用者按「立即更新」再接手，
   避免練習到一半畫面突然被換掉。 */
self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(VERSION).then(c => c.addAll(ASSETS).catch(() => {})));
});

self.addEventListener('message', (e) => {
  if (e.data && e.data.type === 'SKIP_WAITING') self.skipWaiting();
});

/* 只清掉自己（jq- 開頭）的舊快取。
   GitHub Pages 上同一個帳號的所有 App（每日任務、コトバ…）共用同一個快取空間，
   不能把別的 App 的快取也刪掉。 */
self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.filter(k => k.startsWith('jq-') && k !== VERSION).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;

  // 先拿網路上的最新版，拿不到（離線）就用快取
  e.respondWith(
    fetch(req)
      .then(res => {
        if (res.ok) {
          const copy = res.clone();
          caches.open(VERSION).then(c => c.put(req, copy)).catch(() => {});
        }
        return res;
      })
      .catch(() => caches.match(req, { ignoreSearch: true }).then(r => r || caches.match('./index.html')))
  );
});
