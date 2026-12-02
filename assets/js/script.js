/* =========================================================
   book.barber — script.js
   Mockup frontend interaktif:
   - Tanpa backend, database, API, maupun payment gateway
   - Data pilihan disimpan di Local Storage
   - Role Pelanggan (booking) + Barber (dashboard)
   ========================================================= */

(function () {
  'use strict';

  /* ========================================================
     1. DATA DUMMY
     ======================================================== */

  const BARBERS = [
    { id: 'thorfinn', name: 'Thorfinn', spec: 'Spesialis fade & tapper', rating: 4.9, img: 'assets/img/thorfinn.jpg' },
    { id: 'guts',     name: 'Guts',     spec: 'Gaya klasik & rapi jenggot', rating: 4.9, img: 'assets/img/guts.jpg' },
    { id: 'musashi',  name: 'Musashi',  spec: 'Gaya modern & textured',   rating: 4.9, img: 'assets/img/musashi.jpg' }
  ];

  /* Akun dummy barber — username = id, password sama semua */
  const BARBER_ACCOUNTS = [
    { username: 'thorfinn', password: '123456', barberId: 'thorfinn' },
    { username: 'guts',     password: '123456', barberId: 'guts' },
    { username: 'musashi',  password: '123456', barberId: 'musashi' }
  ];

  const PACKAGES = [
    {
      id: 'standar',
      name: 'Standar',
      price: 25000,
      features: ['Potong rambut.', 'Keramas.', 'Finishing sisir.']
    },
    {
      id: 'premium',
      name: 'Premium',
      price: 50000,
      features: ['Potong rambut.', 'Keramas.', 'Pomade.', 'Pijat kepala.']
    },
    {
      id: 'gold',
      name: 'Gold',
      price: 75000,
      features: ['Potong rambut.', 'Keramas.', 'Pomade.', 'Pijat kepala.', 'Cukur jenggot.']
    }
  ];

  const TIMES = [
    { id: '09.00', label: '09.00' },
    { id: '10.00', label: '10.00' },
    { id: '11.00', label: '11.00' },
    { id: '13.00', label: '13.00' },
    { id: '14.00', label: '14.00' },
    { id: '15.00', label: '15.00' },
    { id: '16.00', label: '16.00' },
    { id: '17.00', label: '17.00' }
  ];

  const PAYMENTS = [
    { id: 'tunai', name: 'Tunai',           group: 'Tunai',    icon: 'banknote',   category: 'tunai' },
    { id: 'qris',  name: 'QRIS',            group: 'Non-tunai', icon: 'qr-code',    category: 'non-tunai' },
    { id: 'bca',   name: 'BCA Virtual Account', group: 'Non-tunai', icon: 'building-2', category: 'non-tunai' },
    { id: 'mandiri', name: 'Mandiri Virtual Account', group: 'Non-tunai', icon: 'building-2', category: 'non-tunai' }
  ];

  const DAYS = ['Minggu', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'];
  const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];

  /* Status booking & meta tampilan */
  const STATUS_META = {
    menunggu:     { label: 'Menunggu Validasi',  cls: 'badge-menunggu' },
    dikonfirmasi: { label: 'Dikonfirmasi',       cls: 'badge-dikonfirmasi' },
    ditolak:      { label: 'Ditolak',            cls: 'badge-ditolak' },
    berlangsung:  { label: 'Sedang Berlangsung', cls: 'badge-berlangsung' },
    selesai:      { label: 'Selesai',            cls: 'badge-selesai' }
  };

  const PAY_META = {
    lunas:   { label: 'Berhasil (Simulasi)',   cls: 'badge-dikonfirmasi' },
    menunggu: { label: 'Menunggu Pembayaran',  cls: 'badge-menunggu' }
  };

  const REJECT_REASONS = [
    'Barber berhalangan hadir',
    'Jadwal sudah penuh',
    'Barbershop sedang tutup'
  ];

  /* ========================================================
     2. STATE + STORAGE
     ======================================================== */

  const KEY = 'bookbarber:booking-v1';
  const BOOKINGS_KEY = 'bookbarber:bookings-v1';

  let dates = [];
  let bookings = [];
  let bkCounter = 0;
  let detailId = null;
  let detailBack = 'bp-bookings';
  let selectedRole = 'pelanggan';

  const state = {
    role: '',              // 'pelanggan' | 'barber'
    user: '',              // username pelanggan / nama barber
    activeBarberId: null,  // saat role = barber
    barberId: null,        // pilihan pelanggan
    date: null,
    time: null,
    packageId: null,
    paymentId: null,
    page: 'page-login',
    lastBookingId: null
  };

  function save() {
    try {
      localStorage.setItem(KEY, JSON.stringify(state));
    } catch (err) { /* storage penuh/di-blok — abaikan */ }
  }

  function load() {
    try {
      const raw = localStorage.getItem(KEY);
      if (!raw) return;
      const data = JSON.parse(raw);
      if (data && typeof data === 'object') Object.assign(state, data);
    } catch (err) { /* data korup — pakai default */ }
  }

  function sanitize() {
    if (state.role !== 'pelanggan' && state.role !== 'barber') state.role = '';
    if (!BARBERS.some((b) => b.id === state.activeBarberId)) {
      state.activeBarberId = null;
      if (state.role === 'barber') state.role = '';
    }
    if (state.role !== 'barber') state.activeBarberId = null;
    if (!BARBERS.some((b) => b.id === state.barberId)) state.barberId = null;
    if (!dates.some((d) => d.id === state.date)) state.date = null;
    if (!TIMES.some((t) => t.id === state.time)) state.time = null;
    if (!PACKAGES.some((p) => p.id === state.packageId)) state.packageId = null;
    if (!PAYMENTS.some((p) => p.id === state.paymentId)) state.paymentId = null;

    const known = ['page-login', 'page-barber', 'page-schedule', 'page-package',
      'page-payment', 'page-success', 'page-mybooking',
      'bp-dashboard', 'bp-bookings', 'bp-jadwal', 'bp-riwayat', 'bp-detail'];
    if (!known.includes(state.page)) state.page = 'page-login';

    if (state.role === 'barber') {
      if (!state.page.startsWith('bp-')) state.page = 'bp-dashboard';
      if (state.page === 'bp-detail') state.page = 'bp-bookings';
    } else if (state.page.startsWith('bp-')) {
      state.page = 'page-barber';
    }

    if (state.lastBookingId && !getBooking(state.lastBookingId)) state.lastBookingId = null;
  }

  /* ========================================================
     3. BOOKINGS (data pelanggan <-> dashboard barber)
     ======================================================== */

  function saveBookings() {
    try {
      localStorage.setItem(BOOKINGS_KEY, JSON.stringify({ list: bookings, counter: bkCounter }));
    } catch (err) { /* abaikan */ }
  }

  function loadBookings() {
    try {
      const raw = localStorage.getItem(BOOKINGS_KEY);
      if (raw) {
        const data = JSON.parse(raw);
        if (data && Array.isArray(data.list)) {
          bookings = data.list;
          bkCounter = Number(data.counter) || bookings.length;
          return;
        }
      }
    } catch (err) { /* data korup — reseed */ }
    bookings = buildSeed();
    bkCounter = bookings.length;
    saveBookings();
  }

  /* Data contoh sesuai spesifikasi + variasi untuk demo */
  function buildSeed() {
    const now = Date.now();
    return [
      {
        id: 'BK001', customer: 'Jason Duval', barberId: 'guts',
        date: '2026-11-14', time: '14.00',
        packageId: 'premium', packageName: 'Premium', price: 50000,
        paymentId: 'qris', paymentName: 'QRIS', paymentCategory: 'non-tunai',
        paymentStatus: 'lunas', status: 'menunggu', rejectReason: null,
        createdAt: now - 86400000 * 2
      },
      {
        id: 'BK002', customer: 'Rizky Pratama', barberId: 'guts',
        date: '2026-12-04', time: '10.00',
        packageId: 'standar', packageName: 'Standar', price: 25000,
        paymentId: 'tunai', paymentName: 'Tunai', paymentCategory: 'tunai',
        paymentStatus: 'menunggu', status: 'dikonfirmasi', rejectReason: null,
        createdAt: now - 86400000
      },
      {
        id: 'BK003', customer: 'Andi Wijaya', barberId: 'guts',
        date: '2026-12-01', time: '15.00',
        packageId: 'gold', packageName: 'Gold', price: 75000,
        paymentId: 'mandiri', paymentName: 'Mandiri Virtual Account', paymentCategory: 'non-tunai',
        paymentStatus: 'lunas', status: 'selesai', rejectReason: null,
        createdAt: now - 86400000 * 4
      },
      {
        id: 'BK004', customer: 'Sinta Dewi', barberId: 'thorfinn',
        date: '2026-12-03', time: '13.00',
        packageId: 'premium', packageName: 'Premium', price: 50000,
        paymentId: 'qris', paymentName: 'QRIS', paymentCategory: 'non-tunai',
        paymentStatus: 'lunas', status: 'berlangsung', rejectReason: null,
        createdAt: now - 3600000
      },
      {
        id: 'BK005', customer: 'Marco Perera', barberId: 'musashi',
        date: '2026-12-04', time: '11.00',
        packageId: 'standar', packageName: 'Standar', price: 25000,
        paymentId: 'qris', paymentName: 'QRIS', paymentCategory: 'non-tunai',
        paymentStatus: 'lunas', status: 'ditolak', rejectReason: 'Jadwal sudah penuh',
        createdAt: now - 86400000 * 3
      }
    ];
  }

  function nextBookingId() {
    bkCounter += 1;
    return 'BK' + String(bkCounter).padStart(3, '0');
  }

  function getBooking(id) {
    return bookings.find((b) => b.id === id) || null;
  }

  function mineBookings() {
    if (!state.activeBarberId) return [];
    return bookings.filter((b) => b.barberId === state.activeBarberId);
  }

  function customerBookings() {
    if (!state.user) return [];
    return bookings.filter((b) => b.customer === state.user);
  }

  function createBooking() {
    const barber = findBarber(state.barberId);
    const pkg = findPackage(state.packageId);
    const pay = findPayment(state.paymentId);
    const dateObj = dates.find((d) => d.id === state.date);

    const booking = {
      id: nextBookingId(),
      customer: state.user,
      barberId: barber.id,
      date: state.date,
      time: state.time,
      packageId: pkg.id,
      packageName: pkg.name,
      price: pkg.price,
      paymentId: pay.id,
      paymentName: pay.name,
      paymentCategory: pay.category,
      paymentStatus: pay.category === 'tunai' ? 'menunggu' : 'lunas',
      status: 'menunggu',
      rejectReason: null,
      dateLabel: dateObj ? dateObj.label : state.date,
      createdAt: Date.now()
    };

    bookings.push(booking);
    saveBookings();
    return booking;
  }

  /* ========================================================
     4. HELPER
     ======================================================== */

  const $ = (sel) => document.querySelector(sel);
  const $$ = (sel) => Array.from(document.querySelectorAll(sel));

  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => (
    { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]
  ));

  function refreshIcons(root) {
    if (window.lucide && typeof window.lucide.createIcons === 'function') {
      window.lucide.createIcons({ root: root || document });
    }
  }

  const rupiah = (n) => 'Rp' + Number(n || 0).toLocaleString('id-ID');

  const findBarber = (id) => BARBERS.find((b) => b.id === id) || null;
  const findPackage = (id) => PACKAGES.find((p) => p.id === id) || null;
  const findPayment = (id) => PAYMENTS.find((p) => p.id === id) || null;

  function labelFromISO(iso) {
    const parts = String(iso).split('-');
    if (parts.length !== 3) return iso;
    const y = Number(parts[0]);
    const m = Number(parts[1]) - 1;
    const d = Number(parts[2]);
    const dt = new Date(y, m, d);
    if (isNaN(dt.getTime())) return iso;
    return DAYS[dt.getDay()] + ', ' + d + ' ' + MONTHS[m] + ' ' + y;
  }

  function statusBadge(status) {
    const meta = STATUS_META[status] || STATUS_META.menunggu;
    return '<span class="badge ' + meta.cls + '">' + meta.label + '</span>';
  }

  function payBadge(status) {
    const meta = PAY_META[status] || PAY_META.menunggu;
    return '<span class="badge ' + meta.cls + '">' + meta.label + '</span>';
  }

  function bookingDateLabel(bk) {
    return bk.dateLabel || labelFromISO(bk.date);
  }

  function revenueOf(list) {
    return list
      .filter((b) => b.status === 'selesai' && b.paymentStatus === 'lunas')
      .reduce((sum, b) => sum + Number(b.price || 0), 0);
  }

  function emptyState(icon, html) {
    return '<div class="empty-state"><i data-lucide="' + icon + '" aria-hidden="true"></i><p>' + html + '</p></div>';
  }

  /* ========================================================
     5. TOAST + MODAL
     ======================================================== */

  function toast(message, type) {
    const root = $('#toast-root');
    if (!root) return;
    const kind = type || 'success';
    const icon = kind === 'error' ? 'triangle-alert' : (kind === 'info' ? 'info' : 'circle-check');
    const el = document.createElement('div');
    el.className = 'toast toast-' + kind;
    el.setAttribute('role', 'status');
    el.innerHTML = '<i data-lucide="' + icon + '" aria-hidden="true"></i><span>' + esc(message) + '</span>';
    root.appendChild(el);
    refreshIcons(el);
    setTimeout(() => {
      el.classList.add('leaving');
      setTimeout(() => el.remove(), 320);
    }, 3200);
  }

  let modalConfirmFn = null;

  function openModal(opts) {
    const root = $('#modal-root');
    if (!root) return;
    $('#modal-title').textContent = opts.title || 'Konfirmasi';
    $('#modal-body').innerHTML = opts.body || '';
    const confirmBtn = $('#modal-confirm');
    confirmBtn.textContent = opts.confirmText || 'Konfirmasi';
    confirmBtn.className = 'btn ' + (opts.danger ? 'btn-danger' : 'btn-primary');
    modalConfirmFn = opts.onConfirm || null;
    root.hidden = false;
    document.body.style.overflow = 'hidden';
    refreshIcons(root);
    if (opts.onOpen) opts.onOpen();
    confirmBtn.focus();
  }

  function closeModal() {
    const root = $('#modal-root');
    if (!root) return;
    root.hidden = true;
    document.body.style.overflow = '';
    modalConfirmFn = null;
  }

  function bindModalEvents() {
    $('#modal-cancel').addEventListener('click', closeModal);
    $('#modal-close').addEventListener('click', closeModal);
    $('#modal-root').addEventListener('click', (e) => {
      if (e.target.id === 'modal-root') closeModal();
    });
    $('#modal-confirm').addEventListener('click', () => {
      if (typeof modalConfirmFn === 'function') {
        const keep = modalConfirmFn();
        if (keep === false) return; // validasi gagal — modal tetap terbuka
      }
      closeModal();
    });
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && !$('#modal-root').hidden) closeModal();
    });
  }

  /* ========================================================
     6. NAVIGASI HALAMAN PELANGGAN
     ======================================================== */

  function goTo(pageId) {
    const target = document.getElementById(pageId);
    if (!target || !target.classList.contains('page')) return;

    $('#barber-app').hidden = true;
    $('#app-main').hidden = false;

    $$('.page').forEach((p) => p.classList.remove('active'));
    target.classList.add('active');

    $('#app-header').hidden = pageId === 'page-login';
    state.page = pageId;
    save();
    updateProgress(pageId);

    window.scrollTo({ top: 0, behavior: 'smooth' });
    const h1 = target.querySelector('h1');
    if (h1) {
      h1.setAttribute('tabindex', '-1');
      h1.focus({ preventScroll: true });
    }
    refreshIcons(target);
  }

  function updateProgress(pageId) {
    const order = ['page-barber', 'page-schedule', 'page-package', 'page-payment'];
    const index = order.indexOf(pageId);

    $$('.progress-step').forEach((step) => {
      const stepIndex = order.indexOf(step.dataset.step);
      step.classList.toggle('active', stepIndex === index);
      step.classList.toggle('done', index > -1 && stepIndex < index);
    });
  }

  /* ========================================================
     7. RENDER DATA PELANGGAN (yang sudah ada)
     ======================================================== */

  function buildDates() {
    const list = [];
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    for (let i = 0; i < 7; i += 1) {
      const d = new Date(today.getTime());
      d.setDate(today.getDate() + i);

      const iso = d.getFullYear() + '-' +
        String(d.getMonth() + 1).padStart(2, '0') + '-' +
        String(d.getDate()).padStart(2, '0');

      list.push({
        id: iso,
        iso: iso,
        dayName: DAYS[d.getDay()],
        dayNum: d.getDate(),
        month: MONTHS[d.getMonth()],
        year: d.getFullYear(),
        label: DAYS[d.getDay()] + ', ' + d.getDate() + ' ' + MONTHS[d.getMonth()] + ' ' + d.getFullYear(),
        today: i === 0
      });
    }
    return list;
  }

  function renderBarbers() {
    $('#barber-grid').innerHTML = BARBERS.map((b) => {
      const selected = state.barberId === b.id;
      return (
        '<button type="button" class="barber-card' + (selected ? ' selected' : '') + '" data-barber="' + b.id + '" aria-pressed="' + selected + '">' +
          '<span class="avatar"><img src="' + b.img + '" alt="Foto ' + esc(b.name) + ' " loading="lazy" /></span>' +
          '<span class="barber-name">' + esc(b.name) + '</span>' +
          '<span class="barber-spec">' + esc(b.spec) + '</span>' +
          '<span class="barber-rating"><i data-lucide="star" aria-hidden="true"></i> ' + b.rating.toFixed(1) + '</span>' +
          (selected ? '<span class="check-badge" aria-hidden="true"><i data-lucide="check"></i></span>' : '') +
        '</button>'
      );
    }).join('');

    $('#btn-next-barber').disabled = !state.barberId;
    refreshIcons($('#barber-grid'));
  }

  function renderDates() {
    $('#date-grid').innerHTML = dates.map((d) => {
      const selected = state.date === d.id;
      return (
        '<button type="button" class="date-btn' + (selected ? ' selected' : '') + '" data-date="' + d.id + '" aria-pressed="' + selected + '">' +
          '<span class="date-day">' + esc(d.dayName) + (d.today ? ' · Hari ini' : '') + '</span>' +
          '<span class="date-num">' + d.dayNum + '</span>' +
          '<span class="date-month">' + esc(d.month) + ' ' + d.year + '</span>' +
        '</button>'
      );
    }).join('');
  }

  function renderTimes() {
    $('#time-grid').innerHTML = TIMES.map((t) => {
      const selected = state.time === t.id;
      return (
        '<button type="button" class="time-btn' + (selected ? ' selected' : '') + '" data-time="' + t.id + '" aria-pressed="' + selected + '">' +
          '<i data-lucide="clock" aria-hidden="true"></i>' + t.label +
        '</button>'
      );
    }).join('');
    refreshIcons($('#time-grid'));
  }

  function renderScheduleSummary() {
    const barber = findBarber(state.barberId);
    const dateObj = dates.find((d) => d.id === state.date);

    $('#sch-barber').textContent = barber ? barber.name : 'Belum dipilih';
    $('#sch-date').textContent = dateObj ? dateObj.label : 'Belum dipilih';
    $('#sch-time').textContent = state.time || 'Belum dipilih';

    $('#btn-next-schedule').disabled = !(state.barberId && state.date && state.time);
  }

  function renderPackages() {
    $('#package-grid').innerHTML = PACKAGES.map((p) => {
      const selected = state.packageId === p.id;
      return (
        '<button type="button" class="package-card' + (selected ? ' selected' : '') + '" data-package="' + p.id + '" aria-pressed="' + selected + '">' +
          (selected ? '<span class="check-badge" aria-hidden="true"><i data-lucide="check"></i></span>' : '') +
          '<span class="package-name">' + esc(p.name) + '</span>' +
          '<span class="package-price">' + rupiah(p.price) + '</span>' +
          '<span class="package-features">' +
            p.features.map((f) => '<span class="feature"><i data-lucide="check" aria-hidden="true"></i>' + esc(f) + '</span>').join('') +
          '</span>' +
        '</button>'
      );
    }).join('');

    $('#btn-next-package').disabled = !state.packageId;
    refreshIcons($('#package-grid'));
  }

  function renderPayment() {
    const grouped = { 'Tunai': [], 'Non-tunai': [] };
    PAYMENTS.forEach((p) => {
      if (!grouped[p.group]) grouped[p.group] = [];
      grouped[p.group].push(p);
    });

    const card = (p) => {
      const selected = state.paymentId === p.id;
      return (
        '<button type="button" class="pay-card' + (selected ? ' selected' : '') + '" data-payment="' + p.id + '" aria-pressed="' + selected + '">' +
          '<i data-lucide="' + p.icon + '" aria-hidden="true"></i>' +
          '<span>' + esc(p.name) + '</span>' +
          (selected ? '<span class="check-badge" aria-hidden="true"><i data-lucide="check"></i></span>' : '') +
        '</button>'
      );
    };

    $('#tunai-grid').innerHTML = grouped['Tunai'].map(card).join('');
    $('#bank-grid').innerHTML = grouped['Non-tunai'].map(card).join('');

    const barber = findBarber(state.barberId);
    const pkg = findPackage(state.packageId);
    const dateObj = dates.find((d) => d.id === state.date);
    const pay = findPayment(state.paymentId);

    $('#pay-barber').textContent = barber ? barber.name : '—';
    $('#pay-datetime').textContent = dateObj && state.time ? dateObj.label + ' · ' + state.time : '—';
    $('#pay-package').textContent = pkg ? pkg.name + ' — ' + rupiah(pkg.price) : '—';
    $('#pay-method').textContent = pay ? pay.name : 'Belum dipilih';
    $('#pay-total').textContent = pkg ? rupiah(pkg.price) : 'Rp0';
    $('#btn-pay').disabled = !(state.barberId && state.date && state.time && state.packageId && state.paymentId);

    refreshIcons($('#tunai-grid'));
    refreshIcons($('#bank-grid'));
  }

  function renderSuccess() {
    const bk = state.lastBookingId ? getBooking(state.lastBookingId) : null;

    if (bk) {
      $('#ok-id').textContent = bk.id;
      $('#ok-barber').textContent = (findBarber(bk.barberId) || {}).name || '—';
      $('#ok-package').textContent = bk.packageName;
      $('#ok-datetime').textContent = bookingDateLabel(bk) + ' · ' + bk.time;
      $('#ok-method').textContent = bk.paymentName;
      $('#ok-total').textContent = rupiah(bk.price);
      $('#ok-status').className = 'badge ' + STATUS_META.menunggu.cls;
      $('#ok-status').textContent = STATUS_META.menunggu.label;
      return;
    }

    const barber = findBarber(state.barberId);
    const pkg = findPackage(state.packageId);
    const dateObj = dates.find((d) => d.id === state.date);
    const pay = findPayment(state.paymentId);

    $('#ok-id').textContent = '—';
    $('#ok-barber').textContent = barber ? barber.name : '—';
    $('#ok-package').textContent = pkg ? pkg.name : '—';
    $('#ok-datetime').textContent = dateObj && state.time ? dateObj.label + ' · ' + state.time : '—';
    $('#ok-method').textContent = pay ? pay.name : '—';
    $('#ok-total').textContent = pkg ? rupiah(pkg.price) : '—';
  }

  function resetBooking() {
    state.barberId = null;
    state.date = null;
    state.time = null;
    state.packageId = null;
    state.paymentId = null;
    state.lastBookingId = null;
    save();
    renderBarbers();
    renderDates();
    renderTimes();
    renderScheduleSummary();
    renderPackages();
    renderPayment();
    goTo('page-barber');
  }

  /* ========================================================
     8. BOOKING SAYA (Pelanggan)
     ======================================================== */

  function myBookingNote(bk) {
    if (bk.status === 'menunggu') {
      return '<div class="status-note note-menunggu"><i data-lucide="hourglass" aria-hidden="true"></i><span>Menunggu konfirmasi dari barber</span></div>';
    }
    if (bk.status === 'dikonfirmasi') {
      return '<div class="status-note note-dikonfirmasi"><i data-lucide="circle-check" aria-hidden="true"></i><span>Booking kamu telah dikonfirmasi oleh barber</span></div>';
    }
    if (bk.status === 'ditolak') {
      let html = '<div class="status-note note-ditolak"><i data-lucide="triangle-alert" aria-hidden="true"></i>' +
        '<span>Booking ditolak oleh barber. Alasan: <strong>' + esc(bk.rejectReason || 'Tidak ada alasan') + '</strong></span></div>';
      if (bk.paymentCategory === 'non-tunai') {
        html += '<div class="refund-box"><i data-lucide="undo-2" aria-hidden="true"></i><div>' +
          '<strong>Pengembalian dana (simulasi)</strong>' +
          '<span>' + rupiah(bk.price) + ' via ' + esc(bk.paymentName) + ' — Status: Diproses (Simulasi)</span>' +
          '</div></div>';
      } else {
        html += '<div class="refund-box"><i data-lucide="info" aria-hidden="true"></i><div>' +
          '<strong>Pembayaran tunai</strong>' +
          '<span>Belum ada dana yang diterima — tidak ada pengembalian.</span>' +
          '</div></div>';
      }
      html += '<div class="booking-card-foot" style="justify-content:flex-start">' +
        '<button type="button" class="btn btn-primary btn-sm" data-rebook="' + bk.id + '">' +
        '<i data-lucide="refresh-ccw" aria-hidden="true"></i> Booking Ulang</button></div>';
      return html;
    }
    if (bk.status === 'berlangsung') {
      return '<div class="status-note note-berlangsung"><i data-lucide="play" aria-hidden="true"></i><span>Layanan sedang berlangsung. Selamat menikmati!</span></div>';
    }
    if (bk.status === 'selesai') {
      return '<div class="status-note note-selesai"><i data-lucide="circle-check" aria-hidden="true"></i><span>Layanan selesai. Sampai jumpa lagi!</span></div>';
    }
    return '';
  }

  function bookingCard(bk, opts) {
    const o = opts || {};
    const meta = STATUS_META[bk.status] || STATUS_META.menunggu;

    let fields =
      '<div class="bk-field"><span>ID Booking</span><strong class="gold-text">' + esc(bk.id) + '</strong></div>' +
      '<div class="bk-field"><span>Nama Pelanggan</span><strong>' + esc(bk.customer) + '</strong></div>' +
      '<div class="bk-field"><span>Barber</span><strong>' + esc((findBarber(bk.barberId) || {}).name || '—') + '</strong></div>' +
      '<div class="bk-field"><span>Tanggal</span><strong>' + esc(bookingDateLabel(bk)) + '</strong></div>' +
      '<div class="bk-field"><span>Jam</span><strong>' + esc(bk.time) + '</strong></div>' +
      '<div class="bk-field"><span>Paket Cukur</span><strong>' + esc(bk.packageName) + '</strong></div>' +
      '<div class="bk-field"><span>Total Harga</span><strong class="gold-text">' + rupiah(bk.price) + '</strong></div>' +
      '<div class="bk-field"><span>Metode Pembayaran</span><strong>' + esc(bk.paymentName) + '</strong></div>' +
      '<div class="bk-field"><span>Status Pembayaran</span><strong>' + payBadge(bk.paymentStatus) + '</strong></div>';

    if (o.showStatus !== false) {
      fields += '<div class="bk-field"><span>Status Booking</span><strong>' + statusBadge(bk.status) + '</strong></div>';
    }

    let foot = '';
    if (o.detailButton) {
      foot = '<div class="booking-card-foot">' +
        '<button type="button" class="btn btn-ghost btn-sm" data-detail="' + bk.id + '">' +
        'Lihat Detail <i data-lucide="arrow-right" aria-hidden="true"></i></button></div>';
    }

    const note = o.note ? myBookingNote(bk) : '';

    return (
      '<article class="booking-card" data-id="' + esc(bk.id) + '">' +
        '<header class="booking-card-top">' +
          '<span class="booking-id">' + esc(bk.id) + '</span>' +
          '<span class="detail-badges">' + statusBadge(bk.status) + '</span>' +
        '</header>' +
        '<div class="booking-grid">' + fields + '</div>' +
        note +
        foot +
      '</article>'
    );
  }

  function renderMyBooking() {
    const list = customerBookings().slice().sort((a, b) => b.createdAt - a.createdAt);
    const root = $('#mybooking-list');

    if (!list.length) {
      root.innerHTML = emptyState('clipboard-x',
        'Kamu belum punya booking. <strong>Ayo booking sekarang!</strong>');
      refreshIcons(root);
      return;
    }

    root.innerHTML = list.map((bk) => bookingCard(bk, { note: true })).join('');
    refreshIcons(root);
  }

  function openMyBooking() {
    renderMyBooking();
    goTo('page-mybooking');
  }

  /* ========================================================
     9. BARBER DASHBOARD — NAVIGASI & SHELL
     ======================================================== */

  function showBarberApp(panelId) {
    $('#app-header').hidden = true;
    $('#app-main').hidden = true;
    $('#barber-app').hidden = false;

    const barber = findBarber(state.activeBarberId);
    $('#bp-username').textContent = barber ? barber.name : 'Barber';
    $('#bp-greeting').textContent = barber ? barber.name : 'Barber';
    $('#bp-avatar').textContent = barber ? barber.name.charAt(0).toUpperCase() : 'B';

    showBpPanel(panelId && document.getElementById(panelId) ? panelId : 'bp-dashboard');
  }

  function showBpPanel(panelId) {
    $$('.bp-panel').forEach((p) => p.classList.remove('active'));
    const target = document.getElementById(panelId);
    if (!target) return;
    target.classList.add('active');

    const navKey = panelId === 'bp-detail' ? detailBack : panelId;
    $$('.bp-nav-item').forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.bp === navKey);
    });

    state.page = panelId;
    save();

    renderBpPanel(panelId);

    window.scrollTo({ top: 0, behavior: 'smooth' });
    const h1 = target.querySelector('h1');
    if (h1) {
      h1.setAttribute('tabindex', '-1');
      h1.focus({ preventScroll: true });
    }
    refreshIcons(target);
  }

  function renderBpPanel(panelId) {
    if (panelId === 'bp-dashboard') renderDashboard();
    else if (panelId === 'bp-bookings') renderBookingList();
    else if (panelId === 'bp-detail') renderDetail();
    else if (panelId === 'bp-jadwal') renderJadwal();
    else if (panelId === 'bp-riwayat') renderRiwayat();
  }

  function renderAllBp() {
    renderDashboard();
    renderBookingList();
    renderJadwal();
    renderRiwayat();
    if (detailId) renderDetail();
    refreshIcons($('#barber-app'));
  }

  function logout() {
    state.role = '';
    state.user = '';
    state.activeBarberId = null;
    state.barberId = null;
    state.date = null;
    state.time = null;
    state.packageId = null;
    state.paymentId = null;
    state.lastBookingId = null;
    state.page = 'page-login';
    save();
    detailId = null;
    $('#username').value = '';
    $('#password').value = '';
    clearFieldError('#username-wrap', '#username-error');
    clearFieldError('#password-wrap', '#password-error');
    $('#login-error').textContent = '';
    renderBarbers();
    renderDates();
    renderTimes();
    renderScheduleSummary();
    renderPackages();
    renderPayment();
    $('#barber-app').hidden = true;
    $('#app-main').hidden = false;
    goTo('page-login');
    toast('Kamu telah keluar dari akun.', 'info');
  }

  /* ========================================================
     10. DASHBOARD (statistik + menunggu validasi)
     ======================================================== */

  function renderDashboard() {
    const list = mineBookings();
    const count = (s) => list.filter((b) => b.status === s).length;
    const stats = [
      { label: 'Total Booking', value: list.length, icon: 'clipboard-list', tone: '' },
      { label: 'Menunggu Validasi', value: count('menunggu'), icon: 'hourglass', tone: 'tone-yellow' },
      { label: 'Booking Diterima', value: count('dikonfirmasi') + count('berlangsung'), icon: 'circle-check', tone: 'tone-green' },
      { label: 'Booking Ditolak', value: count('ditolak'), icon: 'ban', tone: 'tone-red' },
      { label: 'Layanan Selesai', value: count('selesai'), icon: 'check-check', tone: 'tone-grey' },
      { label: 'Total Pendapatan', value: rupiah(revenueOf(list)), icon: 'wallet', tone: '', money: true }
    ];

    $('#stat-grid').innerHTML = stats.map((s) => (
      '<div class="stat-card ' + s.tone + '">' +
        '<span class="stat-icon"><i data-lucide="' + s.icon + '" aria-hidden="true"></i></span>' +
        '<span class="stat-info">' +
          '<strong class="stat-value' + (s.money ? ' money' : '') + '">' + s.value + '</strong>' +
          '<span class="stat-label">' + s.label + '</span>' +
        '</span>' +
      '</div>'
    )).join('');

    const pending = list
      .filter((b) => b.status === 'menunggu')
      .sort((a, b) => a.createdAt - b.createdAt);

    const root = $('#dash-pending');
    if (!pending.length) {
      root.innerHTML = emptyState('circle-check', 'Tidak ada booking yang menunggu validasi. <strong>Kerja bagus!</strong>');
    } else {
      root.innerHTML = pending.map((bk) => bookingCard(bk, { detailButton: true })).join('');
    }

    refreshIcons($('#bp-dashboard'));
  }

  /* ========================================================
     11. DAFTAR BOOKING (aktif)
     ======================================================== */

  function renderBookingList() {
    const ACTIVE = ['menunggu', 'dikonfirmasi', 'berlangsung'];
    const list = mineBookings()
      .filter((b) => ACTIVE.includes(b.status))
      .sort((a, b) => a.createdAt - b.createdAt);

    const root = $('#booking-list');
    if (!list.length) {
      root.innerHTML = emptyState('inbox',
        'Belum ada booking aktif. Booking pelanggan akan masuk ke sini <strong>otomatis</strong> setelah pembayaran.');
    } else {
      root.innerHTML = list.map((bk) => bookingCard(bk, { detailButton: true })).join('');
    }
    refreshIcons(root);
  }

  /* ========================================================
     12. DETAIL BOOKING + VALIDASI
     ======================================================== */

  function openDetail(id, backPanel) {
    detailId = id;
    detailBack = backPanel || 'bp-bookings';
    showBpPanel('bp-detail');
  }

  function slotConflict(bk) {
    return mineBookings().some((b) =>
      b.id !== bk.id &&
      b.date === bk.date &&
      b.time === bk.time &&
      (b.status === 'dikonfirmasi' || b.status === 'berlangsung')
    );
  }

  function renderDetail() {
    const bk = getBooking(detailId);
    const root = $('#detail-content');
    if (!bk) {
      root.innerHTML = emptyState('triangle-alert', 'Booking tidak ditemukan.');
      refreshIcons(root);
      return;
    }

    const meta = STATUS_META[bk.status] || STATUS_META.menunggu;
    $('#detail-sub').textContent = 'Informasi lengkap pemesanan ' + bk.id;

    let fields =
      '<div class="detail-field"><span>Nama Pelanggan</span><strong>' + esc(bk.customer) + '</strong></div>' +
      '<div class="detail-field"><span>Barber</span><strong>' + esc((findBarber(bk.barberId) || {}).name || '—') + '</strong></div>' +
      '<div class="detail-field"><span>Tanggal</span><strong>' + esc(bookingDateLabel(bk)) + '</strong></div>' +
      '<div class="detail-field"><span>Jam</span><strong>' + esc(bk.time) + '</strong></div>' +
      '<div class="detail-field"><span>Paket Cukur</span><strong>' + esc(bk.packageName) + '</strong></div>' +
      '<div class="detail-field"><span>Total Harga</span><strong class="gold-text">' + rupiah(bk.price) + '</strong></div>' +
      '<div class="detail-field"><span>Metode Pembayaran</span><strong>' + esc(bk.paymentName) + '</strong></div>' +
      '<div class="detail-field"><span>Status Pembayaran</span><strong>' + payBadge(bk.paymentStatus) + '</strong></div>' +
      '<div class="detail-field"><span>Status Booking</span><strong>' + statusBadge(bk.status) + '</strong></div>';

    if (bk.status === 'ditolak' && bk.rejectReason) {
      fields += '<div class="detail-field"><span>Alasan Penolakan</span><strong style="color:#F87171">' + esc(bk.rejectReason) + '</strong></div>';
    }

    /* Aksi sesuai status */
    let actions = '';
    if (bk.status === 'menunggu') {
      actions =
        '<div class="detail-actions">' +
          '<button type="button" class="btn btn-primary" data-action="accept" data-id="' + esc(bk.id) + '">' +
            '<i data-lucide="check" aria-hidden="true"></i> Terima Booking</button>' +
          '<button type="button" class="btn btn-danger" data-action="reject" data-id="' + esc(bk.id) + '">' +
            '<i data-lucide="x" aria-hidden="true"></i> Tolak Booking</button>' +
        '</div>';
    } else if (bk.status === 'dikonfirmasi' || bk.status === 'berlangsung') {
      let btns = '';
      if (bk.paymentCategory === 'tunai' && bk.paymentStatus !== 'lunas') {
        btns += '<button type="button" class="btn btn-ghost" data-action="pay" data-id="' + esc(bk.id) + '">' +
          '<i data-lucide="wallet" aria-hidden="true"></i> Konfirmasi Pembayaran</button>';
      }
      if (bk.status === 'dikonfirmasi') {
        btns += '<button type="button" class="btn btn-primary" data-action="start" data-id="' + esc(bk.id) + '">' +
          '<i data-lucide="play" aria-hidden="true"></i> Mulai Layanan</button>';
      } else {
        btns += '<button type="button" class="btn btn-primary" data-action="finish" data-id="' + esc(bk.id) + '">' +
          '<i data-lucide="check-check" aria-hidden="true"></i> Selesaikan Layanan</button>';
      }
      actions = '<div class="detail-actions">' + btns + '</div>';
    } else if (bk.status === 'ditolak') {
      let note = '<div class="status-note note-ditolak" style="margin-top:22px">' +
        '<i data-lucide="triangle-alert" aria-hidden="true"></i>' +
        '<span>Booking ini <strong>ditolak</strong>. Alasan: <strong>' + esc(bk.rejectReason || '—') + '</strong></span></div>';
      if (bk.paymentCategory === 'non-tunai') {
        note += '<div class="refund-box"><i data-lucide="undo-2" aria-hidden="true"></i><div>' +
          '<strong>Pengembalian dana (simulasi)</strong>' +
          '<span>' + rupiah(bk.price) + ' via ' + esc(bk.paymentName) + ' — Diproses (Simulasi)</span></div></div>';
      }
      actions = note;
    } else if (bk.status === 'selesai') {
      actions = '<div class="status-note note-selesai" style="margin-top:22px">' +
        '<i data-lucide="circle-check" aria-hidden="true"></i>' +
        '<span>Layanan <strong>selesai</strong>' +
        (bk.paymentStatus === 'lunas' ? ' dan pembayaran diterima — masuk perhitungan pendapatan.' : '. Pembayaran belum dikonfirmasi.') +
        '</span></div>';
    }

    const terminal = bk.status !== 'menunggu';
    const info = terminal
      ? '<div class="detail-info"><i data-lucide="info" aria-hidden="true"></i>' +
        '<span>Booking yang sudah <strong>' + esc(meta.label.toLowerCase()) + '</strong> tidak dapat divalidasi ulang.</span></div>'
      : '';

    root.innerHTML =
      '<div class="detail-panel">' +
        '<div class="detail-top">' +
          '<span class="booking-id">' + esc(bk.id) + '</span>' +
          '<span class="detail-badges">' + statusBadge(bk.status) + payBadge(bk.paymentStatus) + '</span>' +
        '</div>' +
        '<div class="detail-grid">' + fields + '</div>' +
        info +
        actions +
      '</div>';

    refreshIcons(root);
  }

  /* ---- Aksi validasi & status layanan ---- */

  function acceptBooking(id) {
    const bk = getBooking(id);
    if (!bk || bk.status !== 'menunggu') return;

    if (slotConflict(bk)) {
      toast('Slot jam ' + bk.time + ' tanggal ' + bookingDateLabel(bk) + ' sudah terisi booking lain.', 'error');
      return;
    }

    openModal({
      title: 'Terima booking ini?',
      body: '<p>Booking <strong>' + esc(bk.id) + '</strong> dari <strong>' + esc(bk.customer) + '</strong> ' +
        '(' + esc(bookingDateLabel(bk)) + ' · ' + esc(bk.time) + ') akan dikonfirmasi dan masuk ke jadwalmu.</p>',
      confirmText: 'Terima Booking',
      onConfirm: () => {
        if (slotConflict(bk)) {
          toast('Slot sudah terisi — booking tidak dapat diterima.', 'error');
          return;
        }
        bk.status = 'dikonfirmasi';
        saveBookings();
        renderAllBp();
        toast('Booking dikonfirmasi dan masuk ke jadwal.', 'success');
      }
    });
  }

  function rejectBooking(id) {
    const bk = getBooking(id);
    if (!bk || bk.status !== 'menunggu') return;

    openModal({
      title: 'Tolak booking ini?',
      danger: true,
      confirmText: 'Tolak Booking',
      body:
        '<p>Booking <strong>' + esc(bk.id) + '</strong> dari <strong>' + esc(bk.customer) + '</strong>. ' +
        'Pilih atau tulis alasan penolakan (wajib):</p>' +
        '<div class="reject-chips">' +
          REJECT_REASONS.map((r) => '<button type="button" class="reject-chip" data-reason="' + esc(r) + '">' + esc(r) + '</button>').join('') +
        '</div>' +
        '<textarea class="reject-textarea" id="reject-reason" placeholder="Tulis alasan lainnya..." aria-label="Alasan penolakan"></textarea>' +
        '<p class="field-error" id="reject-error" role="alert"></p>',
      onOpen: () => {
        const ta = $('#reject-reason');
        $$('.reject-chip').forEach((chip) => {
          chip.addEventListener('click', () => {
            $$('.reject-chip').forEach((c) => c.classList.remove('selected'));
            chip.classList.add('selected');
            ta.value = chip.dataset.reason;
            ta.classList.remove('invalid');
            $('#reject-error').textContent = '';
          });
        });
        ta.addEventListener('input', () => {
          ta.classList.remove('invalid');
          $('#reject-error').textContent = '';
        });
      },
      onConfirm: () => {
        const ta = $('#reject-reason');
        const reason = ta ? ta.value.trim() : '';
        if (!reason) {
          if (ta) ta.classList.add('invalid');
          $('#reject-error').textContent = 'Alasan penolakan wajib diisi.';
          return false;
        }
        bk.status = 'ditolak';
        bk.rejectReason = reason;
        saveBookings();
        renderAllBp();
        toast('Booking ditolak. Alasan tersimpan.', 'success');
      }
    });
  }

  function startService(id) {
    const bk = getBooking(id);
    if (!bk || bk.status !== 'dikonfirmasi') return;
    bk.status = 'berlangsung';
    saveBookings();
    renderAllBp();
    toast('Layanan dimulai — sedang berlangsung.', 'info');
  }

  function finishService(id) {
    const bk = getBooking(id);
    if (!bk || bk.status !== 'berlangsung') return;
    bk.status = 'selesai';
    saveBookings();
    renderAllBp();
    toast('Layanan selesai. Booking masuk ke riwayat.', 'success');
  }

  function confirmPayment(id) {
    const bk = getBooking(id);
    if (!bk || bk.paymentCategory !== 'tunai' || bk.paymentStatus === 'lunas') return;
    openModal({
      title: 'Konfirmasi pembayaran tunai?',
      body: '<p>Pastikan pelanggan <strong>' + esc(bk.customer) + '</strong> sudah membayar <strong>' +
        rupiah(bk.price) + '</strong> secara tunai.</p>',
      confirmText: 'Konfirmasi Pembayaran',
      onConfirm: () => {
        bk.paymentStatus = 'lunas';
        saveBookings();
        renderAllBp();
        toast('Pembayaran tunai dikonfirmasi.', 'success');
      }
    });
  }

  /* ========================================================
     13. JADWAL SAYA
     ======================================================== */

  function renderJadwal() {
    const list = mineBookings().slice().sort((a, b) => {
      if (a.date !== b.date) return a.date < b.date ? -1 : 1;
      return a.time < b.time ? -1 : 1;
    });

    const root = $('#jadwal-content');
    if (!list.length) {
      root.innerHTML = emptyState('calendar-x', 'Belum ada jadwal booking.');
      refreshIcons(root);
      return;
    }

    const groups = {};
    list.forEach((b) => {
      if (!groups[b.date]) groups[b.date] = [];
      groups[b.date].push(b);
    });

    root.innerHTML = Object.keys(groups).sort().map((date) => {
      const dayBookings = groups[date];
      const rows = dayBookings.map((bk) => {
        const meta = STATUS_META[bk.status] || STATUS_META.menunggu;
        const reason = bk.status === 'ditolak' && bk.rejectReason
          ? '<span class="jrow-reason">Alasan: ' + esc(bk.rejectReason) + '</span>' : '';
        return (
          '<div class="jrow jrow-' + bk.status + '">' +
            '<span class="jrow-time">' + esc(bk.time) + '</span>' +
            '<span class="jrow-info">' +
              '<strong>' + esc(bk.customer) + '</strong>' +
              '<span>' + esc(bk.packageName) + ' · ' + esc(bk.paymentName) + ' · ' + esc(bk.id) + '</span>' +
              reason +
            '</span>' +
            statusBadge(bk.status) +
          '</div>'
        );
      }).join('');

      return (
        '<div class="jadwal-day">' +
          '<h2 class="jadwal-day-head"><i data-lucide="calendar" aria-hidden="true"></i>' +
            esc(labelFromISO(date)) + ' <small>' + dayBookings.length + ' booking</small></h2>' +
          rows +
        '</div>'
      );
    }).join('');

    refreshIcons(root);
  }

  /* ========================================================
     14. RIWAYAT BOOKING (filter + pencarian + pendapatan)
     ======================================================== */

  function renderRiwayat() {
    const all = mineBookings().filter((b) => b.status === 'selesai' || b.status === 'ditolak');

    $('#riwayat-revenue').textContent = rupiah(revenueOf(all));

    const q = ($('#f-search').value || '').trim().toLowerCase();
    const fDate = $('#f-date').value || '';
    const fStatus = $('#f-status').value || '';
    const fPkg = $('#f-package').value || '';

    const list = all
      .filter((b) => !q || b.customer.toLowerCase().includes(q))
      .filter((b) => !fDate || b.date === fDate)
      .filter((b) => !fStatus || b.status === fStatus)
      .filter((b) => !fPkg || b.packageId === fPkg)
      .sort((a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : (a.createdAt < b.createdAt ? 1 : -1)));

    const root = $('#riwayat-list');
    if (!list.length) {
      root.innerHTML = emptyState('search-x', all.length
        ? 'Tidak ada riwayat yang cocok dengan filter.'
        : 'Belum ada riwayat booking. Riwayat muncul setelah layanan <strong>selesai</strong> atau <strong>ditolak</strong>.');
    } else {
      root.innerHTML = list.map((bk) => bookingCard(bk, { detailButton: true })).join('');
    }
    refreshIcons(root);
  }

  function resetFilters() {
    $('#f-search').value = '';
    $('#f-date').value = '';
    $('#f-status').value = '';
    $('#f-package').value = '';
    renderRiwayat();
  }

  /* ========================================================
     15. LOGIN & ROLE
     ======================================================== */

  function setRole(role) {
    selectedRole = role;
    $$('.role-card').forEach((card) => {
      const on = card.dataset.role === role;
      card.classList.toggle('active', on);
      card.setAttribute('aria-pressed', String(on));
    });
    $('#demo-hint').hidden = role !== 'barber';
    $('#login-error').textContent = '';
    $('#username-error').textContent = '';
    $('#password-error').textContent = '';
    $('#username').value = '';
    $('#password').value = '';
    $('#username-wrap').classList.remove('error');
    $('#password-wrap').classList.remove('error');
  }

  function showFieldError(wrapId, msgId, message) {
    $(wrapId).classList.add('error');
    $(msgId).textContent = message;
  }

  function clearFieldError(wrapId, msgId) {
    $(wrapId).classList.remove('error');
    $(msgId).textContent = '';
  }

  function handleLogin(e) {
    e.preventDefault();

    const username = $('#username').value.trim();
    const password = $('#password').value;
    let valid = true;

    clearFieldError('#username-wrap', '#username-error');
    clearFieldError('#password-wrap', '#password-error');
    $('#login-error').textContent = '';

    if (!username) {
      showFieldError('#username-wrap', '#username-error', 'Username wajib diisi.');
      valid = false;
    }
    if (!password) {
      showFieldError('#password-wrap', '#password-error', 'Password wajib diisi.');
      valid = false;
    }
    if (!valid) return;

    if (selectedRole === 'barber') {
      const acc = BARBER_ACCOUNTS.find((a) =>
        a.username.toLowerCase() === username.toLowerCase() && a.password === password
      );
      if (!acc) {
        $('#login-error').textContent = 'Username atau password barber salah. Lihat akun demo di atas.';
        return;
      }
      state.role = 'barber';
      state.user = (findBarber(acc.barberId) || {}).name || username;
      state.activeBarberId = acc.barberId;
      state.page = 'bp-dashboard';
      save();
      showBarberApp('bp-dashboard');
      toast('Selamat datang, ' + state.user + '!', 'success');
      return;
    }

    /* Pelanggan */
    state.role = 'pelanggan';
    state.user = username;
    state.activeBarberId = null;
    state.page = 'page-barber';
    save();
    renderBarbers();
    goTo('page-barber');
  }

  /* ========================================================
     16. EVENT BINDING
     ======================================================== */

  function bindEvents() {
    /* --- Login & role --- */
    $$('.role-card').forEach((card) => {
      card.addEventListener('click', () => setRole(card.dataset.role));
    });
    $('#login-form').addEventListener('submit', handleLogin);
    $('#username').addEventListener('input', () => clearFieldError('#username-wrap', '#username-error'));
    $('#password').addEventListener('input', () => clearFieldError('#password-wrap', '#password-error'));

    /* --- Pemilihan barber --- */
    $('#barber-grid').addEventListener('click', (e) => {
      const card = e.target.closest('[data-barber]');
      if (!card) return;
      state.barberId = card.dataset.barber;
      save();
      renderBarbers();
    });
    $('#btn-next-barber').addEventListener('click', () => {
      if (!state.barberId) return;
      goTo('page-schedule');
    });

    /* --- Pemilihan jadwal --- */
    $('#date-grid').addEventListener('click', (e) => {
      const btn = e.target.closest('[data-date]');
      if (!btn) return;
      state.date = btn.dataset.date;
      save();
      renderDates();
      renderScheduleSummary();
    });
    $('#time-grid').addEventListener('click', (e) => {
      const btn = e.target.closest('[data-time]');
      if (!btn) return;
      state.time = btn.dataset.time;
      save();
      renderTimes();
      renderScheduleSummary();
    });
    $('#btn-back-barber').addEventListener('click', () => goTo('page-barber'));
    $('#btn-next-schedule').addEventListener('click', () => {
      if (!(state.barberId && state.date && state.time)) return;
      goTo('page-package');
    });

    /* --- Pemilihan paket --- */
    $('#package-grid').addEventListener('click', (e) => {
      const card = e.target.closest('[data-package]');
      if (!card) return;
      state.packageId = card.dataset.package;
      save();
      renderPackages();
    });
    $('#btn-back-schedule').addEventListener('click', () => goTo('page-schedule'));
    $('#btn-next-package').addEventListener('click', () => {
      if (!state.packageId) return;
      goTo('page-payment');
    });

    /* --- Pembayaran (simulasi) --- */
    const payClick = (e) => {
      const card = e.target.closest('[data-payment]');
      if (!card) return;
      state.paymentId = card.dataset.payment;
      save();
      renderPayment();
    };
    $('#tunai-grid').addEventListener('click', payClick);
    $('#bank-grid').addEventListener('click', payClick);
    $('#btn-back-package').addEventListener('click', () => goTo('page-package'));

    $('#btn-pay').addEventListener('click', () => {
      if (!(state.barberId && state.date && state.time && state.packageId && state.paymentId)) return;
      const bk = createBooking();
      state.lastBookingId = bk.id;
      save();
      renderSuccess();
      goTo('page-success');
      toast('Booking ' + bk.id + ' berhasil diajukan!', 'success');
    });

    /* --- Sukses & Booking Saya --- */
    $('#btn-home').addEventListener('click', resetBooking);
    $('#btn-mybooking-success').addEventListener('click', openMyBooking);
    $('#btn-mybooking').addEventListener('click', openMyBooking);
    $('#btn-logout-customer').addEventListener('click', logout);

    $('#mybooking-list').addEventListener('click', (e) => {
      const rebook = e.target.closest('[data-rebook]');
      if (!rebook) return;
      const bk = getBooking(rebook.dataset.rebook);
      if (!bk) return;
      state.barberId = bk.barberId;
      state.packageId = bk.packageId;
      state.paymentId = bk.paymentId;
      if (dates.some((d) => d.id === bk.date)) {
        state.date = bk.date;
        state.time = bk.time;
      } else {
        state.date = null;
        state.time = null;
      }
      save();
      renderBarbers();
      renderDates();
      renderTimes();
      renderPackages();
      renderPayment();
      renderScheduleSummary();
      goTo('page-barber');
      toast('Barber ' + ((findBarber(bk.barberId) || {}).name || '') + ' dipilih lagi untuk booking ulang.', 'info');
    });

    /* --- Sidebar barber --- */
    $('#barber-app').addEventListener('click', (e) => {
      const nav = e.target.closest('[data-bp]');
      if (nav) {
        if (nav.dataset.bp === 'logout') logout();
        else showBpPanel(nav.dataset.bp);
        return;
      }

      const detail = e.target.closest('[data-detail]');
      if (detail) {
        const inRiwayat = e.target.closest('#riwayat-list') || e.target.closest('#bp-riwayat');
        openDetail(detail.dataset.detail, inRiwayat ? 'bp-riwayat' : 'bp-bookings');
        return;
      }

      const action = e.target.closest('[data-action]');
      if (action) {
        const id = action.dataset.id;
        if (action.dataset.action === 'accept') acceptBooking(id);
        else if (action.dataset.action === 'reject') rejectBooking(id);
        else if (action.dataset.action === 'start') startService(id);
        else if (action.dataset.action === 'finish') finishService(id);
        else if (action.dataset.action === 'pay') confirmPayment(id);
      }
    });

    $('#btn-detail-back').addEventListener('click', () => showBpPanel(detailBack || 'bp-bookings'));

    /* --- Filter riwayat --- */
    $('#f-search').addEventListener('input', renderRiwayat);
    $('#f-date').addEventListener('change', renderRiwayat);
    $('#f-status').addEventListener('change', renderRiwayat);
    $('#f-package').addEventListener('change', renderRiwayat);
    $('#f-reset').addEventListener('click', resetFilters);

    /* --- Modal --- */
    bindModalEvents();
  }

  /* ========================================================
     17. INIT
     ======================================================== */

  function init() {
    dates = buildDates();
    load();
    loadBookings();
    sanitize();

    renderBarbers();
    renderDates();
    renderTimes();
    renderScheduleSummary();
    renderPackages();
    renderPayment();
    renderSuccess();
    renderMyBooking();
    bindEvents();
    refreshIcons();

    if (state.role === 'barber' && state.activeBarberId) {
      showBarberApp(state.page);
    } else if (state.role === 'pelanggan' && state.user) {
      goTo(state.page.startsWith('bp-') ? 'page-barber' : state.page);
    } else {
      goTo('page-login');
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
