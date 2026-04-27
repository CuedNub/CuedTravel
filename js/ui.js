/* ═══════════════════════════════════════
   FILE  : js/ui.js
   VERSI : 1.0.0
   FUNGSI: Render UI, navigasi, modal,
           toast, accordion, sidebar, theme
   ═══════════════════════════════════════ */

const UI = (() => {
  'use strict';

  // ─────────────────────────────────────
  // TAB NAVIGATION
  // Pindah antar tab utama (Home, Booking, dll)
  // ─────────────────────────────────────
  function switchTab(tabName) {
    Core.STATE.currentTab = tabName;

    // Sembunyikan semua tab
    document.querySelectorAll('.tab-content').forEach(el => {
      el.classList.add('hidden');
    });

    // Tampilkan tab yang dipilih
    const target = document.getElementById('tab-' + tabName);
    if (target) {
      target.classList.remove('hidden');
    }

    // Update navigasi bawah
    document.querySelectorAll('.nav-item').forEach(btn => {
      btn.classList.remove('active');
      if (btn.getAttribute('data-tab') === tabName) {
        btn.classList.add('active');
      }
    });

    // Render konten tab
    renderTabContent(tabName);

    // Tutup sidebar jika terbuka
    closeSidebar();

    // Scroll ke atas
    window.scrollTo(0, 0);
  }

  // Render konten berdasarkan tab aktif
  function renderTabContent(tabName) {
    switch (tabName) {
      case 'home':
        renderHome();
        break;
      case 'booking':
        if (typeof Booking !== 'undefined') Booking.renderList();
        break;
      case 'ops':
        if (typeof Operational !== 'undefined') Operational.renderActive();
        break;
      case 'doc':
        if (typeof DocModule !== 'undefined') DocModule.renderActive();
        break;
      case 'kas':
        if (typeof Kas !== 'undefined') Kas.render();
        break;
      case 'master':
        if (typeof Master !== 'undefined') Master.renderActive();
        break;
    }
  }

  // ─────────────────────────────────────
  // SUB-TAB NAVIGATION
  // Pindah antar sub-tab (Hotel, Kendaraan, dll)
  // ─────────────────────────────────────
  function switchSubTab(parentTab, subName) {
    Core.STATE.currentSubTab[parentTab] = subName;

    // Cari parent section
    const parentEl = document.getElementById('tab-' + parentTab);
    if (!parentEl) return;

    // Update tombol sub-tab
    parentEl.querySelectorAll('.sub-tab').forEach(btn => {
      btn.classList.remove('active');
    });
    // Cari tombol yang diklik berdasarkan onclick
    parentEl.querySelectorAll('.sub-tab').forEach(btn => {
      const onclick = btn.getAttribute('onclick') || '';
      if (onclick.includes("'" + subName + "'")) {
        btn.classList.add('active');
      }
    });

    // Sembunyikan semua sub-content di parent
    parentEl.querySelectorAll('.sub-content').forEach(el => {
      el.classList.add('hidden');
    });

    // Tampilkan sub-content yang dipilih
    const subEl = document.getElementById(parentTab + '-' + subName);
    if (subEl) {
      subEl.classList.remove('hidden');
    }

    // Render sub-tab content
    renderSubTabContent(parentTab, subName);
  }

  // Render konten sub-tab
  function renderSubTabContent(parentTab, subName) {
    if (parentTab === 'ops' && typeof Operational !== 'undefined') {
      Operational.renderSubTab(subName);
    } else if (parentTab === 'doc' && typeof DocModule !== 'undefined') {
      DocModule.renderSubTab(subName);
    } else if (parentTab === 'master' && typeof Master !== 'undefined') {
      Master.renderSubTab(subName);
    }
  }

  // ─────────────────────────────────────
  // SIDEBAR
  // ─────────────────────────────────────
  function toggleSidebar() {
    const sidebar = document.getElementById('sidebar');
    const overlay = document.getElementById('sidebar-overlay');
    if (!sidebar || !overlay) return;

    const isOpen = sidebar.classList.contains('open');
    if (isOpen) {
      closeSidebar();
    } else {
      openSidebar();
    }
  }

  function openSidebar() {
    const sidebar = document.getElementById('sidebar');
    const overlay = document.getElementById('sidebar-overlay');
    if (sidebar) sidebar.classList.add('open');
    if (overlay) overlay.classList.remove('hidden');
  }

  function closeSidebar() {
    const sidebar = document.getElementById('sidebar');
    const overlay = document.getElementById('sidebar-overlay');
    if (sidebar) sidebar.classList.remove('open');
    if (overlay) overlay.classList.add('hidden');
  }

  // ─────────────────────────────────────
  // MODAL
  // ─────────────────────────────────────
  function openModal(modalId) {
    const modal = document.getElementById(modalId);
    if (!modal) return;

    modal.classList.remove('hidden');
    Core.STATE.isFormOpen = true;

    // Push state agar tombol back = tutup modal
    history.pushState({ modal: modalId }, '');
  }

  function closeModal(modalId) {
    const modal = document.getElementById(modalId);
    if (!modal) return;

    modal.classList.add('hidden');
    Core.STATE.isFormOpen = false;
  }

  function closeAllModals() {
    document.querySelectorAll('.modal').forEach(m => {
      m.classList.add('hidden');
    });
    Core.STATE.isFormOpen = false;
  }

  // ─────────────────────────────────────
  // TOAST NOTIFICATION
  // ─────────────────────────────────────
  let toastTimer = null;

  function toast(message, duration) {
    const el = document.getElementById('toast');
    const msgEl = document.getElementById('toast-message');
    if (!el || !msgEl) return;

    msgEl.textContent = message;
    el.classList.remove('hidden');

    if (toastTimer) clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      el.classList.add('hidden');
    }, duration || 3000);
  }

  // ─────────────────────────────────────
  // THEME TOGGLE
  // ─────────────────────────────────────
  function toggleTheme() {
    const current = document.documentElement.getAttribute('data-theme');
    const newTheme = current === 'dark' ? 'light' : 'dark';

    Core.applyTheme(newTheme);

    // Simpan ke settings
    const settings = DB.getSettings();
    settings.theme = newTheme;
    DB.saveSettings(settings);
  }

  function applyTheme(value) {
    Core.applyTheme(value);
  }

  // ─────────────────────────────────────
  // NOTIFIKASI (placeholder)
  // ─────────────────────────────────────
  function toggleNotif() {
    toast('🔔 Fitur notifikasi akan segera hadir');
  }

  // ─────────────────────────────────────
  // KONFIRMASI HAPUS
  // ─────────────────────────────────────
  function showConfirm(message, detail, onConfirm) {
    const msgEl = document.getElementById('confirm-message');
    const detailEl = document.getElementById('confirm-detail');
    const btnEl = document.getElementById('confirm-btn');

    if (msgEl) msgEl.textContent = message;
    if (detailEl) {
      detailEl.textContent = detail || '';
      detailEl.classList.toggle('hidden', !detail);
    }
    if (btnEl) {
      btnEl.onclick = function() {
        closeModal('modal-confirm');
        if (typeof onConfirm === 'function') onConfirm();
      };
    }

    openModal('modal-confirm');
  }

  // ═════════════════════════════════════
  // RENDER HOME — DASHBOARD
  // ═════════════════════════════════════
  function renderHome() {
    // Greeting
    const greetEl = document.getElementById('home-greeting');
    if (greetEl) greetEl.textContent = Core.getGreeting();

    const dateEl = document.getElementById('home-date');
    if (dateEl) dateEl.textContent = Core.getTodayString();

    // Summary
    const summary = DB.getDashboardSummary();

    setTextById('home-total-booking', summary.totalBooking);
    setTextById('home-lunas', summary.lunas);
    setTextById('home-belum-lunas', summary.belumLunas);
    setTextById('home-income', Core.formatMoney(summary.totalIncome, 'IDR'));
    setTextById('home-expense', Core.formatMoney(summary.totalExpense, 'IDR'));
    setTextById('home-profit', Core.formatMoney(summary.profit, 'IDR'));

    // Alerts — Perlu Perhatian
    renderHomeAlerts();

    // Upcoming trips
    renderUpcomingTrips();
  }

  // ─────────────────────────────────────
  // RENDER HOME — ALERTS
  // Tampilkan hal yang perlu perhatian
  // ─────────────────────────────────────
  function renderHomeAlerts() {
    const container = document.getElementById('home-alerts');
    if (!container) return;

    const alerts = [];
    const bookings = DB.getBookings();

    bookings.forEach(b => {
      // 1. Cek pembayaran belum lunas + mendekati batas
      const status = Core.getPaymentStatus(b.id);
      if (status === 'unpaid' || status === 'dp') {
        const totalIDR = Number(b.totalIDR) || 0;
        const paid = DB.getTotalPaid(b.id);
        const remaining = totalIDR - paid;
        const dueDate = b.dueDate;
        const isUrgent = dueDate && Core.isPastDate(dueDate);
        const isClose = dueDate && Core.daysBetween(new Date().toISOString().split('T')[0], dueDate) <= 7;

        alerts.push({
          type: isUrgent ? 'red' : (isClose ? 'red' : 'yellow'),
          icon: '💰',
          text: (Core.COUNTRIES[b.country] ? Core.COUNTRIES[b.country].flag + ' ' : '') + b.guestName + ' — sisa ' + Core.formatMoney(remaining, 'IDR'),
          sub: dueDate ? 'Batas lunas: ' + Core.formatDate(dueDate) : '',
          action: 'WA Reminder',
          actionFn: "window.open('" + Core.waLink(b.wa, 'Halo ' + b.guestName + ', ini reminder pembayaran.') + "')"
        });
      }

      // 2. Cek operasional belum selesai
      const ops = DB.getOpsStatus(b.id);
      const flag = Core.COUNTRIES[b.country] ? Core.COUNTRIES[b.country].flag + ' ' : '';

      if (ops.hotel === 'pending') {
        alerts.push({
          type: 'yellow',
          icon: '🏨',
          text: flag + b.guestName + ' — Hotel belum dibooking',
          sub: b.startDate ? 'Check-in: ' + Core.formatDate(b.startDate) : '',
          action: 'Booking',
          actionFn: "UI.switchTab('ops'); UI.switchSubTab('ops','hotel');"
        });
      }

      if (ops.vehicle === 'pending') {
        alerts.push({
          type: 'yellow',
          icon: '🚗',
          text: flag + b.guestName + ' — Kendaraan belum diatur',
          sub: b.pickupDate ? 'Jemput: ' + Core.formatDateTime(b.pickupDate, b.pickupTime) : '',
          action: 'Atur',
          actionFn: "UI.switchTab('ops'); UI.switchSubTab('ops','vehicle');"
        });
      }

      if (ops.meal === 'pending') {
        alerts.push({
          type: 'yellow',
          icon: '🍱',
          text: flag + b.guestName + ' — Makan belum diatur',
          sub: '',
          action: 'Atur',
          actionFn: "UI.switchTab('ops'); UI.switchSubTab('ops','meal');"
        });
      }
    });

    // Render alerts
    if (alerts.length === 0) {
      container.innerHTML = '<p class="empty-state">Tidak ada yang perlu diperhatikan 👍</p>';
      return;
    }

    let html = '';
    alerts.forEach(a => {
      html += '<div class="alert-card alert-card-' + a.type + '">';
      html += '  <span class="alert-icon">' + a.icon + '</span>';
      html += '  <div class="alert-info">';
      html += '    <p>' + a.text + '</p>';
      if (a.sub) {
        html += '    <small>' + a.sub + '</small>';
      }
      html += '  </div>';
      if (a.action) {
        html += '  <div class="alert-action">';
        html += '    <button onclick="' + a.actionFn + '">' + a.action + '</button>';
        html += '  </div>';
      }
      html += '</div>';
    });

    container.innerHTML = html;
  }

  // ─────────────────────────────────────
  // RENDER HOME — UPCOMING TRIPS
  // Tampilkan trip minggu ini / mendatang
  // ─────────────────────────────────────
  function renderUpcomingTrips() {
    const container = document.getElementById('home-upcoming');
    if (!container) return;

    const bookings = DB.getBookings();
    const today = new Date().toISOString().split('T')[0];

    // Filter booking yang tanggal mulai >= hari ini
    const upcoming = bookings
      .filter(b => b.startDate && b.startDate >= today)
      .sort((a, b) => a.startDate.localeCompare(b.startDate))
      .slice(0, 5);

    if (upcoming.length === 0) {
      container.innerHTML = '<p class="empty-state">Belum ada trip mendatang</p>';
      return;
    }

    let html = '';
    upcoming.forEach(b => {
      const d = new Date(b.startDate);
      const months = ['Jan','Feb','Mar','Apr','Mei','Jun','Jul','Agu','Sep','Okt','Nov','Des'];
      const flag = Core.COUNTRIES[b.country] ? Core.COUNTRIES[b.country].flag : '';

      html += '<div class="upcoming-item">';
      html += '  <div class="upcoming-date">';
      html += '    <div class="day">' + d.getDate() + '</div>';
      html += '    <div class="month">' + months[d.getMonth()] + '</div>';
      html += '  </div>';
      html += '  <div class="upcoming-info">';
      html += '    <h4>' + flag + ' ' + b.guestName + ' (' + (b.pax || 0) + ' org)</h4>';
      html += '    <p>' + (b.packageName || '-') + '</p>';
      html += '  </div>';
      html += '</div>';
    });

    container.innerHTML = html;
  }

  // ═════════════════════════════════════
  // ACCORDION — EXPAND / COLLAPSE CARD
  // ═════════════════════════════════════
  function toggleAccordion(cardElement) {
    if (!cardElement) return;

    const isExpanded = cardElement.classList.contains('expanded');

    // Tutup semua card di parent yang sama
    const parent = cardElement.parentElement;
    if (parent) {
      parent.querySelectorAll('.card.expanded').forEach(c => {
        c.classList.remove('expanded');
      });
    }

    // Toggle card yang diklik
    if (!isExpanded) {
      cardElement.classList.add('expanded');
    }
  }

  // ═════════════════════════════════════
  // RENDER BOOKING CARD (ACCORDION)
  // Digunakan oleh booking.js dan tab lain
  // ═════════════════════════════════════
  function renderBookingCard(booking) {
    const status = Core.getPaymentStatus(booking.id);
    const statusLabel = Core.getStatusLabel(status);
    const statusClass = Core.getStatusClass(status);
    const ops = DB.getOpsStatus(booking.id);
    const flag = Core.COUNTRIES[booking.country] ? Core.COUNTRIES[booking.country].flag : '';
    const totalPaid = DB.getTotalPaid(booking.id);
    const remaining = (Number(booking.totalIDR) || 0) - totalPaid;

    let html = '<div class="card" id="card-' + booking.id + '">';

    // Card Header (klik untuk expand)
    html += '<div class="card-header" onclick="UI.toggleAccordion(this.parentElement)">';
    html += '  <span class="card-flag">' + flag + '</span>';
    html += '  <div class="card-header-info">';
    html += '    <h4>' + booking.guestName + '</h4>';
    html += '    <p>' + (booking.packageName || '-') + ' • ' + Core.formatDateShort(booking.startDate) + '</p>';
    html += '  </div>';
    html += '  <span class="card-status ' + statusClass + '">' + statusLabel + '</span>';
    html += '  <span class="card-expand-icon">▼</span>';
    html += '</div>';

    // Card Body (expand area)
    html += '<div class="card-body">';

    // Detail info
    html += '<div class="card-detail">';
    html += '  <span class="card-detail-icon">📱</span>';
    html += '  <span class="card-detail-label">' + (booking.wa || '-') + '</span>';
    html += '  <a href="' + Core.waLink(booking.wa) + '" target="_blank" class="btn-small btn-primary">💬 WA</a>';
    html += '</div>';

    html += '<div class="card-detail">';
    html += '  <span class="card-detail-icon">👥</span>';
    html += '  <span class="card-detail-label">Peserta</span>';
    html += '  <span class="card-detail-value">' + (booking.pax || 0) + ' orang</span>';
    html += '</div>';

    html += '<div class="card-detail">';
    html += '  <span class="card-detail-icon">📅</span>';
    html += '  <span class="card-detail-label">Tanggal</span>';
    html += '  <span class="card-detail-value">' + Core.formatDateShort(booking.startDate) + ' - ' + Core.formatDateShort(booking.endDate) + '</span>';
    html += '</div>';

    html += '<div class="card-detail">';
    html += '  <span class="card-detail-icon">💰</span>';
    html += '  <span class="card-detail-label">Total</span>';
    html += '  <span class="card-detail-value">' + Core.formatMoney(booking.total, booking.currency) + '</span>';
    html += '</div>';

    if (booking.currency !== 'IDR') {
      html += '<div class="card-detail">';
      html += '  <span class="card-detail-icon">🔄</span>';
      html += '  <span class="card-detail-label">Konversi</span>';
      html += '  <span class="card-detail-value">' + Core.formatMoney(booking.totalIDR, 'IDR') + '</span>';
      html += '</div>';
    }

    html += '<div class="card-detail">';
    html += '  <span class="card-detail-icon">💳</span>';
    html += '  <span class="card-detail-label">Dibayar</span>';
    html += '  <span class="card-detail-value money-in">' + Core.formatMoney(totalPaid, 'IDR') + '</span>';
    html += '</div>';

    if (remaining > 0) {
      html += '<div class="card-detail">';
      html += '  <span class="card-detail-icon">⏳</span>';
      html += '  <span class="card-detail-label">Sisa</span>';
      html += '  <span class="card-detail-value money-out">' + Core.formatMoney(remaining, 'IDR') + '</span>';
      html += '</div>';
    }

    if (booking.pickupLocation) {
      html += '<div class="card-detail">';
      html += '  <span class="card-detail-icon">📍</span>';
      html += '  <span class="card-detail-label">Jemput</span>';
      html += '  <span class="card-detail-value">' + booking.pickupLocation + ' ' + (booking.pickupTime || '') + '</span>';
      html += '</div>';
    }

    // Checklist operasional
    html += '<div class="card-checklist">';
    html += '  <span class="checklist-item">' + (ops.hotel === 'skip' ? '⏭️' : (ops.hotel === 'pending' ? '❌' : '✅')) + ' Hotel</span>';
    html += '  <span class="checklist-item">' + (ops.vehicle === 'skip' ? '⏭️' : (ops.vehicle === 'pending' ? '❌' : '✅')) + ' Mobil</span>';
    html += '  <span class="checklist-item">' + (ops.meal === 'skip' ? '⏭️' : (ops.meal === 'pending' ? '❌' : '✅')) + ' Makan</span>';
    html += '</div>';

    // Action buttons
    html += '<div class="card-actions">';
    html += '  <button class="btn-small btn-primary" onclick="Booking.openForm(\'' + booking.id + '\')">✏️ Edit</button>';
    html += '  <button class="btn-small btn-secondary" onclick="Booking.openPaymentForm(\'' + booking.id + '\')">💰 Bayar</button>';
    html += '  <button class="btn-small btn-secondary" onclick="DocModule.previewInvoice(\'' + booking.id + '\')">🧾 Invoice</button>';
    html += '  <button class="btn-small btn-danger" onclick="Booking.confirmDelete(\'' + booking.id + '\')">🗑️</button>';
    html += '</div>';

    html += '</div>'; // end card-body
    html += '</div>'; // end card

    return html;
  }

  // ═════════════════════════════════════
  // SETTINGS MODAL
  // ═════════════════════════════════════
  function openSettings() {
    closeSidebar();
    const settings = DB.getSettings();

    document.getElementById('set-app-name').value = settings.appName || 'Fajar Bromo Travel';
    document.getElementById('set-contact').value = settings.contact || '';
    document.getElementById('set-address').value = settings.address || '';
    document.getElementById('set-theme').value = settings.theme || 'light';

    openModal('modal-settings');
  }

  // ═════════════════════════════════════
  // ABOUT MODAL
  // ═════════════════════════════════════
  function showAbout() {
    closeSidebar();
    const settings = DB.getSettings();
    setTextById('about-app-name', settings.appName || 'Fajar Bromo Travel');
    setTextById('about-version', 'Versi ' + Core.CONFIG.APP_VERSION);
    openModal('modal-about');
  }

  // ═════════════════════════════════════
  // GLOBAL SEARCH
  // Cari di semua data: booking, master, dokumen
  // ═════════════════════════════════════
  function openGlobalSearch() {
    closeSidebar();
    const input = document.getElementById('global-search-input');
    const results = document.getElementById('global-search-results');
    if (input) input.value = '';
    if (results) results.innerHTML = '<p class="empty-state">Ketik untuk mulai mencari...</p>';
    openModal('modal-search');
    // Fokus ke input setelah modal terbuka
    setTimeout(() => { if (input) input.focus(); }, 300);
  }

  function globalSearch(query) {
    const container = document.getElementById('global-search-results');
    if (!container) return;

    const q = (query || '').trim().toLowerCase();
    if (q.length < 2) {
      container.innerHTML = '<p class="empty-state">Ketik minimal 2 huruf...</p>';
      return;
    }

    const results = [];

    // 1. Cari di Booking
    const bookings = DB.getBookings();
    bookings.forEach(b => {
      const searchText = [
        b.guestName, b.packageName, b.wa,
        b.country, b.pickupLocation, b.internalNote
      ].join(' ').toLowerCase();

      if (searchText.includes(q)) {
        const flag = Core.COUNTRIES[b.country] ? Core.COUNTRIES[b.country].flag : '';
        results.push({
          icon: '📋',
          title: flag + ' ' + b.guestName,
          sub: (b.packageName || '') + ' • ' + Core.formatDateShort(b.startDate),
          action: "UI.closeModal('modal-search'); UI.switchTab('booking');",
          type: 'Booking'
        });
      }
    });

    // 2. Cari di Master Paket
    const packages = DB.getPackages();
    packages.forEach(p => {
      const searchText = [p.name, p.destinations, p.description].join(' ').toLowerCase();
      if (searchText.includes(q)) {
        results.push({
          icon: '✈️',
          title: p.name,
          sub: (p.duration || '') + ' • ' + (p.destinations || ''),
          action: "UI.closeModal('modal-search'); UI.switchTab('master'); UI.switchSubTab('master','package');",
          type: 'Paket'
        });
      }
    });

    // 3. Cari di Master Hotel
    const hotels = DB.getHotels();
    hotels.forEach(h => {
      const searchText = [h.name, h.area, h.contact].join(' ').toLowerCase();
      if (searchText.includes(q)) {
        results.push({
          icon: '🏨',
          title: h.name,
          sub: h.area || '',
          action: "UI.closeModal('modal-search'); UI.switchTab('master'); UI.switchSubTab('master','hotel');",
          type: 'Hotel'
        });
      }
    });

    // 4. Cari di Master Driver
    const drivers = DB.getDrivers();
    drivers.forEach(d => {
      const searchText = [d.name, d.phone].join(' ').toLowerCase();
      if (searchText.includes(q)) {
        results.push({
          icon: '👤',
          title: d.name,
          sub: d.phone || '',
          action: "UI.closeModal('modal-search'); UI.switchTab('master'); UI.switchSubTab('master','driver');",
          type: 'Driver'
        });
      }
    });

    // 5. Cari di Master Kendaraan
    const vehicles = DB.getVehicles();
    vehicles.forEach(v => {
      const searchText = [v.type, v.plate, v.name].join(' ').toLowerCase();
      if (searchText.includes(q)) {
        results.push({
          icon: '🚗',
          title: v.type || v.name,
          sub: v.plate || '',
          action: "UI.closeModal('modal-search'); UI.switchTab('master'); UI.switchSubTab('master','vehicle');",
          type: 'Kendaraan'
        });
      }
    });

    // 6. Cari di Master Resto
    const restos = DB.getRestaurants();
    restos.forEach(r => {
      const searchText = [r.name, r.area, r.contact].join(' ').toLowerCase();
      if (searchText.includes(q)) {
        results.push({
          icon: '🍱',
          title: r.name,
          sub: r.area || '',
          action: "UI.closeModal('modal-search'); UI.switchTab('master'); UI.switchSubTab('master','resto');",
          type: 'Resto'
        });
      }
    });

    // Render results
    if (results.length === 0) {
      container.innerHTML = '<p class="empty-state">Tidak ditemukan: "' + query + '"</p>';
      return;
    }

    let html = '';
    results.forEach(r => {
      html += '<div class="alert-card alert-card-blue" onclick="' + r.action + '" style="cursor:pointer">';
      html += '  <span class="alert-icon">' + r.icon + '</span>';
      html += '  <div class="alert-info">';
      html += '    <p>' + r.title + '</p>';
      html += '    <small>' + r.sub + '</small>';
      html += '  </div>';
      html += '  <div class="alert-action">';
      html += '    <span class="card-status status-done">' + r.type + '</span>';
      html += '  </div>';
      html += '</div>';
    });

    container.innerHTML = '<p class="hint mb-8">Ditemukan ' + results.length + ' hasil</p>' + html;
  }

  // ═════════════════════════════════════
  // POPULATE DROPDOWN — HELPER
  // Isi dropdown dari master data
  // ═════════════════════════════════════
  function populateSelect(selectId, items, valueKey, labelKey, placeholder) {
    const el = document.getElementById(selectId);
    if (!el) return;

    let html = '<option value="">' + (placeholder || 'Pilih...') + '</option>';
    items.forEach(item => {
      const value = item[valueKey] || item.id;
      const label = item[labelKey] || item.name || '';
      html += '<option value="' + value + '">' + label + '</option>';
    });
    el.innerHTML = html;
  }

  // ═════════════════════════════════════
  // POPULATE FILTER BULAN
  // ═════════════════════════════════════
  function populateMonthFilter(selectId) {
    const el = document.getElementById(selectId);
    if (!el) return;

    const months = ['Januari','Februari','Maret','April','Mei','Juni',
                    'Juli','Agustus','September','Oktober','November','Desember'];
    const now = new Date();
    const currentMonth = now.getMonth();
    const currentYear = now.getFullYear();

    let html = '<option value="all">Semua Bulan</option>';
    // 3 bulan sebelum + bulan ini + 3 bulan setelah
    for (let i = -3; i <= 3; i++) {
      const m = new Date(currentYear, currentMonth + i, 1);
      const val = m.getFullYear() + '-' + String(m.getMonth() + 1).padStart(2, '0');
      const label = months[m.getMonth()] + ' ' + m.getFullYear();
      const selected = i === 0 ? ' selected' : '';
      html += '<option value="' + val + '"' + selected + '>' + label + '</option>';
    }
    el.innerHTML = html;
  }

  // ═════════════════════════════════════
  // HELPER — SET TEXT BY ID
  // ═════════════════════════════════════
  function setTextById(id, text) {
    const el = document.getElementById(id);
    if (el) el.textContent = text;
  }

  // ═════════════════════════════════════
  // HELPER — RENDER EMPTY STATE
  // ═════════════════════════════════════
  function renderEmpty(containerId, message) {
    const el = document.getElementById(containerId);
    if (el) {
      el.innerHTML = '<p class="empty-state">' + (message || 'Tidak ada data') + '</p>';
    }
  }

  // ═════════════════════════════════════
  // HELPER — FORMAT CHECKLIST ICON
  // ═════════════════════════════════════
  function opsIcon(status) {
    if (status === 'skip') return '⏭️';
    if (status === 'pending') return '❌';
    return '✅';
  }

  // ═════════════════════════════════════
  // PUBLIC API
  // ═════════════════════════════════════
  return {
    // Navigation
    switchTab,
    switchSubTab,
    renderTabContent,
    renderSubTabContent,

    // Sidebar
    toggleSidebar,
    openSidebar,
    closeSidebar,

    // Modal
    openModal,
    closeModal,
    closeAllModals,

    // Toast
    toast,

    // Theme
    toggleTheme,
    applyTheme,

    // Notif
    toggleNotif,

    // Confirm
    showConfirm,

    // Home
    renderHome,
    renderHomeAlerts,
    renderUpcomingTrips,

    // Accordion
    toggleAccordion,

    // Booking card
    renderBookingCard,

    // Settings & About
    openSettings,
    showAbout,

    // Global Search
    openGlobalSearch,
    globalSearch,

    // Helpers
    populateSelect,
    populateMonthFilter,
    setTextById,
    renderEmpty,
    opsIcon
  };

})();

// Daftarkan ke window
window.UI = UI;
