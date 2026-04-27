/* ═══════════════════════════════════════
   FILE  : js/core.js
   VERSI : 1.0.0
   FUNGSI: Init app, state global, FORCE_LOCK,
           settings, format helpers
   ═══════════════════════════════════════ */

const Core = (() => {
  'use strict';

  // ─────────────────────────────────────
  // CONFIG
  // ─────────────────────────────────────
  const CONFIG = {
    APP_VERSION: '1.0.0',
    FORCE_LOCK: false,
    SYNC_URL: 'https://raw.githubusercontent.com/CuedNub/CuedTravel/main/js/core.js',
    CHECK_INTERVAL: 86400000 // 1 hari dalam ms
  };

  // ─────────────────────────────────────
  // STATE
  // ─────────────────────────────────────
  const STATE = {
    currentTab: 'home',
    currentSubTab: {},
    isFormOpen: false,
    isOnline: navigator.onLine,
    lastSyncDate: null
  };

  // ─────────────────────────────────────
  // FLAG NEGARA
  // ─────────────────────────────────────
  const COUNTRIES = {
    ID: { flag: '🇮🇩', name: 'Indonesia', lang: 'id', currency: 'IDR', phonePre: '+62' },
    MY: { flag: '🇲🇾', name: 'Malaysia', lang: 'en', currency: 'MYR', phonePre: '+60' },
    SG: { flag: '🇸🇬', name: 'Singapore', lang: 'en', currency: 'SGD', phonePre: '+65' },
    TH: { flag: '🇹🇭', name: 'Thailand', lang: 'en', currency: 'THB', phonePre: '+66' }
  };

  // ─────────────────────────────────────
  // CURRENCY INFO
  // ─────────────────────────────────────
  const CURRENCIES = {
    IDR: { symbol: 'Rp', name: 'Rupiah', decimals: 0 },
    MYR: { symbol: 'RM', name: 'Ringgit', decimals: 0 },
    SGD: { symbol: 'S$', name: 'Dollar', decimals: 0 },
    THB: { symbol: '฿', name: 'Baht', decimals: 0 }
  };

  // ─────────────────────────────────────
  // INIT — Dipanggil saat app pertama dibuka
  // ─────────────────────────────────────
  function init() {
    // 1. Cek lisensi
    const licenseOK = License.init();
    if (!licenseOK) return;

    // 2. Load settings
    loadSettings();

    // 3. Setup event listeners
    setupEvents();

    // 4. Cek koneksi
    setupOnlineCheck();

    // 5. Cek FORCE_LOCK (1x per hari)
    checkForceLock();

    // 6. Cek backup reminder
    checkBackupStatus();

    // 7. Render home
    UI.switchTab('home');
    UI.renderHome();

    // 8. Log waktu buka
    DB.setItem(DB.KEYS.LAST_OPEN, Date.now());
  }

  // ─────────────────────────────────────
  // LOAD SETTINGS — Terapkan pengaturan
  // ─────────────────────────────────────
  function loadSettings() {
    const settings = DB.getSettings();

    // Update nama app di semua tempat
    updateAppName(settings.appName);

    // Terapkan tema
    const theme = settings.theme || 'light';
    applyTheme(theme);
  }

  // ─────────────────────────────────────
  // SAVE SETTINGS — Dari modal pengaturan
  // ─────────────────────────────────────
  function saveSettings() {
    const settings = {
      appName: document.getElementById('set-app-name').value.trim() || 'Fajar Bromo Travel',
      contact: document.getElementById('set-contact').value.trim(),
      address: document.getElementById('set-address').value.trim(),
      theme: document.getElementById('set-theme').value
    };

    DB.saveSettings(settings);
    loadSettings();
    UI.closeModal('modal-settings');
    UI.toast('✅ Pengaturan disimpan');
  }

  // ─────────────────────────────────────
  // UPDATE NAMA APP — Di semua elemen
  // ─────────────────────────────────────
  function updateAppName(name) {
    const els = [
      'app-name-header',
      'app-name-sidebar',
      'app-name-lock',
      'about-app-name'
    ];
    els.forEach(id => {
      const el = document.getElementById(id);
      if (el) el.textContent = name;
    });

    // Update title
    document.title = name;
  }

  // ─────────────────────────────────────
  // TEMA — Dark / Light / Auto
  // ─────────────────────────────────────
  function applyTheme(theme) {
    let actualTheme = theme;

    if (theme === 'auto') {
      actualTheme = window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
    }

    document.documentElement.setAttribute('data-theme', actualTheme);

    // Update tombol tema
    const btnTheme = document.getElementById('btn-theme');
    if (btnTheme) {
      btnTheme.textContent = actualTheme === 'dark' ? '☀️' : '🌙';
    }

    // Update versi di sidebar
    const verEl = document.getElementById('app-version-sidebar');
    if (verEl) verEl.textContent = 'v' + CONFIG.APP_VERSION;

    // Update versi di about
    const aboutVer = document.getElementById('about-version');
    if (aboutVer) aboutVer.textContent = 'Versi ' + CONFIG.APP_VERSION;
  }

  // ─────────────────────────────────────
  // SETUP EVENT LISTENERS
  // ─────────────────────────────────────
  function setupEvents() {
    // Anti pull-to-refresh
    document.body.style.overscrollBehaviorY = 'contain';

    // Back button = tutup modal
    window.addEventListener('popstate', function(e) {
      if (STATE.isFormOpen) {
        e.preventDefault();
        UI.closeAllModals();
        STATE.isFormOpen = false;
      }
    });

    // Konfirmasi sebelum keluar saat form terbuka
    window.addEventListener('beforeunload', function(e) {
      if (STATE.isFormOpen) {
        e.preventDefault();
        e.returnValue = 'Ada form yang belum disimpan. Yakin ingin keluar?';
      }
    });

    // Deteksi perubahan tema sistem
    window.matchMedia('(prefers-color-scheme: dark)').addEventListener('change', function() {
      const settings = DB.getSettings();
      if (settings.theme === 'auto') {
        applyTheme('auto');
      }
    });
  }

  // ─────────────────────────────────────
  // ONLINE / OFFLINE CHECK
  // ─────────────────────────────────────
  function setupOnlineCheck() {
    STATE.isOnline = navigator.onLine;

    window.addEventListener('online', function() {
      STATE.isOnline = true;
      checkForceLock();
    });

    window.addEventListener('offline', function() {
      STATE.isOnline = false;
    });
  }

  // ─────────────────────────────────────
  // FORCE_LOCK — Cek dari GitHub (1x/hari)
  // ─────────────────────────────────────
  function checkForceLock() {
    if (!STATE.isOnline) return;

    // Cek apakah sudah sync hari ini
    const lastSync = DB.getItem(DB.KEYS.LAST_SYNC);
    const now = Date.now();

    if (lastSync && (now - lastSync) < CONFIG.CHECK_INTERVAL) {
      return; // Belum 1 hari, skip
    }

    fetch(CONFIG.SYNC_URL, { cache: 'no-store' })
      .then(res => {
        if (!res.ok) throw new Error('Fetch failed');
        return res.text();
      })
      .then(text => {
        // Cari FORCE_LOCK di konten file
        const match = text.match(/FORCE_LOCK:\s*(true|false)/);
        if (match && match[1] === 'true') {
          // Paksa lockscreen
          License.showLockscreen();
          UI.toast('🔐 Aplikasi dikunci oleh admin');
        }

        // Simpan waktu sync
        DB.setItem(DB.KEYS.LAST_SYNC, now);
      })
      .catch(err => {
        // Gagal sync, skip (coba lagi besok)
      });
  }

  // ═════════════════════════════════════
  // FORMAT HELPERS
  // Fungsi untuk format angka, tanggal, dll
  // ═════════════════════════════════════

  // ─────────────────────────────────────
  // FORMAT UANG
  // formatMoney(1500000, 'IDR') → "Rp 1.500.000"
  // formatMoney(2600, 'MYR') → "RM 2.600"
  // ─────────────────────────────────────
  function formatMoney(amount, currency) {
    const num = Number(amount) || 0;
    const cur = CURRENCIES[currency] || CURRENCIES.IDR;
    const formatted = num.toLocaleString('id-ID');
    return cur.symbol + ' ' + formatted;
  }

  // Format uang tanpa simbol (angka saja)
  function formatNumber(amount) {
    const num = Number(amount) || 0;
    return num.toLocaleString('id-ID');
  }

  // ─────────────────────────────────────
  // FORMAT TANGGAL
  // formatDate('2025-07-10') → "10 Juli 2025"
  // formatDate('2025-07-10', 'en') → "10 July 2025"
  // ─────────────────────────────────────
  function formatDate(dateStr, lang) {
    if (!dateStr) return '-';
    const d = new Date(dateStr);
    if (isNaN(d.getTime())) return dateStr;

    const language = lang || 'id';

    const months = {
      id: ['Januari','Februari','Maret','April','Mei','Juni',
           'Juli','Agustus','September','Oktober','November','Desember'],
      en: ['January','February','March','April','May','June',
           'July','August','September','October','November','December']
    };

    const m = months[language] || months.id;
    return d.getDate() + ' ' + m[d.getMonth()] + ' ' + d.getFullYear();
  }

  // Format tanggal pendek: "10 Jul"
  function formatDateShort(dateStr) {
    if (!dateStr) return '-';
    const d = new Date(dateStr);
    if (isNaN(d.getTime())) return dateStr;

    const months = ['Jan','Feb','Mar','Apr','Mei','Jun',
                    'Jul','Agu','Sep','Okt','Nov','Des'];
    return d.getDate() + ' ' + months[d.getMonth()];
  }

  // Format tanggal + waktu: "10 Jul 08:00"
  function formatDateTime(dateStr, timeStr) {
    const date = formatDateShort(dateStr);
    return timeStr ? date + ' ' + timeStr : date;
  }

  // ─────────────────────────────────────
  // FORMAT WAKTU RELATIF
  // timeAgo(timestamp) → "2 hari lalu"
  // ─────────────────────────────────────
  function timeAgo(timestamp) {
    if (!timestamp) return '-';
    const now = Date.now();
    const diff = now - timestamp;
    const minutes = Math.floor(diff / 60000);
    const hours = Math.floor(diff / 3600000);
    const days = Math.floor(diff / 86400000);

    if (minutes < 1) return 'Baru saja';
    if (minutes < 60) return minutes + ' menit lalu';
    if (hours < 24) return hours + ' jam lalu';
    if (days < 30) return days + ' hari lalu';
    return formatDateShort(new Date(timestamp).toISOString());
  }

  // ─────────────────────────────────────
  // GREETING BERDASARKAN JAM
  // ─────────────────────────────────────
  function getGreeting() {
    const hour = new Date().getHours();
    if (hour < 11) return 'Selamat pagi! ☀️';
    if (hour < 15) return 'Selamat siang! 🌤️';
    if (hour < 18) return 'Selamat sore! 🌅';
    return 'Selamat malam! 🌙';
  }

  // ─────────────────────────────────────
  // HARI INI (format lengkap)
  // getTodayString() → "Selasa, 1 Juli 2025"
  // ─────────────────────────────────────
  function getTodayString() {
    const days = ['Minggu','Senin','Selasa','Rabu','Kamis','Jumat','Sabtu'];
    const d = new Date();
    return days[d.getDay()] + ', ' + formatDate(d.toISOString().split('T')[0]);
  }

  // ─────────────────────────────────────
  // KONVERSI MATA UANG
  // convertToIDR(2600, 'MYR') → 9152000 (pakai kurs dari master)
  // ─────────────────────────────────────
  function convertToIDR(amount, currency, customRate) {
    if (currency === 'IDR') return Number(amount) || 0;

    let rate = customRate;
    if (!rate) {
      const rateData = DB.getRateByCurrency(currency);
      rate = rateData ? Number(rateData.rateToIDR) : 1;
    }

    return Math.round((Number(amount) || 0) * rate);
  }

  // ─────────────────────────────────────
  // WHATSAPP LINK
  // waLink('+60123456789', 'Halo') → wa.me URL
  // ─────────────────────────────────────
  function waLink(phone, message) {
    if (!phone) return '#';
    // Bersihkan nomor
    let clean = phone.replace(/[^0-9+]/g, '');
    // Hapus + di awal, tambahkan kembali
    clean = clean.replace(/^\+/, '');
    let url = 'https://wa.me/' + clean;
    if (message) {
      url += '?text=' + encodeURIComponent(message);
    }
    return url;
  }

  // ─────────────────────────────────────
  // GENERATE NOMOR DOKUMEN
  // generateDocNumber('INV') → "INV-001"
  // ─────────────────────────────────────
  function generateDocNumber(prefix, existingDocs) {
    const count = (existingDocs || []).length + 1;
    const padded = String(count).padStart(3, '0');
    return prefix + '-' + padded;
  }

  // ─────────────────────────────────────
  // HITUNG TANGGAL SELESAI
  // calcEndDate('2025-07-10', 3) → '2025-07-12'
  // ─────────────────────────────────────
  function calcEndDate(startDate, days) {
    if (!startDate || !days) return '';
    const d = new Date(startDate);
    d.setDate(d.getDate() + Number(days) - 1);
    return d.toISOString().split('T')[0];
  }

  // ─────────────────────────────────────
  // HITUNG SELISIH HARI
  // daysBetween('2025-07-10', '2025-07-12') → 2
  // ─────────────────────────────────────
  function daysBetween(date1, date2) {
    if (!date1 || !date2) return 0;
    const d1 = new Date(date1);
    const d2 = new Date(date2);
    const diff = Math.abs(d2 - d1);
    return Math.ceil(diff / 86400000);
  }

  // ─────────────────────────────────────
  // CEK APAKAH TANGGAL SUDAH LEWAT
  // ─────────────────────────────────────
  function isPastDate(dateStr) {
    if (!dateStr) return false;
    const d = new Date(dateStr);
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    return d < today;
  }

  // ─────────────────────────────────────
  // CEK APAKAH DALAM MINGGU INI
  // ─────────────────────────────────────
  function isThisWeek(dateStr) {
    if (!dateStr) return false;
    const d = new Date(dateStr);
    const now = new Date();
    const startOfWeek = new Date(now);
    startOfWeek.setDate(now.getDate() - now.getDay());
    startOfWeek.setHours(0, 0, 0, 0);
    const endOfWeek = new Date(startOfWeek);
    endOfWeek.setDate(startOfWeek.getDate() + 7);
    return d >= startOfWeek && d < endOfWeek;
  }

  // ─────────────────────────────────────
  // BAHASA DOKUMEN BERDASARKAN NEGARA
  // ─────────────────────────────────────
  function getDocLang(countryCode) {
    const country = COUNTRIES[countryCode];
    return country ? country.lang : 'en';
  }

  // ═════════════════════════════════════
  // BACKUP STATUS
  // ═════════════════════════════════════

  // Cek apakah perlu tampilkan banner backup
  function checkBackupStatus() {
    if (DB.isDataChanged()) {
      showBackupBanner();
    } else {
      hideBackupBanner();
    }
  }

  function showBackupBanner() {
    const el = document.getElementById('backup-banner');
    if (el) el.classList.remove('hidden');
  }

  function hideBackupBanner() {
    const el = document.getElementById('backup-banner');
    if (el) el.classList.add('hidden');
  }

  function markBackupDone() {
    DB.clearDataChanged();
    DB.setItem(DB.KEYS.LAST_BACKUP, Date.now());
    hideBackupBanner();
  }

  // ═════════════════════════════════════
  // PAYMENT STATUS HELPER
  // Tentukan status booking berdasarkan pembayaran
  // ═════════════════════════════════════
  function getPaymentStatus(bookingId) {
    const booking = DB.getBookingById(bookingId);
    if (!booking) return 'unknown';

    const totalIDR = Number(booking.totalIDR) || 0;
    if (totalIDR <= 0) return 'unpaid';

    const paid = DB.getTotalPaid(bookingId);

    if (paid <= 0) return 'unpaid';
    if (paid >= totalIDR) return 'paid';
    return 'dp';
  }

  // Status label
  function getStatusLabel(status) {
    const labels = {
      unpaid: '🔴 Belum DP',
      dp: '🟡 DP',
      paid: '✅ Lunas',
      done: '✅ Selesai',
      pending: '❌ Belum',
      booked: '📝 Sudah Booking',
      confirmed: '✅ Dikonfirmasi',
      skip: '⏭️ Skip',
      unknown: '❓ -'
    };
    return labels[status] || status;
  }

  // Status CSS class
  function getStatusClass(status) {
    const classes = {
      unpaid: 'status-unpaid',
      dp: 'status-dp',
      paid: 'status-paid',
      done: 'status-done',
      pending: 'status-pending',
      booked: 'status-confirmed',
      confirmed: 'status-confirmed',
      skip: '',
      unknown: ''
    };
    return classes[status] || '';
  }

  // ═════════════════════════════════════
  // PUBLIC API
  // ═════════════════════════════════════
  return {
    CONFIG,
    STATE,
    COUNTRIES,
    CURRENCIES,

    // Init
    init,

    // Settings
    loadSettings,
    saveSettings,
    updateAppName,
    applyTheme,

    // Format
    formatMoney,
    formatNumber,
    formatDate,
    formatDateShort,
    formatDateTime,
    timeAgo,
    getGreeting,
    getTodayString,

    // Utility
    convertToIDR,
    waLink,
    generateDocNumber,
    calcEndDate,
    daysBetween,
    isPastDate,
    isThisWeek,
    getDocLang,

    // Backup
    checkBackupStatus,
    showBackupBanner,
    hideBackupBanner,
    markBackupDone,

    // Status
    getPaymentStatus,
    getStatusLabel,
    getStatusClass
  };

})();

// Daftarkan ke window
window.Core = Core;

// Jalankan init setelah DOM ready
document.addEventListener('DOMContentLoaded', function() {
  Core.init();
});
