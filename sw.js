/* Calendar PWA service worker — offline cache.
   Paths are built from the registration scope, so this file works both
   from assets/ (current hosting) and from the site root when ported
   (place sw.js beside index.html and register it from there). */
var CACHE = 'calendar-pwa-v1';

function scopeUrl(path) {
  return new URL(path, self.registration.scope).toString();
}

self.addEventListener('install', function (event) {
  var files = [scopeUrl('index.html'), scopeUrl('manifest.webmanifest'), scopeUrl('icon-180.png'), scopeUrl('icon-192.png'), scopeUrl('icon-512.png')];
  event.waitUntil(
    caches.open(CACHE).then(function (cache) {
      return Promise.all(files.map(function (url) {
        return cache.add(url).catch(function () { /* optional file */ });
      }));
    }).then(function () { return self.skipWaiting(); })
  );
});

self.addEventListener('activate', function (event) {
  event.waitUntil(
    caches.keys().then(function (keys) {
      return Promise.all(keys.map(function (key) {
        return key === CACHE ? null : caches.delete(key);
      }));
    }).then(function () { return self.clients.claim(); })
  );
});

self.addEventListener('fetch', function (event) {
  var req = event.request;
  if (req.method !== 'GET') return;
  var url = new URL(req.url);
  if (url.origin !== self.location.origin) return;
  event.respondWith(
    caches.match(req, { ignoreSearch: true }).then(function (cached) {
      var network = fetch(req).then(function (res) {
        if (res && res.ok) {
          var copy = res.clone();
          caches.open(CACHE).then(function (cache) { cache.put(req, copy); });
        }
        return res;
      }).catch(function () {
        return cached || caches.match(scopeUrl('index.html'));
      });
      // Stale-while-revalidate: instant from cache, refreshed in background.
      return cached || network;
    })
  );
});
