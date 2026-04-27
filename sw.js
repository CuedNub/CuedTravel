/* ═══════════════════════════════════════
   FILE  : sw.js
   VERSI : 1.0.0
   FUNGSI: Service Worker — cache, offline,
           update detection, skipWaiting
   ═══════════════════════════════════════ */

const CACHE_NAME = 'cuedtravel-v1.0.0';

const BASE = '/CuedTravel/';

const ASSETS = [
  BASE,
  BASE + 'index.html',
  BASE + 'manifest.json',
  BASE + 'css/style.css',
  BASE + 'css/print.css',
  BASE + 'js/core.js',
  BASE + 'js/db.js',
  BASE + 'js/license.js',
  BASE + 'js/app_update.js',
  BASE + 'js/ui.js',
  BASE + 'js/master.js',
  BASE + 'js/booking.js',
  BASE + 'js/operational.js',
  BASE + 'js/document.js',
  BASE + 'js/kas.js',
  BASE + 'js/data_sync.js',
  BASE + 'icons/icon-192.png',
  BASE + 'icons/icon-512.png'
];

// ─────────────────────────────────────
// INSTALL — Cache semua file
// ─────────────────────────────────────
self.addEventListener('install', function(event) {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then(function(cache) {
        return cache.addAll(ASSETS);
      })
      .then(function() {
        // Jangan langsung aktif, tunggu pesan skipWaiting
        return;
      })
  );
});

// ─────────────────────────────────────
// ACTIVATE — Hapus cache lama
// ─────────────────────────────────────
self.addEventListener('activate', function(event) {
  event.waitUntil(
    caches.keys()
      .then(function(cacheNames) {
        return Promise.all(
          cacheNames
            .filter(function(name) {
              // Hapus semua cache yang bukan versi saat ini
              return name.startsWith('cuedtravel-') && name !== CACHE_NAME;
            })
            .map(function(name) {
              return caches.delete(name);
            })
        );
      })
      .then(function() {
        // Ambil alih semua client
        return self.clients.claim();
      })
  );
});

// ─────────────────────────────────────
// FETCH — Cache First, Network Fallback
// ─────────────────────────────────────
self.addEventListener('fetch', function(event) {
  // Skip non-GET requests
  if (event.request.method !== 'GET') return;

  // Skip external requests (API, CDN)
  if (!event.request.url.startsWith(self.location.origin)) return;

  event.respondWith(
    caches.match(event.request)
      .then(function(cachedResponse) {
        if (cachedResponse) {
          // Ada di cache, gunakan cache
          // Tapi tetap fetch di background untuk update
          fetchAndCache(event.request);
          return cachedResponse;
        }

        // Tidak ada di cache, fetch dari network
        return fetch(event.request)
          .then(function(response) {
            // Simpan ke cache
            if (response && response.status === 200) {
              var responseClone = response.clone();
              caches.open(CACHE_NAME)
                .then(function(cache) {
                  cache.put(event.request, responseClone);
                });
            }
            return response;
          })
          .catch(function() {
            // Offline dan tidak ada cache
            // Return halaman utama sebagai fallback
            if (event.request.mode === 'navigate') {
              return caches.match(BASE + 'index.html');
            }
          });
      })
  );
});

// ─────────────────────────────────────
// FETCH AND CACHE — Background update
// ─────────────────────────────────────
function fetchAndCache(request) {
  fetch(request)
    .then(function(response) {
      if (response && response.status === 200) {
        var responseClone = response.clone();
        caches.open(CACHE_NAME)
          .then(function(cache) {
            cache.put(request, responseClone);
          });
      }
    })
    .catch(function() {
      // Silent fail — offline
    });
}

// ─────────────────────────────────────
// MESSAGE — Terima skipWaiting dari app
// ─────────────────────────────────────
self.addEventListener('message', function(event) {
  if (event.data && event.data.action === 'skipWaiting') {
    self.skipWaiting();
  }
});
