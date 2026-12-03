const CACHE_NAME = 'hisab-pro-v1.7-access-prayer-modules';
const APP_FILES = ['./', './index.html', './styles.css', './app.js', './assets/modules/v11.js', './assets/modules/v11.css', './assets/modules/v12.js', './assets/modules/v12.css', './assets/modules/v121.js', './assets/modules/v121.css', './assets/modules/v122.js', './assets/modules/v122.css', './assets/modules/v13.js', './assets/modules/v13.css', './assets/modules/v131.js', './assets/modules/v131.css', './assets/modules/v132.js', './assets/modules/v132.css', './assets/modules/v14.js', './assets/modules/v14.css', './assets/modules/v15.js', './assets/modules/v15.css', './assets/modules/v16.js', './assets/modules/v16.css', './assets/modules/v17.js', './assets/modules/v17.css', './manifest.webmanifest', './assets/logo.svg', './assets/app-icon.svg', './assets/icon-192.png', './assets/icon-512.png', './assets/avatar.svg'];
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
