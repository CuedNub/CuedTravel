/* ═══════════════════════════════════════
   FILE  : js/app_update.js
   VERSI : 1.0.0
   FUNGSI: Register SW, deteksi update,
           banner update, skipWaiting, reload
   ═══════════════════════════════════════ */

const AppUpdate = (() => {
  'use strict';

  let newWorker = null;
  let refreshing = false;

  // ═════════════════════════════════════
  // INIT — Register Service Worker
  // ═════════════════════════════════════
  function init() {
    if (!('serviceWorker' in navigator)) return;

    navigator.serviceWorker.register('sw.js')
      .then(function(reg) {
        // Cek update berkala
        reg.addEventListener('updatefound', function() {
          newWorker = reg.installing;

          newWorker.addEventListener('statechange', function() {
            if (newWorker.state === 'installed') {
              if (navigator.serviceWorker.controller) {
                // Ada versi baru tersedia
                showBanner();
              }
            }
          });
        });
      })
      .catch(function(err) {
        // SW gagal register — silent fail
      });

    // Listener: saat SW baru aktif, reload halaman
    navigator.serviceWorker.addEventListener('controllerchange', function() {
      if (!refreshing) {
        refreshing = true;
        window.location.reload();
      }
    });
  }

  // ═════════════════════════════════════
  // SHOW BANNER — Tampilkan notif update
  // ═════════════════════════════════════
  function showBanner() {
    const banner = document.getElementById('update-banner');
    if (banner) {
      banner.classList.remove('hidden');
    }
  }

  // ═════════════════════════════════════
  // HIDE BANNER
  // ═════════════════════════════════════
  function hideBanner() {
    const banner = document.getElementById('update-banner');
    if (banner) {
      banner.classList.add('hidden');
    }
  }

  // ═════════════════════════════════════
  // DO UPDATE — Kirim skipWaiting ke SW
  // ═════════════════════════════════════
  function doUpdate() {
    if (newWorker) {
      newWorker.postMessage({ action: 'skipWaiting' });
    } else {
      // Fallback: reload langsung
      window.location.reload();
    }
    hideBanner();
  }

  // ═════════════════════════════════════
  // DISMISS — Tutup banner (nanti saja)
  // ═════════════════════════════════════
  function dismiss() {
    hideBanner();
  }

  // ═════════════════════════════════════
  // PUBLIC API
  // ═════════════════════════════════════
  return {
    init,
    doUpdate,
    dismiss
  };

})();

// Daftarkan ke window
window.AppUpdate = AppUpdate;

// Auto init setelah DOM ready
document.addEventListener('DOMContentLoaded', function() {
  AppUpdate.init();
});
