/* ═══════════════════════════════════════
   FILE  : js/kas.js
   VERSI : 1.0.0
   FUNGSI: Pembukuan, konversi mata uang,
           laporan per periode/paket/tamu
   ═══════════════════════════════════════ */

const Kas = (() => {
  'use strict';

  // ═════════════════════════════════════
  // RENDER UTAMA
  // ═════════════════════════════════════
  function render() {
    renderSummary();
    renderPerBooking();
    renderTransactions();
  }

  // ═════════════════════════════════════
  // RENDER — SUMMARY (Total Pemasukan/Pengeluaran/Laba)
  // ═════════════════════════════════════
  function renderSummary() {
    const bookings = getFilteredBookings();
    let totalIncome = 0;
    let totalExpense = 0;

    bookings.forEach(b => {
      totalIncome += Number(b.totalIDR) || 0;
      totalExpense += DB.getTotalExpense(b.id);
    });

    const profit = totalIncome - totalExpense;

    UI.setTextById('kas-income', Core.formatMoney(totalIncome, 'IDR'));
    UI.setTextById('kas-expense', Core.formatMoney(totalExpense, 'IDR'));
    UI.setTextById('kas-profit', Core.formatMoney(profit, 'IDR'));
  }

  // ═════════════════════════════════════
  // RENDER — REKAP PER BOOKING
  // ═════════════════════════════════════
  function renderPerBooking() {
    const bookings = getFilteredBookings();
    const container = document.getElementById('kas-per-booking');
    if (!container) return;

    if (!bookings.length) {
      container.innerHTML = '<p class="empty-state">Belum ada data</p>';
      return;
    }

    let html = '';
    bookings.forEach(b => {
      const flag = Core.COUNTRIES[b.country] ? Core.COUNTRIES[b.country].flag : '';
      const income = Number(b.totalIDR) || 0;
      const paid = DB.getTotalPaid(b.id);
      const expense = DB.getTotalExpense(b.id);
      const profit = income - expense;

      // Detail pengeluaran
      const hotelTasks = DB.getHotelTasksByBooking(b.id);
      const vehicleTasks = DB.getVehicleTasksByBooking(b.id);
      const mealTasks = DB.getMealTasksByBooking(b.id);

      let hotelCost = 0;
      hotelTasks.forEach(t => { hotelCost += Number(t.totalCost) || 0; });

      let vehicleCost = 0;
      vehicleTasks.forEach(t => { vehicleCost += Number(t.totalCost) || 0; });

      let mealCost = 0;
      mealTasks.forEach(t => { mealCost += Number(t.totalCost) || 0; });

      // Status pembayaran
      const payStatus = Core.getPaymentStatus(b.id);
      const statusLabel = Core.getStatusLabel(payStatus);

      html += '<div class="kas-booking-card">';
      html += '  <div class="kas-booking-header">';
      html += '    <h4>' + flag + ' ' + esc(b.guestName) + '</h4>';
      html += '    <span class="card-status ' + Core.getStatusClass(payStatus) + '">' + statusLabel + '</span>';
      html += '  </div>';

      html += '  <p class="hint mb-8">' + esc(b.packageName || '-') + ' • ' + Core.formatDateShort(b.startDate) + '</p>';

      // Pemasukan
      html += '  <div class="kas-booking-row"><span>💰 Harga Tamu</span><span class="money-in">' + Core.formatMoney(income, 'IDR') + '</span></div>';

      if (b.currency !== 'IDR') {
        html += '  <div class="kas-booking-row"><span>   (' + Core.formatMoney(b.total, b.currency) + ' × Rp ' + Core.formatNumber(b.rate) + ')</span><span></span></div>';
      }

      html += '  <div class="kas-booking-row"><span>💳 Sudah Dibayar</span><span class="money-in">' + Core.formatMoney(paid, 'IDR') + '</span></div>';

      if (paid < income) {
        html += '  <div class="kas-booking-row"><span>⏳ Sisa Tagihan</span><span class="money-out">' + Core.formatMoney(income - paid, 'IDR') + '</span></div>';
      }

      // Pengeluaran
      if (hotelCost > 0) {
        html += '  <div class="kas-booking-row"><span>🏨 Hotel</span><span class="money-out">- ' + Core.formatMoney(hotelCost, 'IDR') + '</span></div>';
      }
      if (vehicleCost > 0) {
        html += '  <div class="kas-booking-row"><span>🚗 Kendaraan</span><span class="money-out">- ' + Core.formatMoney(vehicleCost, 'IDR') + '</span></div>';
      }
      if (mealCost > 0) {
        html += '  <div class="kas-booking-row"><span>🍱 Makan</span><span class="money-out">- ' + Core.formatMoney(mealCost, 'IDR') + '</span></div>';
      }

      // Laba
      html += '  <div class="kas-booking-row total">';
      html += '    <span>📈 Laba</span>';
      html += '    <span style="color:' + (profit >= 0 ? 'var(--green)' : 'var(--red)') + '">' + Core.formatMoney(profit, 'IDR') + '</span>';
      html += '  </div>';

      html += '</div>';
    });

    container.innerHTML = html;
  }

  // ═════════════════════════════════════
  // RENDER — RIWAYAT TRANSAKSI
  // ═════════════════════════════════════
  function renderTransactions() {
    const container = document.getElementById('kas-transactions');
    if (!container) return;

    const bookings = getFilteredBookings();
    const bookingIds = new Set(bookings.map(b => b.id));

    // Kumpulkan semua transaksi
    const transactions = [];

    // Pemasukan (payments)
    const allPayments = DB.getPayments();
    allPayments.forEach(p => {
      if (!bookingIds.has(p.bookingId)) return;
      const booking = DB.getBookingById(p.bookingId);
      const flag = booking && Core.COUNTRIES[booking.country] ? Core.COUNTRIES[booking.country].flag : '';
      const typeLabel = { dp: 'DP', installment: 'Cicilan', final: 'Pelunasan' };

      transactions.push({
        date: p.date || p.createdAt,
        type: 'income',
        icon: '💰',
        label: flag + ' ' + (booking ? booking.guestName : '-') + ' — ' + (typeLabel[p.type] || p.type),
        amount: Number(p.amountIDR) || 0,
        method: p.method || ''
      });
    });

    // Pengeluaran (hotel, kendaraan, makan)
    DB.getHotelTasks().forEach(t => {
      if (!bookingIds.has(t.bookingId) || !t.totalCost) return;
      const flag = Core.COUNTRIES[t.country] ? Core.COUNTRIES[t.country].flag : '';
      transactions.push({
        date: t.updatedAt || t.createdAt,
        type: 'expense',
        icon: '🏨',
        label: flag + ' ' + esc(t.guestName) + ' — Hotel',
        amount: Number(t.totalCost) || 0
      });
    });

    DB.getVehicleTasks().forEach(t => {
      if (!bookingIds.has(t.bookingId) || !t.totalCost) return;
      const flag = Core.COUNTRIES[t.country] ? Core.COUNTRIES[t.country].flag : '';
      transactions.push({
        date: t.updatedAt || t.createdAt,
        type: 'expense',
        icon: '🚗',
        label: flag + ' ' + esc(t.guestName) + ' — Kendaraan',
        amount: Number(t.totalCost) || 0
      });
    });

    DB.getMealTasks().forEach(t => {
      if (!bookingIds.has(t.bookingId) || !t.totalCost) return;
      const flag = Core.COUNTRIES[t.country] ? Core.COUNTRIES[t.country].flag : '';
      transactions.push({
        date: t.updatedAt || t.createdAt,
        type: 'expense',
        icon: '🍱',
        label: flag + ' ' + esc(t.guestName) + ' — Makan',
        amount: Number(t.totalCost) || 0
      });
    });

    // Sort terbaru dulu
    transactions.sort((a, b) => (b.date || '').localeCompare(a.date || ''));

    if (!transactions.length) {
      container.innerHTML = '<p class="empty-state">Belum ada transaksi</p>';
      return;
    }

    let html = '';
    transactions.forEach(tr => {
      const isIncome = tr.type === 'income';
      html += '<div class="card">';
      html += '  <div class="card-header">';
      html += '    <span class="card-flag">' + tr.icon + '</span>';
      html += '    <div class="card-header-info">';
      html += '      <h4>' + tr.label + '</h4>';
      html += '      <p>' + Core.formatDate(tr.date) + (tr.method ? ' • ' + esc(tr.method) : '') + '</p>';
      html += '    </div>';
      html += '    <span class="' + (isIncome ? 'money-in' : 'money-out') + '" style="font-weight:700;font-size:13px">';
      html += (isIncome ? '+' : '-') + Core.formatMoney(tr.amount, 'IDR');
      html += '    </span>';
      html += '  </div>';
      html += '</div>';
    });

    container.innerHTML = html;
  }

  // ═════════════════════════════════════
  // FILTER PERIOD
  // ═════════════════════════════════════
  function getFilteredBookings() {
    let bookings = DB.getBookings();
    const filterEl = document.getElementById('kas-period');
    if (!filterEl) return bookings;

    const val = filterEl.value;
    const now = new Date();

    if (val === 'month') {
      const yearMonth = now.getFullYear() + '-' + String(now.getMonth() + 1).padStart(2, '0');
      bookings = bookings.filter(b => {
        return (b.startDate && b.startDate.startsWith(yearMonth)) ||
               (b.createdAt && b.createdAt.startsWith(yearMonth));
      });
    } else if (val === 'week') {
      bookings = bookings.filter(b => {
        return Core.isThisWeek(b.startDate) || Core.isThisWeek(b.createdAt);
      });
    }

    return bookings;
  }

  function filterPeriod() {
    render();
  }

  // ═════════════════════════════════════
  // LAPORAN — ROUTER
  // Dipanggil dari sidebar
  // ═════════════════════════════════════
  function openReport(type) {
    UI.closeSidebar();

    switch (type) {
      case 'period': reportPeriod(); break;
      case 'package': reportPackage(); break;
      case 'guest': reportGuest(); break;
      default: UI.toast('❌ Jenis laporan tidak dikenali');
    }
  }

  // ═════════════════════════════════════
  // LAPORAN — PER PERIODE
  // ═════════════════════════════════════
  function reportPeriod() {
    const bookings = DB.getBookings();
    if (!bookings.length) {
      UI.toast('📊 Belum ada data untuk laporan');
      return;
    }

    // Group by bulan
    const months = {};
    bookings.forEach(b => {
      const date = b.startDate || b.createdAt || '';
      const ym = date.substring(0, 7); // YYYY-MM
      if (!ym) return;

      if (!months[ym]) {
        months[ym] = { income: 0, expense: 0, count: 0 };
      }
      months[ym].income += Number(b.totalIDR) || 0;
      months[ym].expense += DB.getTotalExpense(b.id);
      months[ym].count++;
    });

    // Sort bulan terbaru dulu
    const sorted = Object.keys(months).sort().reverse();

    let html = '<div class="form-section"><h4>📊 Laporan Per Periode</h4>';
    html += '<p class="hint mb-12">Ringkasan keuangan per bulan</p>';

    sorted.forEach(ym => {
      const m = months[ym];
      const profit = m.income - m.expense;
      const parts = ym.split('-');
      const monthNames = ['','Januari','Februari','Maret','April','Mei','Juni','Juli','Agustus','September','Oktober','November','Desember'];
      const label = monthNames[parseInt(parts[1])] + ' ' + parts[0];

      html += '<div class="kas-booking-card">';
      html += '  <div class="kas-booking-header">';
      html += '    <h4>📅 ' + label + '</h4>';
      html += '    <span class="card-status status-done">' + m.count + ' booking</span>';
      html += '  </div>';
      html += '  <div class="kas-booking-row"><span>💰 Pemasukan</span><span class="money-in">' + Core.formatMoney(m.income, 'IDR') + '</span></div>';
      html += '  <div class="kas-booking-row"><span>💸 Pengeluaran</span><span class="money-out">' + Core.formatMoney(m.expense, 'IDR') + '</span></div>';
      html += '  <div class="kas-booking-row total"><span>📈 Laba</span><span style="color:' + (profit >= 0 ? 'var(--green)' : 'var(--red)') + '">' + Core.formatMoney(profit, 'IDR') + '</span></div>';
      html += '</div>';
    });

    html += '</div>';

    showReportModal('📊 Laporan Per Periode', html);
  }

  // ═════════════════════════════════════
  // LAPORAN — PER PAKET
  // ═════════════════════════════════════
  function reportPackage() {
    const bookings = DB.getBookings();
    if (!bookings.length) {
      UI.toast('📊 Belum ada data untuk laporan');
      return;
    }

    // Group by paket
    const packages = {};
    bookings.forEach(b => {
      const pkgName = b.packageName || 'Tanpa Paket';
      if (!packages[pkgName]) {
        packages[pkgName] = { income: 0, expense: 0, count: 0, pax: 0 };
      }
      packages[pkgName].income += Number(b.totalIDR) || 0;
      packages[pkgName].expense += DB.getTotalExpense(b.id);
      packages[pkgName].count++;
      packages[pkgName].pax += Number(b.pax) || 0;
    });

    // Sort by income terbesar
    const sorted = Object.keys(packages).sort((a, b) => packages[b].income - packages[a].income);

    let html = '<div class="form-section"><h4>📊 Laporan Per Paket</h4>';
    html += '<p class="hint mb-12">Performa setiap paket tour</p>';

    sorted.forEach(pkgName => {
      const p = packages[pkgName];
      const profit = p.income - p.expense;
      const margin = p.income > 0 ? Math.round((profit / p.income) * 100) : 0;

      html += '<div class="kas-booking-card">';
      html += '  <div class="kas-booking-header">';
      html += '    <h4>✈️ ' + esc(pkgName) + '</h4>';
      html += '    <span class="card-status status-done">' + p.count + ' booking</span>';
      html += '  </div>';
      html += '  <div class="kas-booking-row"><span>👥 Total Tamu</span><span>' + p.pax + ' orang</span></div>';
      html += '  <div class="kas-booking-row"><span>💰 Pemasukan</span><span class="money-in">' + Core.formatMoney(p.income, 'IDR') + '</span></div>';
      html += '  <div class="kas-booking-row"><span>💸 Pengeluaran</span><span class="money-out">' + Core.formatMoney(p.expense, 'IDR') + '</span></div>';
      html += '  <div class="kas-booking-row total"><span>📈 Laba (margin ' + margin + '%)</span><span style="color:' + (profit >= 0 ? 'var(--green)' : 'var(--red)') + '">' + Core.formatMoney(profit, 'IDR') + '</span></div>';
      html += '</div>';
    });

    html += '</div>';

    showReportModal('📊 Laporan Per Paket', html);
  }

  // ═════════════════════════════════════
  // LAPORAN — PER TAMU
  // ═════════════════════════════════════
  function reportGuest() {
    const bookings = DB.getBookings();
    if (!bookings.length) {
      UI.toast('📊 Belum ada data untuk laporan');
      return;
    }

    // Group by tamu
    const guests = {};
    bookings.forEach(b => {
      const name = b.guestName || 'Tanpa Nama';
      if (!guests[name]) {
        guests[name] = {
          country: b.country,
          income: 0,
          expense: 0,
          count: 0,
          pax: 0,
          packages: []
        };
      }
      guests[name].income += Number(b.totalIDR) || 0;
      guests[name].expense += DB.getTotalExpense(b.id);
      guests[name].count++;
      guests[name].pax += Number(b.pax) || 0;
      if (b.packageName) guests[name].packages.push(b.packageName);
    });

    // Sort by income terbesar
    const sorted = Object.keys(guests).sort((a, b) => guests[b].income - guests[a].income);

    let html = '<div class="form-section"><h4>📊 Laporan Per Tamu</h4>';
    html += '<p class="hint mb-12">Riwayat setiap tamu</p>';

    sorted.forEach(name => {
      const g = guests[name];
      const flag = Core.COUNTRIES[g.country] ? Core.COUNTRIES[g.country].flag : '';
      const profit = g.income - g.expense;
      const uniquePkgs = [...new Set(g.packages)];

      html += '<div class="kas-booking-card">';
      html += '  <div class="kas-booking-header">';
      html += '    <h4>' + flag + ' ' + esc(name) + '</h4>';
      html += '    <span class="card-status status-done">' + g.count + 'x</span>';
      html += '  </div>';
      html += '  <div class="kas-booking-row"><span>✈️ Paket</span><span>' + esc(uniquePkgs.join(', ')) + '</span></div>';
      html += '  <div class="kas-booking-row"><span>👥 Total Peserta</span><span>' + g.pax + ' orang</span></div>';
      html += '  <div class="kas-booking-row"><span>💰 Total Pemasukan</span><span class="money-in">' + Core.formatMoney(g.income, 'IDR') + '</span></div>';
      html += '  <div class="kas-booking-row"><span>💸 Total Pengeluaran</span><span class="money-out">' + Core.formatMoney(g.expense, 'IDR') + '</span></div>';
      html += '  <div class="kas-booking-row total"><span>📈 Total Laba</span><span style="color:' + (profit >= 0 ? 'var(--green)' : 'var(--red)') + '">' + Core.formatMoney(profit, 'IDR') + '</span></div>';
      html += '</div>';
    });

    html += '</div>';

    showReportModal('📊 Laporan Per Tamu', html);
  }

  // ═════════════════════════════════════
  // REPORT MODAL — Tampilkan Laporan
  // Pakai modal operasional (reuse)
  // ═════════════════════════════════════
  function showReportModal(title, contentHTML) {
    const titleEl = document.getElementById('ops-form-title');
    if (titleEl) titleEl.textContent = title;

    const bodyEl = document.getElementById('ops-form-body');
    if (bodyEl) bodyEl.innerHTML = contentHTML;

    // Sembunyikan tombol simpan (ini laporan, bukan form)
    const footer = document.querySelector('#modal-ops .modal-footer');
    if (footer) footer.style.display = 'none';

    UI.openModal('modal-ops');

    // Kembalikan footer saat modal ditutup
    const observer = new MutationObserver(function(mutations) {
      mutations.forEach(function(m) {
        const modal = document.getElementById('modal-ops');
        if (modal && modal.classList.contains('hidden')) {
          if (footer) footer.style.display = '';
          observer.disconnect();
        }
      });
    });

    const modal = document.getElementById('modal-ops');
    if (modal) {
      observer.observe(modal, { attributes: true, attributeFilter: ['class'] });
    }
  }

  // ═════════════════════════════════════
  // HELPERS
  // ═════════════════════════════════════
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
    render,
    filterPeriod,

    // Laporan
    openReport
  };

})();

// Daftarkan ke window
window.Kas = Kas;
