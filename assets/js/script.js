/* =========================================================
   book.barber — script.js
   Mockup frontend interaktif:
   - Tanpa backend, database, API, maupun payment gateway
   - Data pilihan disimpan di Local Storage
   ========================================================= */

(function () {
  'use strict';

  /* ---------------------------------------------------------
     Dummy data
     --------------------------------------------------------- */
  const BARBERS = [
    { id: 'thorfinn', name: 'Thorfinn', spec: 'Spesialis fade & tapper', rating: 4.9, img: 'assets/img/thorfinn.jpg' },
    { id: 'guts',     name: 'Guts',     spec: 'Gaya klasik & rapi jenggot', rating: 4.9, img: 'assets/img/guts.jpg' },
    { id: 'musashi',  name: 'Musashi',  spec: 'Gaya modern & textured',   rating: 4.9, img: 'assets/img/musashi.jpg' }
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
      features: ['Semua layanan paket Standar.', 'Styling pomade.', 'Pijat kepala.', 'Rapikan alis.']
    },
    {
      id: 'gold',
      name: 'Gold',
      price: 75000,
      features: ['Semua layanan paket Premium.', 'Hair spa.', 'Cukur kumis dan jenggot.', 'Hot towel.', 'Pijat bahu.']
    }
  ];

  const TIMES = ['10.00', '11.00', '13.00', '14.00', '15.00', '16.00'];

  const PAY_TUNAI = [
    { id: 'tunai', name: 'Tunai', desc: 'Bayar langsung di barbershop', icon: 'banknote', category: 'tunai' }
  ];

  const PAY_NON_TUNAI = [
    { id: 'bca',     name: 'BCA',     desc: 'Transfer bank BCA',              icon: 'building-2', category: 'non-tunai' },
    { id: 'bri',     name: 'BRI',     desc: 'Transfer bank BRI',              icon: 'building-2', category: 'non-tunai' },
    { id: 'mandiri', name: 'Mandiri', desc: 'Transfer bank Mandiri',          icon: 'building-2', category: 'non-tunai' },
    { id: 'qris',    name: 'QRIS',    desc: 'GoPay, OVO, DANA & ShopeePay',  icon: 'qr-code',    category: 'non-tunai' }
  ];

  const ALL_PAYMENTS = PAY_TUNAI.concat(PAY_NON_TUNAI);

  const DAYS = ['Minggu', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'];
  const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];

  const STORAGE_KEY = 'bookbarber:booking-v1';
  const PAGE_ORDER = ['page-barber', 'page-schedule', 'page-package', 'page-payment', 'page-success'];

  const DEFAULT_STATE = {
    user: '',
    page: 'page-login',
    barberId: null,
    dateId: null,
    dateLabel: '',
    time: null,
    packageId: null,
    paymentId: null
  };

  /* ---------------------------------------------------------
     State
     --------------------------------------------------------- */
  let state = Object.assign({}, DEFAULT_STATE);
  let dates = [];

  /* ---------------------------------------------------------
     Helpers
     --------------------------------------------------------- */
  const $ = (selector) => document.querySelector(selector);
  const $$ = (selector) => Array.from(document.querySelectorAll(selector));

  const rupiah = (value) => 'Rp' + Number(value).toLocaleString('id-ID');

  const findBarber = (id) => BARBERS.find((b) => b.id === id) || null;
  const findPackage = (id) => PACKAGES.find((p) => p.id === id) || null;
  const findPayment = (id) => ALL_PAYMENTS.find((p) => p.id === id) || null;

  /** Render ulang ikon Lucide (aman jika CDN gagal dimuat). */
  function refreshIcons() {
    const lib = window.lucide;
    if (lib && typeof lib.createIcons === 'function' && lib.icons) {
      lib.createIcons({ icons: lib.icons });
    }
  }

  function save() {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch (err) {
      /* Local Storage tidak tersedia — abaikan, prototipe tetap jalan */
    }
  }

  function load() {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (!raw) return;
      const parsed = JSON.parse(raw);
      if (parsed && typeof parsed === 'object') {
        state = Object.assign({}, DEFAULT_STATE, parsed);
      }
    } catch (err) {
      try { window.localStorage.removeItem(STORAGE_KEY); } catch (e2) { /* abaikan */ }
      state = Object.assign({}, DEFAULT_STATE);
    }
  }

  /**7 hari ke depan (hari ini + 6 hari berikutnya). */
  function buildDates() {
    const list = [];
    const now = new Date();
    for (let i = 0; i < 7; i++) {
      const d = new Date(now.getFullYear(), now.getMonth(), now.getDate() + i);
      const iso =
        d.getFullYear() + '-' +
        String(d.getMonth() + 1).padStart(2, '0') + '-' +
        String(d.getDate()).padStart(2, '0');
      list.push({
        id: iso,
        day: DAYS[d.getDay()],
        num: d.getDate(),
        mon: MONTHS[d.getMonth()],
        label: DAYS[d.getDay()] + ', ' + d.getDate() + ' ' + MONTHS[d.getMonth()] + ' ' + d.getFullYear()
      });
    }
    return list;
  }

  /** Bersihkan data tersimpan yang sudah tidak valid. */
  function sanitize() {
    if (typeof state.user !== 'string') state.user = '';
    if (!findBarber(state.barberId)) state.barberId = null;

    const validDate = dates.find((d) => d.id === state.dateId);
    if (validDate) {
      state.dateLabel = validDate.label;
    } else {
      state.dateId = null;
      state.dateLabel = '';
    }

    if (TIMES.indexOf(state.time) === -1) state.time = null;
    if (!findPackage(state.packageId)) state.packageId = null;
    if (!findPayment(state.paymentId)) state.paymentId = null;

    if (typeof state.page !== 'string' || !document.getElementById(state.page)) {
      state.page = 'page-login';
    }
  }

  /* ---------------------------------------------------------
     Render
     --------------------------------------------------------- */
  function renderBarbers() {
    $('#barber-grid').innerHTML = BARBERS.map((b) => `
      <button type="button" class="barber-card" data-barber="${b.id}" aria-pressed="false">
        <span class="selected-badge"><i data-lucide="check" aria-hidden="true"></i></span>
        <img class="barber-avatar" src="${b.img}" alt="Foto profil ${b.name}" />
        <span class="barber-info">
          <span class="barber-name">${b.name}</span>
          <span class="barber-spec">${b.spec}</span>
        </span>
        <span class="rating"><i data-lucide="star" aria-hidden="true"></i>${b.rating.toFixed(1)}</span>
      </button>`).join('');
  }

  function renderDates() {
    $('#date-grid').innerHTML = dates.map((d) => `
      <button type="button" class="date-card" data-date="${d.id}" aria-pressed="false">
        <span class="date-day">${d.day}</span>
        <span class="date-num">${d.num}</span>
        <span class="date-mon">${d.mon}</span>
      </button>`).join('');
  }

  function renderTimes() {
    $('#time-grid').innerHTML = TIMES.map((t) => `
      <button type="button" class="time-chip" data-time="${t}" aria-pressed="false">
        <i data-lucide="clock" aria-hidden="true"></i>${t}
      </button>`).join('');
  }

  function renderPackages() {
    $('#package-grid').innerHTML = PACKAGES.map((p) => `
      <button type="button" class="package-card" data-package="${p.id}" aria-pressed="false">
        <span class="selected-badge"><i data-lucide="check" aria-hidden="true"></i></span>
        <span class="package-name">${p.name}</span>
        <span class="package-price">${rupiah(p.price)}</span>
        <span class="divider"></span>
        <span class="package-features">
          ${p.features.map((f) => `<span class="feature"><i data-lucide="check" aria-hidden="true"></i>${f}</span>`).join('')}
        </span>
      </button>`).join('');
  }

  function renderPayments() {
    const card = (m) => `
      <button type="button" class="pay-card" data-payment="${m.id}" aria-pressed="false">
        <span class="pay-icon"><i data-lucide="${m.icon}" aria-hidden="true"></i></span>
        <span class="pay-info">
          <span class="pay-name">${m.name}</span>
          <span class="pay-desc">${m.desc}</span>
        </span>
        <span class="pay-radio" aria-hidden="true"></span>
      </button>`;

    $('#tunai-grid').innerHTML = PAY_TUNAI.map(card).join('');
    $('#bank-grid').innerHTML = PAY_NON_TUNAI.map(card).join('');
  }

  /* ---------------------------------------------------------
     UI state updates
     --------------------------------------------------------- */
  function syncSelected(selector, dataKey, value) {
    $$(selector).forEach((el) => {
      const active = el.dataset[dataKey] === value;
      el.classList.toggle('selected', active);
      el.setAttribute('aria-pressed', active ? 'true' : 'false');
    });
  }

  function updateSelections() {
    syncSelected('[data-barber]', 'barber', state.barberId);
    syncSelected('[data-date]', 'date', state.dateId);
    syncSelected('[data-time]', 'time', state.time);
    syncSelected('[data-package]', 'package', state.packageId);
    syncSelected('[data-payment]', 'payment', state.paymentId);
  }

  function updateHints() {
    $('#barber-hint').hidden = !!state.barberId;
    $('#package-hint').hidden = !!state.packageId;
  }

  function updateButtons() {
    $('#btn-next-barber').disabled = !state.barberId;
    $('#btn-next-schedule').disabled = !(state.dateId && state.time);
    $('#btn-next-package').disabled = !state.packageId;

    const payBtn = $('#btn-pay');
    const pkg = findPackage(state.packageId);
    const payment = findPayment(state.paymentId);

    payBtn.disabled = !state.paymentId;

    if (payment && payment.category === 'tunai') {
      payBtn.innerHTML = 'Konfirmasi Booking <i data-lucide="check" aria-hidden="true"></i>';
    } else {
      payBtn.innerHTML = 'Bayar ' + rupiah(pkg ? pkg.price : 0) + ' <i data-lucide="wallet" aria-hidden="true"></i>';
    }
  }

  function updateSummaries() {
    const barber = findBarber(state.barberId);
    const pkg = findPackage(state.packageId);
    const payment = findPayment(state.paymentId);

    /* Ringkasan halaman jadwal */
    $('#sch-barber').textContent = barber ? barber.name : 'Belum dipilih';
    $('#sch-date').textContent = state.dateLabel || 'Belum dipilih';
    $('#sch-time').textContent = state.time || 'Belum dipilih';

    /* Ringkasan halaman pembayaran */
    $('#pay-barber').textContent = barber ? barber.name : '—';
    $('#pay-datetime').textContent = (state.dateLabel || '—') + (state.time ? ' · ' + state.time : '');
    $('#pay-package').textContent = pkg ? pkg.name + ' — ' + rupiah(pkg.price) : '—';
    $('#pay-method').textContent = payment ? payment.name : 'Belum dipilih';
    $('#pay-total').textContent = rupiah(pkg ? pkg.price : 0);
  }

  function renderSuccess() {
    const barber = findBarber(state.barberId);
    const pkg = findPackage(state.packageId);
    const payment = findPayment(state.paymentId);

    $('#ok-barber').textContent = barber ? barber.name : '—';
    $('#ok-package').textContent = pkg ? pkg.name + ' — ' + rupiah(pkg.price) : '—';
    $('#ok-datetime').textContent = [state.dateLabel, state.time].filter(Boolean).join(' · ') || '—';
    $('#ok-method').textContent = payment ? payment.name : '—';
    $('#ok-total').textContent = rupiah(pkg ? pkg.price : 0);
  }

  function updateProgress(pageId) {
    const index = PAGE_ORDER.indexOf(pageId);

    $$('.progress-step').forEach((step, i) => {
      const done = index > -1 && i < index;
      const active = index > -1 && i === index;

      step.classList.toggle('done', done);
      step.classList.toggle('active', active);

      if (active) step.setAttribute('aria-current', 'step');
      else step.removeAttribute('aria-current');
    });
  }

  function refreshPageUI() {
    updateSelections();
    updateHints();
    updateButtons();
    updateSummaries();
    refreshIcons();
  }

  /* ---------------------------------------------------------
     Navigasi antar halaman
     --------------------------------------------------------- */
  function goTo(pageId) {
    const target = document.getElementById(pageId);
    if (!target) return;

    $$('.page').forEach((page) => page.classList.toggle('active', page === target));
    $('#app-header').hidden = pageId === 'page-login';

    state.page = pageId;
    save();

    if (pageId === 'page-success') renderSuccess();

    updateProgress(pageId);
    refreshPageUI();

    window.scrollTo({ top: 0, behavior: 'smooth' });

    const heading = target.querySelector('h1');
    if (heading) {
      heading.setAttribute('tabindex', '-1');
      try {
        heading.focus({ preventScroll: true });
      } catch (err) {
        heading.focus();
      }
    }
  }

  /** Simpan perubahan pilihan + perbarui UI. */
  function commit() {
    save();
    refreshPageUI();
  }

  function resetBooking() {
    state.barberId = null;
    state.dateId = null;
    state.dateLabel = '';
    state.time = null;
    state.packageId = null;
    state.paymentId = null;
    goTo('page-barber');
  }

  /* ---------------------------------------------------------
     Events
     --------------------------------------------------------- */
  function setFieldError(wrapSelector, errorSelector, message) {
    $(wrapSelector).classList.toggle('invalid', !!message);
    $(errorSelector).textContent = message || '';
  }

  function bindEvents() {
    /* --- Login --- */
    $('#login-form').addEventListener('submit', (event) => {
      event.preventDefault();

      const username = $('#username').value.trim();
      const password = $('#password').value.trim();

      setFieldError('#username-wrap', '#username-error', username ? '' : 'Username tidak boleh kosong.');
      setFieldError('#password-wrap', '#password-error', password ? '' : 'Password tidak boleh kosong.');

      if (!username || !password) return;

      state.user = username;
      goTo('page-barber');
    });

    $('#username').addEventListener('input', () => setFieldError('#username-wrap', '#username-error', ''));
    $('#password').addEventListener('input', () => setFieldError('#password-wrap', '#password-error', ''));

    /* --- Pilihan barber --- */
    $('#barber-grid').addEventListener('click', (event) => {
      const card = event.target.closest('[data-barber]');
      if (!card) return;
      state.barberId = card.dataset.barber;
      commit();
    });

    /* --- Pilihan jadwal --- */
    $('#date-grid').addEventListener('click', (event) => {
      const card = event.target.closest('[data-date]');
      if (!card) return;
      state.dateId = card.dataset.date;
      const picked = dates.find((d) => d.id === state.dateId);
      state.dateLabel = picked ? picked.label : '';
      commit();
    });

    $('#time-grid').addEventListener('click', (event) => {
      const card = event.target.closest('[data-time]');
      if (!card) return;
      state.time = card.dataset.time;
      commit();
    });

    /* --- Pilihan paket --- */
    $('#package-grid').addEventListener('click', (event) => {
      const card = event.target.closest('[data-package]');
      if (!card) return;
      state.packageId = card.dataset.package;
      commit();
    });

    /* --- Pilihan pembayaran --- */
    const onPaymentClick = (event) => {
      const card = event.target.closest('[data-payment]');
      if (!card) return;
      state.paymentId = card.dataset.payment;
      commit();
    };
    $('#tunai-grid').addEventListener('click', onPaymentClick);
    $('#bank-grid').addEventListener('click', onPaymentClick);

    /* --- Navigasi --- */
    $('#btn-next-barber').addEventListener('click', () => {
      if (state.barberId) goTo('page-schedule');
    });
    $('#btn-back-barber').addEventListener('click', () => goTo('page-barber'));

    $('#btn-next-schedule').addEventListener('click', () => {
      if (state.dateId && state.time) goTo('page-package');
    });
    $('#btn-back-schedule').addEventListener('click', () => goTo('page-schedule'));

    $('#btn-next-package').addEventListener('click', () => {
      if (state.packageId) goTo('page-payment');
    });
    $('#btn-back-package').addEventListener('click', () => goTo('page-package'));

    $('#btn-pay').addEventListener('click', () => {
      if (state.paymentId) goTo('page-success');
    });

    $('#btn-home').addEventListener('click', resetBooking);
  }

  /* ---------------------------------------------------------
     Init
     --------------------------------------------------------- */
  function init() {
    dates = buildDates();
    load();
    sanitize();

    renderBarbers();
    renderDates();
    renderTimes();
    renderPackages();
    renderPayments();
    bindEvents();

    let startPage = 'page-login';
    if (state.user) {
      startPage = state.page && state.page !== 'page-login' ? state.page : 'page-barber';
    }

    goTo(startPage);
    refreshIcons();
  }

  init();
})();
