/* ═══════════════════════════════════════
   FILE  : js/operational.js
   VERSI : 1.0.0
   FUNGSI: Kelola operasional booking
           hotel, kendaraan, makan, penjemputan
   ═══════════════════════════════════════ */

const Operational = (() => {
  'use strict';

  // ═════════════════════════════════════
  // STATE
  // ═════════════════════════════════════
  const STATE = {
    currentSub: 'hotel',
    editingType: '',
    editingId: ''
  };

  // ═════════════════════════════════════
  // RENDER — AKTIF SUB-TAB
  // ═════════════════════════════════════
  function renderActive() {
    const current = Core.STATE.currentSubTab.ops || 'hotel';
    renderSubTab(current);
  }

  function renderSubTab(sub) {
    STATE.currentSub = sub;
    switch (sub) {
      case 'hotel': renderHotelList(); break;
      case 'vehicle': renderVehicleList(); break;
      case 'meal': renderMealList(); break;
      case 'pickup': renderPickupList(); break;
      default: renderHotelList();
    }
  }

  // ═════════════════════════════════════
  // RENDER — HOTEL TASKS
  // ═════════════════════════════════════
  function renderHotelList() {
    const tasks = getFilteredTasks(DB.getHotelTasks(), 'ops-hotel-filter');
    const container = document.getElementById('ops-hotel-list');
    if (!container) return;

    if (!tasks.length) {
      container.innerHTML = '<p class="empty-state">Belum ada tugas hotel</p>';
      return;
    }

    let html = '';
    tasks.forEach(t => {
      const flag = Core.COUNTRIES[t.country] ? Core.COUNTRIES[t.country].flag : '';
      const statusLabel = getOpsStatusLabel(t.status);
      const statusClass = getOpsStatusClass(t.status);

      html += '<div class="card" id="ops-card-' + t.id + '">';
      html += '<div class="card-header" onclick="UI.toggleAccordion(this.parentElement)">';
      html += '  <span class="card-flag">🏨</span>';
      html += '  <div class="card-header-info">';
      html += '    <h4>' + flag + ' ' + esc(t.guestName) + '</h4>';
      html += '    <p>' + esc(t.packageName || '-') + ' • ' + t.totalNights + ' malam</p>';
      html += '  </div>';
      html += '  <span class="card-status ' + statusClass + '">' + statusLabel + '</span>';
      html += '  <span class="card-expand-icon">▼</span>';
      html += '</div>';

      html += '<div class="card-body">';
      html += '  <div class="card-detail"><span class="card-detail-icon">📅</span><span class="card-detail-label">Check-in</span><span class="card-detail-value">' + Core.formatDate(t.checkIn) + '</span></div>';
      html += '  <div class="card-detail"><span class="card-detail-icon">📅</span><span class="card-detail-label">Check-out</span><span class="card-detail-value">' + Core.formatDate(t.checkOut) + '</span></div>';

      // Tampilkan detail per malam jika sudah diisi
      if (t.nights && t.nights.length > 0) {
        t.nights.forEach((n, idx) => {
          html += '  <div class="card-detail"><span class="card-detail-icon">🛏️</span><span class="card-detail-label">Malam ' + (idx + 1) + '</span><span class="card-detail-value">' + esc(n.hotelName || 'Belum dipilih') + '</span></div>';
          if (n.totalCost) {
            html += '  <div class="card-detail"><span class="card-detail-icon">💰</span><span class="card-detail-label"></span><span class="card-detail-value">' + Core.formatMoney(n.totalCost, 'IDR') + '</span></div>';
          }
        });
        html += '  <div class="card-detail"><span class="card-detail-icon">💰</span><span class="card-detail-label"><strong>Total Hotel</strong></span><span class="card-detail-value money-out"><strong>' + Core.formatMoney(t.totalCost || 0, 'IDR') + '</strong></span></div>';
      }

      html += '  <div class="card-actions">';
      html += '    <button class="btn-small btn-primary" onclick="Operational.openHotelForm(\'' + t.id + '\')">🏨 ' + (t.status === 'pending' ? 'Booking Hotel' : 'Edit') + '</button>';
      html += '  </div>';
      html += '</div>';
      html += '</div>';
    });

    container.innerHTML = html;
  }

  // ═════════════════════════════════════
  // RENDER — VEHICLE TASKS
  // ═════════════════════════════════════
  function renderVehicleList() {
    const tasks = getFilteredTasks(DB.getVehicleTasks(), 'ops-vehicle-filter');
    const container = document.getElementById('ops-vehicle-list');
    if (!container) return;

    if (!tasks.length) {
      container.innerHTML = '<p class="empty-state">Belum ada tugas kendaraan</p>';
      return;
    }

    let html = '';
    tasks.forEach(t => {
      const flag = Core.COUNTRIES[t.country] ? Core.COUNTRIES[t.country].flag : '';
      const statusLabel = getOpsStatusLabel(t.status);
      const statusClass = getOpsStatusClass(t.status);

      html += '<div class="card" id="ops-card-' + t.id + '">';
      html += '<div class="card-header" onclick="UI.toggleAccordion(this.parentElement)">';
      html += '  <span class="card-flag">🚗</span>';
      html += '  <div class="card-header-info">';
      html += '    <h4>' + flag + ' ' + esc(t.guestName) + '</h4>';
      html += '    <p>Jemput: ' + Core.formatDateTime(t.pickupDate, t.pickupTime) + '</p>';
      html += '  </div>';
      html += '  <span class="card-status ' + statusClass + '">' + statusLabel + '</span>';
      html += '  <span class="card-expand-icon">▼</span>';
      html += '</div>';

      html += '<div class="card-body">';
      html += '  <div class="card-detail"><span class="card-detail-icon">📍</span><span class="card-detail-label">Lokasi</span><span class="card-detail-value">' + esc(t.pickupLocation || '-') + '</span></div>';
      html += '  <div class="card-detail"><span class="card-detail-icon">👥</span><span class="card-detail-label">Peserta</span><span class="card-detail-value">' + (t.pax || 0) + ' orang</span></div>';
      if (t.flight) {
        html += '  <div class="card-detail"><span class="card-detail-icon">✈️</span><span class="card-detail-label">Penerbangan</span><span class="card-detail-value">' + esc(t.flight) + '</span></div>';
      }
      if (t.vehicleType) {
        html += '  <div class="card-detail"><span class="card-detail-icon">🚗</span><span class="card-detail-label">Kendaraan</span><span class="card-detail-value">' + esc(t.vehicleType) + ' • ' + esc(t.plate || '') + '</span></div>';
      }
      if (t.driverName) {
        html += '  <div class="card-detail"><span class="card-detail-icon">👤</span><span class="card-detail-label">Driver</span><span class="card-detail-value">' + esc(t.driverName) + '</span></div>';
      }
      if (t.totalCost) {
        html += '  <div class="card-detail"><span class="card-detail-icon">💰</span><span class="card-detail-label">Total Biaya</span><span class="card-detail-value money-out">' + Core.formatMoney(t.totalCost, 'IDR') + '</span></div>';
      }

      html += '  <div class="card-actions">';
      html += '    <button class="btn-small btn-primary" onclick="Operational.openVehicleForm(\'' + t.id + '\')">🚗 ' + (t.status === 'pending' ? 'Atur Kendaraan' : 'Edit') + '</button>';
      if (t.driverName) {
        html += '    <button class="btn-small btn-secondary" onclick="window.open(\'' + Core.waLink(t.driverPhone) + '\', \'_blank\')">💬 WA Driver</button>';
      }
      html += '  </div>';
      html += '</div>';
      html += '</div>';
    });

    container.innerHTML = html;
  }

  // ═════════════════════════════════════
  // RENDER — MEAL TASKS
  // ═════════════════════════════════════
  function renderMealList() {
    const tasks = getFilteredTasks(DB.getMealTasks(), 'ops-meal-filter');
    const container = document.getElementById('ops-meal-list');
    if (!container) return;

    if (!tasks.length) {
      container.innerHTML = '<p class="empty-state">Belum ada tugas makan</p>';
      return;
    }

    let html = '';
    tasks.forEach(t => {
      const flag = Core.COUNTRIES[t.country] ? Core.COUNTRIES[t.country].flag : '';
      const statusLabel = getOpsStatusLabel(t.status);
      const statusClass = getOpsStatusClass(t.status);

      html += '<div class="card" id="ops-card-' + t.id + '">';
      html += '<div class="card-header" onclick="UI.toggleAccordion(this.parentElement)">';
      html += '  <span class="card-flag">🍱</span>';
      html += '  <div class="card-header-info">';
      html += '    <h4>' + flag + ' ' + esc(t.guestName) + '</h4>';
      html += '    <p>' + (t.pax || 0) + ' org × ' + (t.totalDays || 0) + ' hari</p>';
      html += '  </div>';
      html += '  <span class="card-status ' + statusClass + '">' + statusLabel + '</span>';
      html += '  <span class="card-expand-icon">▼</span>';
      html += '</div>';

      html += '<div class="card-body">';
      if (t.totalCost) {
        html += '  <div class="card-detail"><span class="card-detail-icon">💰</span><span class="card-detail-label">Total Makan</span><span class="card-detail-value money-out">' + Core.formatMoney(t.totalCost, 'IDR') + '</span></div>';
      }
      html += '  <div class="card-actions">';
      html += '    <button class="btn-small btn-primary" onclick="Operational.openMealForm(\'' + t.id + '\')">🍱 ' + (t.status === 'pending' ? 'Atur Makan' : 'Edit') + '</button>';
      html += '  </div>';
      html += '</div>';
      html += '</div>';
    });

    container.innerHTML = html;
  }

  // ═════════════════════════════════════
  // RENDER — PICKUP / PENJEMPUTAN
  // ═════════════════════════════════════
  function renderPickupList() {
    let tasks = DB.getVehicleTasks();
    const container = document.getElementById('ops-pickup-list');
    if (!container) return;

    // Filter penjemputan
    const filterEl = document.getElementById('ops-pickup-filter');
    const filterVal = filterEl ? filterEl.value : 'all';
    const today = new Date().toISOString().split('T')[0];

    if (filterVal === 'today') {
      tasks = tasks.filter(t => t.pickupDate === today);
    } else if (filterVal === 'week') {
      tasks = tasks.filter(t => Core.isThisWeek(t.pickupDate));
    } else if (filterVal === 'pending') {
      tasks = tasks.filter(t => t.pickupStatus !== 'confirmed');
    } else if (filterVal === 'confirmed') {
      tasks = tasks.filter(t => t.pickupStatus === 'confirmed');
    }

    // Sort by date
    tasks.sort((a, b) => (a.pickupDate || '').localeCompare(b.pickupDate || ''));

    if (!tasks.length) {
      container.innerHTML = '<p class="empty-state">Tidak ada jadwal penjemputan</p>';
      return;
    }

    let html = '';
    tasks.forEach(t => {
      const flag = Core.COUNTRIES[t.country] ? Core.COUNTRIES[t.country].flag : '';
      const isConfirmed = t.pickupStatus === 'confirmed';

      html += '<div class="card">';
      html += '<div class="card-header">';
      html += '  <span class="card-flag">📍</span>';
      html += '  <div class="card-header-info">';
      html += '    <h4>' + flag + ' ' + esc(t.guestName) + '</h4>';
      html += '    <p>' + Core.formatDateTime(t.pickupDate, t.pickupTime) + ' • ' + esc(t.pickupLocation || '-') + '</p>';
      html += '  </div>';
      html += '  <span class="card-status ' + (isConfirmed ? 'status-confirmed' : 'status-pending') + '">' + (isConfirmed ? '✅' : '❌') + '</span>';
      html += '</div>';

      html += '<div class="card-body" style="max-height:none;padding:0 14px 14px;">';
      if (t.flight) {
        html += '  <div class="card-detail"><span class="card-detail-icon">✈️</span><span class="card-detail-label">Penerbangan</span><span class="card-detail-value">' + esc(t.flight) + '</span></div>';
      }
      if (t.driverName) {
        html += '  <div class="card-detail"><span class="card-detail-icon">👤</span><span class="card-detail-label">Driver</span><span class="card-detail-value">' + esc(t.driverName) + '</span></div>';
      }
      if (t.vehicleType) {
        html += '  <div class="card-detail"><span class="card-detail-icon">🚗</span><span class="card-detail-label">Kendaraan</span><span class="card-detail-value">' + esc(t.vehicleType) + '</span></div>';
      }

      html += '  <div class="card-actions">';
      if (!isConfirmed) {
        html += '    <button class="btn-small btn-primary" onclick="Operational.confirmPickup(\'' + t.id + '\')">✅ Konfirmasi</button>';
      } else {
        html += '    <button class="btn-small btn-secondary" onclick="Operational.unconfirmPickup(\'' + t.id + '\')">↩️ Batal</button>';
      }
      if (t.driverPhone) {
        html += '    <button class="btn-small btn-secondary" onclick="window.open(\'' + Core.waLink(t.driverPhone) + '\', \'_blank\')">💬 WA Driver</button>';
      }
      html += '  </div>';
      html += '</div>';
      html += '</div>';
    });

    container.innerHTML = html;
  }

  // ═════════════════════════════════════
  // FORM — HOTEL
  // Multi-malam, pilih hotel per malam
  // ═════════════════════════════════════
  function openHotelForm(taskId) {
    const task = DB.getById(DB.KEYS.HOTEL_TASKS, taskId);
    if (!task) { UI.toast('❌ Data tidak ditemukan'); return; }

    STATE.editingType = 'hotel';
    STATE.editingId = taskId;

    const titleEl = document.getElementById('ops-form-title');
    if (titleEl) titleEl.textContent = '🏨 Booking Hotel — ' + task.guestName;

    const hotels = DB.getHotels();
    const totalNights = task.totalNights || 1;
    const existingNights = task.nights || [];

    let html = '';
    html += '<p class="hint mb-12">Check-in: ' + Core.formatDate(task.checkIn) + ' • Check-out: ' + Core.formatDate(task.checkOut) + ' • ' + totalNights + ' malam</p>';

    for (let i = 0; i < totalNights; i++) {
      const n = existingNights[i] || {};
      const nightDate = new Date(task.checkIn);
      nightDate.setDate(nightDate.getDate() + i);
      const dateStr = nightDate.toISOString().split('T')[0];

      html += '<div class="form-section">';
      html += '  <h4>Malam ' + (i + 1) + ' — ' + Core.formatDate(dateStr) + '</h4>';

      // Pilih hotel dari master
      html += '  <div class="form-group">';
      html += '    <label>Hotel</label>';
      html += '    <select id="hotel-night-' + i + '-name" onchange="Operational.onHotelSelect(' + i + ')">';
      html += '      <option value="">Pilih hotel...</option>';
      hotels.forEach(h => {
        const sel = n.hotelId === h.id ? ' selected' : '';
        html += '      <option value="' + h.id + '"' + sel + '>' + esc(h.name) + ' — ' + esc(h.area || '') + '</option>';
      });
      html += '      <option value="_new">+ Tambah hotel baru</option>';
      html += '    </select>';
      html += '  </div>';

      html += '  <div class="form-row">';
      html += '    <div class="form-group">';
      html += '      <label>Tipe Kamar</label>';
      html += '      <input type="text" id="hotel-night-' + i + '-room" value="' + esc(n.roomType || '') + '" placeholder="Standard / Family">';
      html += '    </div>';
      html += '    <div class="form-group">';
      html += '      <label>Jumlah Kamar</label>';
      html += '      <input type="number" id="hotel-night-' + i + '-qty" value="' + (n.qty || 1) + '" min="1" onchange="Operational.calcHotelNight(' + i + ')">';
      html += '    </div>';
      html += '  </div>';

      html += '  <div class="form-row">';
      html += '    <div class="form-group">';
      html += '      <label>Harga / Malam (IDR)</label>';
      html += '      <input type="number" id="hotel-night-' + i + '-price" value="' + (n.pricePerNight || '') + '" onchange="Operational.calcHotelNight(' + i + ')" placeholder="Harga per kamar">';
      html += '    </div>';
      html += '    <div class="form-group">';
      html += '      <label>Total</label>';
      html += '      <input type="text" id="hotel-night-' + i + '-total" value="' + (n.totalCost ? Core.formatMoney(n.totalCost, 'IDR') : '') + '" readonly>';
      html += '    </div>';
      html += '  </div>';

      html += '  <div class="form-row">';
      html += '    <div class="form-group">';
      html += '      <label>Status Bayar</label>';
      html += '      <select id="hotel-night-' + i + '-pay">';
      html += '        <option value="unpaid"' + (n.payStatus === 'unpaid' || !n.payStatus ? ' selected' : '') + '>Belum Bayar</option>';
      html += '        <option value="paid"' + (n.payStatus === 'paid' ? ' selected' : '') + '>Sudah Bayar</option>';
      html += '      </select>';
      html += '    </div>';
      html += '    <div class="form-group">';
      html += '      <label>No. Booking</label>';
      html += '      <input type="text" id="hotel-night-' + i + '-bookno" value="' + esc(n.bookingNo || '') + '" placeholder="Opsional">';
      html += '    </div>';
      html += '  </div>';

      html += '  <div class="form-group">';
      html += '    <label>Catatan</label>';
      html += '    <input type="text" id="hotel-night-' + i + '-note" value="' + esc(n.note || '') + '" placeholder="Extra bed, dll">';
      html += '  </div>';

      html += '</div>';
    }

    // Total keseluruhan
    html += '<div class="summary-finance">';
    html += '  <div class="finance-item finance-profit">';
    html += '    <span>💰 Total Biaya Hotel</span>';
    html += '    <span id="hotel-grand-total">' + Core.formatMoney(task.totalCost || 0, 'IDR') + '</span>';
    html += '  </div>';
    html += '</div>';

    const bodyEl = document.getElementById('ops-form-body');
    if (bodyEl) bodyEl.innerHTML = html;

    UI.openModal('modal-ops');
  }

  // Hitung total per malam
  function calcHotelNight(index) {
    const qty = Number(gv('hotel-night-' + index + '-qty')) || 1;
    const price = Number(gv('hotel-night-' + index + '-price')) || 0;
    const total = qty * price;

    const totalEl = document.getElementById('hotel-night-' + index + '-total');
    if (totalEl) totalEl.value = Core.formatMoney(total, 'IDR');

    calcHotelGrandTotal();
  }

  // Hitung grand total hotel
  function calcHotelGrandTotal() {
    const task = DB.getById(DB.KEYS.HOTEL_TASKS, STATE.editingId);
    if (!task) return;

    let grandTotal = 0;
    const totalNights = task.totalNights || 1;

    for (let i = 0; i < totalNights; i++) {
      const qty = Number(gv('hotel-night-' + i + '-qty')) || 1;
      const price = Number(gv('hotel-night-' + i + '-price')) || 0;
      grandTotal += qty * price;
    }

    const el = document.getElementById('hotel-grand-total');
    if (el) el.textContent = Core.formatMoney(grandTotal, 'IDR');
  }

  // Saat pilih hotel dari dropdown, auto-fill harga
  function onHotelSelect(index) {
    const hotelId = gv('hotel-night-' + index + '-name');

    if (hotelId === '_new') {
      // Buka form master hotel
      UI.closeModal('modal-ops');
      Master.openForm('hotel');
      UI.toast('📝 Tambah hotel dulu, lalu kembali ke operasional');
      return;
    }

    if (!hotelId) return;

    const hotel = DB.getHotelById(hotelId);
    if (!hotel) return;

    // Auto-fill harga
    const priceEl = document.getElementById('hotel-night-' + index + '-price');
    if (priceEl && !priceEl.value) {
      priceEl.value = hotel.pricePerNight || '';
      calcHotelNight(index);
    }

    // Auto-fill tipe kamar
    const roomEl = document.getElementById('hotel-night-' + index + '-room');
    if (roomEl && !roomEl.value) {
      roomEl.value = hotel.roomTypes || '';
    }
  }

  // ═════════════════════════════════════
  // FORM — KENDARAAN
  // ═════════════════════════════════════
  function openVehicleForm(taskId) {
    const task = DB.getById(DB.KEYS.VEHICLE_TASKS, taskId);
    if (!task) { UI.toast('❌ Data tidak ditemukan'); return; }

    STATE.editingType = 'vehicle';
    STATE.editingId = taskId;

    const titleEl = document.getElementById('ops-form-title');
    if (titleEl) titleEl.textContent = '🚗 Kendaraan — ' + task.guestName;

    const vehicles = DB.getVehicles();
    const drivers = DB.getDrivers();

    let html = '';
    html += '<p class="hint mb-12">Jemput: ' + Core.formatDateTime(task.pickupDate, task.pickupTime) + ' • ' + esc(task.pickupLocation || '-') + '</p>';

    // Kendaraan
    html += '<div class="form-section">';
    html += '  <h4>🚗 Kendaraan</h4>';

    html += '  <div class="form-group">';
    html += '    <label>Jenis Kendaraan</label>';
    html += '    <select id="veh-type" onchange="Operational.onVehicleSelect()">';
    html += '      <option value="">Pilih kendaraan...</option>';
    vehicles.forEach(v => {
      const sel = task.vehicleType === (v.type || v.name) ? ' selected' : '';
      html += '      <option value="' + esc(v.type || v.name) + '" data-id="' + v.id + '"' + sel + '>' + esc(v.type || v.name) + ' • ' + esc(v.plate || '') + '</option>';
    });
    html += '    </select>';
    html += '  </div>';

    html += '  <div class="form-group">';
    html += '    <label>No. Polisi</label>';
    html += '    <input type="text" id="veh-plate" value="' + esc(task.plate || '') + '" placeholder="N 1234 AB">';
    html += '  </div>';
    html += '</div>';

    // Driver
    html += '<div class="form-section">';
    html += '  <h4>👤 Driver</h4>';

    html += '  <div class="form-group">';
    html += '    <label>Pilih Driver</label>';
    html += '    <select id="veh-driver" onchange="Operational.onDriverSelect()">';
    html += '      <option value="">Pilih driver...</option>';
    drivers.forEach(d => {
      const sel = task.driverName === d.name ? ' selected' : '';
      html += '      <option value="' + esc(d.name) + '" data-phone="' + esc(d.phone || '') + '"' + sel + '>' + esc(d.name) + '</option>';
    });
    html += '    </select>';
    html += '  </div>';

    html += '  <div class="form-group">';
    html += '    <label>No. WA Driver</label>';
    html += '    <input type="tel" id="veh-driver-phone" value="' + esc(task.driverPhone || '') + '" placeholder="+62xxx">';
    html += '  </div>';
    html += '</div>';

    // Biaya
    html += '<div class="form-section">';
    html += '  <h4>💰 Biaya</h4>';

    html += '  <div class="form-group">';
    html += '    <label>Biaya Sewa (IDR)</label>';
    html += '    <input type="number" id="veh-rent" value="' + (task.rentCost || '') + '" onchange="Operational.calcVehicleTotal()" placeholder="Biaya sewa kendaraan">';
    html += '  </div>';

    html += '  <div class="form-row">';
    html += '    <div class="form-group">';
    html += '      <label>Bensin (IDR)</label>';
    html += '      <input type="number" id="veh-fuel" value="' + (task.fuelCost || '') + '" onchange="Operational.calcVehicleTotal()" placeholder="0">';
    html += '    </div>';
    html += '    <div class="form-group">';
    html += '      <label>Tol + Parkir (IDR)</label>';
    html += '      <input type="number" id="veh-toll" value="' + (task.tollCost || '') + '" onchange="Operational.calcVehicleTotal()" placeholder="0">';
    html += '    </div>';
    html += '  </div>';

    html += '  <div class="form-group">';
    html += '    <label>Status Bayar</label>';
    html += '    <select id="veh-pay-status">';
    html += '      <option value="unpaid"' + (task.paymentStatus !== 'paid' ? ' selected' : '') + '>Belum Bayar</option>';
    html += '      <option value="paid"' + (task.paymentStatus === 'paid' ? ' selected' : '') + '>Sudah Bayar</option>';
    html += '    </select>';
    html += '  </div>';
    html += '</div>';

    // Total
    html += '<div class="summary-finance">';
    html += '  <div class="finance-item finance-profit">';
    html += '    <span>💰 Total Biaya Kendaraan</span>';
    html += '    <span id="veh-grand-total">' + Core.formatMoney(task.totalCost || 0, 'IDR') + '</span>';
    html += '  </div>';
    html += '</div>';

    const bodyEl = document.getElementById('ops-form-body');
    if (bodyEl) bodyEl.innerHTML = html;

    UI.openModal('modal-ops');
  }

  // Hitung total kendaraan
  function calcVehicleTotal() {
    const rent = Number(gv('veh-rent')) || 0;
    const fuel = Number(gv('veh-fuel')) || 0;
    const toll = Number(gv('veh-toll')) || 0;
    const total = rent + fuel + toll;

    const el = document.getElementById('veh-grand-total');
    if (el) el.textContent = Core.formatMoney(total, 'IDR');
  }

  // Auto-fill saat pilih kendaraan
  function onVehicleSelect() {
    const sel = document.getElementById('veh-type');
    if (!sel) return;
    const opt = sel.options[sel.selectedIndex];
    if (!opt) return;

    const vId = opt.getAttribute('data-id');
    if (!vId) return;

    const vehicle = DB.getVehicleById(vId);
    if (!vehicle) return;

    document.getElementById('veh-plate').value = vehicle.plate || '';

    const rentEl = document.getElementById('veh-rent');
    if (rentEl && !rentEl.value) {
      rentEl.value = vehicle.defaultCost || '';
      calcVehicleTotal();
    }
  }

  // Auto-fill saat pilih driver
  function onDriverSelect() {
    const sel = document.getElementById('veh-driver');
    if (!sel) return;
    const opt = sel.options[sel.selectedIndex];
    if (!opt) return;

    const phone = opt.getAttribute('data-phone') || '';
    document.getElementById('veh-driver-phone').value = phone;
  }

  // ═════════════════════════════════════
  // FORM — MAKAN / KONSUMSI
  // Per hari, per sesi makan
  // ═════════════════════════════════════
  function openMealForm(taskId) {
    const task = DB.getById(DB.KEYS.MEAL_TASKS, taskId);
    if (!task) { UI.toast('❌ Data tidak ditemukan'); return; }

    STATE.editingType = 'meal';
    STATE.editingId = taskId;

    const titleEl = document.getElementById('ops-form-title');
    if (titleEl) titleEl.textContent = '🍱 Konsumsi — ' + task.guestName;

    const restos = DB.getRestaurants();
    const days = task.days || [];
    const mealLabels = { breakfast: '🌅 Sarapan', lunch: '☀️ Makan Siang', dinner: '🌙 Makan Malam' };

    let html = '';
    html += '<p class="hint mb-12">' + (task.pax || 0) + ' orang × ' + days.length + ' hari</p>';

    days.forEach((day, di) => {
      html += '<div class="form-section">';
      html += '  <h4>Hari ' + (di + 1) + ' — ' + Core.formatDate(day.date) + '</h4>';

      const meals = day.meals || [];
      meals.forEach((meal, mi) => {
        const label = mealLabels[meal.type] || meal.type;
        html += '  <div class="form-group">';
        html += '    <label>' + label + '</label>';
        html += '    <select id="meal-' + di + '-' + mi + '-place">';
        html += '      <option value="">Pilih tempat...</option>';
        html += '      <option value="_hotel"' + (meal.place === '_hotel' ? ' selected' : '') + '>Include Hotel</option>';
        html += '      <option value="_self"' + (meal.place === '_self' ? ' selected' : '') + '>Mandiri</option>';
        restos.forEach(r => {
          const sel = meal.place === r.name ? ' selected' : '';
          html += '      <option value="' + esc(r.name) + '"' + sel + '>' + esc(r.name) + ' — ' + esc(r.area || '') + '</option>';
        });
        html += '    </select>';
        html += '  </div>';

        html += '  <div class="form-group">';
        html += '    <label>Biaya (IDR)</label>';
        html += '    <input type="number" id="meal-' + di + '-' + mi + '-cost" value="' + (meal.cost || '') + '" onchange="Operational.calcMealTotal()" placeholder="Total biaya makan">';
        html += '  </div>';
      });

      html += '</div>';
    });

    // Total
    html += '<div class="summary-finance">';
    html += '  <div class="finance-item finance-profit">';
    html += '    <span>💰 Total Biaya Makan</span>';
    html += '    <span id="meal-grand-total">' + Core.formatMoney(task.totalCost || 0, 'IDR') + '</span>';
    html += '  </div>';
    html += '</div>';

    const bodyEl = document.getElementById('ops-form-body');
    if (bodyEl) bodyEl.innerHTML = html;

    UI.openModal('modal-ops');
  }

  // Hitung total makan
  function calcMealTotal() {
    const task = DB.getById(DB.KEYS.MEAL_TASKS, STATE.editingId);
    if (!task) return;

    let grandTotal = 0;
    const days = task.days || [];

    days.forEach((day, di) => {
      const meals = day.meals || [];
      meals.forEach((meal, mi) => {
        const cost = Number(gv('meal-' + di + '-' + mi + '-cost')) || 0;
        grandTotal += cost;
      });
    });

    const el = document.getElementById('meal-grand-total');
    if (el) el.textContent = Core.formatMoney(grandTotal, 'IDR');
  }

  // ═════════════════════════════════════
  // SAVE — ROUTER
  // ═════════════════════════════════════
  function save() {
    switch (STATE.editingType) {
      case 'hotel': saveHotel(); break;
      case 'vehicle': saveVehicle(); break;
      case 'meal': saveMeal(); break;
      default: UI.toast('❌ Tipe tidak dikenali');
    }
  }

  // ═════════════════════════════════════
  // SAVE — HOTEL
  // ═════════════════════════════════════
  function saveHotel() {
    const taskId = STATE.editingId;
    const task = DB.getById(DB.KEYS.HOTEL_TASKS, taskId);
    if (!task) { UI.toast('❌ Data tidak ditemukan'); return; }

    const totalNights = task.totalNights || 1;
    const nights = [];
    let grandTotal = 0;
    let allBooked = true;

    for (let i = 0; i < totalNights; i++) {
      const hotelId = gv('hotel-night-' + i + '-name');
      const qty = Number(gv('hotel-night-' + i + '-qty')) || 1;
      const price = Number(gv('hotel-night-' + i + '-price')) || 0;
      const total = qty * price;

      let hotelName = '';
      if (hotelId && hotelId !== '_new') {
        const hotel = DB.getHotelById(hotelId);
        hotelName = hotel ? hotel.name : '';
      }

      if (!hotelId) allBooked = false;

      nights.push({
        hotelId: hotelId,
        hotelName: hotelName,
        roomType: gv('hotel-night-' + i + '-room'),
        qty: qty,
        pricePerNight: price,
        totalCost: total,
        payStatus: gv('hotel-night-' + i + '-pay'),
        bookingNo: gv('hotel-night-' + i + '-bookno'),
        note: gv('hotel-night-' + i + '-note')
      });

      grandTotal += total;
    }

    // Tentukan status
    let status = 'pending';
    if (allBooked && nights.length > 0) {
      const allPaid = nights.every(n => n.payStatus === 'paid');
      status = allPaid ? 'paid' : 'booked';
    }

    DB.updateHotelTask(taskId, {
      nights: nights,
      totalCost: grandTotal,
      status: status
    });

    UI.closeModal('modal-ops');
    UI.toast('✅ Data hotel berhasil disimpan');
    renderHotelList();
    UI.renderHome();
  }

  // ═════════════════════════════════════
  // SAVE — KENDARAAN
  // ═════════════════════════════════════
  function saveVehicle() {
    const taskId = STATE.editingId;
    const task = DB.getById(DB.KEYS.VEHICLE_TASKS, taskId);
    if (!task) { UI.toast('❌ Data tidak ditemukan'); return; }

    const rentCost = Number(gv('veh-rent')) || 0;
    const fuelCost = Number(gv('veh-fuel')) || 0;
    const tollCost = Number(gv('veh-toll')) || 0;
    const totalCost = rentCost + fuelCost + tollCost;
    const vehicleType = gv('veh-type');
    const payStatus = gv('veh-pay-status');

    // Tentukan status
    let status = 'pending';
    if (vehicleType) {
      status = payStatus === 'paid' ? 'paid' : 'assigned';
    }

    DB.updateVehicleTask(taskId, {
      vehicleType: vehicleType,
      plate: gv('veh-plate'),
      driverName: gv('veh-driver'),
      driverPhone: gv('veh-driver-phone'),
      rentCost: rentCost,
      fuelCost: fuelCost,
      tollCost: tollCost,
      totalCost: totalCost,
      paymentStatus: payStatus,
      status: status
    });

    UI.closeModal('modal-ops');
    UI.toast('✅ Data kendaraan berhasil disimpan');
    renderVehicleList();
    UI.renderHome();
  }

  // ═════════════════════════════════════
  // SAVE — MAKAN
  // ═════════════════════════════════════
  function saveMeal() {
    const taskId = STATE.editingId;
    const task = DB.getById(DB.KEYS.MEAL_TASKS, taskId);
    if (!task) { UI.toast('❌ Data tidak ditemukan'); return; }

    const days = task.days || [];
    let grandTotal = 0;
    let allDone = true;

    const updatedDays = days.map((day, di) => {
      const meals = (day.meals || []).map((meal, mi) => {
        const place = gv('meal-' + di + '-' + mi + '-place');
        const cost = Number(gv('meal-' + di + '-' + mi + '-cost')) || 0;

        if (!place) allDone = false;
        grandTotal += cost;

        return {
          type: meal.type,
          place: place,
          cost: cost,
          note: meal.note || ''
        };
      });

      return {
        date: day.date,
        meals: meals
      };
    });

    const status = allDone ? 'done' : 'pending';

    DB.updateMealTask(taskId, {
      days: updatedDays,
      totalCost: grandTotal,
      status: status
    });

    UI.closeModal('modal-ops');
    UI.toast('✅ Data makan berhasil disimpan');
    renderMealList();
    UI.renderHome();
  }

  // ═════════════════════════════════════
  // PICKUP — KONFIRMASI / BATAL
  // ═════════════════════════════════════
  function confirmPickup(taskId) {
    DB.updateVehicleTask(taskId, { pickupStatus: 'confirmed' });
    UI.toast('✅ Penjemputan dikonfirmasi');
    renderPickupList();
  }

  function unconfirmPickup(taskId) {
    DB.updateVehicleTask(taskId, { pickupStatus: 'pending' });
    UI.toast('↩️ Konfirmasi penjemputan dibatalkan');
    renderPickupList();
  }

  // ═════════════════════════════════════
  // FILTER HELPER
  // ═════════════════════════════════════
  function getFilteredTasks(tasks, filterElId) {
    const filterEl = document.getElementById(filterElId);
    if (!filterEl || filterEl.value === 'all') return tasks;

    const val = filterEl.value;
    return tasks.filter(t => t.status === val);
  }

  function filterHotel() { renderHotelList(); }
  function filterVehicle() { renderVehicleList(); }
  function filterMeal() { renderMealList(); }
  function filterPickup() { renderPickupList(); }

  // ═════════════════════════════════════
  // STATUS HELPERS
  // ═════════════════════════════════════
  function getOpsStatusLabel(status) {
    const labels = {
      pending: '❌ Belum',
      booked: '📝 Sudah Booking',
      assigned: '📝 Sudah Diatur',
      paid: '✅ Sudah Bayar',
      done: '✅ Sudah Diatur',
      confirmed: '✅ Dikonfirmasi'
    };
    return labels[status] || status;
  }

  function getOpsStatusClass(status) {
    const classes = {
      pending: 'status-pending',
      booked: 'status-dp',
      assigned: 'status-dp',
      paid: 'status-paid',
      done: 'status-paid',
      confirmed: 'status-confirmed'
    };
    return classes[status] || '';
  }

  // ═════════════════════════════════════
  // GENERAL HELPERS
  // ═════════════════════════════════════
  function gv(id) {
    const el = document.getElementById(id);
    return el ? el.value.trim() : '';
  }

  function esc(str) {
    if (!str) return '';
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  // ═════════════════════════════════════
  // PUBLIC API
  // ═════════════════════════════════════
  return {
    // Render
    renderActive,
    renderSubTab,

    // Forms
    openHotelForm,
    openVehicleForm,
    openMealForm,

    // Hotel helpers
    calcHotelNight,
    calcHotelGrandTotal,
    onHotelSelect,

    // Vehicle helpers
    calcVehicleTotal,
    onVehicleSelect,
    onDriverSelect,

    // Meal helpers
    calcMealTotal,

    // Save
    save,

    // Pickup
    confirmPickup,
    unconfirmPickup,

    // Filters
    filterHotel,
    filterVehicle,
    filterMeal,
    filterPickup
  };

})();

// Daftarkan ke window
window.Operational = Operational;
