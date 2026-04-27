/* ═══════════════════════════════════════
   FILE  : js/data_sync.js
   VERSI : 1.0.0
   FUNGSI: Export/import data JSON,
           backup reminder, quick backup
   ═══════════════════════════════════════ */

const DataSync = (() => {
  'use strict';

  // ═════════════════════════════════════
  // EXPORT DATA — Download JSON
  // ═════════════════════════════════════
  function exportData() {
    UI.closeSidebar();

    const data = DB.exportAllData();
    const settings = DB.getSettings();
    const appName = (settings.appName || 'FajarBromoTravel').replace(/\s+/g, '_');

    // Generate filename: NamaApp_DD_MM_YYYY_HH_MM.json
    const now = new Date();
    const dd = String(now.getDate()).padStart(2, '0');
    const mm = String(now.getMonth() + 1).padStart(2, '0');
    const yyyy = now.getFullYear();
    const hh = String(now.getHours()).padStart(2, '0');
    const min = String(now.getMinutes()).padStart(2, '0');
    const filename = appName + '_' + dd + '_' + mm + '_' + yyyy + '_' + hh + '_' + min + '.json';

    // Convert to JSON string
    const jsonStr = JSON.stringify(data, null, 2);

    // Create download
    const blob = new Blob([jsonStr], { type: 'application/json' });
    const url = URL.createObjectURL(blob);

    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    link.click();

    // Cleanup
    setTimeout(function() {
      URL.revokeObjectURL(url);
    }, 1000);

    // Mark backup done
    Core.markBackupDone();

    UI.toast('✅ Data berhasil di-export: ' + filename);
  }

  // ═════════════════════════════════════
  // QUICK BACKUP — Shortcut dari banner
  // ═════════════════════════════════════
  function quickBackup() {
    exportData();
  }

  // ═════════════════════════════════════
  // SHOW IMPORT — Buka modal import
  // ═════════════════════════════════════
  function showImport() {
    UI.closeSidebar();

    // Reset
    const fileInput = document.getElementById('import-file');
    if (fileInput) fileInput.value = '';

    const modeSelect = document.getElementById('import-mode');
    if (modeSelect) modeSelect.value = 'merge';

    UI.openModal('modal-import');
  }

  // ═════════════════════════════════════
  // DO IMPORT — Proses file JSON
  // ═════════════════════════════════════
  function doImport() {
    const fileInput = document.getElementById('import-file');
    const modeSelect = document.getElementById('import-mode');

    if (!fileInput || !fileInput.files || !fileInput.files[0]) {
      UI.toast('❌ Pilih file JSON terlebih dahulu');
      return;
    }

    const file = fileInput.files[0];
    const mode = modeSelect ? modeSelect.value : 'merge';

    // Validasi tipe file
    if (!file.name.endsWith('.json')) {
      UI.toast('❌ File harus berformat .json');
      return;
    }

    // Konfirmasi jika mode replace
    if (mode === 'replace') {
      UI.showConfirm(
        '⚠️ Ganti semua data?',
        'Mode "Ganti semua" akan menghapus data lama dan menggantinya dengan data dari file. Pastikan sudah backup data lama.',
        function() {
          readAndImport(file, mode);
        }
      );
      return;
    }

    readAndImport(file, mode);
  }

  // ═════════════════════════════════════
  // READ AND IMPORT — Baca file + proses
  // ═════════════════════════════════════
  function readAndImport(file, mode) {
    const reader = new FileReader();

    reader.onload = function(e) {
      try {
        const data = JSON.parse(e.target.result);

        // Validasi basic
        if (!data || typeof data !== 'object') {
          UI.toast('❌ Format data tidak valid');
          return;
        }

        // Cek apakah ada minimal salah satu key yang dikenal
        const knownKeys = ['BOOKINGS', 'PACKAGES', 'HOTELS', 'SETTINGS'];
        const hasKnownKey = knownKeys.some(function(k) {
          return data[k] !== undefined;
        });

        if (!hasKnownKey) {
          UI.toast('❌ File ini bukan backup yang valid');
          return;
        }

        // Import
        const result = DB.importData(data, mode);

        if (result.success) {
          UI.closeModal('modal-import');
          UI.toast('✅ ' + result.message);

          // Reload settings & UI
          Core.loadSettings();
          UI.switchTab('home');
          UI.renderHome();
        } else {
          UI.toast('❌ ' + result.message);
        }

      } catch (err) {
        UI.toast('❌ File JSON rusak atau tidak bisa dibaca');
      }
    };

    reader.onerror = function() {
      UI.toast('❌ Gagal membaca file');
    };

    reader.readAsText(file);
  }

  // ═════════════════════════════════════
  // PUBLIC API
  // ═════════════════════════════════════
  return {
    exportData,
    quickBackup,
    showImport,
    doImport
  };

})();

// Daftarkan ke window
window.DataSync = DataSync;
