/* ═══════════════════════════════════════
   FILE  : js/license.js
   VERSI : 2.0.0
   FUNGSI: Sistem lisensi teruji
           generate, decode, anti-manipulasi,
           lockscreen, easter egg admin
   ═══════════════════════════════════════ */

const License = (() => {
  'use strict';

  // ─────────────────────────────────────
  // CONFIG
  // ─────────────────────────────────────
  const SECRET_KEY = 'CUEDNUB_SECRET_2024';
  const ADMIN_PASSWORD = 'cued-nub';
  const API_URL = 'https://worldtimeapi.org/api/ip';
  const API_TIMEOUT = 5000;

  // Days code map
  const DAYS_MAP = {
    'A': 30, 'B': 60, 'C': 90, 'D': 180, 'E': 365
  };
  const DAYS_REVERSE = {
    30: 'A', 60: 'B', 90: 'C', 180: 'D', 365: 'E'
  };

  // Easter egg state
  let logoClickCount = 0;
  let logoClickTimer = null;

  // ─────────────────────────────────────
  // CHECKSUM — Wajib konsisten
  // Input: string (lowercase)
  // Output: string 4 digit angka
  // ─────────────────────────────────────
  function checksum(str) {
    let sum = 0;
    for (let i = 0; i < str.length; i++) {
      sum += str.charCodeAt(i);
    }
    return String((sum % 9000) + 1000);
  }

  // ─────────────────────────────────────
  // HASH — Bitwise hash
  // ─────────────────────────────────────
  function hashString(str) {
    let h = 0;
    for (let i = 0; i < str.length; i++) {
      h = ((h << 5) - h) + str.charCodeAt(i);
      h = h & h; // Convert to 32bit integer
    }
    return Math.abs(h);
  }

  // ─────────────────────────────────────
  // GENERATE CODE
  // Input: days (30/60/90/180/365)
  // Output: 'CM-XXXX-XXXX-XXXX'
  // ─────────────────────────────────────
  function generateCode(days) {
    const daysCode = DAYS_REVERSE[days];
    if (!daysCode) return null;

    const timestamp = Date.now();
    const raw = days + '-' + timestamp + '-' + SECRET_KEY;

    // Hash
    const hash = hashString(raw);
    const hashStr = hash.toString(36).toLowerCase().substring(0, 3);

    // Time
    const timeStr = timestamp.toString(36).toLowerCase().substring(0, 4);

    // Checksum — selalu dari lowercase
    const checksumInput = daysCode + hashStr + timeStr;
    const part4 = checksum(checksumInput);

    // Build code — display uppercase
    const part2 = daysCode + hashStr.toUpperCase();
    const part3 = timeStr.toUpperCase();

    return 'CM-' + part2 + '-' + part3 + '-' + part4;
  }

  // ─────────────────────────────────────
  // DECODE CODE
  // Input: 'CM-XXXX-XXXX-XXXX'
  // Output: { valid, days } atau null
  // ─────────────────────────────────────
  function decodeCode(code) {
    if (!code) return null;

    const parts = code.trim().toUpperCase().split('-');
    if (parts.length !== 4) return null;
    if (parts[0] !== 'CM') return null;

    // Extract days code
    const daysCode = parts[1].charAt(0);
    const days = DAYS_MAP[daysCode];
    if (!days) return null;

    // Extract hash & time (lowercase untuk checksum)
    const part2rest = parts[1].substring(1).toLowerCase();
    const part3lower = parts[2].toLowerCase();

    // Verify checksum
    const checksumInput = daysCode + part2rest + part3lower;
    const expectedChecksum = checksum(checksumInput);

    if (parts[3] !== expectedChecksum) return null;

    return { valid: true, days: days };
  }

  // ─────────────────────────────────────
  // FETCH SERVER TIME — Anti-manipulasi
  // ─────────────────────────────────────
  function fetchServerTime() {
    const timeoutMs = 10000;

    function fetchJson(url) {
      return new Promise(function(resolve, reject) {
        const controller = new AbortController();
        const timeout = setTimeout(function() {
          controller.abort();
          reject(new Error('Timeout'));
        }, timeoutMs);

        fetch(url, { signal: controller.signal, cache: 'no-store' })
          .then(function(res) {
            clearTimeout(timeout);
            if (!res.ok) throw new Error('HTTP ' + res.status);
            return res.json();
          })
          .then(resolve)
          .catch(function(err) {
            clearTimeout(timeout);
            reject(err);
          });
      });
    }

    function saveTrustedTime(ts) {
      DB.setItem(DB.KEYS.LAST_SERVER, ts);
      DB.setItem('cued_travel_last_server_check', Date.now());
      return ts;
    }

    // 1. Coba worldtimeapi
    return fetchJson('https://worldtimeapi.org/api/ip')
      .then(function(data) {
        if (data && data.unixtime) {
          return saveTrustedTime(data.unixtime * 1000);
        }
        throw new Error('Invalid worldtimeapi data');
      })

      // 2. Fallback: ipify + timeapi.io
      .catch(function() {
        return fetchJson('https://api.ipify.org?format=json')
          .then(function(ipData) {
            if (!ipData || !ipData.ip) throw new Error('IP not found');
            return fetchJson('https://timeapi.io/api/time/current/ip?ipAddress=' + encodeURIComponent(ipData.ip));
          })
          .then(function(data) {
            var ts = null;

            if (data && data.dateTime) {
              ts = Date.parse(data.dateTime);
            } else if (data && data.date && data.time) {
              ts = Date.parse(data.date + 'T' + data.time);
            }

            if (!ts || isNaN(ts)) throw new Error('Invalid timeapi data');
            return saveTrustedTime(ts);
          });
      })

      // 3. Fallback localhost only: worldclockapi
      .catch(function() {
        if ((location.hostname === 'localhost' || location.hostname === '127.0.0.1') && location.protocol === 'http:') {
          return fetchJson('http://worldclockapi.com/api/json/utc/now')
            .then(function(data) {
              var ts = data && data.currentDateTime ? Date.parse(data.currentDateTime) : NaN;
              if (!ts || isNaN(ts)) throw new Error('Invalid worldclockapi data');
              return saveTrustedTime(ts);
            });
        }
        throw new Error('All time sources failed');
      });
  }

  // ─────────────────────────────────────
  // GET TRUSTED TIME
  // Online: dari server
  // Offline: dari localStorage + deteksi mundur
  // ─────────────────────────────────────
  function getTrustedTime() {
    return new Promise(function(resolve) {
      const now = Date.now();
      const lastOpen = DB.getItem(DB.KEYS.LAST_OPEN) || now;

      // Deteksi waktu mundur
      if (now < lastOpen) {
        // HP dimundurkan — pakai waktu terakhir
        resolve(lastOpen);
        return;
      }

      // Coba ambil dari server
      fetchServerTime()
        .then(function(serverTime) {
          resolve(serverTime);
        })
        .catch(function() {
          // Offline — pakai waktu HP (sudah lolos deteksi mundur)
          resolve(now);
        });
    });
  }

  // ─────────────────────────────────────
  // USAGE LOG — Catat hari pakai
  // ─────────────────────────────────────
  function getUsageLog() {
    return DB.getItem(DB.KEYS.USAGE_LOG) || [];
  }

  function saveUsageLog(log) {
    DB.setItem(DB.KEYS.USAGE_LOG, log);
  }

  function logTodayUsage(timestamp) {
    const date = new Date(timestamp).toISOString().split('T')[0];
    const log = getUsageLog();
    if (!log.includes(date)) {
      log.push(date);
      saveUsageLog(log);
    }
  }

  function getUsedDays() {
    return getUsageLog().length;
  }

  // ─────────────────────────────────────
  // GET LICENSE DATA
  // ─────────────────────────────────────
  function getLicenseData() {
    return DB.getItem(DB.KEYS.LICENSE);
  }

  function saveLicenseData(data) {
    DB.setItem(DB.KEYS.LICENSE, data);
  }

  // ─────────────────────────────────────
  // GET REMAINING DAYS
  // = totalDays - usedDays
  // ─────────────────────────────────────
  function getRemainingDays() {
    const lic = getLicenseData();
    if (!lic) return 0;
    const totalDays = Number(lic.totalDays) || 0;
    const usedDays = getUsedDays();
    return Math.max(0, totalDays - usedDays);
  }

  // ═════════════════════════════════════
  // INIT — Dipanggil oleh Core.init()
  // Return: true jika lisensi OK
  // ═════════════════════════════════════
  function init() {
    const lic = getLicenseData();

    // Belum ada lisensi
    if (!lic) {
      showLockscreen();
      return false;
    }

    // Cek remaining
    const remaining = getRemainingDays();

    if (remaining <= 0) {
      showLockscreen();
      return false;
    }

    // Catat hari pakai
    getTrustedTime().then(function(time) {
      logTodayUsage(time);
      DB.setItem(DB.KEYS.LAST_OPEN, time);

      // Update badge
      updateBadge();

      // Peringatan sisa 7 hari
      const rem = getRemainingDays();
      if (rem <= 7 && rem > 0) {
        showWarning(rem);
      }
    });

    // Update badge awal
    updateBadge();

    return true;
  }

  // ═════════════════════════════════════
  // LOCKSCREEN — Tampilkan / Sembunyikan
  // ═════════════════════════════════════
  function showLockscreen() {
    const lockEl = document.getElementById('license-lockscreen');
    const contentEl = document.getElementById('app-content');
    const navEl = document.getElementById('bottom-nav');

    if (lockEl) lockEl.classList.remove('hidden');
    if (contentEl) contentEl.style.display = 'none';
    if (navEl) navEl.style.display = 'none';

    // Sembunyikan semua FAB
    document.querySelectorAll('.fab').forEach(function(f) {
      f.style.display = 'none';
    });
  }

  function hideLockscreen() {
    const lockEl = document.getElementById('license-lockscreen');
    const contentEl = document.getElementById('app-content');
    const navEl = document.getElementById('bottom-nav');

    if (lockEl) lockEl.classList.add('hidden');
    if (contentEl) contentEl.style.display = '';
    if (navEl) navEl.style.display = '';

    // Tampilkan FAB
    document.querySelectorAll('.fab').forEach(function(f) {
      f.style.display = '';
    });
  }

  // ═════════════════════════════════════
  // UPDATE BADGE — Sisa hari di header
  // ═════════════════════════════════════
  function updateBadge() {
    const badge = document.getElementById('license-badge');
    if (!badge) return;

    const remaining = getRemainingDays();
    if (remaining > 0) {
      badge.textContent = remaining + ' hari';
      badge.classList.remove('hidden');

      if (remaining <= 7) {
        badge.style.background = 'rgba(255,0,0,0.3)';
      } else {
        badge.style.background = 'rgba(255,255,255,0.2)';
      }
    } else {
      badge.classList.add('hidden');
    }
  }

  // ═════════════════════════════════════
  // WARNING — Peringatan sisa 7 hari
  // ═════════════════════════════════════
  function showWarning(remaining) {
    // Cari atau buat warning element
    let warnEl = document.querySelector('.license-warning');
    if (!warnEl) {
      warnEl = document.createElement('div');
      warnEl.className = 'license-warning';
      const content = document.getElementById('app-content');
      if (content) {
        content.insertBefore(warnEl, content.firstChild);
      }
    }

    warnEl.innerHTML = '<span class="license-warning-icon">⚠️</span>'
      + '<span>Lisensi tersisa <strong>' + remaining + ' hari</strong>. Hubungi admin untuk perpanjangan.</span>';
  }

  // ═════════════════════════════════════
  // SHOW INPUT FORM
  // ═════════════════════════════════════
  function showInputForm() {
    document.getElementById('license-code-input').value = '';
    const errEl = document.getElementById('license-input-error');
    if (errEl) errEl.classList.add('hidden');

    UI.openModal('modal-license-input');
  }

  // ═════════════════════════════════════
  // SUBMIT LICENSE — Aktivasi kode
  // ═════════════════════════════════════
  function submitLicense() {
    const code = document.getElementById('license-code-input').value.trim();
    const errEl = document.getElementById('license-input-error');

    if (!code) {
      showError(errEl, 'Masukkan kode lisensi');
      return;
    }

    // Decode kode
    const result = decodeCode(code);
    if (!result || !result.valid) {
      showError(errEl, '❌ Kode lisensi tidak valid');
      return;
    }

    // Cek apakah kode sudah dipakai di device ini
    const usedCodes = DB.getItem(DB.KEYS.USED_CODES) || [];
    if (usedCodes.includes(code.toUpperCase())) {
      showError(errEl, '❌ Kode ini sudah pernah digunakan di perangkat ini');
      return;
    }

    // Butuh internet untuk aktivasi
    if (!navigator.onLine) {
      showError(errEl, '❌ Aktifkan internet untuk verifikasi waktu');
      return;
    }

    // Show loading
    showError(errEl, '⏳ Memverifikasi...');
    errEl.style.color = 'var(--primary)';

    // Ambil waktu dari server
    fetchServerTime()
      .then(function(serverTime) {
        // Aktivasi berhasil
        activateLicense(code, result.days, serverTime);

        UI.closeModal('modal-license-input');
        hideLockscreen();

        // Re-init
        updateBadge();
        if (typeof Core !== 'undefined') {
          Core.loadSettings();
          UI.switchTab('home');
          UI.renderHome();
        }

        UI.toast('✅ Lisensi aktif ' + result.days + ' hari. Selamat menggunakan!');
      })
      .catch(function() {
        showError(errEl, '❌ Gagal verifikasi waktu. Pastikan internet aktif.');
        errEl.style.color = 'var(--red)';
      });
  }

  // ═════════════════════════════════════
  // ACTIVATE LICENSE
  // ═════════════════════════════════════
  function activateLicense(code, newDays, serverTime) {
    const lic = getLicenseData();
    let totalDays = newDays;

    // Jika ada lisensi lama, tambah sisa
    if (lic) {
      const currentTotal = Number(lic.totalDays) || 0;
      const usedDays = getUsedDays();
      const sisaLama = Math.max(0, currentTotal - usedDays);
      totalDays = sisaLama + newDays;
    }

    // Simpan lisensi
    saveLicenseData({
      totalDays: totalDays,
      activatedAt: new Date(serverTime).toISOString(),
      lastCode: code.toUpperCase(),
      serverTimeAtActivation: serverTime
    });

    // Catat kode sudah dipakai
    const usedCodes = DB.getItem(DB.KEYS.USED_CODES) || [];
    usedCodes.push(code.toUpperCase());
    DB.setItem(DB.KEYS.USED_CODES, usedCodes);

    // Catat hari pakai
    logTodayUsage(serverTime);
    DB.setItem(DB.KEYS.LAST_OPEN, serverTime);
  }

  // ═════════════════════════════════════
  // SHOW STATUS — Dari sidebar
  // ═════════════════════════════════════
  function showStatus() {
    UI.closeSidebar();

    const lic = getLicenseData();
    if (!lic) {
      showInputForm();
      return;
    }

    const remaining = getRemainingDays();
    const usedDays = getUsedDays();
    const totalDays = Number(lic.totalDays) || 0;

    let html = '<div class="form-section">';
    html += '<h4>🔐 Status Lisensi</h4>';
    html += '<div class="admin-info">';
    html += '<p>Total Hari: <strong>' + totalDays + '</strong></p>';
    html += '<p>Hari Terpakai: <strong>' + usedDays + '</strong></p>';
    html += '<p>Sisa: <strong>' + remaining + ' hari</strong></p>';
    html += '<p>Aktivasi: <strong>' + Core.formatDate(lic.activatedAt) + '</strong></p>';
    html += '</div>';
    html += '<button class="btn-primary" onclick="License.showInputForm()">🔑 Input Kode Baru</button>';
    html += '</div>';

    const titleEl = document.getElementById('ops-form-title');
    if (titleEl) titleEl.textContent = '🔐 Lisensi';

    const bodyEl = document.getElementById('ops-form-body');
    if (bodyEl) bodyEl.innerHTML = html;

    const footer = document.querySelector('#modal-ops .modal-footer');
    if (footer) footer.style.display = 'none';

    UI.openModal('modal-ops');

    const observer = new MutationObserver(function(mutations) {
      const modal = document.getElementById('modal-ops');
      if (modal && modal.classList.contains('hidden')) {
        if (footer) footer.style.display = '';
        observer.disconnect();
      }
    });
    const modal = document.getElementById('modal-ops');
    if (modal) observer.observe(modal, { attributes: true, attributeFilter: ['class'] });
  }

  // ═════════════════════════════════════
  // EASTER EGG — Klik Logo 5x
  // ═════════════════════════════════════
  function handleLogoClick() {
    logoClickCount++;

    if (logoClickTimer) clearTimeout(logoClickTimer);

    logoClickTimer = setTimeout(function() {
      logoClickCount = 0;
    }, 3000);

    if (logoClickCount >= 5) {
      logoClickCount = 0;
      clearTimeout(logoClickTimer);
      showAdminPasswordForm();
    }
  }

  // ═════════════════════════════════════
  // ADMIN PASSWORD FORM
  // ═════════════════════════════════════
  function showAdminPasswordForm() {
    document.getElementById('admin-password').value = '';
    const errEl = document.getElementById('admin-password-error');
    if (errEl) errEl.classList.add('hidden');

    UI.openModal('modal-admin-password');
  }

  function verifyAdmin() {
    const pw = document.getElementById('admin-password').value;
    const errEl = document.getElementById('admin-password-error');

    if (pw !== ADMIN_PASSWORD) {
      showError(errEl, '❌ Password salah');
      return;
    }

    UI.closeModal('modal-admin-password');
    openAdminPanel();
  }

  // ═════════════════════════════════════
  // ADMIN PANEL — Generate Lisensi
  // ═════════════════════════════════════
  function openAdminPanel() {
    // Update info lisensi saat ini
    const lic = getLicenseData();
    const remaining = getRemainingDays();
    const usedDays = getUsedDays();
    const totalDays = lic ? (Number(lic.totalDays) || 0) : 0;

    UI.setTextById('admin-total-days', totalDays);
    UI.setTextById('admin-used-days', usedDays);
    UI.setTextById('admin-remaining', remaining + ' hari');

    // Sembunyikan hasil generate
    const genEl = document.getElementById('admin-generated');
    if (genEl) genEl.classList.add('hidden');

    // Render riwayat kode
    renderCodeHistory();

    UI.openModal('modal-admin-panel');
  }

  // ═════════════════════════════════════
  // GENERATE — Buat Kode Lisensi Baru
  // ═════════════════════════════════════
  function doGenerate() {
    const durationEl = document.getElementById('admin-duration');
    if (!durationEl) return;

    const days = Number(durationEl.value);
    const code = generateCode(days);

    if (!code) {
      UI.toast('❌ Gagal generate kode');
      return;
    }

    // Tampilkan kode
    const codeEl = document.getElementById('admin-generated-code');
    if (codeEl) codeEl.textContent = code;

    const genEl = document.getElementById('admin-generated');
    if (genEl) genEl.classList.remove('hidden');

    // Simpan ke riwayat
    saveGeneratedCode(code, days);

    // Refresh riwayat
    renderCodeHistory();

    UI.toast('✅ Kode berhasil di-generate');
  }

  // ═════════════════════════════════════
  // SAVE GENERATED CODE — Riwayat
  // ═════════════════════════════════════
  function saveGeneratedCode(code, days) {
    const history = DB.getItem(DB.KEYS.GENERATED_CODES) || [];
    history.unshift({
      code: code,
      days: days,
      date: new Date().toISOString()
    });

    // Simpan max 20 kode terakhir
    if (history.length > 20) history.length = 20;

    DB.setItem(DB.KEYS.GENERATED_CODES, history);
  }

  // ═════════════════════════════════════
  // RENDER CODE HISTORY
  // ═════════════════════════════════════
  function renderCodeHistory() {
    const container = document.getElementById('admin-code-history');
    if (!container) return;

    const history = DB.getItem(DB.KEYS.GENERATED_CODES) || [];

    if (!history.length) {
      container.innerHTML = '<p class="empty-state">Belum ada kode yang dibuat</p>';
      return;
    }

    let html = '';
    history.forEach(function(item) {
      html += '<div class="card" style="margin-bottom:6px">';
      html += '  <div class="card-header" style="padding:8px 12px">';
      html += '    <div class="card-header-info">';
      html += '      <h4 style="font-family:monospace;font-size:12px">' + item.code + '</h4>';
      html += '      <p>' + item.days + ' hari • ' + Core.formatDate(item.date) + '</p>';
      html += '    </div>';
      html += '  </div>';
      html += '</div>';
    });

    container.innerHTML = html;
  }

  // ═════════════════════════════════════
  // COPY CODE — Salin ke Clipboard
  // ═════════════════════════════════════
  function copyCode() {
    const codeEl = document.getElementById('admin-generated-code');
    if (!codeEl) return;

    const code = codeEl.textContent;
    copyToClipboard(code);
    UI.toast('📋 Kode disalin: ' + code);
  }

  // ═════════════════════════════════════
  // COPY FORMAT WA — Salin Pesan WhatsApp
  // ═════════════════════════════════════
  function copyWA() {
    const codeEl = document.getElementById('admin-generated-code');
    if (!codeEl) return;

    const code = codeEl.textContent;
    const durationEl = document.getElementById('admin-duration');
    const days = durationEl ? durationEl.value : '30';
    const settings = DB.getSettings();
    const appName = settings.appName || 'Fajar Bromo Travel';

    const today = new Date();
    const dateStr = today.getDate() + '/' + (today.getMonth() + 1) + '/' + today.getFullYear();

    let msg = '*KODE LISENSI ' + appName.toUpperCase() + '*\n';
    msg += '━━━━━━━━━━━━━━━━━━━━━━━━\n';
    msg += 'Kode  : ' + code + '\n';
    msg += 'Durasi: ' + days + ' hari\n';
    msg += 'Dibuat: ' + dateStr + '\n';
    msg += '━━━━━━━━━━━━━━━━━━━━━━━━\n';
    msg += 'Cara pakai:\n';
    msg += '1. Buka ' + appName + '\n';
    msg += '2. Klik "Input Lisensi"\n';
    msg += '3. Masukkan kode di atas\n';
    msg += '4. Pastikan internet aktif\n';
    msg += '5. Klik "Aktivasi"\n';
    msg += '━━━━━━━━━━━━━━━━━━━━━━━━\n';
    msg += '_' + appName + ' Digital_';

    copyToClipboard(msg);
    UI.toast('💬 Pesan WhatsApp disalin');
  }

  // ═════════════════════════════════════
  // COPY TO CLIPBOARD — Helper
  // ═════════════════════════════════════
  function copyToClipboard(text) {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).catch(function() {
        fallbackCopy(text);
      });
    } else {
      fallbackCopy(text);
    }
  }

  function fallbackCopy(text) {
    const textarea = document.createElement('textarea');
    textarea.value = text;
    textarea.style.position = 'fixed';
    textarea.style.left = '-9999px';
    document.body.appendChild(textarea);
    textarea.select();
    try {
      document.execCommand('copy');
    } catch (e) {
      // silent fail
    }
    document.body.removeChild(textarea);
  }

  // ═════════════════════════════════════
  // SHOW ERROR — Helper
  // ═════════════════════════════════════
  function showError(el, msg) {
    if (!el) return;
    el.textContent = msg;
    el.classList.remove('hidden');
    el.style.color = 'var(--red)';
  }

  // ═════════════════════════════════════
  // PUBLIC API
  // ═════════════════════════════════════
  return {
    // Init
    init,

    // Lockscreen
    showLockscreen,
    hideLockscreen,

    // Input
    showInputForm,
    submitLicense,

    // Status
    showStatus,
    getRemainingDays,

    // Easter egg
    handleLogoClick,
    verifyAdmin,

    // Admin
    doGenerate,
    copyCode,
    copyWA
  };

})();

// Daftarkan ke window
window.License = License;
