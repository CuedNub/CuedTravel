/* ═══════════════════════════════════════
   FILE  : js/master.js
   VERSI : 1.0.0
   FUNGSI: CRUD master data
            paket, hotel, kendaraan, driver,
            resto, lokasi, kurs, metode bayar
   ═══════════════════════════════════════ */

const Master = (() => {
  'use strict';

  // ═════════════════════════════════════
  // STATE
  // ═════════════════════════════════════
  const STATE = {
    currentType: 'package',
    editingId: '',
    formType: ''
  };

  // ═════════════════════════════════════
  // KONFIGURASI MASTER TYPE
  // ═════════════════════════════════════
  const TYPES = {
    package: {
      title: 'Paket Tour',
      listId: 'master-package-list',
      empty: 'Belum ada paket tour'
    },
    hotel: {
      title: 'Hotel / Penginapan',
      listId: 'master-hotel-list',
      empty: 'Belum ada data hotel'
    },
    vehicle: {
      title: 'Kendaraan',
      listId: 'master-vehicle-list',
      empty: 'Belum ada data kendaraan'
    },
    driver: {
      title: 'Driver',
      listId: 'master-driver-list',
      empty: 'Belum ada data driver'
    },
    resto: {
      title: 'Tempat Makan / Resto',
      listId: 'master-resto-list',
      empty: 'Belum ada data resto'
    },
    location: {
      title: 'Lokasi Jemput',
      listId: 'master-location-list',
      empty: 'Belum ada data lokasi'
    },
    currency: {
      title: 'Kurs Mata Uang',
      listId: 'master-currency-list',
      empty: 'Belum ada data kurs'
    },
    payment: {
      title: 'Metode Pembayaran',
      listId: 'master-payment-list',
      empty: 'Belum ada metode pembayaran'
    }
  };

  // ═════════════════════════════════════
  // RENDER MASTER
  // ═════════════════════════════════════

  // Render sub-tab aktif saat buka tab master
  function renderActive() {
    const current = Core.STATE.currentSubTab.master || 'package';
    renderSubTab(current);
  }

  // Render berdasarkan jenis sub-tab
  function renderSubTab(type) {
    STATE.currentType = type;

    switch (type) {
      case 'package':
        renderPackageList();
        break;
      case 'hotel':
        renderHotelList();
        break;
      case 'vehicle':
        renderVehicleList();
        break;
      case 'driver':
        renderDriverList();
        break;
      case 'resto':
        renderRestoList();
        break;
      case 'location':
        renderLocationList();
        break;
      case 'currency':
        renderCurrencyList();
        break;
      case 'payment':
        renderPaymentList();
        break;
      default:
        renderPackageList();
    }
  }

  // ═════════════════════════════════════
  // OPEN FORM
  // Form dinamis sesuai type
  // ═════════════════════════════════════
  function openForm(type, id) {
    STATE.formType = type;
    STATE.editingId = id || '';

    const config = TYPES[type];
    if (!config) return;

    const isEdit = !!id;
    const title = (isEdit ? '✏️ Edit ' : '➕ Tambah ') + config.title;

    const titleEl = document.getElementById('master-form-title');
    const bodyEl = document.getElementById('master-form-body');

    if (titleEl) titleEl.textContent = title;
    if (bodyEl) bodyEl.innerHTML = getFormHTML(type, id);

    UI.openModal('modal-master');
  }

  // ═════════════════════════════════════
  // FORM HTML ROUTER
  // ═════════════════════════════════════
  function getFormHTML(type, id) {
    switch (type) {
      case 'package':
        return getPackageForm(id);
      case 'hotel':
        return getHotelForm(id);
      case 'vehicle':
        return getVehicleForm(id);
      case 'driver':
        return getDriverForm(id);
      case 'resto':
        return getRestoForm(id);
      case 'location':
        return getLocationForm(id);
      case 'currency':
        return getCurrencyForm(id);
      case 'payment':
        return getPaymentForm(id);
      default:
        return '<p class="empty-state">Form tidak ditemukan</p>';
    }
  }

  // ═════════════════════════════════════
  // LIST RENDER — PAKET
  // ═════════════════════════════════════
  function renderPackageList() {
    const list = DB.getPackages();
    const containerId = TYPES.package.listId;

    if (!list.length) {
      UI.renderEmpty(containerId, TYPES.package.empty);
      return;
    }

    let html = '';
    list.forEach(item => {
      html += '<div class="card">';
      html += '  <div class="card-header">';
      html += '    <span class="card-flag">✈️</span>';
      html += '    <div class="card-header-info">';
      html += '      <h4>' + esc(item.name) + '</h4>';
      html += '      <p>' + esc(item.duration || '-') + ' • ' + esc(item.destinations || '-') + '</p>';
      html += '    </div>';
      html += '    <span class="card-status ' + (item.active === false ? 'status-unpaid' : 'status-paid') + '">';
      html +=          (item.active === false ? 'Nonaktif' : 'Aktif');
      html += '    </span>';
      html += '  </div>';
      html += '  <div class="card-body" style="max-height:none;padding:0 14px 14px;">';
      html += '    <div class="card-detail"><span class="card-detail-icon">📝</span><span class="card-detail-label">Deskripsi</span><span class="card-detail-value">' + esc(item.description || '-') + '</span></div>';
      html += '    <div class="card-detail"><span class="card-detail-icon">💰</span><span class="card-detail-label">Harga Dasar</span><span class="card-detail-value">' + Core.formatMoney(item.basePrice || 0, 'IDR') + '</span></div>';
      html += '    <div class="card-actions">';
      html += '      <button class="btn-small btn-primary" onclick="Master.openForm(\'package\', \'' + item.id + '\')">✏️ Edit</button>';
      html += '      <button class="btn-small btn-danger" onclick="Master.confirmDelete(\'package\', \'' + item.id + '\', \'' + escAttr(item.name) + '\')">🗑️ Hapus</button>';
      html += '    </div>';
      html += '  </div>';
      html += '</div>';
    });

    setHTML(containerId, html);
  }

  // ═════════════════════════════════════
  // LIST RENDER — HOTEL
  // ═════════════════════════════════════
  function renderHotelList() {
    const list = DB.getHotels();
    const containerId = TYPES.hotel.listId;

    if (!list.length) {
      UI.renderEmpty(containerId, TYPES.hotel.empty);
      return;
    }

    let html = '';
    list.forEach(item => {
      html += '<div class="card">';
      html += '  <div class="card-header">';
      html += '    <span class="card-flag">🏨</span>';
      html += '    <div class="card-header-info">';
      html += '      <h4>' + esc(item.name) + '</h4>';
      html += '      <p>' + esc(item.area || '-') + ' • ' + esc(item.contact || '-') + '</p>';
      html += '    </div>';
      html += '  </div>';
      html += '  <div class="card-body" style="max-height:none;padding:0 14px 14px;">';
      html += '    <div class="card-detail"><span class="card-detail-icon">🛏️</span><span class="card-detail-label">Tipe Kamar</span><span class="card-detail-value">' + esc(item.roomTypes || '-') + '</span></div>';
      html += '    <div class="card-detail"><span class="card-detail-icon">💬</span><span class="card-detail-label">WhatsApp</span><span class="card-detail-value">' + esc(item.wa || '-') + '</span></div>';
      html += '    <div class="card-detail"><span class="card-detail-icon">📝</span><span class="card-detail-label">Catatan</span><span class="card-detail-value">' + esc(item.note || '-') + '</span></div>';
      html += '    <div class="card-actions">';
      html += '      <button class="btn-small btn-primary" onclick="Master.openForm(\'hotel\', \'' + item.id + '\')">✏️ Edit</button>';
      html += '      <button class="btn-small btn-secondary" onclick="window.open(\'' + Core.waLink(item.wa) + '\', \'_blank\')">💬 WA</button>';
      html += '      <button class="btn-small btn-danger" onclick="Master.confirmDelete(\'hotel\', \'' + item.id + '\', \'' + escAttr(item.name) + '\')">🗑️ Hapus</button>';
      html += '    </div>';
      html += '  </div>';
      html += '</div>';
    });

    setHTML(containerId, html);
  }

  // ═════════════════════════════════════
  // LIST RENDER — KENDARAAN
  // ═════════════════════════════════════
  function renderVehicleList() {
    const list = DB.getVehicles();
    const containerId = TYPES.vehicle.listId;

    if (!list.length) {
      UI.renderEmpty(containerId, TYPES.vehicle.empty);
      return;
    }

    let html = '';
    list.forEach(item => {
      html += '<div class="card">';
      html += '  <div class="card-header">';
      html += '    <span class="card-flag">🚗</span>';
      html += '    <div class="card-header-info">';
      html += '      <h4>' + esc(item.type || item.name || '-') + '</h4>';
      html += '      <p>' + esc(item.plate || '-') + ' • Kapasitas ' + esc(item.capacity || '-') + '</p>';
      html += '    </div>';
      html += '  </div>';
      html += '  <div class="card-body" style="max-height:none;padding:0 14px 14px;">';
      html += '    <div class="card-detail"><span class="card-detail-icon">💰</span><span class="card-detail-label">Biaya Sewa</span><span class="card-detail-value">' + Core.formatMoney(item.defaultCost || 0, 'IDR') + '</span></div>';
      html += '    <div class="card-detail"><span class="card-detail-icon">📝</span><span class="card-detail-label">Catatan</span><span class="card-detail-value">' + esc(item.note || '-') + '</span></div>';
      html += '    <div class="card-actions">';
      html += '      <button class="btn-small btn-primary" onclick="Master.openForm(\'vehicle\', \'' + item.id + '\')">✏️ Edit</button>';
      html += '      <button class="btn-small btn-danger" onclick="Master.confirmDelete(\'vehicle\', \'' + item.id + '\', \'' + escAttr(item.type || item.name || '-') + '\')">🗑️ Hapus</button>';
      html += '    </div>';
      html += '  </div>';
      html += '</div>';
    });

    setHTML(containerId, html);
  }

  // ═════════════════════════════════════
  // LIST RENDER — DRIVER
  // ═════════════════════════════════════
  function renderDriverList() {
    const list = DB.getDrivers();
    const containerId = TYPES.driver.listId;

    if (!list.length) {
      UI.renderEmpty(containerId, TYPES.driver.empty);
      return;
    }

    let html = '';
    list.forEach(item => {
      html += '<div class="card">';
      html += '  <div class="card-header">';
      html += '    <span class="card-flag">👤</span>';
      html += '    <div class="card-header-info">';
      html += '      <h4>' + esc(item.name) + '</h4>';
      html += '      <p>' + esc(item.phone || '-') + '</p>';
      html += '    </div>';
      html += '  </div>';
      html += '  <div class="card-body" style="max-height:none;padding:0 14px 14px;">';
      html += '    <div class="card-detail"><span class="card-detail-icon">🚗</span><span class="card-detail-label">Kendaraan</span><span class="card-detail-value">' + esc(item.vehicle || '-') + '</span></div>';
      html += '    <div class="card-detail"><span class="card-detail-icon">📝</span><span class="card-detail-label">Catatan</span><span class="card-detail-value">' + esc(item.note || '-') + '</span></div>';
      html += '    <div class="card-actions">';
      html += '      <button class="btn-small btn-primary" onclick="Master.openForm(\'driver\', \'' + item.id + '\')">✏️ Edit</button>';
      html += '      <button class="btn-small btn-secondary" onclick="window.open(\'' + Core.waLink(item.phone) + '\', \'_blank\')">💬 WA</button>';
      html += '      <button class="btn-small btn-danger" onclick="Master.confirmDelete(\'driver\', \'' + item.id + '\', \'' + escAttr(item.name) + '\')">🗑️ Hapus</button>';
      html += '    </div>';
      html += '  </div>';
      html += '</div>';
    });

    setHTML(containerId, html);
  }

  // ═════════════════════════════════════
  // LIST RENDER — RESTO
  // ═════════════════════════════════════
  function renderRestoList() {
    const list = DB.getRestaurants();
    const containerId = TYPES.resto.listId;

    if (!list.length) {
      UI.renderEmpty(containerId, TYPES.resto.empty);
      return;
    }

    let html = '';
    list.forEach(item => {
      html += '<div class="card">';
      html += '  <div class="card-header">';
      html += '    <span class="card-flag">🍱</span>';
      html += '    <div class="card-header-info">';
      html += '      <h4>' + esc(item.name) + '</h4>';
      html += '      <p>' + esc(item.area || '-') + ' • ±' + Core.formatMoney(item.avgPrice || 0, 'IDR') + '/org</p>';
      html += '    </div>';
      html += '  </div>';
      html += '  <div class="card-body" style="max-height:none;padding:0 14px 14px;">';
      html += '    <div class="card-detail"><span class="card-detail-icon">📱</span><span class="card-detail-label">Kontak</span><span class="card-detail-value">' + esc(item.contact || '-') + '</span></div>';
      html += '    <div class="card-detail"><span class="card-detail-icon">📝</span><span class="card-detail-label">Catatan</span><span class="card-detail-value">' + esc(item.note || '-') + '</span></div>';
      html += '    <div class="card-actions">';
      html += '      <button class="btn-small btn-primary" onclick="Master.openForm(\'resto\', \'' + item.id + '\')">✏️ Edit</button>';
      html += '      <button class="btn-small btn-danger" onclick="Master.confirmDelete(\'resto\', \'' + item.id + '\', \'' + escAttr(item.name) + '\')">🗑️ Hapus</button>';
      html += '    </div>';
      html += '  </div>';
      html += '</div>';
    });

    setHTML(containerId, html);
  }

  // ═════════════════════════════════════
  // LIST RENDER — LOKASI JEMPUT
  // ═════════════════════════════════════
  function renderLocationList() {
    const list = DB.getLocations();
    const containerId = TYPES.location.listId;

    if (!list.length) {
      UI.renderEmpty(containerId, TYPES.location.empty);
      return;
    }

    let html = '';
    list.forEach(item => {
      html += '<div class="card">';
      html += '  <div class="card-header">';
      html += '    <span class="card-flag">📍</span>';
      html += '    <div class="card-header-info">';
      html += '      <h4>' + esc(item.name) + '</h4>';
      html += '      <p>' + esc(item.city || '-') + ' • ' + esc(item.detail || '-') + '</p>';
      html += '    </div>';
      html += '  </div>';
      html += '  <div class="card-body" style="max-height:none;padding:0 14px 14px;">';
      html += '    <div class="card-detail"><span class="card-detail-icon">📝</span><span class="card-detail-label">Catatan</span><span class="card-detail-value">' + esc(item.note || '-') + '</span></div>';
      html += '    <div class="card-actions">';
      html += '      <button class="btn-small btn-primary" onclick="Master.openForm(\'location\', \'' + item.id + '\')">✏️ Edit</button>';
      html += '      <button class="btn-small btn-danger" onclick="Master.confirmDelete(\'location\', \'' + item.id + '\', \'' + escAttr(item.name) + '\')">🗑️ Hapus</button>';
      html += '    </div>';
      html += '  </div>';
      html += '</div>';
    });

    setHTML(containerId, html);
  }

  // ═════════════════════════════════════
  // LIST RENDER — KURS MATA UANG
  // ═════════════════════════════════════
  function renderCurrencyList() {
    const list = DB.getRates();
    const containerId = TYPES.currency.listId;

    if (!list.length) {
      UI.renderEmpty(containerId, TYPES.currency.empty);
      return;
    }

    let html = '';
    list.forEach(item => {
      html += '<div class="card">';
      html += '  <div class="card-header">';
      html += '    <span class="card-flag">💱</span>';
      html += '    <div class="card-header-info">';
      html += '      <h4>1 ' + esc(item.currency) + ' = Rp ' + Core.formatNumber(item.rateToIDR) + '</h4>';
      html += '      <p>Update: ' + Core.formatDate(item.updatedAt) + '</p>';
      html += '    </div>';
      html += '  </div>';
      html += '  <div class="card-body" style="max-height:none;padding:0 14px 14px;">';
      html += '    <div class="card-actions">';
      html += '      <button class="btn-small btn-primary" onclick="Master.openForm(\'currency\', \'' + item.id + '\')">✏️ Edit</button>';
      html += '      <button class="btn-small btn-danger" onclick="Master.confirmDelete(\'currency\', \'' + item.id + '\', \'' + escAttr(item.currency) + '\')">🗑️ Hapus</button>';
      html += '    </div>';
      html += '  </div>';
      html += '</div>';
    });

    setHTML(containerId, html);
  }

  // ═════════════════════════════════════
  // LIST RENDER — METODE PEMBAYARAN
  // ═════════════════════════════════════
  function renderPaymentList() {
    const list = DB.getPaymentMethods();
    const containerId = TYPES.payment.listId;

    if (!list.length) {
      UI.renderEmpty(containerId, TYPES.payment.empty);
      return;
    }

    let html = '';
    list.forEach(item => {
      html += '<div class="card">';
      html += '  <div class="card-header">';
      html += '    <span class="card-flag">💳</span>';
      html += '    <div class="card-header-info">';
      html += '      <h4>' + esc(item.name) + '</h4>';
      html += '      <p>' + esc(item.accountNumber || '-') + ' • ' + esc(item.accountName || '-') + '</p>';
      html += '    </div>';
      html += '  </div>';
      html += '  <div class="card-body" style="max-height:none;padding:0 14px 14px;">';
      html += '    <div class="card-actions">';
      html += '      <button class="btn-small btn-primary" onclick="Master.openForm(\'payment\', \'' + item.id + '\')">✏️ Edit</button>';
      html += '      <button class="btn-small btn-danger" onclick="Master.confirmDelete(\'payment\', \'' + item.id + '\', \'' + escAttr(item.name) + '\')">🗑️ Hapus</button>';
      html += '    </div>';
      html += '  </div>';
      html += '</div>';
    });

    setHTML(containerId, html);
  }

  // ═════════════════════════════════════
  // FORM HTML — PAKET TOUR
  // ═════════════════════════════════════
  function getPackageForm(id) {
    const d = id ? DB.getPackageById(id) : {};
    let h = '';
    h += fg('Nama Paket *', 'text', 'master-name', d.name || '', 'Contoh: 3D2N Bromo Ijen Tumpak Sewu');
    h += fg('Durasi', 'text', 'master-duration', d.duration || '', 'Contoh: 3 hari 2 malam');
    h += fg('Destinasi', 'text', 'master-destinations', d.destinations || '', 'Contoh: Bromo, Ijen, Tumpak Sewu');
    h += fg('Deskripsi', 'textarea', 'master-description', d.description || '', 'Deskripsi singkat paket');
    h += fg('Harga Dasar (IDR)', 'number', 'master-basePrice', d.basePrice || '', 'Harga per orang dalam rupiah');
    h += fgSelect('Status', 'master-active', [
      { value: 'true', label: 'Aktif' },
      { value: 'false', label: 'Nonaktif' }
    ], d.active === false ? 'false' : 'true');
    h += '<div class="form-section"><h4>📅 Template Itinerary</h4>';
    h += '<p class="hint mb-8">Isi jadwal per hari. Pisahkan setiap aktivitas dengan baris baru.</p>';
    h += fg('Hari 1', 'textarea', 'master-itin-1', getItinDay(d, 0), '08:00 Penjemputan\n10:00 Perjalanan ke Bromo');
    h += fg('Hari 2', 'textarea', 'master-itin-2', getItinDay(d, 1), '03:00 Sunrise Bromo\n09:00 Ke Ijen');
    h += fg('Hari 3', 'textarea', 'master-itin-3', getItinDay(d, 2), '01:00 Blue Fire Ijen\n10:00 Tumpak Sewu');
    h += '</div>';
    return h;
  }

  // ═════════════════════════════════════
  // FORM HTML — HOTEL
  // ═════════════════════════════════════
  function getHotelForm(id) {
    const d = id ? DB.getHotelById(id) : {};
    let h = '';
    h += fg('Nama Hotel *', 'text', 'master-name', d.name || '', 'Contoh: Villa Bromo Indah');
    h += fg('Area / Destinasi', 'text', 'master-area', d.area || '', 'Contoh: Bromo, Ijen, Malang');
    h += fg('Kontak', 'text', 'master-contact', d.contact || '', 'Nomor telepon hotel');
    h += fg('WhatsApp', 'tel', 'master-wa', d.wa || '', '+62xxx');
    h += fg('Tipe Kamar', 'text', 'master-roomTypes', d.roomTypes || '', 'Contoh: Standard, Family, Suite');
    h += fg('Harga / Malam (IDR)', 'number', 'master-pricePerNight', d.pricePerNight || '', 'Harga rata-rata');
    h += fg('Catatan', 'textarea', 'master-note', d.note || '', 'Info tambahan');
    return h;
  }

  // ═════════════════════════════════════
  // FORM HTML — KENDARAAN
  // ═════════════════════════════════════
  function getVehicleForm(id) {
    const d = id ? DB.getVehicleById(id) : {};
    let h = '';
    h += fg('Jenis / Nama *', 'text', 'master-type', d.type || d.name || '', 'Contoh: Hiace, Avanza, Jeep');
    h += fg('No. Polisi', 'text', 'master-plate', d.plate || '', 'Contoh: N 1234 AB');
    h += fg('Kapasitas', 'number', 'master-capacity', d.capacity || '', 'Jumlah penumpang');
    h += fg('Biaya Sewa Default (IDR)', 'number', 'master-defaultCost', d.defaultCost || '', 'Harga sewa per trip');
    h += fg('Catatan', 'textarea', 'master-note', d.note || '', 'Info tambahan');
    return h;
  }

  // ═════════════════════════════════════
  // FORM HTML — DRIVER
  // ═════════════════════════════════════
  function getDriverForm(id) {
    const d = id ? DB.getDriverById(id) : {};
    let h = '';
    h += fg('Nama Driver *', 'text', 'master-name', d.name || '', 'Nama lengkap');
    h += fg('No. WhatsApp', 'tel', 'master-phone', d.phone || '', '+62xxx');
    h += fg('Kendaraan', 'text', 'master-vehicle', d.vehicle || '', 'Kendaraan yang dikemudikan');
    h += fg('Catatan', 'textarea', 'master-note', d.note || '', 'Info tambahan');
    return h;
  }

  // ═════════════════════════════════════
  // FORM HTML — RESTO
  // ═════════════════════════════════════
  function getRestoForm(id) {
    const d = id ? DB.getRestaurantById(id) : {};
    let h = '';
    h += fg('Nama Tempat *', 'text', 'master-name', d.name || '', 'Contoh: Warung Bu Sari');
    h += fg('Area / Lokasi', 'text', 'master-area', d.area || '', 'Contoh: Bromo, Ijen');
    h += fg('Kontak / WA', 'tel', 'master-contact', d.contact || '', '+62xxx');
    h += fg('Harga Rata-rata / Orang (IDR)', 'number', 'master-avgPrice', d.avgPrice || '', 'Contoh: 50000');
    h += fg('Catatan', 'textarea', 'master-note', d.note || '', 'Info tambahan');
    return h;
  }

  // ═════════════════════════════════════
  // FORM HTML — LOKASI JEMPUT
  // ═════════════════════════════════════
  function getLocationForm(id) {
    const d = id ? DB.getLocationById(id) : {};
    let h = '';
    h += fg('Nama Lokasi *', 'text', 'master-name', d.name || '', 'Contoh: Bandara Juanda T2');
    h += fg('Kota', 'text', 'master-city', d.city || '', 'Contoh: Surabaya');
    h += fg('Detail Lokasi', 'text', 'master-detail', d.detail || '', 'Detail alamat / titik jemput');
    h += fg('Catatan', 'textarea', 'master-note', d.note || '', 'Info tambahan');
    return h;
  }

  // ═════════════════════════════════════
  // FORM HTML — KURS MATA UANG
  // ═════════════════════════════════════
  function getCurrencyForm(id) {
    const d = id ? DB.getRateById(id) : {};
    let h = '';
    h += fgSelect('Mata Uang *', 'master-currency', [
      { value: 'MYR', label: 'MYR — Ringgit Malaysia' },
      { value: 'SGD', label: 'SGD — Dollar Singapore' },
      { value: 'THB', label: 'THB — Baht Thailand' },
      { value: 'USD', label: 'USD — Dollar US' }
    ], d.currency || '');
    h += fg('Kurs ke IDR *', 'number', 'master-rateToIDR', d.rateToIDR || '', 'Contoh: 3520 (1 MYR = Rp 3.520)');
    return h;
  }

  // ═════════════════════════════════════
  // FORM HTML — METODE PEMBAYARAN
  // ═════════════════════════════════════
  function getPaymentForm(id) {
    const d = id ? DB.getPaymentMethodById(id) : {};
    let h = '';
    h += fg('Nama Metode *', 'text', 'master-name', d.name || '', 'Contoh: Transfer BCA, Cash, GoPay');
    h += fg('No. Rekening / Detail', 'text', 'master-accountNumber', d.accountNumber || '', 'Contoh: 123456789');
    h += fg('Atas Nama', 'text', 'master-accountName', d.accountName || '', 'Contoh: Fajar Bromo');
    return h;
  }

  // ═════════════════════════════════════
  // SAVE — SIMPAN DATA MASTER
  // ═════════════════════════════════════
  function save() {
    const type = STATE.formType;
    const id = STATE.editingId;

    switch (type) {
      case 'package':
        savePackage(id);
        break;
      case 'hotel':
        saveHotel(id);
        break;
      case 'vehicle':
        saveVehicle(id);
        break;
      case 'driver':
        saveDriver(id);
        break;
      case 'resto':
        saveResto(id);
        break;
      case 'location':
        saveLocation(id);
        break;
      case 'currency':
        saveCurrency(id);
        break;
      case 'payment':
        savePayment(id);
        break;
    }
  }

  // ─────────────────────────────────────
  // SAVE PAKET
  // ─────────────────────────────────────
  function savePackage(id) {
    const name = gv('master-name');
    if (!name) {
      UI.toast('❌ Nama paket wajib diisi');
      return;
    }

    const itinerary = [];
    for (let i = 1; i <= 3; i++) {
      const val = gv('master-itin-' + i);
      if (val) itinerary.push(val);
    }

    const data = {
      name: name,
      duration: gv('master-duration'),
      destinations: gv('master-destinations'),
      description: gv('master-description'),
      basePrice: Number(gv('master-basePrice')) || 0,
      active: gv('master-active') !== 'false',
      itinerary: itinerary
    };

    if (id) {
      DB.updatePackage(id, data);
      UI.toast('✅ Paket berhasil diperbarui');
    } else {
      DB.addPackage(data);
      UI.toast('✅ Paket berhasil ditambahkan');
    }

    UI.closeModal('modal-master');
    renderPackageList();
  }

  // ─────────────────────────────────────
  // SAVE HOTEL
  // ─────────────────────────────────────
  function saveHotel(id) {
    const name = gv('master-name');
    if (!name) {
      UI.toast('❌ Nama hotel wajib diisi');
      return;
    }

    const data = {
      name: name,
      area: gv('master-area'),
      contact: gv('master-contact'),
      wa: gv('master-wa'),
      roomTypes: gv('master-roomTypes'),
      pricePerNight: Number(gv('master-pricePerNight')) || 0,
      note: gv('master-note')
    };

    if (id) {
      DB.updateHotel(id, data);
      UI.toast('✅ Hotel berhasil diperbarui');
    } else {
      DB.addHotel(data);
      UI.toast('✅ Hotel berhasil ditambahkan');
    }

    UI.closeModal('modal-master');
    renderHotelList();
  }

  // ─────────────────────────────────────
  // SAVE KENDARAAN
  // ─────────────────────────────────────
  function saveVehicle(id) {
    const type = gv('master-type');
    if (!type) {
      UI.toast('❌ Jenis kendaraan wajib diisi');
      return;
    }

    const data = {
      type: type,
      name: type,
      plate: gv('master-plate'),
      capacity: Number(gv('master-capacity')) || 0,
      defaultCost: Number(gv('master-defaultCost')) || 0,
      note: gv('master-note')
    };

    if (id) {
      DB.updateVehicle(id, data);
      UI.toast('✅ Kendaraan berhasil diperbarui');
    } else {
      DB.addVehicle(data);
      UI.toast('✅ Kendaraan berhasil ditambahkan');
    }

    UI.closeModal('modal-master');
    renderVehicleList();
  }

  // ─────────────────────────────────────
  // SAVE DRIVER
  // ─────────────────────────────────────
  function saveDriver(id) {
    const name = gv('master-name');
    if (!name) {
      UI.toast('❌ Nama driver wajib diisi');
      return;
    }

    const data = {
      name: name,
      phone: gv('master-phone'),
      vehicle: gv('master-vehicle'),
      note: gv('master-note')
    };

    if (id) {
      DB.updateDriver(id, data);
      UI.toast('✅ Driver berhasil diperbarui');
    } else {
      DB.addDriver(data);
      UI.toast('✅ Driver berhasil ditambahkan');
    }

    UI.closeModal('modal-master');
    renderDriverList();
  }

  // ─────────────────────────────────────
  // SAVE RESTO
  // ─────────────────────────────────────
  function saveResto(id) {
    const name = gv('master-name');
    if (!name) {
      UI.toast('❌ Nama resto wajib diisi');
      return;
    }

    const data = {
      name: name,
      area: gv('master-area'),
      contact: gv('master-contact'),
      avgPrice: Number(gv('master-avgPrice')) || 0,
      note: gv('master-note')
    };

    if (id) {
      DB.updateRestaurant(id, data);
      UI.toast('✅ Resto berhasil diperbarui');
    } else {
      DB.addRestaurant(data);
      UI.toast('✅ Resto berhasil ditambahkan');
    }

    UI.closeModal('modal-master');
    renderRestoList();
  }

  // ─────────────────────────────────────
  // SAVE LOKASI
  // ─────────────────────────────────────
  function saveLocation(id) {
    const name = gv('master-name');
    if (!name) {
      UI.toast('❌ Nama lokasi wajib diisi');
      return;
    }

    const data = {
      name: name,
      city: gv('master-city'),
      detail: gv('master-detail'),
      note: gv('master-note')
    };

    if (id) {
      DB.updateLocation(id, data);
      UI.toast('✅ Lokasi berhasil diperbarui');
    } else {
      DB.addLocation(data);
      UI.toast('✅ Lokasi berhasil ditambahkan');
    }

    UI.closeModal('modal-master');
    renderLocationList();
  }

  // ─────────────────────────────────────
  // SAVE KURS
  // ─────────────────────────────────────
  function saveCurrency(id) {
    const currency = gv('master-currency');
    const rate = Number(gv('master-rateToIDR'));

    if (!currency) {
      UI.toast('❌ Mata uang wajib dipilih');
      return;
    }
    if (!rate || rate <= 0) {
      UI.toast('❌ Kurs harus lebih dari 0');
      return;
    }

    // Cek duplikat mata uang (kecuali edit)
    if (!id) {
      const existing = DB.getRateByCurrency(currency);
      if (existing) {
        UI.toast('❌ Kurs ' + currency + ' sudah ada. Edit yang sudah ada.');
        return;
      }
    }

    const data = {
      currency: currency,
      rateToIDR: rate
    };

    if (id) {
      DB.updateRate(id, data);
      UI.toast('✅ Kurs berhasil diperbarui');
    } else {
      DB.addRate(data);
      UI.toast('✅ Kurs berhasil ditambahkan');
    }

    UI.closeModal('modal-master');
    renderCurrencyList();
  }

  // ─────────────────────────────────────
  // SAVE METODE BAYAR
  // ─────────────────────────────────────
  function savePayment(id) {
    const name = gv('master-name');
    if (!name) {
      UI.toast('❌ Nama metode wajib diisi');
      return;
    }

    const data = {
      name: name,
      accountNumber: gv('master-accountNumber'),
      accountName: gv('master-accountName')
    };

    if (id) {
      DB.updatePaymentMethod(id, data);
      UI.toast('✅ Metode bayar berhasil diperbarui');
    } else {
      DB.addPaymentMethod(data);
      UI.toast('✅ Metode bayar berhasil ditambahkan');
    }

    UI.closeModal('modal-master');
    renderPaymentList();
  }

  // ═════════════════════════════════════
  // CONFIRM DELETE
  // ═════════════════════════════════════
  function confirmDelete(type, id, name) {
    const config = TYPES[type];
    if (!config) return;

    UI.showConfirm(
      'Hapus ' + config.title + '?',
      '"' + name + '" akan dihapus permanen.',
      function() {
        doDelete(type, id);
      }
    );
  }

  function doDelete(type, id) {
    switch (type) {
      case 'package':
        DB.removePackage(id);
        renderPackageList();
        break;
      case 'hotel':
        DB.removeHotel(id);
        renderHotelList();
        break;
      case 'vehicle':
        DB.removeVehicle(id);
        renderVehicleList();
        break;
      case 'driver':
        DB.removeDriver(id);
        renderDriverList();
        break;
      case 'resto':
        DB.removeRestaurant(id);
        renderRestoList();
        break;
      case 'location':
        DB.removeLocation(id);
        renderLocationList();
        break;
      case 'currency':
        DB.removeRate(id);
        renderCurrencyList();
        break;
      case 'payment':
        DB.removePaymentMethod(id);
        renderPaymentList();
        break;
    }
    UI.toast('✅ Data berhasil dihapus');
  }

  // ═════════════════════════════════════
  // HELPER FUNCTIONS
  // ═════════════════════════════════════

  // Get value from input
  function gv(id) {
    const el = document.getElementById(id);
    return el ? el.value.trim() : '';
  }

  // Set HTML content
  function setHTML(id, html) {
    const el = document.getElementById(id);
    if (el) el.innerHTML = html;
  }

  // Escape HTML
  function esc(str) {
    if (!str) return '';
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  // Escape for attribute (single quote safe)
  function escAttr(str) {
    if (!str) return '';
    return String(str)
      .replace(/'/g, "\\'")
      .replace(/"/g, '&quot;');
  }

  // Form group helper — input/textarea
  function fg(label, type, id, value, placeholder) {
    let h = '<div class="form-group">';
    h += '<label>' + label + '</label>';
    if (type === 'textarea') {
      h += '<textarea id="' + id + '" rows="3" placeholder="' + esc(placeholder || '') + '">' + esc(value || '') + '</textarea>';
    } else {
      h += '<input type="' + type + '" id="' + id + '" value="' + esc(value || '') + '" placeholder="' + esc(placeholder || '') + '">';
    }
    h += '</div>';
    return h;
  }

  // Form group helper — select
  function fgSelect(label, id, options, selectedValue) {
    let h = '<div class="form-group">';
    h += '<label>' + label + '</label>';
    h += '<select id="' + id + '">';
    options.forEach(opt => {
      const sel = opt.value === selectedValue ? ' selected' : '';
      h += '<option value="' + opt.value + '"' + sel + '>' + opt.label + '</option>';
    });
    h += '</select>';
    h += '</div>';
    return h;
  }

  // Get itinerary day from package data
  function getItinDay(pkg, dayIndex) {
    if (!pkg || !pkg.itinerary || !Array.isArray(pkg.itinerary)) return '';
    return pkg.itinerary[dayIndex] || '';
  }

  // ═════════════════════════════════════
  // PUBLIC API
  // ═════════════════════════════════════
  return {
    // Render
    renderActive,
    renderSubTab,

    // Form
    openForm,
    save,

    // Delete
    confirmDelete
  };

})();

// Daftarkan ke window
window.Master = Master;
