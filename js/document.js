/* ═══════════════════════════════════════
   FILE  : js/document.js
   VERSI : 1.0.0
   FUNGSI: Invoice, kwitansi, itinerary
           preview, export gambar, kirim WA
   ═══════════════════════════════════════ */

const DocModule = (() => {
  'use strict';

  // ═════════════════════════════════════
  // STATE
  // ═════════════════════════════════════
  const STATE = {
    currentSub: 'invoice',
    previewType: '',
    previewId: '',
    previewBookingId: ''
  };

  // ═════════════════════════════════════
  // RENDER ACTIVE
  // ═════════════════════════════════════
  function renderActive() {
    const current = Core.STATE.currentSubTab.doc || 'invoice';
    renderSubTab(current);
  }

  function renderSubTab(sub) {
    STATE.currentSub = sub;
    switch (sub) {
      case 'invoice': renderInvoiceList(); break;
      case 'receipt': renderReceiptList(); break;
      case 'itinerary': renderItineraryList(); break;
      default: renderInvoiceList();
    }
  }

  // ═════════════════════════════════════
  // RENDER — INVOICE LIST
  // ═════════════════════════════════════
  function renderInvoiceList() {
    const invoices = DB.getInvoices();
    const container = document.getElementById('doc-invoice-list');
    if (!container) return;

    if (!invoices.length) {
      container.innerHTML = '<p class="empty-state">Belum ada invoice</p>';
      return;
    }

    let html = '';
    invoices.forEach(inv => {
      const flag = Core.COUNTRIES[inv.country] ? Core.COUNTRIES[inv.country].flag : '';
      const statusLabel = inv.status === 'paid' ? '✅ LUNAS' : '⏳ Belum Lunas';
      const statusClass = inv.status === 'paid' ? 'status-paid' : 'status-unpaid';

      html += '<div class="card" id="doc-card-' + inv.id + '">';
      html += '<div class="card-header" onclick="UI.toggleAccordion(this.parentElement)">';
      html += '  <span class="card-flag">🧾</span>';
      html += '  <div class="card-header-info">';
      html += '    <h4>' + flag + ' ' + esc(inv.guestName) + '</h4>';
      html += '    <p>' + esc(inv.docNumber) + ' • ' + esc(inv.packageName || '-') + '</p>';
      html += '  </div>';
      html += '  <span class="card-status ' + statusClass + '">' + statusLabel + '</span>';
      html += '  <span class="card-expand-icon">▼</span>';
      html += '</div>';

      html += '<div class="card-body">';
      html += '  <div class="card-detail"><span class="card-detail-icon">📅</span><span class="card-detail-label">Tanggal</span><span class="card-detail-value">' + Core.formatDate(inv.startDate) + '</span></div>';
      html += '  <div class="card-detail"><span class="card-detail-icon">👥</span><span class="card-detail-label">Peserta</span><span class="card-detail-value">' + (inv.pax || 0) + ' orang</span></div>';
      html += '  <div class="card-detail"><span class="card-detail-icon">💰</span><span class="card-detail-label">Total</span><span class="card-detail-value">' + Core.formatMoney(inv.total, inv.currency) + '</span></div>';

      html += '  <div class="card-actions">';
      html += '    <button class="btn-small btn-primary" onclick="DocModule.previewInvoice(\'' + inv.bookingId + '\')">👁️ Preview</button>';
      html += '    <button class="btn-small btn-secondary" onclick="DocModule.exportInvoice(\'' + inv.bookingId + '\')">📸 Foto</button>';
      html += '    <button class="btn-small btn-secondary" onclick="DocModule.sendInvoiceWA(\'' + inv.bookingId + '\')">💬 WA</button>';
      html += '  </div>';
      html += '</div>';
      html += '</div>';
    });

    container.innerHTML = html;
  }

  // ═════════════════════════════════════
  // RENDER — RECEIPT LIST
  // ═════════════════════════════════════
  function renderReceiptList() {
    const receipts = DB.getReceipts();
    const container = document.getElementById('doc-receipt-list');
    if (!container) return;

    if (!receipts.length) {
      container.innerHTML = '<p class="empty-state">Belum ada kwitansi</p>';
      return;
    }

    let html = '';
    receipts.forEach(r => {
      const flag = Core.COUNTRIES[r.country] ? Core.COUNTRIES[r.country].flag : '';
      const typeLabel = { dp: 'DP', installment: 'Cicilan', final: 'Pelunasan' };

      html += '<div class="card">';
      html += '<div class="card-header" onclick="UI.toggleAccordion(this.parentElement)">';
      html += '  <span class="card-flag">🧾</span>';
      html += '  <div class="card-header-info">';
      html += '    <h4>' + flag + ' ' + esc(r.guestName) + '</h4>';
      html += '    <p>' + esc(r.docNumber) + ' • ' + (typeLabel[r.type] || r.type) + '</p>';
      html += '  </div>';
      html += '  <span class="card-status status-paid">' + Core.formatMoney(r.amountIDR, 'IDR') + '</span>';
      html += '  <span class="card-expand-icon">▼</span>';
      html += '</div>';

      html += '<div class="card-body">';
      html += '  <div class="card-detail"><span class="card-detail-icon">📅</span><span class="card-detail-label">Tanggal</span><span class="card-detail-value">' + Core.formatDate(r.date) + '</span></div>';
      html += '  <div class="card-detail"><span class="card-detail-icon">💳</span><span class="card-detail-label">Via</span><span class="card-detail-value">' + esc(r.method || '-') + '</span></div>';
      html += '  <div class="card-detail"><span class="card-detail-icon">✈️</span><span class="card-detail-label">Paket</span><span class="card-detail-value">' + esc(r.packageName || '-') + '</span></div>';

      html += '  <div class="card-actions">';
      html += '    <button class="btn-small btn-primary" onclick="DocModule.previewReceipt(\'' + r.id + '\')">👁️ Preview</button>';
      html += '    <button class="btn-small btn-secondary" onclick="DocModule.exportReceipt(\'' + r.id + '\')">📸 Foto</button>';
      html += '  </div>';
      html += '</div>';
      html += '</div>';
    });

    container.innerHTML = html;
  }

  // ═════════════════════════════════════
  // RENDER — ITINERARY LIST
  // ═════════════════════════════════════
  function renderItineraryList() {
    const itins = DB.getItineraries();
    const container = document.getElementById('doc-itinerary-list');
    if (!container) return;

    if (!itins.length) {
      container.innerHTML = '<p class="empty-state">Belum ada itinerary</p>';
      return;
    }

    let html = '';
    itins.forEach(it => {
      const flag = Core.COUNTRIES[it.country] ? Core.COUNTRIES[it.country].flag : '';
      const dayCount = it.days ? it.days.length : 0;

      html += '<div class="card">';
      html += '<div class="card-header" onclick="UI.toggleAccordion(this.parentElement)">';
      html += '  <span class="card-flag">📅</span>';
      html += '  <div class="card-header-info">';
      html += '    <h4>' + flag + ' ' + esc(it.guestName) + '</h4>';
      html += '    <p>' + esc(it.packageName || '-') + ' • ' + dayCount + ' hari</p>';
      html += '  </div>';
      html += '  <span class="card-expand-icon">▼</span>';
      html += '</div>';

      html += '<div class="card-body">';
      html += '  <div class="card-detail"><span class="card-detail-icon">📅</span><span class="card-detail-label">Tanggal</span><span class="card-detail-value">' + Core.formatDateShort(it.startDate) + ' - ' + Core.formatDateShort(it.endDate) + '</span></div>';
      html += '  <div class="card-detail"><span class="card-detail-icon">👥</span><span class="card-detail-label">Peserta</span><span class="card-detail-value">' + (it.pax || 0) + ' orang</span></div>';

      html += '  <div class="card-actions">';
      html += '    <button class="btn-small btn-primary" onclick="DocModule.previewItinerary(\'' + it.bookingId + '\')">👁️ Preview</button>';
      html += '    <button class="btn-small btn-secondary" onclick="DocModule.exportItinerary(\'' + it.bookingId + '\')">📸 Foto</button>';
      html += '    <button class="btn-small btn-secondary" onclick="DocModule.sendItineraryWA(\'' + it.bookingId + '\')">💬 WA</button>';
      html += '  </div>';
      html += '</div>';
      html += '</div>';
    });

    container.innerHTML = html;
  }

  // ═════════════════════════════════════
  // SEARCH
  // ═════════════════════════════════════
  function searchInvoice(q) { renderInvoiceList(); }
  function searchReceipt(q) { renderReceiptList(); }
  function searchItinerary(q) { renderItineraryList(); }

  // ═════════════════════════════════════
  // PREVIEW INVOICE
  // ═════════════════════════════════════
  function previewInvoice(bookingId) {
    const booking = DB.getBookingById(bookingId);
    const invoice = DB.getInvoiceByBooking(bookingId);
    if (!booking || !invoice) {
      UI.toast('❌ Data invoice tidak ditemukan');
      return;
    }

    STATE.previewType = 'invoice';
    STATE.previewBookingId = bookingId;
    STATE.previewId = invoice.id;

    const settings = DB.getSettings();
    const lang = invoice.lang || Core.getDocLang(booking.country);
    const isID = lang === 'id';
    const payments = DB.getPaymentsByBooking(bookingId);
    const totalPaid = DB.getTotalPaid(bookingId);
    const remaining = (Number(booking.totalIDR) || 0) - totalPaid;
    const isPaid = remaining <= 0;
    const cur = booking.currency || 'IDR';

    let html = '<div class="doc-export invoice-export" id="doc-export-area">';

    // Header
    html += '<div class="doc-header">';
    html += '  <h1>' + esc(settings.appName || 'Fajar Bromo Travel') + '</h1>';
    html += '  <p class="doc-subtitle">' + esc(settings.address || '') + '</p>';
    html += '  <p class="doc-number">' + esc(invoice.docNumber) + '</p>';
    html += '  <p class="doc-date">' + (isID ? 'Tanggal: ' : 'Date: ') + Core.formatDate(invoice.createdAt, lang) + '</p>';
    html += '</div>';

    // Guest info
    html += '<div class="doc-section">';
    html += '  <p class="doc-section-title">' + (isID ? 'INFORMASI TAMU' : 'GUEST INFORMATION') + '</p>';
    html += '  <div class="doc-row"><span class="doc-row-label">' + (isID ? 'Nama' : 'Name') + '</span><span class="doc-row-value">' + esc(booking.guestName) + '</span></div>';
    html += '  <div class="doc-row"><span class="doc-row-label">' + (isID ? 'Paket' : 'Package') + '</span><span class="doc-row-value">' + esc(booking.packageName) + '</span></div>';
    html += '  <div class="doc-row"><span class="doc-row-label">' + (isID ? 'Tanggal' : 'Date') + '</span><span class="doc-row-value">' + Core.formatDate(booking.startDate, lang) + ' - ' + Core.formatDate(booking.endDate, lang) + '</span></div>';
    html += '  <div class="doc-row"><span class="doc-row-label">' + (isID ? 'Peserta' : 'Pax') + '</span><span class="doc-row-value">' + (booking.pax || 0) + (isID ? ' orang' : ' persons') + '</span></div>';
    html += '</div>';

    // Price detail
    html += '<div class="doc-section">';
    html += '  <p class="doc-section-title">' + (isID ? 'RINCIAN HARGA' : 'PRICE DETAILS') + '</p>';
    html += '  <div class="doc-row"><span class="doc-row-label">' + (isID ? 'Harga / orang' : 'Price / pax') + '</span><span class="doc-row-value">' + Core.formatMoney(booking.pricePax, cur) + '</span></div>';
    html += '  <div class="doc-row"><span class="doc-row-label">' + booking.pax + ' × ' + Core.formatMoney(booking.pricePax, cur) + '</span><span class="doc-row-value"></span></div>';
    html += '</div>';
    html += '<div class="doc-total"><span>' + (isID ? 'TOTAL' : 'TOTAL') + '</span><span>' + Core.formatMoney(booking.total, cur) + '</span></div>';

    // Payment history
    if (payments.length > 0) {
      html += '<div class="doc-section">';
      html += '  <p class="doc-section-title">' + (isID ? 'RIWAYAT PEMBAYARAN' : 'PAYMENT HISTORY') + '</p>';
      const typeLabel = isID ? { dp: 'DP', installment: 'Cicilan', final: 'Pelunasan' } : { dp: 'Down Payment', installment: 'Installment', final: 'Final Payment' };
      payments.forEach(p => {
        html += '  <div class="doc-payment-row"><span>' + (typeLabel[p.type] || p.type) + ' — ' + Core.formatDate(p.date, lang) + '</span><span class="paid">' + Core.formatMoney(p.amount, cur) + '</span></div>';
      });
      html += '</div>';
    }

    // Balance
    html += '<div class="doc-balance ' + (isPaid ? 'paid' : 'unpaid') + '">';
    html += '  <span>' + (isID ? 'SISA' : 'BALANCE') + '</span>';
    html += '  <span>' + (isPaid ? (isID ? 'LUNAS ✅' : 'PAID ✅') : Core.formatMoney(remaining, 'IDR')) + '</span>';
    html += '</div>';

    // Bank info
    if (!isPaid) {
      const payMethods = DB.getPaymentMethods();
      if (payMethods.length > 0) {
        html += '<div class="doc-bank">';
        html += '  <p class="doc-bank-title">' + (isID ? 'TRANSFER KE:' : 'BANK TRANSFER:') + '</p>';
        payMethods.forEach(pm => {
          html += '  <p>' + esc(pm.name) + ' — ' + esc(pm.accountNumber || '') + ' a/n ' + esc(pm.accountName || '') + '</p>';
        });
        html += '</div>';
      }
    }

    // Footer
    html += '<div class="doc-footer">';
    html += '  <p>' + esc(settings.contact || '') + '</p>';
    html += '  <p class="doc-brand">' + esc(settings.appName || 'Fajar Bromo Travel') + '</p>';
    html += '</div>';

    html += '</div>';

    // Set preview
    const titleEl = document.getElementById('doc-preview-title');
    if (titleEl) titleEl.textContent = '🧾 Invoice ' + invoice.docNumber;

    const contentEl = document.getElementById('doc-preview-content');
    if (contentEl) contentEl.innerHTML = html;

    UI.openModal('modal-doc-preview');
  }

  // ═════════════════════════════════════
  // PREVIEW RECEIPT / KWITANSI
  // ═════════════════════════════════════
  function previewReceipt(receiptId) {
    const receipt = DB.getById(DB.KEYS.RECEIPTS, receiptId);
    if (!receipt) {
      UI.toast('❌ Kwitansi tidak ditemukan');
      return;
    }

    STATE.previewType = 'receipt';
    STATE.previewId = receiptId;
    STATE.previewBookingId = receipt.bookingId;

    const settings = DB.getSettings();
    const lang = receipt.lang || 'id';
    const isID = lang === 'id';
    const cur = receipt.currency || 'IDR';
    const typeLabels = isID
      ? { dp: 'Uang Muka (DP)', installment: 'Cicilan', final: 'Pelunasan' }
      : { dp: 'Down Payment', installment: 'Installment', final: 'Final Payment' };

    let html = '<div class="doc-export receipt-export" id="doc-export-area">';

    // Header
    html += '<div class="doc-header">';
    html += '  <h1>' + esc(settings.appName || 'Fajar Bromo Travel') + '</h1>';
    html += '  <p class="doc-subtitle">' + (isID ? 'KWITANSI PEMBAYARAN' : 'PAYMENT RECEIPT') + '</p>';
    html += '  <p class="doc-subtitle">' + esc(receipt.docNumber) + '</p>';
    html += '  <p class="doc-date">' + Core.formatDate(receipt.date, lang) + '</p>';
    html += '</div>';

    // Detail
    html += '<div class="doc-body">';
    html += '  <div class="doc-row"><span>' + (isID ? 'Diterima dari' : 'Received from') + '</span><span><strong>' + esc(receipt.guestName) + '</strong></span></div>';
    html += '  <div class="doc-row"><span>' + (isID ? 'Paket' : 'Package') + '</span><span>' + esc(receipt.packageName || '-') + '</span></div>';
    html += '  <div class="doc-row"><span>' + (isID ? 'Jenis' : 'Type') + '</span><span>' + (typeLabels[receipt.type] || receipt.type) + '</span></div>';
    html += '  <div class="doc-row"><span>' + (isID ? 'Metode' : 'Method') + '</span><span>' + esc(receipt.method || '-') + '</span></div>';
    html += '</div>';

    // Amount
    html += '<div class="doc-amount">';
    html += '  <p class="label">' + (isID ? 'JUMLAH DITERIMA' : 'AMOUNT RECEIVED') + '</p>';
    html += '  <p class="value">' + Core.formatMoney(receipt.amount, cur) + '</p>';
    if (cur !== 'IDR' && receipt.amountIDR) {
      html += '  <p class="converted">≈ ' + Core.formatMoney(receipt.amountIDR, 'IDR') + '</p>';
    }
    html += '</div>';

    // Signature
    html += '<div class="doc-sign">';
    html += '  <p class="sign-label">' + (isID ? 'Hormat kami,' : 'Regards,') + '</p>';
    html += '  <p class="sign-name">' + esc(settings.appName || 'Fajar Bromo Travel') + '</p>';
    html += '</div>';

    // Footer
    html += '<div class="doc-footer">';
    html += '  <p>' + esc(settings.contact || '') + '</p>';
    html += '  <p>' + esc(settings.appName || 'Fajar Bromo Travel') + '</p>';
    html += '</div>';

    html += '</div>';

    // Set preview
    const titleEl = document.getElementById('doc-preview-title');
    if (titleEl) titleEl.textContent = '🧾 Kwitansi ' + receipt.docNumber;

    const contentEl = document.getElementById('doc-preview-content');
    if (contentEl) contentEl.innerHTML = html;

    UI.openModal('modal-doc-preview');
  }

  // ═════════════════════════════════════
  // PREVIEW ITINERARY
  // ═════════════════════════════════════
  function previewItinerary(bookingId) {
    const booking = DB.getBookingById(bookingId);
    const itin = DB.getItineraryByBooking(bookingId);
    if (!booking || !itin) {
      UI.toast('❌ Itinerary tidak ditemukan');
      return;
    }

    STATE.previewType = 'itinerary';
    STATE.previewBookingId = bookingId;
    STATE.previewId = itin.id;

    const settings = DB.getSettings();
    const lang = itin.lang || Core.getDocLang(booking.country);
    const isID = lang === 'id';
    const days = itin.days || [];

    // Activity icons
    const activityIcons = {
      'pick': '📍', 'jemput': '📍', 'airport': '✈️',
      'hotel': '🏨', 'check': '🏨',
      'sunrise': '🌅', 'sunset': '🌅',
      'makan': '🍱', 'lunch': '🍱', 'dinner': '🍱', 'breakfast': '🍱', 'sarapan': '🍱',
      'perjalanan': '🚗', 'depart': '🚗', 'drive': '🚗',
      'wisata': '📸', 'visit': '📸', 'tour': '📸',
      'drop': '📍', 'pulang': '🏠',
      'free': '🆓', 'bebas': '🆓'
    };

    function getActivityIcon(text) {
      const lower = (text || '').toLowerCase();
      for (const key in activityIcons) {
        if (lower.includes(key)) return activityIcons[key];
      }
      return '📌';
    }

    let html = '<div class="doc-export itinerary-export" id="doc-export-area">';

    // Header
    html += '<div class="doc-header">';
    html += '  <h1>' + esc(settings.appName || 'Fajar Bromo Travel') + '</h1>';
    html += '  <p class="doc-subtitle">ITINERARY</p>';
    html += '</div>';

    // Guest info
    html += '<div class="doc-guest">';
    html += '  <p><strong>' + (isID ? 'Tamu' : 'Guest') + ':</strong> ' + esc(booking.guestName) + ' (' + (booking.pax || 0) + (isID ? ' orang' : ' pax') + ')</p>';
    html += '  <p><strong>' + (isID ? 'Paket' : 'Package') + ':</strong> ' + esc(booking.packageName || '-') + '</p>';
    html += '  <p><strong>' + (isID ? 'Tanggal' : 'Date') + ':</strong> ' + Core.formatDate(booking.startDate, lang) + ' — ' + Core.formatDate(booking.endDate, lang) + '</p>';
    html += '</div>';

    // Days
    days.forEach(day => {
      html += '<div class="itin-day-export">';
      html += '  <div class="itin-day-title">' + (isID ? 'HARI ' : 'DAY ') + day.dayNumber + ' — ' + Core.formatDate(day.date, lang) + '</div>';
      html += '  <div class="itin-day-body">';

      // Parse activities
      const activities = (day.activities || '').split('\n').filter(a => a.trim());
      if (activities.length > 0) {
        activities.forEach(act => {
          const parts = act.trim().match(/^(\d{1,2}[:.]\d{2})\s+(.+)$/);
          if (parts) {
            const time = parts[1];
            const activity = parts[2];
            const icon = getActivityIcon(activity);
            html += '    <div class="itin-row">';
            html += '      <span class="itin-row-icon">' + icon + '</span>';
            html += '      <span class="itin-row-time">' + esc(time) + '</span>';
            html += '      <span class="itin-row-activity">' + esc(activity) + '</span>';
            html += '    </div>';
          } else {
            const icon = getActivityIcon(act);
            html += '    <div class="itin-row">';
            html += '      <span class="itin-row-icon">' + icon + '</span>';
            html += '      <span class="itin-row-time"></span>';
            html += '      <span class="itin-row-activity">' + esc(act.trim()) + '</span>';
            html += '    </div>';
          }
        });
      } else {
        html += '    <div class="itin-row">';
        html += '      <span class="itin-row-icon">📌</span>';
        html += '      <span class="itin-row-time"></span>';
        html += '      <span class="itin-row-activity">' + (isID ? 'Belum diisi' : 'Not yet filled') + '</span>';
        html += '    </div>';
      }

      html += '  </div>';
      html += '</div>';
    });

    // Pickup info
    if (booking.pickupLocation) {
      html += '<div class="doc-notes">';
      html += '  <strong>' + (isID ? '📍 Info Penjemputan:' : '📍 Pickup Info:') + '</strong><br>';
      html += '  ' + esc(booking.pickupLocation);
      if (booking.pickupTime) html += ' • ' + esc(booking.pickupTime);
      if (booking.flight) html += '<br>✈️ ' + esc(booking.flight);
      html += '</div>';
    }

    // Footer
    html += '<div class="doc-footer">';
    html += '  <p>' + esc(settings.contact || '') + '</p>';
    html += '  <p class="doc-brand">' + esc(settings.appName || 'Fajar Bromo Travel') + '</p>';
    html += '</div>';

    html += '</div>';

    // Set preview
    const titleEl = document.getElementById('doc-preview-title');
    if (titleEl) titleEl.textContent = '📅 Itinerary — ' + booking.guestName;

    const contentEl = document.getElementById('doc-preview-content');
    if (contentEl) contentEl.innerHTML = html;

    UI.openModal('modal-doc-preview');
  }

  // ═════════════════════════════════════
  // EXPORT — GAMBAR (html2canvas)
  // ═════════════════════════════════════
  function exportImage() {
    const el = document.getElementById('doc-export-area');
    if (!el) {
      UI.toast('❌ Tidak ada dokumen untuk di-export');
      return;
    }

    // Cek html2canvas
    if (typeof html2canvas === 'undefined') {
      UI.toast('⏳ Memuat library export...');
      loadHtml2Canvas(function() {
        doExport(el);
      });
      return;
    }

    doExport(el);
  }

  function doExport(el) {
    UI.toast('⏳ Membuat gambar...');

    html2canvas(el, {
      scale: 2,
      useCORS: true,
      backgroundColor: '#FFFFFF',
      logging: false
    }).then(canvas => {
      // Generate filename
      const type = STATE.previewType;
      const booking = DB.getBookingById(STATE.previewBookingId);
      const name = booking ? booking.guestName.replace(/\s+/g, '_') : 'doc';
      const date = new Date().toISOString().split('T')[0].replace(/-/g, '');
      const prefix = type === 'invoice' ? 'Invoice' : (type === 'receipt' ? 'Kwitansi' : 'Itinerary');
      const filename = prefix + '_' + name + '_' + date + '.png';

      // Download
      const link = document.createElement('a');
      link.download = filename;
      link.href = canvas.toDataURL('image/png');
      link.click();

      UI.toast('✅ Gambar berhasil disimpan: ' + filename);
    }).catch(err => {
      UI.toast('❌ Gagal membuat gambar');
    });
  }

  // Load html2canvas secara dinamis
  function loadHtml2Canvas(callback) {
    // Cek apakah sudah ada file lokal
    const script = document.createElement('script');
    script.src = 'js/html2canvas.min.js';
    script.onload = function() {
      if (typeof callback === 'function') callback();
    };
    script.onerror = function() {
      // Fallback ke CDN
      const cdn = document.createElement('script');
      cdn.src = 'https://cdnjs.cloudflare.com/ajax/libs/html2canvas/1.4.1/html2canvas.min.js';
      cdn.onload = function() {
        if (typeof callback === 'function') callback();
      };
      cdn.onerror = function() {
        UI.toast('❌ Gagal memuat library export. Cek koneksi internet.');
      };
      document.head.appendChild(cdn);
    };
    document.head.appendChild(script);
  }

  // Export shortcuts
  function exportInvoice(bookingId) {
    previewInvoice(bookingId);
    setTimeout(function() { exportImage(); }, 500);
  }

  function exportReceipt(receiptId) {
    previewReceipt(receiptId);
    setTimeout(function() { exportImage(); }, 500);
  }

  function exportItinerary(bookingId) {
    previewItinerary(bookingId);
    setTimeout(function() { exportImage(); }, 500);
  }

  // ═════════════════════════════════════
  // KIRIM VIA WHATSAPP
  // ═════════════════════════════════════
  function sendWA() {
    const booking = DB.getBookingById(STATE.previewBookingId);
    if (!booking || !booking.wa) {
      UI.toast('❌ Nomor WhatsApp tidak tersedia');
      return;
    }

    const type = STATE.previewType;
    const lang = Core.getDocLang(booking.country);
    const isID = lang === 'id';
    let message = '';

    if (type === 'invoice') {
      const invoice = DB.getInvoiceByBooking(booking.id);
      if (invoice) {
        if (isID) {
          message = 'Halo ' + booking.guestName + ', berikut invoice Anda:\n\n';
          message += '📋 ' + invoice.docNumber + '\n';
          message += '✈️ ' + (booking.packageName || '') + '\n';
          message += '📅 ' + Core.formatDate(booking.startDate) + '\n';
          message += '💰 Total: ' + Core.formatMoney(booking.total, booking.currency) + '\n\n';
          message += 'Terima kasih 🙏';
        } else {
          message = 'Hello ' + booking.guestName + ', here is your invoice:\n\n';
          message += '📋 ' + invoice.docNumber + '\n';
          message += '✈️ ' + (booking.packageName || '') + '\n';
          message += '📅 ' + Core.formatDate(booking.startDate, 'en') + '\n';
          message += '💰 Total: ' + Core.formatMoney(booking.total, booking.currency) + '\n\n';
          message += 'Thank you 🙏';
        }
      }
    } else if (type === 'itinerary') {
      if (isID) {
        message = 'Halo ' + booking.guestName + ', berikut itinerary perjalanan Anda:\n\n';
        message += '✈️ ' + (booking.packageName || '') + '\n';
        message += '📅 ' + Core.formatDate(booking.startDate) + ' - ' + Core.formatDate(booking.endDate) + '\n';
        message += '👥 ' + (booking.pax || 0) + ' orang\n\n';
        message += 'Terima kasih 🙏';
      } else {
        message = 'Hello ' + booking.guestName + ', here is your travel itinerary:\n\n';
        message += '✈️ ' + (booking.packageName || '') + '\n';
        message += '📅 ' + Core.formatDate(booking.startDate, 'en') + ' - ' + Core.formatDate(booking.endDate, 'en') + '\n';
        message += '👥 ' + (booking.pax || 0) + ' persons\n\n';
        message += 'Thank you 🙏';
      }
    }

    const url = Core.waLink(booking.wa, message);
    window.open(url, '_blank');
  }

  function sendInvoiceWA(bookingId) {
    previewInvoice(bookingId);
    setTimeout(function() { sendWA(); }, 300);
  }

  function sendItineraryWA(bookingId) {
    previewItinerary(bookingId);
    setTimeout(function() { sendWA(); }, 300);
  }

  // ═════════════════════════════════════
  // EDIT DOKUMEN
  // Placeholder — buka form edit
  // ═════════════════════════════════════
  function editDoc() {
    const type = STATE.previewType;
    const bookingId = STATE.previewBookingId;

    UI.closeModal('modal-doc-preview');

    if (type === 'invoice') {
      // Buka form booking untuk edit
      Booking.openForm(bookingId);
      UI.toast('📝 Edit booking → invoice otomatis terupdate');
    } else if (type === 'itinerary') {
      editItinerary(bookingId);
    }
  }

  // ═════════════════════════════════════
  // EDIT ITINERARY
  // Form edit jadwal per hari
  // ═════════════════════════════════════
  function editItinerary(bookingId) {
    const itin = DB.getItineraryByBooking(bookingId);
    if (!itin) {
      UI.toast('❌ Itinerary tidak ditemukan');
      return;
    }

    STATE.previewType = 'itinerary-edit';
    STATE.previewBookingId = bookingId;
    STATE.previewId = itin.id;

    const days = itin.days || [];

    let html = '';
    days.forEach((day, i) => {
      html += '<div class="form-section">';
      html += '  <h4>Hari ' + day.dayNumber + ' — ' + Core.formatDate(day.date) + '</h4>';
      html += '  <div class="form-group">';
      html += '    <label>Jadwal (1 aktivitas per baris)</label>';
      html += '    <textarea id="itin-edit-' + i + '" rows="6" placeholder="08:00 Penjemputan\n10:00 Perjalanan">' + esc(day.activities || '') + '</textarea>';
      html += '    <p class="hint">Format: HH:MM Aktivitas</p>';
      html += '  </div>';
      html += '</div>';
    });

    const titleEl = document.getElementById('ops-form-title');
    if (titleEl) titleEl.textContent = '📅 Edit Itinerary — ' + (itin.guestName || '');

    const bodyEl = document.getElementById('ops-form-body');
    if (bodyEl) bodyEl.innerHTML = html;

    // Override save button
    const saveBtn = document.querySelector('#modal-ops .modal-footer .btn-primary');
    if (saveBtn) {
      saveBtn.onclick = function() { saveItineraryEdit(); };
    }

    UI.openModal('modal-ops');
  }

  function saveItineraryEdit() {
    const itin = DB.getById(DB.KEYS.ITINERARIES, STATE.previewId);
    if (!itin) { UI.toast('❌ Data tidak ditemukan'); return; }

    const days = itin.days || [];
    const updatedDays = days.map((day, i) => {
      const el = document.getElementById('itin-edit-' + i);
      return {
        date: day.date,
        dayNumber: day.dayNumber,
        activities: el ? el.value : day.activities
      };
    });

    DB.updateItinerary(itin.id, { days: updatedDays });

    UI.closeModal('modal-ops');
    UI.toast('✅ Itinerary berhasil diperbarui');
    renderItineraryList();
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
    renderActive,
    renderSubTab,

    // Search
    searchInvoice,
    searchReceipt,
    searchItinerary,

    // Preview
    previewInvoice,
    previewReceipt,
    previewItinerary,

    // Export
    exportImage,
    exportInvoice,
    exportReceipt,
    exportItinerary,

    // WhatsApp
    sendWA,
    sendInvoiceWA,
    sendItineraryWA,

    // Edit
    editDoc,
    editItinerary
  };

})();

// Daftarkan ke window
window.DocModule = DocModule;
