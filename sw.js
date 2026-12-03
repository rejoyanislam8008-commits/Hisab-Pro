const CACHE_NAME = 'hisab-pro-v1.3.1-editorial';
const APP_FILES = ['./', './index.html', './styles.css', './app.js', './v11.js', './v11.css', './v12.js', './v12.css', './v121.js', './v121.css', './v122.js', './v122.css', './v13.js', './v13.css', './v131.js', './v131.css', './manifest.webmanifest', './assets/logo.svg', './assets/app-icon.svg', './assets/icon-192.png', './assets/icon-512.png', './assets/avatar.svg'];
self.addEventListener('install', event => {
  event.waitUntil(caches.open(CACHE_NAME).then(cache => cache.addAll(APP_FILES)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', event => {
  event.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(key => key !== CACHE_NAME).map(key => caches.delete(key)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', event => {
  if (event.request.method !== 'GET' || new URL(event.request.url).origin !== self.location.origin) return;
  event.respondWith(fetch(event.request).then(response => {
    if (response.ok) {
      const copy = response.clone();
      caches.open(CACHE_NAME).then(cache => cache.put(event.request, copy));
    }
    return response;
  }).catch(() => caches.match(event.request).then(hit => hit || caches.match('./index.html'))));
});
