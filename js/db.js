/* ═══════════════════════════════════════
   FILE  : js/db.js
   VERSI : 1.0.0
   FUNGSI: Semua operasi localStorage (CRUD)
            + cascade delete
   ═══════════════════════════════════════ */

const DB = (() => {
  'use strict';

  // ─────────────────────────────────────
  // STORAGE KEYS
  // ─────────────────────────────────────
  const KEYS = {
    SETTINGS:        'cued_travel_settings',
    PACKAGES:        'cued_travel_packages',
    HOTELS:          'cued_travel_hotels',
    VEHICLES:        'cued_travel_vehicles',
    DRIVERS:         'cued_travel_drivers',
    RESTAURANTS:     'cued_travel_restaurants',
    LOCATIONS:       'cued_travel_locations',
    RATES:           'cued_travel_rates',
    PAYMENT_METHODS: 'cued_travel_payment_methods',
    BOOKINGS:        'cued_travel_bookings',
    HOTEL_TASKS:     'cued_travel_hotel_tasks',
    VEHICLE_TASKS:   'cued_travel_vehicle_tasks',
    MEAL_TASKS:      'cued_travel_meal_tasks',
    PAYMENTS:        'cued_travel_payments',
    INVOICES:        'cued_travel_invoices',
    RECEIPTS:        'cued_travel_receipts',
    ITINERARIES:     'cued_travel_itineraries',
    LICENSE:         'cued_travel_license',
    USED_CODES:      'cued_travel_used_codes',
    USAGE_LOG:       'cued_travel_usage_log',
    LAST_OPEN:       'cued_travel_last_open',
    LAST_SERVER:     'cued_travel_last_server_time',
    LAST_SYNC:       'cued_travel_last_sync',
    LAST_BACKUP:     'cued_travel_last_backup',
    GENERATED_CODES: 'cued_travel_generated_codes'
  };

  // ─────────────────────────────────────
  // CORE — BACA & TULIS
  // Fungsi dasar untuk akses localStorage
  // ─────────────────────────────────────

  // Ambil data dari localStorage, return array atau default
  function getAll(key) {
    try {
      const data = localStorage.getItem(key);
      return data ? JSON.parse(data) : [];
    } catch (e) {
      console.error('DB.getAll error:', key, e);
      return [];
    }
  }

  // Simpan data ke localStorage
  function saveAll(key, data) {
    try {
      localStorage.setItem(key, JSON.stringify(data));
      return true;
    } catch (e) {
      console.error('DB.saveAll error:', key, e);
      return false;
    }
  }

  // Ambil satu item berdasarkan key (bukan array)
  function getItem(key) {
    try {
      const data = localStorage.getItem(key);
      return data ? JSON.parse(data) : null;
    } catch (e) {
      console.error('DB.getItem error:', key, e);
      return null;
    }
  }

  // Simpan satu item (bukan array)
  function setItem(key, value) {
    try {
      localStorage.setItem(key, JSON.stringify(value));
      return true;
    } catch (e) {
      console.error('DB.setItem error:', key, e);
      return false;
    }
  }

  // ─────────────────────────────────────
  // CORE — GENERATE ID UNIK
  // Format: prefix + timestamp + random
  // ─────────────────────────────────────
  function generateId(prefix) {
    const ts = Date.now().toString(36);
    const rnd = Math.random().toString(36).substring(2, 6);
    return (prefix || 'id') + '_' + ts + rnd;
  }

  // ─────────────────────────────────────
  // CORE — CRUD GENERIK
  // Bisa dipakai untuk semua jenis data
  // ─────────────────────────────────────

  // Tambah item baru ke array
  function add(key, item) {
    const list = getAll(key);
    if (!item.id) {
      item.id = generateId(key.split('_').pop());
    }
    item.createdAt = new Date().toISOString();
    item.updatedAt = new Date().toISOString();
    list.push(item);
    saveAll(key, list);
    markDataChanged();
    return item;
  }

  // Update item berdasarkan id
  function update(key, id, updates) {
    const list = getAll(key);
    const index = list.findIndex(item => item.id === id);
    if (index === -1) {
      console.warn('DB.update: item not found', key, id);
      return null;
    }
    list[index] = { ...list[index], ...updates, updatedAt: new Date().toISOString() };
    saveAll(key, list);
    markDataChanged();
    return list[index];
  }

  // Ambil satu item berdasarkan id
  function getById(key, id) {
    const list = getAll(key);
    return list.find(item => item.id === id) || null;
  }

  // Hapus satu item berdasarkan id
  function remove(key, id) {
    const list = getAll(key);
    const filtered = list.filter(item => item.id !== id);
    if (filtered.length === list.length) {
      console.warn('DB.remove: item not found', key, id);
      return false;
    }
    saveAll(key, filtered);
    markDataChanged();
    return true;
  }

  // Ambil items berdasarkan filter
  function filter(key, filterFn) {
    const list = getAll(key);
    return list.filter(filterFn);
  }

  // Hitung jumlah item
  function count(key) {
    return getAll(key).length;
  }

  // ─────────────────────────────────────
  // BACKUP FLAG
  // Tandai data berubah untuk reminder backup
  // ─────────────────────────────────────
  function markDataChanged() {
    setItem('cued_travel_data_changed', true);
  }

  function isDataChanged() {
    return getItem('cued_travel_data_changed') === true;
  }

  function clearDataChanged() {
    setItem('cued_travel_data_changed', false);
  }

  // ─────────────────────────────────────
  // SETTINGS
  // ─────────────────────────────────────
  function getSettings() {
    const defaults = {
      appName: 'Fajar Bromo Travel',
      contact: '',
      address: '',
      theme: 'light'
    };
    const saved = getItem(KEYS.SETTINGS);
    return saved ? { ...defaults, ...saved } : defaults;
  }

  function saveSettings(settings) {
    return setItem(KEYS.SETTINGS, settings);
  }

  // ─────────────────────────────────────
  // MASTER DATA — SHORTCUT FUNCTIONS
  // Memudahkan akses master data
  // ─────────────────────────────────────

  // PAKET TOUR
  function getPackages() { return getAll(KEYS.PACKAGES); }
  function getPackageById(id) { return getById(KEYS.PACKAGES, id); }
  function addPackage(data) { return add(KEYS.PACKAGES, data); }
  function updatePackage(id, data) { return update(KEYS.PACKAGES, id, data); }
  function removePackage(id) { return remove(KEYS.PACKAGES, id); }

  // HOTEL
  function getHotels() { return getAll(KEYS.HOTELS); }
  function getHotelById(id) { return getById(KEYS.HOTELS, id); }
  function addHotel(data) { return add(KEYS.HOTELS, data); }
  function updateHotel(id, data) { return update(KEYS.HOTELS, id, data); }
  function removeHotel(id) { return remove(KEYS.HOTELS, id); }

  // KENDARAAN
  function getVehicles() { return getAll(KEYS.VEHICLES); }
  function getVehicleById(id) { return getById(KEYS.VEHICLES, id); }
  function addVehicle(data) { return add(KEYS.VEHICLES, data); }
  function updateVehicle(id, data) { return update(KEYS.VEHICLES, id, data); }
  function removeVehicle(id) { return remove(KEYS.VEHICLES, id); }

  // DRIVER
  function getDrivers() { return getAll(KEYS.DRIVERS); }
  function getDriverById(id) { return getById(KEYS.DRIVERS, id); }
  function addDriver(data) { return add(KEYS.DRIVERS, data); }
  function updateDriver(id, data) { return update(KEYS.DRIVERS, id, data); }
  function removeDriver(id) { return remove(KEYS.DRIVERS, id); }

  // RESTORAN
  function getRestaurants() { return getAll(KEYS.RESTAURANTS); }
  function getRestaurantById(id) { return getById(KEYS.RESTAURANTS, id); }
  function addRestaurant(data) { return add(KEYS.RESTAURANTS, data); }
  function updateRestaurant(id, data) { return update(KEYS.RESTAURANTS, id, data); }
  function removeRestaurant(id) { return remove(KEYS.RESTAURANTS, id); }

  // LOKASI JEMPUT
  function getLocations() { return getAll(KEYS.LOCATIONS); }
  function getLocationById(id) { return getById(KEYS.LOCATIONS, id); }
  function addLocation(data) { return add(KEYS.LOCATIONS, data); }
  function updateLocation(id, data) { return update(KEYS.LOCATIONS, id, data); }
  function removeLocation(id) { return remove(KEYS.LOCATIONS, id); }

  // KURS MATA UANG
  function getRates() { return getAll(KEYS.RATES); }
  function getRateById(id) { return getById(KEYS.RATES, id); }
  function addRate(data) { return add(KEYS.RATES, data); }
  function updateRate(id, data) { return update(KEYS.RATES, id, data); }
  function removeRate(id) { return remove(KEYS.RATES, id); }

  // Ambil kurs berdasarkan kode mata uang
  function getRateByCurrency(currencyCode) {
    const rates = getRates();
    return rates.find(r => r.currency === currencyCode) || null;
  }

  // METODE PEMBAYARAN
  function getPaymentMethods() { return getAll(KEYS.PAYMENT_METHODS); }
  function getPaymentMethodById(id) { return getById(KEYS.PAYMENT_METHODS, id); }
  function addPaymentMethod(data) { return add(KEYS.PAYMENT_METHODS, data); }
  function updatePaymentMethod(id, data) { return update(KEYS.PAYMENT_METHODS, id, data); }
  function removePaymentMethod(id) { return remove(KEYS.PAYMENT_METHODS, id); }

  // ═════════════════════════════════════
  // BOOKING — CRUD
  // ═════════════════════════════════════

  function getBookings() { return getAll(KEYS.BOOKINGS); }
  function getBookingById(id) { return getById(KEYS.BOOKINGS, id); }
  function addBooking(data) { return add(KEYS.BOOKINGS, data); }
  function updateBooking(id, data) { return update(KEYS.BOOKINGS, id, data); }

  // ─────────────────────────────────────
  // CASCADE DELETE — HAPUS BOOKING
  // Hapus booking + semua data terkait:
  // hotel_tasks, vehicle_tasks, meal_tasks,
  // payments, invoices, receipts, itineraries
  // ─────────────────────────────────────
  function removeBooking(bookingId) {
    // Hapus semua data terkait berdasarkan bookingId
    const relatedKeys = [
      KEYS.HOTEL_TASKS,
      KEYS.VEHICLE_TASKS,
      KEYS.MEAL_TASKS,
      KEYS.PAYMENTS,
      KEYS.INVOICES,
      KEYS.RECEIPTS,
      KEYS.ITINERARIES
    ];

    relatedKeys.forEach(key => {
      const list = getAll(key);
      const filtered = list.filter(item => item.bookingId !== bookingId);
      saveAll(key, filtered);
    });

    // Hapus booking itu sendiri
    const result = remove(KEYS.BOOKINGS, bookingId);
    return result;
  }

  // ═════════════════════════════════════
  // OPERATIONAL TASKS
  // ═════════════════════════════════════

  // HOTEL TASKS
  function getHotelTasks() { return getAll(KEYS.HOTEL_TASKS); }
  function getHotelTasksByBooking(bookingId) {
    return filter(KEYS.HOTEL_TASKS, t => t.bookingId === bookingId);
  }
  function addHotelTask(data) { return add(KEYS.HOTEL_TASKS, data); }
  function updateHotelTask(id, data) { return update(KEYS.HOTEL_TASKS, id, data); }
  function removeHotelTask(id) { return remove(KEYS.HOTEL_TASKS, id); }

  // VEHICLE TASKS
  function getVehicleTasks() { return getAll(KEYS.VEHICLE_TASKS); }
  function getVehicleTasksByBooking(bookingId) {
    return filter(KEYS.VEHICLE_TASKS, t => t.bookingId === bookingId);
  }
  function addVehicleTask(data) { return add(KEYS.VEHICLE_TASKS, data); }
  function updateVehicleTask(id, data) { return update(KEYS.VEHICLE_TASKS, id, data); }
  function removeVehicleTask(id) { return remove(KEYS.VEHICLE_TASKS, id); }

  // MEAL TASKS
  function getMealTasks() { return getAll(KEYS.MEAL_TASKS); }
  function getMealTasksByBooking(bookingId) {
    return filter(KEYS.MEAL_TASKS, t => t.bookingId === bookingId);
  }
  function addMealTask(data) { return add(KEYS.MEAL_TASKS, data); }
  function updateMealTask(id, data) { return update(KEYS.MEAL_TASKS, id, data); }
  function removeMealTask(id) { return remove(KEYS.MEAL_TASKS, id); }

  // ═════════════════════════════════════
  // PEMBAYARAN
  // ═════════════════════════════════════
  function getPayments() { return getAll(KEYS.PAYMENTS); }
  function getPaymentsByBooking(bookingId) {
    return filter(KEYS.PAYMENTS, p => p.bookingId === bookingId);
  }
  function addPayment(data) { return add(KEYS.PAYMENTS, data); }
  function updatePayment(id, data) { return update(KEYS.PAYMENTS, id, data); }
  function removePayment(id) { return remove(KEYS.PAYMENTS, id); }

  // Hitung total pembayaran per booking
  function getTotalPaid(bookingId) {
    const payments = getPaymentsByBooking(bookingId);
    return payments.reduce((sum, p) => sum + (Number(p.amountIDR) || 0), 0);
  }

  // ═════════════════════════════════════
  // DOKUMEN — INVOICE, KWITANSI, ITINERARY
  // ═════════════════════════════════════

  // INVOICE
  function getInvoices() { return getAll(KEYS.INVOICES); }
  function getInvoiceByBooking(bookingId) {
    const list = filter(KEYS.INVOICES, i => i.bookingId === bookingId);
    return list.length > 0 ? list[0] : null;
  }
  function addInvoice(data) { return add(KEYS.INVOICES, data); }
  function updateInvoice(id, data) { return update(KEYS.INVOICES, id, data); }
  function removeInvoice(id) { return remove(KEYS.INVOICES, id); }

  // KWITANSI
  function getReceipts() { return getAll(KEYS.RECEIPTS); }
  function getReceiptsByBooking(bookingId) {
    return filter(KEYS.RECEIPTS, r => r.bookingId === bookingId);
  }
  function addReceipt(data) { return add(KEYS.RECEIPTS, data); }
  function updateReceipt(id, data) { return update(KEYS.RECEIPTS, id, data); }
  function removeReceipt(id) { return remove(KEYS.RECEIPTS, id); }

  // ITINERARY
  function getItineraries() { return getAll(KEYS.ITINERARIES); }
  function getItineraryByBooking(bookingId) {
    const list = filter(KEYS.ITINERARIES, i => i.bookingId === bookingId);
    return list.length > 0 ? list[0] : null;
  }
  function addItinerary(data) { return add(KEYS.ITINERARIES, data); }
  function updateItinerary(id, data) { return update(KEYS.ITINERARIES, id, data); }
  function removeItinerary(id) { return remove(KEYS.ITINERARIES, id); }

  // ═════════════════════════════════════
  // STATISTIK & KALKULASI
  // ═════════════════════════════════════

  // Total pengeluaran operasional per booking
  function getTotalExpense(bookingId) {
    let total = 0;

    // Hotel
    const hotelTasks = getHotelTasksByBooking(bookingId);
    hotelTasks.forEach(t => {
      if (t.nights && Array.isArray(t.nights)) {
        t.nights.forEach(n => {
          total += Number(n.totalCost) || 0;
        });
      }
    });

    // Kendaraan
    const vehicleTasks = getVehicleTasksByBooking(bookingId);
    vehicleTasks.forEach(t => {
      total += Number(t.totalCost) || 0;
    });

    // Makan
    const mealTasks = getMealTasksByBooking(bookingId);
    mealTasks.forEach(t => {
      if (t.days && Array.isArray(t.days)) {
        t.days.forEach(d => {
          if (d.meals && Array.isArray(d.meals)) {
            d.meals.forEach(m => {
              total += Number(m.cost) || 0;
            });
          }
        });
      }
    });

    return total;
  }

  // Laba per booking
  function getProfit(bookingId) {
    const booking = getBookingById(bookingId);
    if (!booking) return 0;
    const income = Number(booking.totalIDR) || 0;
    const expense = getTotalExpense(bookingId);
    return income - expense;
  }

  // Ringkasan dashboard
  function getDashboardSummary() {
    const bookings = getBookings();
    let totalBooking = bookings.length;
    let lunas = 0;
    let belumLunas = 0;
    let totalIncome = 0;
    let totalExpense = 0;

    bookings.forEach(b => {
      const paid = getTotalPaid(b.id);
      const totalIDR = Number(b.totalIDR) || 0;

      if (paid >= totalIDR && totalIDR > 0) {
        lunas++;
      } else {
        belumLunas++;
      }

      totalIncome += totalIDR;
      totalExpense += getTotalExpense(b.id);
    });

    return {
      totalBooking,
      lunas,
      belumLunas,
      totalIncome,
      totalExpense,
      profit: totalIncome - totalExpense
    };
  }

  // ═════════════════════════════════════
  // STATUS OPERASIONAL PER BOOKING
  // Cek apakah hotel/kendaraan/makan sudah diatur
  // ═════════════════════════════════════
  function getOpsStatus(bookingId) {
    const booking = getBookingById(bookingId);
    if (!booking) return {};

    const hotelTasks = getHotelTasksByBooking(bookingId);
    const vehicleTasks = getVehicleTasksByBooking(bookingId);
    const mealTasks = getMealTasksByBooking(bookingId);

    return {
      hotel: booking.needHotel ? (hotelTasks.length > 0 ? hotelTasks[0].status || 'pending' : 'pending') : 'skip',
      vehicle: booking.needVehicle ? (vehicleTasks.length > 0 ? vehicleTasks[0].status || 'pending' : 'pending') : 'skip',
      meal: booking.needMeal ? (mealTasks.length > 0 ? mealTasks[0].status || 'pending' : 'pending') : 'skip'
    };
  }

  // ═════════════════════════════════════
  // EXPORT / IMPORT — SEMUA DATA
  // ═════════════════════════════════════

  // Export semua data (kecuali lisensi)
  function exportAllData() {
    const data = {};
    const exportKeys = [
      'SETTINGS', 'PACKAGES', 'HOTELS', 'VEHICLES',
      'DRIVERS', 'RESTAURANTS', 'LOCATIONS', 'RATES',
      'PAYMENT_METHODS', 'BOOKINGS', 'HOTEL_TASKS',
      'VEHICLE_TASKS', 'MEAL_TASKS', 'PAYMENTS',
      'INVOICES', 'RECEIPTS', 'ITINERARIES'
    ];

    exportKeys.forEach(k => {
      const key = KEYS[k];
      if (k === 'SETTINGS') {
        data[k] = getItem(key);
      } else {
        data[k] = getAll(key);
      }
    });

    data._exportDate = new Date().toISOString();
    data._appVersion = '1.0.0';
    return data;
  }

  // Import data
  function importData(data, mode) {
    if (!data || typeof data !== 'object') {
      return { success: false, message: 'Format data tidak valid' };
    }

    const importKeys = [
      'SETTINGS', 'PACKAGES', 'HOTELS', 'VEHICLES',
      'DRIVERS', 'RESTAURANTS', 'LOCATIONS', 'RATES',
      'PAYMENT_METHODS', 'BOOKINGS', 'HOTEL_TASKS',
      'VEHICLE_TASKS', 'MEAL_TASKS', 'PAYMENTS',
      'INVOICES', 'RECEIPTS', 'ITINERARIES'
    ];

    if (mode === 'replace') {
      // Ganti semua data
      importKeys.forEach(k => {
        const key = KEYS[k];
        if (data[k] !== undefined) {
          if (k === 'SETTINGS') {
            setItem(key, data[k]);
          } else {
            saveAll(key, data[k]);
          }
        }
      });
    } else {
      // Merge — gabung dengan data yang ada
      importKeys.forEach(k => {
        const key = KEYS[k];
        if (data[k] !== undefined) {
          if (k === 'SETTINGS') {
            const current = getItem(key) || {};
            setItem(key, { ...current, ...data[k] });
          } else if (Array.isArray(data[k])) {
            const current = getAll(key);
            const currentIds = new Set(current.map(item => item.id));
            const newItems = data[k].filter(item => !currentIds.has(item.id));
            saveAll(key, [...current, ...newItems]);
          }
        }
      });
    }

    markDataChanged();
    return { success: true, message: 'Import berhasil' };
  }

  // ═════════════════════════════════════
  // PUBLIC API
  // ═════════════════════════════════════
  return {
    KEYS,

    // Core
    getAll, saveAll, getItem, setItem,
    generateId, add, update, getById, remove, filter, count,

    // Backup flag
    markDataChanged, isDataChanged, clearDataChanged,

    // Settings
    getSettings, saveSettings,

    // Master — Paket
    getPackages, getPackageById, addPackage, updatePackage, removePackage,

    // Master — Hotel
    getHotels, getHotelById, addHotel, updateHotel, removeHotel,

    // Master — Kendaraan
    getVehicles, getVehicleById, addVehicle, updateVehicle, removeVehicle,

    // Master — Driver
    getDrivers, getDriverById, addDriver, updateDriver, removeDriver,

    // Master — Restoran
    getRestaurants, getRestaurantById, addRestaurant, updateRestaurant, removeRestaurant,

    // Master — Lokasi
    getLocations, getLocationById, addLocation, updateLocation, removeLocation,

    // Master — Kurs
    getRates, getRateById, addRate, updateRate, removeRate, getRateByCurrency,

    // Master — Metode Bayar
    getPaymentMethods, getPaymentMethodById, addPaymentMethod, updatePaymentMethod, removePaymentMethod,

    // Booking
    getBookings, getBookingById, addBooking, updateBooking, removeBooking,

    // Operational Tasks
    getHotelTasks, getHotelTasksByBooking, addHotelTask, updateHotelTask, removeHotelTask,
    getVehicleTasks, getVehicleTasksByBooking, addVehicleTask, updateVehicleTask, removeVehicleTask,
    getMealTasks, getMealTasksByBooking, addMealTask, updateMealTask, removeMealTask,

    // Payments
    getPayments, getPaymentsByBooking, addPayment, updatePayment, removePayment, getTotalPaid,

    // Dokumen
    getInvoices, getInvoiceByBooking, addInvoice, updateInvoice, removeInvoice,
    getReceipts, getReceiptsByBooking, addReceipt, updateReceipt, removeReceipt,
    getItineraries, getItineraryByBooking, addItinerary, updateItinerary, removeItinerary,

    // Statistik
    getTotalExpense, getProfit, getDashboardSummary, getOpsStatus,

    // Export / Import
    exportAllData, importData
  };

})();

// Daftarkan ke window
window.DB = DB;
