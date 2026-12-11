/**
 * Service Worker leve para habilitar instalação nativa do App PWA (Android/iOS)
 * e manter a casca do Leitor Contínuo disponível mesmo com oscilações de Wi-Fi.
 */
const CACHE_NAME = 'ceti-carteirinha-pwa-v2';
const SHELL_ASSETS = [
  './',
  './index.html',
  './leitor.html',
  './manifest.json',
  './icon-192.png',
  './icon-512.png'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then((cache) => cache.addAll(SHELL_ASSETS))
      .then(() => self.skipWaiting())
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
  const req = event.request;
  // Nunca intercepta requisições POST nem chamadas à API do Google Apps Script
  if (req.method !== 'GET' || req.url.includes('script.google.com') || req.url.includes('script.googleusercontent.com')) {
    return;
  }

  // Estratégia Network-First com fallback para cache offline
  event.respondWith(
    fetch(req)
      .then((res) => {
        if (res && res.status === 200 && req.url.startsWith(self.location.origin)) {
          const clone = res.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(req, clone)).catch(() => {});
        }
        return res;
      })
      .catch(() => caches.match(req))
  );
});
