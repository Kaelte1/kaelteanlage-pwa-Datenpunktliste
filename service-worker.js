// Kreutztraeger Kaelteanlage - Service Worker
// GitHub Pages kompatibel - v3.0

var CACHE = 'kt-v3.0';
var OFFLINE = 'offline.html';

var FILES = [
  'index.html',
  'offline.html',
  'manifest.json',
  'icons/icon-192x192.png',
  'icons/icon-512x512.png'
];

self.addEventListener('install', function(event) {
  event.waitUntil(
    caches.open(CACHE).then(function(cache) {
      var promises = FILES.map(function(file) {
        return cache.add(file).catch(function(err) {
          console.warn('[SW] Fehler beim Cachen:', file, err);
        });
      });
      return Promise.all(promises);
    }).then(function() {
      return self.skipWaiting();
    })
  );
});

self.addEventListener('activate', function(event) {
  event.waitUntil(
    caches.keys().then(function(keys) {
      return Promise.all(
        keys.filter(function(k) { return k !== CACHE; })
            .map(function(k) { return caches.delete(k); })
      );
    }).then(function() {
      return self.clients.claim();
    })
  );
});

self.addEventListener('fetch', function(event) {
  if (event.request.method !== 'GET') return;
  if (event.request.url.indexOf('chrome-extension') !== -1) return;
  if (event.request.url.indexOf(self.location.origin) === -1) return;

  event.respondWith(
    caches.match(event.request).then(function(cached) {
      if (cached) {
        fetch(event.request).then(function(fresh) {
          if (fresh && fresh.ok) {
            caches.open(CACHE).then(function(c) {
              c.put(event.request, fresh.clone());
            });
          }
        }).catch(function() {});
        return cached;
      }
      return fetch(event.request).then(function(response) {
        if (response && response.ok) {
          var clone = response.clone();
          caches.open(CACHE).then(function(c) {
            c.put(event.request, clone);
          });
        }
        return response;
      }).catch(function() {
        if (event.request.destination === 'document') {
          return caches.match(OFFLINE);
        }
        return new Response('', { status: 408 });
      });
    })
  );
});

self.addEventListener('message', function(event) {
  if (event.data === 'SKIP_WAITING') self.skipWaiting();
});
