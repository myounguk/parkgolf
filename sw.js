// sw.js - Service Worker for PWA
const CACHE_NAME = 'parkgolf-v31';
const ASSETS_TO_CACHE = [
  './',
  './index.html',
  './manifest.json',
  './courses.json',
  './golf-icon-192.png',
  './golf-icon-512.png',
  './park.png',
  './vendor/xlsx.full.min.js'
];

self.addEventListener('install', (e) => {
  e.waitUntil(
    caches.open(CACHE_NAME).then((cache) => {
      return cache.addAll(ASSETS_TO_CACHE);
    }).then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys().then((keys) => {
      return Promise.all(
        keys.map((key) => {
          if (key !== CACHE_NAME) {
            return caches.delete(key);
          }
        })
      );
    }).then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET') return;
  if (req.url.includes('firebaseio.com') || req.url.includes('api.qrserver.com')) {
    return;
  }

  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;

  // 네트워크 우선(network-first): 새 배포가 있으면 즉시 반영, 오프라인일 때만 캐시 사용
  e.respondWith(
    fetch(req).then((networkResponse) => {
      if (networkResponse && networkResponse.status === 200 && networkResponse.type === 'basic') {
        const responseToCache = networkResponse.clone();
        caches.open(CACHE_NAME).then((cache) => {
          cache.put(req, responseToCache);
        });
      }
      return networkResponse;
    }).catch(() => {
      return caches.match(req).then((cachedResponse) => {
        if (cachedResponse) return cachedResponse;
        if (req.mode === 'navigate') {
          return caches.match('./index.html');
        }
      });
    })
  );
});
