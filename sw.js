const CACHE_NAME = 'history-study-v20261227-quiz-audit';
const APP_FILES = [
  './', './index.html', './styles.css', './data.js', './app.js', './manifest.webmanifest',
  './assets/icon.svg', './assets/tickets-01-08.webp', './assets/tickets-09-16.webp',
  './assets/ticket-12-closeup.webp', './assets/tickets-17-20.webp'
];
self.addEventListener('install', event => {
  event.waitUntil(caches.open(CACHE_NAME).then(cache => cache.addAll(APP_FILES)));
  self.skipWaiting();
});
self.addEventListener('activate', event => {
  event.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(key => key !== CACHE_NAME).map(key => caches.delete(key)))));
  self.clients.claim();
});
self.addEventListener('fetch', event => {
  if (event.request.method !== 'GET') return;
  event.respondWith(caches.match(event.request).then(cached => cached || fetch(event.request).then(response => {
    const copy = response.clone();
    caches.open(CACHE_NAME).then(cache => cache.put(event.request, copy)).catch(() => {});
    return response;
  }).catch(() => caches.match('./index.html'))));
});
