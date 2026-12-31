/* 只快取圖示等靜態檔；HTML 與程式一律走網路，避免登入後還停在舊的公開頁。 */
const BASE = '/again/app/';
const SHELL = 'again-shell-v9';
const SHELL_URLS = [`${BASE}manifest.webmanifest`, `${BASE}favicon.png`];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(SHELL).then((cache) => cache.addAll(SHELL_URLS)).then(() => self.skipWaiting()),
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((key) => key !== SHELL).map((key) => caches.delete(key))),
    ).then(() => self.clients.claim()),
  );
});

self.addEventListener('fetch', (event) => {
  const url = new URL(event.request.url);
  if (event.request.method !== 'GET') return;
  if (url.hostname.endsWith('cloudfunctions.net')) return;
  if (url.origin !== self.location.origin) return;
  if (!url.pathname.startsWith(BASE) && url.pathname !== '/again/app') return;

  const isDocument =
    event.request.mode === 'navigate' ||
    url.pathname === BASE ||
    url.pathname === '/again/app' ||
    url.pathname.endsWith('.html') ||
    url.pathname.endsWith('.js') ||
    url.pathname.endsWith('.css');

  if (isDocument) {
    event.respondWith(fetch(event.request).catch(() => caches.match(event.request)));
    return;
  }

  event.respondWith(
    fetch(event.request)
      .then((response) => {
        if (response.ok && url.pathname.startsWith(`${BASE}icons/`)) {
          const copy = response.clone();
          caches.open(SHELL).then((cache) => cache.put(event.request, copy));
        }
        return response;
      })
      .catch(() => caches.match(event.request)),
  );
});
