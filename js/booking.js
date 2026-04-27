/* ═══════════════════════════════════════
   FILE  : js/booking.js
   VERSI : 1.0.0
   FUNGSI: CRUD booking tamu, form utama,
           pembayaran, auto-create tasks
   ═══════════════════════════════════════ */

const Booking = (() => {
  'use strict';

  // ═════════════════════════════════════
  // RENDER LIST — DAFTAR BOOKING
  // ═════════════════════════════════════
  function renderList() {
    const container = document.getElementById('booking-list');
    if (!container) return;

    const bookings = getFilteredBookings();

    if (bookings.length === 0) {
      container.innerHTML = '<p class="empty-state">Belum ada booking. Klik ➕ untuk mulai.</p>';
      return;
    }

    let html = '';
    bookings.forEach(b => {
      html += UI.renderBookingCard(b);
    });

    container.innerHTML = html;

    // Populate filter bulan
    UI.populateMonthFilter('filter-month');
  }

  // ═════════════════════════════════════
  // FILTER & SEARCH
  // ═════════════════════════════════════
  function getFilteredBookings() {
    let bookings = DB.getBookings();

    // Sort: terbaru dulu
    bookings.sort((a, b) => {
      const da = a.startDate || a.createdAt || '';
      const db = b.startDate || b.createdAt || '';
      return db.localeCompare(da);
    });

    // Filter status
    const statusFilter = document.getElementById('filter-status');
    if (statusFilter && statusFilter.value !== 'all') {
      const sf = statusFilter.value;
      bookings = bookings.filter(b => {
        const status = Core.getPaymentStatus(b.id);
        return status === sf;
      });
    }

    // Filter bulan
    const monthFilter = document.getElementById('filter-month');
    if (monthFilter && monthFilter.value !== 'all') {
      const mf = monthFilter.value; // format: '2025-07'
      bookings = bookings.filter(b => {
        return b.startDate && b.startDate.startsWith(mf);
      });
    }

    // Filter negara
    const countryFilter = document.getElementById('filter-country');
    if (countryFilter && countryFilter.value !== 'all') {
      const cf = countryFilter.value;
      bookings = bookings.filter(b => b.country === cf);
    }

    return bookings;
  }

  function search(query) {
    const container = document.getElementById('booking-list');
    if (!container) return;

    const q = (query || '').trim().toLowerCase();

    if (q.length < 2) {
      renderList();
      return;
    }

    let bookings = DB.getBookings();
    bookings = bookings.filter(b => {
      const text = [
        b.guestName, b.packageName, b.wa,
        b.country, b.pickupLocation
      ].join(' ').toLowerCase();
      return text.includes(q);
    });

    if (bookings.length === 0) {
      container.innerHTML = '<p class="empty-state">Tidak ditemukan: "' + query + '"</p>';
      return;
    }

    let html = '';
    bookings.forEach(b => {
      html += UI.renderBookingCard(b);
    });
    container.innerHTML = html;
  }

  function applyFilter() {
    renderList();
  }

  // ═════════════════════════════════════
  // OPEN FORM — BUKA FORM BOOKING
  // ═════════════════════════════════════
  function openForm(id) {
    const isEdit = !!id;
    const titleEl = document.getElementById('booking-form-title');
    if (titleEl) titleEl.textContent = isEdit ? '✏️ Edit Booking' : '➕ Booking Baru';

    // Reset form
    resetForm();

    // Populate dropdowns dari master data
    populateDropdowns();

    if (isEdit) {
      // Isi form dengan data yang ada
      fillForm(id);
    } else {
      // Set default
      document.getElementById('booking-id').value = '';
      document.getElementById('book-dp-date').value = todayISO();
      document.getElementById('book-pickup-date').value = '';
    }

    UI.openModal('modal-booking');
  }

  // ═════════════════════════════════════
  // POPULATE DROPDOWNS
  // Isi dropdown dari master data
  // ═════════════════════════════════════
  function populateDropdowns() {
    // Paket Tour
    const packages = DB.getPackages().filter(p => p.active !== false);
    UI.populateSelect('book-package', packages, 'id', 'name', 'Pilih paket tour');

    // Lokasi Jemput
    const locations = DB.getLocations();
    UI.populateSelect('book-pickup-loc', locations, 'name', 'name', 'Pilih lokasi');

    // Metode Bayar
    const methods = DB.getPaymentMethods();
    UI.populateSelect('book-dp-method', methods, 'name', 'name', 'Pilih metode');

    // Tamu Lama (repeat customer)
    const bookings = DB.getBookings();
    const uniqueGuests = [];
    const seen = new Set();
    bookings.forEach(b => {
      if (!seen.has(b.guestName)) {
        seen.add(b.guestName);
        uniqueGuests.push({ id: b.id, name: b.guestName + ' (' + (Core.COUNTRIES[b.country] ? Core.COUNTRIES[b.country].flag : '') + ')' });
      }
    });
    UI.populateSelect('book-repeat', uniqueGuests, 'id', 'name', 'Tamu Baru');
  }

  // ═════════════════════════════════════
  // FILL FORM — ISI DARI DATA EXISTING
  // ═════════════════════════════════════
  function fillForm(id) {
    const b = DB.getBookingById(id);
    if (!b) return;

    document.getElementById('booking-id').value = b.id;
    document.getElementById('book-guest-name').value = b.guestName || '';
    document.getElementById('book-country').value = b.country || '';
    document.getElementById('book-wa').value = b.wa || '';
    document.getElementById('book-pax').value = b.pax || 1;
    document.getElementById('book-guest-note').value = b.guestNote || '';

    // Paket
    document.getElementById('book-package').value = b.packageId || '';
    document.getElementById('book-duration').value = b.duration || '';
    document.getElementById('book-destinations').value = b.destinations || '';
    document.getElementById('book-trip-type').value = b.tripType || 'private';
    document.getElementById('book-start-date').value = b.startDate || '';
    document.getElementById('book-end-date').value = b.endDate || '';

    // Harga
    document.getElementById('book-currency').value = b.currency || 'IDR';
    document.getElementById('book-rate').value = b.rate || 1;
    document.getElementById('book-price-pax').value = b.pricePax || '';
    document.getElementById('book-total').value = b.total || '';
    document.getElementById('book-total-idr').value = b.totalIDR ? Core.formatMoney(b.totalIDR, 'IDR') : '';

    // Pembayaran
    document.getElementById('book-dp').value = b.dp || 0;
    document.getElementById('book-dp-date').value = b.dpDate || '';
    document.getElementById('book-dp-method').value = b.dpMethod || '';
    document.getElementById('book-remaining').value = b.remaining || '';
    document.getElementById('book-due-date').value = b.dueDate || '';

    // Penjemputan
    document.getElementById('book-pickup-loc').value = b.pickupLocation || '';
    document.getElementById('book-pickup-date').value = b.pickupDate || '';
    document.getElementById('book-pickup-time').value = b.pickupTime || '';
    document.getElementById('book-flight').value = b.flight || '';
    document.getElementById('book-pickup-note').value = b.pickupNote || '';

    // Operasional
    document.getElementById('book-need-hotel').checked = b.needHotel !== false;
    document.getElementById('book-need-vehicle').checked = b.needVehicle !== false;
    document.getElementById('book-need-meal').checked = b.needMeal !== false;
    document.getElementById('book-need-guide').checked = b.needGuide === true;
    document.getElementById('book-need-doc').checked = b.needDoc === true;
    document.getElementById('book-need-ticket').checked = b.needTicket === true;

    // Catatan internal
    document.getElementById('book-internal-note').value = b.internalNote || '';
  }

  // ═════════════════════════════════════
  // FILL REPEAT — ISI DARI TAMU LAMA
  // ═════════════════════════════════════
  function fillRepeat() {
    const repeatId = document.getElementById('book-repeat').value;
    if (!repeatId) return;

    const old = DB.getBookingById(repeatId);
    if (!old) return;

    document.getElementById('book-guest-name').value = old.guestName || '';
    document.getElementById('book-country').value = old.country || '';
    document.getElementById('book-wa').value = old.wa || '';

    // Update kurs otomatis
    updateCurrency();

    UI.toast('👤 Data tamu lama berhasil diisi');
  }

  // ═════════════════════════════════════
  // FILL PACKAGE — ISI OTOMATIS DARI PAKET
  // ═════════════════════════════════════
  function fillPackage() {
    const packageId = document.getElementById('book-package').value;
    if (!packageId) {
      document.getElementById('book-duration').value = '';
      document.getElementById('book-destinations').value = '';
      return;
    }

    const pkg = DB.getPackageById(packageId);
    if (!pkg) return;

    document.getElementById('book-duration').value = pkg.duration || '';
    document.getElementById('book-destinations').value = pkg.destinations || '';

    // Harga dasar
    if (pkg.basePrice && !document.getElementById('book-price-pax').value) {
      document.getElementById('book-price-pax').value = pkg.basePrice;
      calcTotal();
    }

    // Hitung tanggal selesai
    calcEndDate();
  }

  // ═════════════════════════════════════
  // KALKULASI OTOMATIS
  // ═════════════════════════════════════

  // Update kurs saat ganti mata uang
  function updateCurrency() {
    const currency = document.getElementById('book-currency').value;
    const rateInput = document.getElementById('book-rate');

    if (currency === 'IDR') {
      rateInput.value = 1;
      rateInput.readOnly = true;
    } else {
      rateInput.readOnly = false;
      // Ambil kurs dari master
      const rateData = DB.getRateByCurrency(currency);
      if (rateData) {
        rateInput.value = rateData.rateToIDR;
      }
    }

    calcTotal();
  }

  // Hitung total harga
  function calcTotal() {
    const pax = Number(document.getElementById('book-pax').value) || 1;
    const pricePax = Number(document.getElementById('book-price-pax').value) || 0;
    const rate = Number(document.getElementById('book-rate').value) || 1;
    const currency = document.getElementById('book-currency').value;

    const total = pax * pricePax;
    const totalIDR = currency === 'IDR' ? total : Math.round(total * rate);

    const cur = Core.CURRENCIES[currency] || Core.CURRENCIES.IDR;
    document.getElementById('book-total').value = cur.symbol + ' ' + Core.formatNumber(total);
    document.getElementById('book-total-idr').value = Core.formatMoney(totalIDR, 'IDR');

    calcRemaining();
  }

  // Hitung sisa tagihan
  function calcRemaining() {
    const currency = document.getElementById('book-currency').value;
    const pax = Number(document.getElementById('book-pax').value) || 1;
    const pricePax = Number(document.getElementById('book-price-pax').value) || 0;
    const dp = Number(document.getElementById('book-dp').value) || 0;

    const total = pax * pricePax;
    const remaining = total - dp;

    const cur = Core.CURRENCIES[currency] || Core.CURRENCIES.IDR;
    document.getElementById('book-remaining').value = cur.symbol + ' ' + Core.formatNumber(remaining > 0 ? remaining : 0);
  }

  // Hitung tanggal selesai dari durasi paket
  function calcEndDate() {
    const startDate = document.getElementById('book-start-date').value;
    const duration = document.getElementById('book-duration').value;

    if (!startDate || !duration) return;

    // Parse hari dari durasi (contoh: "3 hari 2 malam" → 3)
    const match = duration.match(/(\d+)/);
    if (match) {
      const days = parseInt(match[1]);
      const endDate = Core.calcEndDate(startDate, days);
      document.getElementById('book-end-date').value = endDate;

      // Auto-set pickup date = start date jika kosong
      const pickupDate = document.getElementById('book-pickup-date');
      if (pickupDate && !pickupDate.value) {
        pickupDate.value = startDate;
      }
    }
  }

  // ═════════════════════════════════════
  // SAVE BOOKING
  // ═════════════════════════════════════
  function save() {
    // Validasi wajib
    const guestName = gv('book-guest-name');
    const country = gv('book-country');
    const wa = gv('book-wa');
    const packageId = gv('book-package');
    const startDate = gv('book-start-date');
    const pricePax = Number(gv('book-price-pax'));

    if (!guestName) { UI.toast('❌ Nama tamu wajib diisi'); return; }
    if (!country) { UI.toast('❌ Negara wajib dipilih'); return; }
    if (!wa) { UI.toast('❌ No. WhatsApp wajib diisi'); return; }
    if (!packageId) { UI.toast('❌ Paket tour wajib dipilih'); return; }
    if (!startDate) { UI.toast('❌ Tanggal mulai wajib diisi'); return; }
    if (!pricePax) { UI.toast('❌ Harga per orang wajib diisi'); return; }

    const pax = Number(gv('book-pax')) || 1;
    const currency = gv('book-currency') || 'IDR';
    const rate = Number(gv('book-rate')) || 1;
    const total = pax * pricePax;
    const totalIDR = currency === 'IDR' ? total : Math.round(total * rate);
    const dp = Number(gv('book-dp')) || 0;
    const dpIDR = currency === 'IDR' ? dp : Math.round(dp * rate);
    const remaining = total - dp;

    // Ambil nama paket
    const pkg = DB.getPackageById(packageId);
    const packageName = pkg ? pkg.name : '';

    const data = {
      guestName: guestName,
      country: country,
      wa: wa,
      pax: pax,
      guestNote: gv('book-guest-note'),

      packageId: packageId,
      packageName: packageName,
      duration: gv('book-duration'),
      destinations: gv('book-destinations'),
      tripType: gv('book-trip-type'),
      startDate: startDate,
      endDate: gv('book-end-date'),

      currency: currency,
      rate: rate,
      pricePax: pricePax,
      total: total,
      totalIDR: totalIDR,

      dp: dp,
      dpIDR: dpIDR,
      dpDate: gv('book-dp-date'),
      dpMethod: gv('book-dp-method'),
      remaining: remaining,
      dueDate: gv('book-due-date'),

      pickupLocation: gv('book-pickup-loc'),
      pickupDate: gv('book-pickup-date'),
      pickupTime: gv('book-pickup-time'),
      flight: gv('book-flight'),
      pickupNote: gv('book-pickup-note'),

      needHotel: document.getElementById('book-need-hotel').checked,
      needVehicle: document.getElementById('book-need-vehicle').checked,
      needMeal: document.getElementById('book-need-meal').checked,
      needGuide: document.getElementById('book-need-guide').checked,
      needDoc: document.getElementById('book-need-doc').checked,
      needTicket: document.getElementById('book-need-ticket').checked,

      internalNote: gv('book-internal-note')
    };

    const editId = gv('booking-id');

    if (editId) {
      // UPDATE
      DB.updateBooking(editId, data);
      UI.toast('✅ Booking berhasil diperbarui');
    } else {
      // CREATE BARU
      const newBooking = DB.addBooking(data);

      // Auto-create operational tasks
      createOperationalTasks(newBooking);

      // Auto-create draft invoice
      createDraftInvoice(newBooking);

      // Auto-create draft itinerary
      createDraftItinerary(newBooking);

      // Auto-create kwitansi DP (jika DP > 0)
      if (dp > 0) {
        createDPPayment(newBooking, dpIDR);
      }

      UI.toast('✅ Booking berhasil dibuat');
    }

    UI.closeModal('modal-booking');
    renderList();
    UI.renderHome();
  }

  // ═════════════════════════════════════
  // AUTO-CREATE OPERATIONAL TASKS
  // Buat task otomatis sesuai centang
  // ═════════════════════════════════════
  function createOperationalTasks(booking) {
    // Hotel task
    if (booking.needHotel) {
      // Hitung jumlah malam
      const nights = booking.startDate && booking.endDate
        ? Core.daysBetween(booking.startDate, booking.endDate)
        : 1;

      DB.addHotelTask({
        bookingId: booking.id,
        guestName: booking.guestName,
        country: booking.country,
        packageName: booking.packageName,
        checkIn: booking.startDate,
        checkOut: booking.endDate,
        totalNights: nights,
        nights: [],
        status: 'pending',
        totalCost: 0
      });
    }

    // Vehicle task
    if (booking.needVehicle) {
      DB.addVehicleTask({
        bookingId: booking.id,
        guestName: booking.guestName,
        country: booking.country,
        pax: booking.pax,
        pickupLocation: booking.pickupLocation,
        pickupDate: booking.pickupDate,
        pickupTime: booking.pickupTime,
        flight: booking.flight,
        vehicleType: '',
        driverName: '',
        plate: '',
        rentCost: 0,
        fuelCost: 0,
        tollCost: 0,
        totalCost: 0,
        status: 'pending',
        paymentStatus: 'unpaid'
      });
    }

    // Meal task
    if (booking.needMeal) {
      // Hitung jumlah hari
      const totalDays = booking.startDate && booking.endDate
        ? Core.daysBetween(booking.startDate, booking.endDate) + 1
        : 1;

      const days = [];
      for (let i = 0; i < totalDays; i++) {
        const d = new Date(booking.startDate);
        d.setDate(d.getDate() + i);
        days.push({
          date: d.toISOString().split('T')[0],
          meals: [
            { type: 'breakfast', place: '', cost: 0, note: '' },
            { type: 'lunch', place: '', cost: 0, note: '' },
            { type: 'dinner', place: '', cost: 0, note: '' }
          ]
        });
      }

      DB.addMealTask({
        bookingId: booking.id,
        guestName: booking.guestName,
        country: booking.country,
        pax: booking.pax,
        totalDays: totalDays,
        days: days,
        status: 'pending',
        totalCost: 0
      });
    }
  }

  // ═════════════════════════════════════
  // AUTO-CREATE DRAFT INVOICE
  // ═════════════════════════════════════
  function createDraftInvoice(booking) {
    const invoices = DB.getInvoices();
    const docNumber = Core.generateDocNumber('INV', invoices);
    const lang = Core.getDocLang(booking.country);

    DB.addInvoice({
      bookingId: booking.id,
      docNumber: docNumber,
      guestName: booking.guestName,
      country: booking.country,
      lang: lang,
      currency: booking.currency,
      rate: booking.rate,
      pax: booking.pax,
      packageName: booking.packageName,
      startDate: booking.startDate,
      endDate: booking.endDate,
      pricePax: booking.pricePax,
      total: booking.total,
      totalIDR: booking.totalIDR,
      status: booking.dp >= booking.total ? 'paid' : 'unpaid'
    });
  }

  // ═════════════════════════════════════
  // AUTO-CREATE DRAFT ITINERARY
  // ═════════════════════════════════════
  function createDraftItinerary(booking) {
    const pkg = DB.getPackageById(booking.packageId);
    const lang = Core.getDocLang(booking.country);
    const itinDays = [];

    if (pkg && pkg.itinerary && Array.isArray(pkg.itinerary)) {
      pkg.itinerary.forEach((dayText, index) => {
        const d = new Date(booking.startDate);
        d.setDate(d.getDate() + index);

        itinDays.push({
          date: d.toISOString().split('T')[0],
          dayNumber: index + 1,
          activities: dayText
        });
      });
    }

    DB.addItinerary({
      bookingId: booking.id,
      guestName: booking.guestName,
      country: booking.country,
      lang: lang,
      packageName: booking.packageName,
      pax: booking.pax,
      startDate: booking.startDate,
      endDate: booking.endDate,
      days: itinDays
    });
  }

  // ═════════════════════════════════════
  // AUTO-CREATE DP PAYMENT + KWITANSI
  // ═════════════════════════════════════
  function createDPPayment(booking, dpIDR) {
    // Simpan payment
    const payment = DB.addPayment({
      bookingId: booking.id,
      type: 'dp',
      amount: booking.dp,
      currency: booking.currency,
      rate: booking.rate,
      amountIDR: dpIDR,
      date: booking.dpDate,
      method: booking.dpMethod,
      note: 'DP saat booking'
    });

    // Auto-create kwitansi
    createReceipt(booking, payment);
  }

  // ═════════════════════════════════════
  // CREATE RECEIPT / KWITANSI
  // ═════════════════════════════════════
  function createReceipt(booking, payment) {
    const receipts = DB.getReceipts();
    const docNumber = Core.generateDocNumber('RCP', receipts);
    const lang = Core.getDocLang(booking.country);

    DB.addReceipt({
      bookingId: booking.id,
      paymentId: payment.id,
      docNumber: docNumber,
      guestName: booking.guestName,
      country: booking.country,
      lang: lang,
      packageName: booking.packageName,
      type: payment.type,
      amount: payment.amount,
      currency: payment.currency || booking.currency,
      rate: payment.rate || booking.rate,
      amountIDR: payment.amountIDR,
      date: payment.date,
      method: payment.method
    });
  }

  // ═════════════════════════════════════
  // PAYMENT FORM — TAMBAH PEMBAYARAN
  // ═════════════════════════════════════
  function openPaymentForm(bookingId) {
    const booking = DB.getBookingById(bookingId);
    if (!booking) {
      UI.toast('❌ Booking tidak ditemukan');
      return;
    }

    // Set booking id
    document.getElementById('pay-booking-id').value = bookingId;

    // Set mata uang
    document.getElementById('pay-currency').value = booking.currency || 'IDR';

    // Reset fields
    document.getElementById('pay-amount').value = '';
    document.getElementById('pay-amount-idr').value = '';
    document.getElementById('pay-date').value = todayISO();
    document.getElementById('pay-note').value = '';
    document.getElementById('pay-type').value = 'installment';

    // Populate metode bayar
    const methods = DB.getPaymentMethods();
    UI.populateSelect('pay-method', methods, 'name', 'name', 'Pilih metode');

    // Hitung sisa
    const totalIDR = Number(booking.totalIDR) || 0;
    const paid = DB.getTotalPaid(bookingId);
    const remaining = totalIDR - paid;

    document.getElementById('pay-remaining-after').value = Core.formatMoney(remaining, 'IDR');

    // Event: hitung sisa saat input jumlah
    const amountInput = document.getElementById('pay-amount');
    amountInput.oninput = function() {
      const amount = Number(this.value) || 0;
      const rate = Number(booking.rate) || 1;
      const currency = booking.currency || 'IDR';
      const amountIDR = currency === 'IDR' ? amount : Math.round(amount * rate);

      document.getElementById('pay-amount-idr').value = Core.formatMoney(amountIDR, 'IDR');

      const newRemaining = remaining - amountIDR;
      document.getElementById('pay-remaining-after').value = Core.formatMoney(newRemaining > 0 ? newRemaining : 0, 'IDR');

      // Auto set type
      if (newRemaining <= 0) {
        document.getElementById('pay-type').value = 'final';
      }
    };

    UI.openModal('modal-payment');
  }

  // ═════════════════════════════════════
  // SAVE PAYMENT — SIMPAN PEMBAYARAN
  // ═════════════════════════════════════
  function savePayment() {
    const bookingId = gv('pay-booking-id');
    const amount = Number(gv('pay-amount'));
    const date = gv('pay-date');

    if (!bookingId) { UI.toast('❌ Booking tidak valid'); return; }
    if (!amount || amount <= 0) { UI.toast('❌ Jumlah pembayaran wajib diisi'); return; }
    if (!date) { UI.toast('❌ Tanggal bayar wajib diisi'); return; }

    const booking = DB.getBookingById(bookingId);
    if (!booking) { UI.toast('❌ Booking tidak ditemukan'); return; }

    const currency = booking.currency || 'IDR';
    const rate = Number(booking.rate) || 1;
    const amountIDR = currency === 'IDR' ? amount : Math.round(amount * rate);
    const payType = gv('pay-type');
    const method = gv('pay-method');
    const note = gv('pay-note');

    // Simpan payment
    const payment = DB.addPayment({
      bookingId: bookingId,
      type: payType,
      amount: amount,
      currency: currency,
      rate: rate,
      amountIDR: amountIDR,
      date: date,
      method: method,
      note: note
    });

    // Auto-create kwitansi
    createReceipt(booking, payment);

    // Update status invoice
    updateInvoiceStatus(bookingId);

    UI.closeModal('modal-payment');
    UI.toast('✅ Pembayaran berhasil dicatat');

    // Refresh
    renderList();
    UI.renderHome();
  }

  // ═════════════════════════════════════
  // UPDATE INVOICE STATUS
  // Otomatis update setelah pembayaran
  // ═════════════════════════════════════
  function updateInvoiceStatus(bookingId) {
    const invoice = DB.getInvoiceByBooking(bookingId);
    if (!invoice) return;

    const status = Core.getPaymentStatus(bookingId);
    DB.updateInvoice(invoice.id, { status: status });
  }

  // ═════════════════════════════════════
  // DELETE BOOKING — KONFIRMASI
  // ═════════════════════════════════════
  function confirmDelete(bookingId) {
    const booking = DB.getBookingById(bookingId);
    if (!booking) return;

    const flag = Core.COUNTRIES[booking.country] ? Core.COUNTRIES[booking.country].flag + ' ' : '';

    UI.showConfirm(
      'Hapus booking ini?',
      flag + booking.guestName + ' — ' + (booking.packageName || '') + '\n\n⚠️ Semua data terkait akan ikut terhapus:\nInvoice, Kwitansi, Itinerary, Hotel, Kendaraan, Makan, Pembayaran',
      function() {
        DB.removeBooking(bookingId);
        UI.toast('✅ Booking berhasil dihapus');
        renderList();
        UI.renderHome();
      }
    );
  }

  // ═════════════════════════════════════
  // RESET FORM
  // ═════════════════════════════════════
  function resetForm() {
    const fields = [
      'booking-id', 'book-guest-name', 'book-wa',
      'book-guest-note', 'book-duration', 'book-destinations',
      'book-start-date', 'book-end-date', 'book-price-pax',
      'book-total', 'book-total-idr', 'book-dp-date',
      'book-remaining', 'book-due-date', 'book-pickup-date',
      'book-pickup-time', 'book-flight', 'book-pickup-note',
      'book-internal-note'
    ];

    fields.forEach(id => {
      const el = document.getElementById(id);
      if (el) el.value = '';
    });

    // Reset dropdowns
    const selects = [
      'book-country', 'book-package', 'book-trip-type',
      'book-currency', 'book-dp-method', 'book-pickup-loc',
      'book-repeat'
    ];
    selects.forEach(id => {
      const el = document.getElementById(id);
      if (el) el.selectedIndex = 0;
    });

    // Reset numbers
    document.getElementById('book-pax').value = 1;
    document.getElementById('book-dp').value = 0;
    document.getElementById('book-rate').value = 1;

    // Reset checkboxes
    document.getElementById('book-need-hotel').checked = true;
    document.getElementById('book-need-vehicle').checked = true;
    document.getElementById('book-need-meal').checked = true;
    document.getElementById('book-need-guide').checked = false;
    document.getElementById('book-need-doc').checked = false;
    document.getElementById('book-need-ticket').checked = false;
  }

  // ═════════════════════════════════════
  // HELPER FUNCTIONS
  // ═════════════════════════════════════

  // Get value from input
  function gv(id) {
    const el = document.getElementById(id);
    return el ? el.value.trim() : '';
  }

  // Tanggal hari ini format ISO (YYYY-MM-DD)
  function todayISO() {
    return new Date().toISOString().split('T')[0];
  }

  // ═════════════════════════════════════
  // PUBLIC API
  // ═════════════════════════════════════
  return {
    // Render
    renderList,

    // Search & Filter
    search,
    applyFilter,

    // Form
    openForm,
    fillRepeat,
    fillPackage,

    // Kalkulasi
    updateCurrency,
    calcTotal,
    calcRemaining,
    calcEndDate,

    // Save
    save,

    // Payment
    openPaymentForm,
    savePayment,

    // Delete
    confirmDelete
  };

})();

// Daftarkan ke window
window.Booking = Booking;
