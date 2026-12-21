/**
 * KosMini — Frontend GitHub Pages (Desktop & Mobile)
 * - Mendukung Mode Live (terhubung ke Web App Google Apps Script via fetch JSON POST)
 * - Mendukung Mode Demo otomatis dengan data penghuni lama realistis (bisa langsung dicoba!)
 * - Tidak ada PIN/password admin atau pemilik yang tertulis di file ini.
 */

const API_URL_KEY = 'kosmini_api_url';
const DEMO_KEY = 'kosmini_demo_db_v1';

const state = {
  apiUrl: localStorage.getItem(API_URL_KEY) || '',
  role: 'home', // home | public | tenant_login | tenant | owner_login | owner | admin
  kodeKos: localStorage.getItem('kosmini_kode') || 'KOS-01',
  ownerPin: '',
  ownerTab: 'ringkas',
  tenantAuth: null,
  tenantTab: 'utama',
  adminPin: '',
  publicData: null,
  tenantData: null,
  ownerData: null,
  adminOwners: []
};

// ============================================================
// DATA DEMO (Dipakai otomatis jika URL Apps Script belum diisi)
// ============================================================
function defaultDemoDb() {
  const today = new Date();
  const fmt = d => d.toISOString().slice(0, 10);
  const plusDays = n => { const d = new Date(today); d.setDate(d.getDate() + n); return fmt(d); };

  const rooms = [];
  const types = ['Single Bed', 'Single Bed', 'Double Bed', 'Double Bed', 'Triple Bed'];
  for (let i = 1; i <= 18; i++) {
    rooms.push({
      id_kamar: 'KMR-' + String(i).padStart(2, '0'),
      kode_kos: 'KOS-01',
      nomor_kamar: i,
      tipe_kamar: types[(i - 1) % types.length],
      status: [1, 2, 3, 5, 7, 10].includes(i) ? 'Terisi' : (i === 12 ? 'Perbaikan' : 'Kosong'),
      wifi_user: 'GriyaWidadi-' + String(i).padStart(2, '0'),
      wifi_pass: 'widadi' + (1000 + i),
      catatan: ''
    });
  }

  return {
    owners: [{
      kode_kos: 'KOS-01',
      nama_kos: 'Kost Griya Bangun Widadi',
      alamat: 'Sleman, Yogyakarta',
      email_pemilik: 'pengelola@griyawidadi.id',
      nama_bank: 'BCA',
      no_rekening: '1234567890',
      atas_nama: 'Pengelola Kost Griya Bangun Widadi',
      tarif_tamu_malam: 50000,
      status_aktif: 'Ya',
      email_reminder_aktif: 'Ya',
      email_reminder_hari: 7,
      email_sender_name: 'Kost Griya Bangun Widadi',
      email_reply_to: 'pengelola@griyawidadi.id',
      email_subject: 'Pengingat Pembayaran Kos Kamar {{kamar}}',
      email_template_html: '<p>Halo <b>{{nama}}</b>, sewa kamar <b>{{kamar}}</b> jatuh tempo pada <b>{{jatuh_tempo}}</b> sebesar <b>{{nominal}}</b>. Transfer ke <b>{{bank}}</b> {{rekening}} a.n. {{atas_nama}}.</p>'
    }],
    prices: [
      { kode_kos: 'KOS-01', tipe_kamar: 'Single Bed', harga_3bln: 2100000, harga_6bln: 4000000, harga_1thn: 7800000 },
      { kode_kos: 'KOS-01', tipe_kamar: 'Double Bed', harga_3bln: 2850000, harga_6bln: 5500000, harga_1thn: 10500000 },
      { kode_kos: 'KOS-01', tipe_kamar: 'Triple Bed', harga_3bln: 3600000, harga_6bln: 6900000, harga_1thn: 13200000 }
    ],
    rooms,
    tenants: [
      { id_penghuni: 'T-01', kode_kos: 'KOS-01', id_kamar: 'KMR-01', nomor_kamar: 1, tipe_kamar: 'Single Bed', email: 'nina@contoh.id', nama_lengkap: 'Nina Kartika', no_hp: '081223344551', alamat_asal: 'Purwokerto', file_ktp_url: '', nama_ortu: 'Hendra Wijaya', no_hp_ortu: '081223344500', tgl_masuk: plusDays(-85), sistem_bayar: '3bln', bawa_motor: 'Iya', plat_motor: 'R 4821 AB', locked_price: 2100000, tgl_jatuh_tempo: plusDays(5), status: 'Aktif' },
      { id_penghuni: 'T-02', kode_kos: 'KOS-01', id_kamar: 'KMR-02', nomor_kamar: 2, tipe_kamar: 'Single Bed', email: 'bagas@contoh.id', nama_lengkap: 'Bagas Pratama', no_hp: '081334455662', alamat_asal: 'Solo', file_ktp_url: '', nama_ortu: 'Siti Aminah', no_hp_ortu: '081334455600', tgl_masuk: plusDays(-185), sistem_bayar: '6bln', bawa_motor: 'Iya', plat_motor: 'AD 2210 XY', locked_price: 4000000, tgl_jatuh_tempo: plusDays(-2), status: 'Aktif' },
      { id_penghuni: 'T-03', kode_kos: 'KOS-01', id_kamar: 'KMR-03', nomor_kamar: 3, tipe_kamar: 'Double Bed', email: 'dina@contoh.id', nama_lengkap: 'Dina Maharani', no_hp: '085612341234', alamat_asal: 'Bandung', file_ktp_url: '', nama_ortu: 'Dedi Kurnia', no_hp_ortu: '085612341200', tgl_masuk: plusDays(-40), sistem_bayar: '1thn', bawa_motor: 'Tidak', plat_motor: 'Tidak Membawa', locked_price: 10500000, tgl_jatuh_tempo: plusDays(325), status: 'Aktif' },
      { id_penghuni: 'T-04', kode_kos: 'KOS-01', id_kamar: 'KMR-05', nomor_kamar: 5, tipe_kamar: 'Triple Bed', email: 'raka@contoh.id', nama_lengkap: 'Raka Saputra', no_hp: '082144556677', alamat_asal: 'Semarang', file_ktp_url: '', nama_ortu: 'Bambang S', no_hp_ortu: '082144556600', tgl_masuk: plusDays(-20), sistem_bayar: '3bln', bawa_motor: 'Iya', plat_motor: 'H 5512 ZQ', locked_price: 3600000, tgl_jatuh_tempo: plusDays(70), status: 'Aktif' },
      { id_penghuni: 'T-05', kode_kos: 'KOS-01', id_kamar: 'KMR-07', nomor_kamar: 7, tipe_kamar: 'Single Bed', email: 'putri@contoh.id', nama_lengkap: 'Putri Handayani', no_hp: '087899887766', alamat_asal: 'Magelang', file_ktp_url: '', nama_ortu: 'Wahyudi', no_hp_ortu: '087899887700', tgl_masuk: plusDays(-3), sistem_bayar: '3bln', bawa_motor: 'Iya', plat_motor: 'AA 3341 KL', locked_price: 2100000, tgl_jatuh_tempo: plusDays(87), status: 'Menunggu ACC' }
    ],
    payments: [
      { id_bayar: 'BYR-01', kode_kos: 'KOS-01', id_penghuni: 'T-01', nomor_kamar: 1, jenis: 'Sewa', nominal: 2100000, periode: '3bln', tgl_bayar: plusDays(-85), status: 'Lunas', bukti_transfer_url: '' },
      { id_bayar: 'BYR-02', kode_kos: 'KOS-01', id_penghuni: 'T-03', nomor_kamar: 3, jenis: 'Sewa', nominal: 10500000, periode: '1thn', tgl_bayar: plusDays(-40), status: 'Lunas', bukti_transfer_url: '' },
      { id_bayar: 'BYR-03', kode_kos: 'KOS-01', id_penghuni: 'T-02', nomor_kamar: 2, jenis: 'Sewa', nominal: 4000000, periode: 'Perpanjang 6bln', tgl_bayar: fmt(today), status: 'Menunggu ACC', bukti_transfer_url: '' }
    ],
    guests: [
      { id_tamu: 'TM-01', kode_kos: 'KOS-01', id_penghuni: 'T-01', nomor_kamar: 1, nama_tamu: 'Adik Nina', jumlah_malam: 2, total_biaya: 100000, status_bayar: 'Lunas' }
    ],
    expenses: [
      { id_keluar: 'OUT-01', kode_kos: 'KOS-01', tanggal: plusDays(-10), kategori: 'Listrik & Air', nominal: 1450000, catatan: 'Tagihan bulan berjalan' },
      { id_keluar: 'OUT-02', kode_kos: 'KOS-01', tanggal: plusDays(-5), kategori: 'WiFi Indihome', nominal: 450000, catatan: 'Paket 100 Mbps' }
    ],
    complaints: [
      { id_keluhan: 'KLH-01', kode_kos: 'KOS-01', id_penghuni: 'T-04', nomor_kamar: 5, pesan: 'Keran wastafel agak menetes', tgl_lapor: plusDays(-2), status: 'Baru' }
    ]
  };
}

function getDemoDb() {
  const raw = localStorage.getItem(DEMO_KEY);
  if (!raw) {
    const db = defaultDemoDb();
    localStorage.setItem(DEMO_KEY, JSON.stringify(db));
    return db;
  }
  return JSON.parse(raw);
}
function saveDemoDb(db) {
  localStorage.setItem(DEMO_KEY, JSON.stringify(db));
}

// ============================================================
// HELPER UMUM & API CLIENT (fetch ke Apps Script / fallback demo)
// ============================================================
function rp(n) { return 'Rp' + Number(n || 0).toLocaleString('id-ID'); }
function toast(msg) {
  const el = document.getElementById('toast');
  el.textContent = msg;
  el.style.display = 'block';
  clearTimeout(window._toastT);
  window._toastT = setTimeout(() => el.style.display = 'none', 3200);
}

function updateModeBadges() {
  const label = state.apiUrl ? 'Terhubung Sheets' : 'Mode Demo';
  document.getElementById('modeBadge').textContent = label;
  document.getElementById('modeBadgeMobile').textContent = label;
}

function openApiDialog() {
  document.getElementById('apiUrlInput').value = state.apiUrl;
  document.getElementById('apiDialog').showModal();
}

function saveApiUrl(e) {
  e.preventDefault();
  const url = document.getElementById('apiUrlInput').value.trim();
  state.apiUrl = url;
  if (url) localStorage.setItem(API_URL_KEY, url);
  else localStorage.removeItem(API_URL_KEY);
  document.getElementById('apiDialog').close();
  updateModeBadges();
  toast(url ? 'URL Google Apps Script disimpan.' : 'Kembali ke Mode Demo.');
  return false;
}

function clearApiUrl() {
  state.apiUrl = '';
  localStorage.removeItem(API_URL_KEY);
  document.getElementById('apiUrlInput').value = '';
  document.getElementById('apiDialog').close();
  updateModeBadges();
  toast('Berhasil beralih ke Mode Demo.');
}

async function callApi(action, ...args) {
  if (!state.apiUrl) return callDemo(action, args);
  const res = await fetch(state.apiUrl, {
    method: 'POST',
    headers: { 'Content-Type': 'text/plain;charset=utf-8' }, // hindari preflight CORS di Apps Script
    body: JSON.stringify({ action, args })
  });
  const json = await res.json();
  if (!json.ok) throw new Error(json.error || 'Terjadi kesalahan server.');
  return json.data;
}

function callDemo(action, args) {
  const db = getDemoDb();
  const kode = String(args[0] || state.kodeKos || 'KOS-01').toUpperCase();
  const owner = db.owners.find(o => o.kode_kos === kode) || db.owners[0];

  if (action === 'apiGetPublicKosData') {
    if (!owner || owner.status_aktif !== 'Ya') throw new Error('Kode kos tidak ditemukan.');
    return {
      kos: owner,
      prices: db.prices.filter(p => p.kode_kos === owner.kode_kos),
      rooms: db.rooms.filter(r => r.kode_kos === owner.kode_kos && r.status === 'Kosong')
    };
  }
  if (action === 'apiRegisterTenant') {
    const p = args[0];
    const room = db.rooms.find(r => String(r.nomor_kamar) === String(p.nomor_kamar));
    const pr = db.prices.find(x => x.tipe_kamar === (room ? room.tipe_kamar : 'Single Bed'));
    const locked = p.sistem_bayar === '6bln' ? pr.harga_6bln : (p.sistem_bayar === '1thn' ? pr.harga_1thn : pr.harga_3bln);
    db.tenants.unshift({
      id_penghuni: 'T-' + Date.now(), kode_kos: owner.kode_kos,
      id_kamar: room.id_kamar, nomor_kamar: room.nomor_kamar, tipe_kamar: room.tipe_kamar,
      email: p.email, nama_lengkap: p.nama_lengkap, no_hp: p.no_hp, alamat_asal: p.alamat_asal,
      file_ktp_url: '', nama_ortu: p.nama_ortu, no_hp_ortu: p.no_hp_ortu,
      tgl_masuk: p.tgl_masuk, sistem_bayar: p.sistem_bayar, bawa_motor: p.bawa_motor,
      plat_motor: p.bawa_motor === 'Iya' ? (p.plat_motor || '-') : 'Tidak Membawa',
      locked_price: locked, tgl_jatuh_tempo: p.tgl_masuk, status: 'Menunggu ACC'
    });
    saveDemoDb(db);
    return { ok: true, pesan: 'Mode Demo: pendaftaran masuk ke daftar Menunggu ACC.' };
  }
  if (action === 'apiTenantLogin' || action === 'apiGetTenantDashboard') {
    const t = db.tenants.find(x => x.status === 'Aktif') || db.tenants[0];
    const room = db.rooms.find(r => r.id_kamar === t.id_kamar) || {};
    return {
      kos: owner, tenant: t,
      wifi: { wifi_user: room.wifi_user || '-', wifi_pass: room.wifi_pass || '-' },
      payments: db.payments.filter(p => p.id_penghuni === t.id_penghuni),
      guests: db.guests.filter(g => g.id_penghuni === t.id_penghuni),
      complaints: db.complaints.filter(c => c.id_penghuni === t.id_penghuni)
    };
  }
  if (action === 'apiUploadPaymentProof') {
    const p = args[0];
    const t = db.tenants.find(x => x.id_penghuni === p.id_penghuni);
    db.payments.unshift({
      id_bayar: 'BYR-' + Date.now(), kode_kos: owner.kode_kos, id_penghuni: t.id_penghuni,
      nomor_kamar: t.nomor_kamar, jenis: 'Sewa', nominal: Number(p.nominal),
      periode: p.periode, tgl_bayar: new Date().toISOString().slice(0, 10), status: 'Menunggu ACC', bukti_transfer_url: ''
    });
    saveDemoDb(db);
    return { ok: true, pesan: 'Mode Demo: bukti transfer dikirim.' };
  }
  if (action === 'apiSubmitComplaint') {
    const p = args[0];
    const t = db.tenants.find(x => x.id_penghuni === p.id_penghuni);
    db.complaints.unshift({
      id_keluhan: 'KLH-' + Date.now(), kode_kos: owner.kode_kos, id_penghuni: t.id_penghuni,
      nomor_kamar: t.nomor_kamar, pesan: p.pesan, tgl_lapor: new Date().toISOString().slice(0, 10), status: 'Baru'
    });
    saveDemoDb(db);
    return { ok: true, pesan: 'Mode Demo: keluhan terkirim.' };
  }
  if (action === 'apiOwnerLogin' || action === 'apiGetOwnerDashboard') {
    return { owner, prices: db.prices, rooms: db.rooms, tenants: db.tenants, payments: db.payments, guests: db.guests, expenses: db.expenses, complaints: db.complaints };
  }
  if (action === 'apiUpdateRoom') {
    const d = args[2];
    const r = db.rooms.find(x => x.id_kamar === d.id_kamar);
    if (r) Object.assign(r, d);
    saveDemoDb(db);
    return { ok: true };
  }
  if (action === 'apiAccTenant') {
    const t = db.tenants.find(x => x.id_penghuni === args[2]);
    const r = t ? db.rooms.find(x => x.id_kamar === t.id_kamar) : null;
    if (args[3] === 'acc') { t.status = 'Aktif'; if (r) r.status = 'Terisi'; }
    else { t.status = 'Keluar'; if (r && args[3] === 'checkout') r.status = 'Kosong'; }
    saveDemoDb(db);
    return { ok: true };
  }
  if (action === 'apiAccPayment') {
    const p = db.payments.find(x => x.id_bayar === args[2]);
    if (p) p.status = args[3];
    saveDemoDb(db);
    return { ok: true };
  }
  if (action === 'apiAddGuestStay') {
    const d = args[2];
    const t = db.tenants.find(x => x.id_penghuni === d.id_penghuni);
    const total = Number(owner.tarif_tamu_malam) * Number(d.jumlah_malam || 1);
    db.guests.unshift({ id_tamu: 'TM-' + Date.now(), kode_kos: owner.kode_kos, id_penghuni: t.id_penghuni, nomor_kamar: t.nomor_kamar, nama_tamu: d.nama_tamu, jumlah_malam: d.jumlah_malam, total_biaya: total, status_bayar: d.status_bayar });
    if (d.status_bayar === 'Lunas') db.payments.unshift({ id_bayar: 'BYR-' + Date.now(), kode_kos: owner.kode_kos, id_penghuni: t.id_penghuni, nomor_kamar: t.nomor_kamar, jenis: 'Tamu Menginap', nominal: total, periode: d.nama_tamu, tgl_bayar: new Date().toISOString().slice(0, 10), status: 'Lunas', bukti_transfer_url: '' });
    saveDemoDb(db);
    return { ok: true };
  }
  if (action === 'apiAddExpense') {
    const d = args[2];
    db.expenses.unshift({ id_keluar: 'OUT-' + Date.now(), kode_kos: owner.kode_kos, tanggal: new Date().toISOString().slice(0, 10), kategori: d.kategori, nominal: Number(d.nominal), catatan: d.catatan });
    saveDemoDb(db);
    return { ok: true };
  }
  if (action === 'apiUpdateOwnerSettings') {
    Object.assign(owner, args[2]);
    saveDemoDb(db);
    return { ok: true };
  }
  if (action === 'apiUpdateRoomPrice') {
    const d = args[2];
    const pr = db.prices.find(x => x.tipe_kamar === d.tipe_kamar);
    if (pr) { pr.harga_3bln = Number(d.harga_3bln); pr.harga_6bln = Number(d.harga_6bln); pr.harga_1thn = Number(d.harga_1thn); }
    saveDemoDb(db);
    return { ok: true };
  }
  if (action === 'apiAdminListOwners') return db.owners;
  if (action === 'apiAdminToggleOwner') {
    const o = db.owners.find(x => x.kode_kos === args[1]);
    if (o) o.status_aktif = args[2];
    saveDemoDb(db);
    return { ok: true };
  }
  if (action === 'apiAdminCreateOwner') {
    const d = args[1];
    db.owners.push({ kode_kos: d.kode_kos.toUpperCase(), nama_kos: d.nama_kos, alamat: d.alamat || '', email_pemilik: d.email_pemilik || '', status_aktif: 'Ya', tarif_tamu_malam: 50000 });
    saveDemoDb(db);
    return { ok: true, pesan: 'Mode Demo: pemilik kos ditambahkan.' };
  }
  return { ok: true, pesan: 'Mode Demo: aksi berhasil.' };
}

// ============================================================
// NAVIGASI & SHELL
// ============================================================
function setNav(items, activeKey, handlerName) {
  const side = document.getElementById('sideNav');
  const bot = document.getElementById('bottomNav');
  if (!items.length) {
    side.innerHTML = '';
    bot.classList.add('hidden');
    bot.innerHTML = '';
    return;
  }
  const html = items.map(it =>
    `<button type="button" class="${it.k === activeKey ? 'active' : ''}" onclick="${handlerName}('${it.k}')">${it.l}</button>`
  ).join('');
  side.innerHTML = html;
  bot.innerHTML = html;
  bot.classList.remove('hidden');
}

function goHome() {
  state.role = 'home';
  document.getElementById('topTitle').textContent = 'KosMini';
  document.getElementById('topSub').textContent = 'Kelola kos dengan tenang dan jelas';
  document.getElementById('sideBrand').textContent = 'KosMini';
  document.getElementById('sideSub').textContent = 'Griya Bangun Widadi';
  setNav([], '', '');
  render();
}

function render() {
  updateModeBadges();
  const main = document.getElementById('main-content');
  if (state.role === 'home') return renderHome(main);
  if (state.role === 'public') return renderPublic(main);
  if (state.role === 'tenant_login') return renderTenantLogin(main);
  if (state.role === 'tenant') return renderTenant(main);
  if (state.role === 'owner_login') return renderOwnerLogin(main);
  if (state.role === 'owner') return renderOwner(main);
  if (state.role === 'admin') return renderAdmin(main);
}

// ============================================================
// BERANDA (Sangat jelas & ramah orang tua)
// ============================================================
function renderHome(main) {
  main.innerHTML = `
    <div class="card">
      <h1>Selamat datang di KosMini</h1>
      <p class="helper">Pilih salah satu menu di bawah sesuai kebutuhan Anda. Ukuran tulisan dan tombol dibuat besar agar nyaman dibuka dari HP maupun komputer.</p>
      <label for="homeKode">Kode Kos</label>
      <input id="homeKode" value="${state.kodeKos}" placeholder="Contoh: KOS-01" style="max-width:320px;">
    </div>

    <div class="role-grid">
      <button type="button" class="role-btn featured" onclick="openOwnerLogin()">
        <div class="role-btn-title">Pengelola / Pemilik Kos</div>
        <div class="helper">Cek pemasukan, pengeluaran, kamar, WiFi, ACC pendaftar, dan kirim pengingat.</div>
      </button>

      <button type="button" class="role-btn" onclick="openTenantLogin()">
        <div class="role-btn-title">Penghuni Kos</div>
        <div class="helper">Lihat jatuh tempo sewa, akun WiFi kamar, upload bukti transfer, dan lapor keluhan.</div>
      </button>

      <button type="button" class="role-btn" onclick="openPublic()">
        <div class="role-btn-title">Lihat Kamar Kosong & Daftar</div>
        <div class="helper">Calon penghuni bisa melihat harga 3 tipe kamar dan mengisi formulir pendaftaran.</div>
      </button>

      <button type="button" class="role-btn" onclick="openAdmin()">
        <div class="role-btn-title">Super Admin</div>
        <div class="helper">Tambah pemilik kos baru, aktif/nonaktifkan kos, dan reset PIN pengelola dengan aman.</div>
      </button>
    </div>
  `;
}

// ============================================================
// 1. CALON PENGHUNI
// ============================================================
async function openPublic() {
  const el = document.getElementById('homeKode');
  if (el) state.kodeKos = el.value.trim().toUpperCase() || 'KOS-01';
  localStorage.setItem('kosmini_kode', state.kodeKos);
  try {
    state.publicData = await callApi('apiGetPublicKosData', state.kodeKos);
    state.role = 'public';
    document.getElementById('topTitle').textContent = state.publicData.kos.nama_kos;
    document.getElementById('topSub').textContent = state.publicData.kos.alamat;
    setNav([{ k: 'public', l: 'Kamar & Daftar' }], 'public', 'goHome');
    render();
  } catch (e) { toast(e.message); }
}

function renderPublic(main) {
  const { prices, rooms } = state.publicData;
  const priceGrid = prices.map(p => `
    <div class="card tight">
      <h3>${p.tipe_kamar}</h3>
      <div class="big-number primary">${rp(p.harga_3bln)}</div>
      <div class="helper">per 3 bulan</div>
      <hr class="divider">
      <div class="helper">6 bulan: <strong>${rp(p.harga_6bln)}</strong></div>
      <div class="helper">1 tahun: <strong>${rp(p.harga_1thn)}</strong></div>
    </div>`).join('');

  const roomOpts = rooms.map(r => `<option value="${r.nomor_kamar}">Kamar ${r.nomor_kamar} — ${r.tipe_kamar}</option>`).join('');

  main.innerHTML = `
    <h2>Harga Sewa Berdasarkan Tipe Kamar</h2>
    <div class="grid-3" style="margin-bottom:20px;">${priceGrid}</div>

    <div class="card">
      <div class="card-head">
        <h2>Formulir Pendaftaran Penghuni</h2>
        <span class="pill">${rooms.length} kamar kosong</span>
      </div>
      <div class="grid-2">
        <div><label for="regKamar">Pilih Kamar Kosong</label><select id="regKamar">${roomOpts}</select></div>
        <div><label for="regSistem">Sistem Pembayaran</label>
          <select id="regSistem">
            <option value="3bln">3 Bulan</option>
            <option value="6bln">6 Bulan</option>
            <option value="1thn">1 Tahun</option>
          </select>
        </div>
        <div><label for="regMasuk">Tanggal Masuk</label><input id="regMasuk" type="date" value="${new Date().toISOString().slice(0,10)}"></div>
        <div><label for="regNama">Nama Lengkap</label><input id="regNama"></div>
        <div><label for="regEmail">Email</label><input id="regEmail" type="email"></div>
        <div><label for="regHp">Nomor Telepon / WA</label><input id="regHp" type="tel"></div>
        <div><label for="regOrtu">Nama Orang Tua</label><input id="regOrtu"></div>
        <div><label for="regHpOrtu">Nomor HP Orang Tua</label><input id="regHpOrtu" type="tel"></div>
        <div><label for="regMotor">Membawa Motor?</label>
          <select id="regMotor" onchange="document.getElementById('regPlatBox').classList.toggle('hidden', this.value!=='Iya')">
            <option value="Tidak">Tidak</option>
            <option value="Iya">Iya</option>
          </select>
        </div>
        <div id="regPlatBox" class="hidden"><label for="regPlat">Plat Nomor Motor</label><input id="regPlat" placeholder="AB 1234 XX"></div>
      </div>
      <label for="regAlamat">Alamat Asal</label><textarea id="regAlamat"></textarea>
      <label for="regKtp">Foto KTP / SIM (maks 10 MB)</label><input id="regKtp" type="file" accept="image/*,.pdf">
      <label for="regPin">Buat PIN Login (minimal 4 angka)</label><input id="regPin" type="password" inputmode="numeric">
      <div class="btn-row">
        <button type="button" class="btn primary" onclick="submitRegister()">Kirim Pendaftaran</button>
      </div>
    </div>
  `;
}

function readFileBase64(inputEl) {
  return new Promise(resolve => {
    const f = inputEl && inputEl.files && inputEl.files[0];
    if (!f) return resolve(null);
    const r = new FileReader();
    r.onload = () => resolve({ name: f.name, mimeType: f.type, base64: r.result.split(',')[1] });
    r.readAsDataURL(f);
  });
}

async function submitRegister() {
  try {
    const ktpFile = await readFileBase64(document.getElementById('regKtp'));
    const res = await callApi('apiRegisterTenant', {
      kode_kos: state.kodeKos,
      nomor_kamar: document.getElementById('regKamar').value,
      sistem_bayar: document.getElementById('regSistem').value,
      tgl_masuk: document.getElementById('regMasuk').value,
      nama_lengkap: document.getElementById('regNama').value,
      email: document.getElementById('regEmail').value,
      no_hp: document.getElementById('regHp').value,
      alamat_asal: document.getElementById('regAlamat').value,
      ktp_file: ktpFile,
      nama_ortu: document.getElementById('regOrtu').value,
      no_hp_ortu: document.getElementById('regHpOrtu').value,
      bawa_motor: document.getElementById('regMotor').value,
      plat_motor: document.getElementById('regPlat').value,
      pin: document.getElementById('regPin').value
    });
    toast(res.pesan || 'Pendaftaran berhasil.');
    goHome();
  } catch (e) { toast(e.message); }
}

// ============================================================
// 2. PENGHUNI KOS
// ============================================================
function openTenantLogin() {
  const el = document.getElementById('homeKode');
  if (el) state.kodeKos = el.value.trim().toUpperCase() || 'KOS-01';
  state.role = 'tenant_login';
  setNav([], '', '');
  render();
}

function renderTenantLogin(main) {
  main.innerHTML = `
    <div class="card" style="max-width:480px;margin:0 auto;">
      <h2>Masuk Penghuni Kos</h2>
      <p class="helper">${state.apiUrl ? 'Gunakan email dan PIN yang didaftarkan.' : 'Mode Demo: klik langsung tombol Masuk untuk melihat contoh dashboard penghuni.'}</p>
      <label for="tKode">Kode Kos</label><input id="tKode" value="${state.kodeKos}">
      <label for="tEmail">Email</label><input id="tEmail" type="email" value="${state.apiUrl ? '' : 'nina@contoh.id'}">
      <label for="tPin">PIN</label><input id="tPin" type="password" inputmode="numeric" placeholder="Masukkan PIN Anda">
      <div class="btn-row">
        <button type="button" class="btn primary full" onclick="doTenantLogin()">Masuk</button>
      </div>
    </div>`;
}

async function doTenantLogin() {
  try {
    const kode = document.getElementById('tKode').value.trim().toUpperCase();
    const email = document.getElementById('tEmail').value.trim();
    const pin = document.getElementById('tPin').value.trim();
    state.tenantData = await callApi('apiTenantLogin', kode, email, pin);
    state.tenantAuth = { kode, id: state.tenantData.tenant.id_penghuni, pin };
    state.role = 'tenant';
    state.tenantTab = 'utama';
    document.getElementById('topTitle').textContent = state.tenantData.kos.nama_kos;
    document.getElementById('topSub').textContent = 'Kamar ' + state.tenantData.tenant.nomor_kamar + ' — ' + state.tenantData.tenant.tipe_kamar;
    render();
  } catch (e) { toast(e.message); }
}

function setTenantTab(k) { state.tenantTab = k; render(); }

function renderTenant(main) {
  setNav([
    { k: 'utama', l: 'Utama' },
    { k: 'bayar', l: 'Bayar' },
    { k: 'lapor', l: 'Keluhan' }
  ], state.tenantTab, 'setTenantTab');

  const { kos, tenant: t, wifi, payments, guests, complaints } = state.tenantData;
  if (state.tenantTab === 'utama') {
    const diff = Math.ceil((new Date(t.tgl_jatuh_tempo) - new Date()) / 86400000);
    const cls = diff < 0 ? 'danger' : (diff <= 7 ? 'warn' : '');
    const txt = diff < 0 ? `Terlambat ${Math.abs(diff)} hari` : (diff <= 7 ? `Jatuh tempo ${diff} hari lagi` : `Aman (${diff} hari lagi)`);
    main.innerHTML = `
      <div class="card">
        <div class="card-head">
          <h2>Halo, ${t.nama_lengkap}</h2>
          <span class="pill ${cls}">${txt}</span>
        </div>
        <div class="grid-4">
          <div class="card tight"><div class="helper">Nomor Kamar</div><div class="big-number">${t.nomor_kamar}</div></div>
          <div class="card tight"><div class="helper">Jatuh Tempo</div><div class="big-number" style="font-size:18px;">${t.tgl_jatuh_tempo}</div></div>
          <div class="card tight"><div class="helper">Tarif Sewa</div><div class="big-number primary" style="font-size:18px;">${rp(t.locked_price)}</div></div>
          <div class="card tight"><div class="helper">Plat Motor</div><div class="big-number" style="font-size:18px;">${t.plat_motor}</div></div>
        </div>
      </div>

      <div class="card">
        <h3>Akun WiFi Kamar ${t.nomor_kamar}</h3>
        <div class="grid-2">
          <div class="card tight"><div class="helper">Nama WiFi (User)</div><div class="big-number" style="font-size:19px;">${wifi.wifi_user}</div></div>
          <div class="card tight"><div class="helper">Kata Sandi</div><div class="big-number" style="font-size:19px;">${wifi.wifi_pass}</div></div>
        </div>
      </div>

      ${guests.length ? `<div class="card"><h3>Riwayat Tamu Menginap</h3>${guests.map(g =>
        `<div class="list-row"><div><strong>${g.nama_tamu}</strong><div class="helper">${g.jumlah_malam} malam</div></div><span class="pill ${g.status_bayar==='Lunas'?'':'warn'}">${rp(g.total_biaya)} — ${g.status_bayar}</span></div>`
      ).join('')}</div>` : ''}
    `;
    return;
  }

  if (state.tenantTab === 'bayar') {
    main.innerHTML = `
      <div class="grid-2">
        <div class="card">
          <h3>Rekening Pembayaran</h3>
          <div class="big-number primary" style="margin:6px 0;">${kos.nama_bank} ${kos.no_rekening}</div>
          <div class="helper">Atas nama: <strong>${kos.atas_nama}</strong></div>
        </div>
        <div class="card">
          <h3>Kirim Bukti Transfer</h3>
          <label for="bNom">Nominal Transfer</label><input id="bNom" type="number" value="${t.locked_price}">
          <label for="bPer">Keterangan</label><input id="bPer" value="Perpanjang ${t.sistem_bayar}">
          <label for="bFile">Foto / PDF Bukti Transfer</label><input id="bFile" type="file" accept="image/*,.pdf">
          <div class="btn-row"><button type="button" class="btn primary" onclick="submitPayProof()">Kirim Bukti</button></div>
        </div>
      </div>
      <div class="card">
        <h3>Riwayat Pembayaran</h3>
        ${payments.map(p => `<div class="list-row">
          <div><strong>${rp(p.nominal)}</strong><div class="helper">${p.jenis} — ${p.periode} (${p.tgl_bayar})</div></div>
          <span class="pill ${p.status==='Lunas'?'':'warn'}">${p.status}</span>
        </div>`).join('') || '<div class="helper">Belum ada pembayaran.</div>'}
      </div>`;
    return;
  }

  main.innerHTML = `
    <div class="card">
      <h3>Lapor Keluhan / Kerusakan</h3>
      <label for="cPesan">Apa yang perlu diperbaiki?</label><textarea id="cPesan" placeholder="Contoh: lampu kamar mandi mati"></textarea>
      <label for="cFile">Foto (boleh dikosongkan)</label><input id="cFile" type="file" accept="image/*">
      <div class="btn-row"><button type="button" class="btn primary" onclick="submitComplaint()">Kirim Keluhan</button></div>
    </div>
    <div class="card">
      <h3>Status Keluhan Saya</h3>
      ${complaints.map(c => `<div class="list-row"><div><strong>${c.pesan}</strong><div class="helper">${c.tgl_lapor}</div></div><span class="pill">${c.status}</span></div>`).join('') || '<div class="helper">Belum ada keluhan.</div>'}
    </div>`;
}

async function submitPayProof() {
  try {
    const f = await readFileBase64(document.getElementById('bFile'));
    const res = await callApi('apiUploadPaymentProof', {
      kode_kos: state.tenantAuth.kode, id_penghuni: state.tenantAuth.id, pin: state.tenantAuth.pin,
      nominal: document.getElementById('bNom').value, periode: document.getElementById('bPer').value, bukti_file: f
    });
    toast(res.pesan);
    state.tenantData = await callApi('apiGetTenantDashboard', state.tenantAuth.kode, state.tenantAuth.id, state.tenantAuth.pin);
    render();
  } catch (e) { toast(e.message); }
}

async function submitComplaint() {
  try {
    const f = await readFileBase64(document.getElementById('cFile'));
    const res = await callApi('apiSubmitComplaint', {
      kode_kos: state.tenantAuth.kode, id_penghuni: state.tenantAuth.id, pin: state.tenantAuth.pin,
      pesan: document.getElementById('cPesan').value, foto_file: f
    });
    toast(res.pesan);
    state.tenantData = await callApi('apiGetTenantDashboard', state.tenantAuth.kode, state.tenantAuth.id, state.tenantAuth.pin);
    render();
  } catch (e) { toast(e.message); }
}

// ============================================================
// 3. PEMILIK / PENGELOLA KOS
// ============================================================
function openOwnerLogin() {
  const el = document.getElementById('homeKode');
  if (el) state.kodeKos = el.value.trim().toUpperCase() || 'KOS-01';
  state.role = 'owner_login';
  setNav([], '', '');
  render();
}

function renderOwnerLogin(main) {
  main.innerHTML = `
    <div class="card" style="max-width:480px;margin:0 auto;">
      <h2>Masuk Pengelola / Pemilik Kos</h2>
      <p class="helper">${state.apiUrl ? 'PIN pemilik tersimpan aman (SHA-256) di Google Sheets dan tidak tertulis di kode.' : 'Mode Demo: Anda bisa langsung klik Masuk untuk mencoba semua fitur dengan data contoh.'}</p>
      <label for="oKode">Kode Kos</label><input id="oKode" value="${state.kodeKos}">
      <label for="oPin">PIN Pengelola</label><input id="oPin" type="password" inputmode="numeric" placeholder="Masukkan PIN pengelola">
      <div class="btn-row">
        <button type="button" class="btn primary full" onclick="doOwnerLogin()">Masuk Dashboard</button>
      </div>
    </div>`;
}

async function doOwnerLogin() {
  try {
    const kode = document.getElementById('oKode').value.trim().toUpperCase();
    const pin = document.getElementById('oPin').value.trim();
    state.ownerData = await callApi('apiOwnerLogin', kode, pin);
    state.kodeKos = kode;
    state.ownerPin = pin;
    state.role = 'owner';
    state.ownerTab = 'ringkas';
    document.getElementById('topTitle').textContent = state.ownerData.owner.nama_kos;
    document.getElementById('topSub').textContent = 'Dashboard Pengelola';
    document.getElementById('sideBrand').textContent = state.ownerData.owner.nama_kos;
    document.getElementById('sideSub').textContent = kode;
    render();
  } catch (e) { toast(e.message); }
}

async function refreshOwner() {
  state.ownerData = await callApi('apiGetOwnerDashboard', state.kodeKos, state.ownerPin);
  render();
}

function setOwnerTab(k) { state.ownerTab = k; render(); }

function renderOwner(main) {
  setNav([
    { k: 'ringkas', l: 'Ringkasan' },
    { k: 'kamar', l: 'Kamar & WiFi' },
    { k: 'penghuni', l: 'Penghuni' },
    { k: 'uang', l: 'Keuangan' },
    { k: 'atur', l: 'Pengaturan' }
  ], state.ownerTab, 'setOwnerTab');

  const d = state.ownerData;
  const o = d.owner;
  const pemasukan = d.payments.filter(p => p.status === 'Lunas').reduce((s, p) => s + Number(p.nominal || 0), 0);
  const pengeluaran = d.expenses.reduce((s, e) => s + Number(e.nominal || 0), 0);

  if (state.ownerTab === 'ringkas') {
    const terisi = d.rooms.filter(r => r.status === 'Terisi').length;
    const pendingT = d.tenants.filter(t => t.status === 'Menunggu ACC').length;
    const pendingP = d.payments.filter(p => p.status === 'Menunggu ACC').length;
    main.innerHTML = `
      <div class="grid-4" style="margin-bottom:18px;">
        <div class="card tight"><div class="helper">Pemasukan Lunas</div><div class="big-number primary">${rp(pemasukan)}</div></div>
        <div class="card tight"><div class="helper">Pengeluaran</div><div class="big-number danger">${rp(pengeluaran)}</div></div>
        <div class="card tight"><div class="helper">Laba Bersih</div><div class="big-number">${rp(pemasukan - pengeluaran)}</div></div>
        <div class="card tight"><div class="helper">Kamar Terisi</div><div class="big-number">${terisi} / ${d.rooms.length}</div></div>
      </div>

      <div class="grid-2">
        <div class="card">
          <h3>Perlu Dicek Hari Ini</h3>
          <div class="list-row"><span>Pendaftar baru menunggu ACC</span><span class="pill warn">${pendingT} orang</span></div>
          <div class="list-row"><span>Bukti bayar menunggu ACC</span><span class="pill warn">${pendingP} transaksi</span></div>
          <div class="list-row"><span>Keluhan penghuni baru</span><span class="pill">${d.complaints.filter(c=>c.status==='Baru').length} laporan</span></div>
        </div>
        <div class="card">
          <h3>Keluhan Terbaru</h3>
          ${d.complaints.map(c => `<div class="list-row"><div><strong>Kamar ${c.nomor_kamar}</strong><div class="helper">${c.pesan}</div></div><span class="pill">${c.status}</span></div>`).join('') || '<div class="helper">Semua kamar aman, belum ada keluhan.</div>'}
        </div>
      </div>`;
    return;
  }

  if (state.ownerTab === 'kamar') {
    main.innerHTML = `<div class="grid-3">${d.rooms.map(r => `
      <div class="card tight">
        <div class="card-head">
          <h3>Kamar ${r.nomor_kamar}</h3>
          <span class="pill ${r.status==='Kosong'?'':(r.status==='Terisi'?'warn':'danger')}">${r.status}</span>
        </div>
        <label>Tipe</label>
        <select id="rt_${r.id_kamar}">${['Single Bed','Double Bed','Triple Bed'].map(tp => `<option ${r.tipe_kamar===tp?'selected':''}>${tp}</option>`).join('')}</select>
        <label>Status</label>
        <select id="rs_${r.id_kamar}">${['Kosong','Terisi','Perbaikan'].map(st => `<option ${r.status===st?'selected':''}>${st}</option>`).join('')}</select>
        <label>WiFi User</label><input id="wu_${r.id_kamar}" value="${r.wifi_user}">
        <label>WiFi Password</label><input id="wp_${r.id_kamar}" value="${r.wifi_pass}">
        <div class="btn-row"><button type="button" class="btn secondary sm full" onclick="saveRoom('${r.id_kamar}')">Simpan Kamar</button></div>
      </div>`).join('')}</div>`;
    return;
  }

  if (state.ownerTab === 'penghuni') {
    main.innerHTML = `<div class="grid-2">${d.tenants.map(t => {
      const waText = encodeURIComponent(`Halo ${t.nama_lengkap}, pengingat sewa kamar ${t.nomor_kamar} jatuh tempo ${t.tgl_jatuh_tempo} sebesar ${rp(t.locked_price)}. Transfer ke ${o.nama_bank} ${o.no_rekening} a.n. ${o.atas_nama}.`);
      const hpClean = String(t.no_hp || '').replace(/^0/, '62').replace(/\D/g, '');
      return `<div class="card">
        <div class="card-head">
          <div><h3>${t.nama_lengkap}</h3><div class="helper">Kamar ${t.nomor_kamar} (${t.tipe_kamar})</div></div>
          <span class="pill ${t.status==='Aktif'?'':'warn'}">${t.status}</span>
        </div>
        <div class="helper">Jatuh tempo: <strong>${t.tgl_jatuh_tempo}</strong></div>
        <div class="helper">Tarif terkunci: <strong>${rp(t.locked_price)}</strong> (${t.sistem_bayar})</div>
        <div class="helper">Motor: ${t.plat_motor} | HP: ${t.no_hp}</div>
        ${t.file_ktp_url ? `<div class="helper" style="margin-top:6px;"><a href="${t.file_ktp_url}" target="_blank" rel="noopener">Lihat Foto KTP / SIM</a></div>` : ''}
        <div class="btn-row">
          ${t.status==='Menunggu ACC' ? `<button type="button" class="btn primary sm" onclick="accTenant('${t.id_penghuni}','acc')">ACC Penghuni</button><button type="button" class="btn danger sm" onclick="accTenant('${t.id_penghuni}','tolak')">Tolak</button>` : ''}
          ${t.status==='Aktif' ? `
            <a class="btn secondary sm" href="https://wa.me/${hpClean}?text=${waText}" target="_blank" rel="noopener">Kirim WA</a>
            <button type="button" class="btn secondary sm" onclick="manualEmail('${t.id_penghuni}')">Kirim Email</button>
            <button type="button" class="btn ghost sm" onclick="resetPinPrompt('${t.id_penghuni}')">Reset PIN</button>
            <button type="button" class="btn danger sm" onclick="accTenant('${t.id_penghuni}','checkout')">Check-out</button>` : ''}
        </div>
      </div>`;
    }).join('')}</div>`;
    return;
  }

  if (state.ownerTab === 'uang') {
    const aktifOpts = d.tenants.filter(t => t.status === 'Aktif').map(t => `<option value="${t.id_penghuni}">Kamar ${t.nomor_kamar} — ${t.nama_lengkap}</option>`).join('');
    main.innerHTML = `
      <div class="grid-2">
        <div class="card">
          <h3>Catat Tamu Menginap (${rp(o.tarif_tamu_malam)}/malam)</h3>
          <label>Penghuni</label><select id="gTenant">${aktifOpts}</select>
          <label>Nama Tamu</label><input id="gNama" placeholder="Nama tamu">
          <div class="grid-2">
            <div><label>Jumlah Malam</label><input id="gMalam" type="number" value="1" min="1"></div>
            <div><label>Status Bayar</label><select id="gStatus"><option value="Lunas">Lunas</option><option value="Belum Bayar">Belum Bayar</option></select></div>
          </div>
          <div class="btn-row"><button type="button" class="btn primary" onclick="addGuest()">Simpan Tamu</button></div>
        </div>
        <div class="card">
          <h3>Catat Pengeluaran Operasional</h3>
          <label>Kategori</label><input id="eKat" placeholder="Listrik, Air, WiFi, Perbaikan">
          <label>Nominal (Rp)</label><input id="eNom" type="number" placeholder="0">
          <label>Catatan</label><input id="eCat" placeholder="Keterangan singkat">
          <div class="btn-row"><button type="button" class="btn secondary" onclick="addExpense()">Simpan Pengeluaran</button></div>
        </div>
      </div>

      <div class="card">
        <h3>Konfirmasi Pembayaran Masuk</h3>
        ${d.payments.map(p => `<div class="list-row">
          <div><strong>Kamar ${p.nomor_kamar} — ${rp(p.nominal)}</strong><div class="helper">${p.jenis} (${p.periode}) — ${p.tgl_bayar}</div></div>
          <div class="btn-row" style="margin-top:0;">
            <span class="pill ${p.status==='Lunas'?'':'warn'}">${p.status}</span>
            ${p.status==='Menunggu ACC' ? `<button type="button" class="btn primary sm" onclick="accPayment('${p.id_bayar}','Lunas')">ACC Lunas</button>` : ''}
          </div>
        </div>`).join('')}
      </div>`;
    return;
  }

  main.innerHTML = `
    <div class="grid-2">
      <div class="card">
        <h3>Pengaturan Kos & Rekening</h3>
        <label>Nama Kos</label><input id="sNama" value="${o.nama_kos}">
        <label>Alamat</label><input id="sAlamat" value="${o.alamat}">
        <div class="grid-2">
          <div><label>Bank</label><input id="sBank" value="${o.nama_bank}"></div>
          <div><label>No. Rekening</label><input id="sRek" value="${o.no_rekening}"></div>
        </div>
        <label>Atas Nama Rekening</label><input id="sAn" value="${o.atas_nama}">
        <label>Tarif Tamu Menginap / Malam (Rp)</label><input id="sTamu" type="number" value="${o.tarif_tamu_malam}">
        <hr class="divider">
        <div class="grid-2">
          <div><label>Pengingat Email Otomatis</label><select id="sEmOn"><option ${o.email_reminder_aktif==='Ya'?'selected':''}>Ya</option><option ${o.email_reminder_aktif==='Tidak'?'selected':''}>Tidak</option></select></div>
          <div><label>Kirim H- (hari)</label><input id="sEmHari" type="number" value="${o.email_reminder_hari}"></div>
        </div>
        <label>Subjek Email</label><input id="sEmSubj" value="${o.email_subject}">
        <label>Isi Email (HTML)</label><textarea id="sEmTpl">${o.email_template_html}</textarea>
        <div class="btn-row">
          <button type="button" class="btn primary" onclick="saveSettings()">Simpan Pengaturan</button>
          <button type="button" class="btn secondary" onclick="testEmail()">Tes Kirim Email</button>
        </div>
      </div>

      <div>
        <div class="card">
          <h3>Penyesuaian Harga Kamar (Inflasi)</h3>
          <p class="helper">Hanya berlaku untuk pendaftar baru & perpanjangan berikutnya.</p>
          ${d.prices.map(p => `
            <div style="border-top:1px solid var(--line);padding:12px 0;">
              <strong>${p.tipe_kamar}</strong>
              <div class="grid-3" style="margin-top:6px;">
                <div><label>3 Bln</label><input id="p3_${p.tipe_kamar}" type="number" value="${p.harga_3bln}"></div>
                <div><label>6 Bln</label><input id="p6_${p.tipe_kamar}" type="number" value="${p.harga_6bln}"></div>
                <div><label>1 Thn</label><input id="p12_${p.tipe_kamar}" type="number" value="${p.harga_1thn}"></div>
              </div>
              <div class="btn-row"><button type="button" class="btn secondary sm" onclick="savePrice('${p.tipe_kamar}')">Update Harga ${p.tipe_kamar}</button></div>
            </div>`).join('')}
        </div>

        <div class="card">
          <h3>Ganti PIN Pengelola</h3>
          <label>PIN Lama</label><input id="oldOp" type="password" inputmode="numeric">
          <label>PIN Baru (min 6 karakter)</label><input id="newOp" type="password" inputmode="numeric">
          <div class="btn-row"><button type="button" class="btn ghost" onclick="changeOwnerPin()">Ganti PIN</button></div>
        </div>
      </div>
    </div>`;
}

async function saveRoom(id) {
  await callApi('apiUpdateRoom', state.kodeKos, state.ownerPin, {
    id_kamar: id, tipe_kamar: document.getElementById('rt_' + id).value, status: document.getElementById('rs_' + id).value,
    wifi_user: document.getElementById('wu_' + id).value, wifi_pass: document.getElementById('wp_' + id).value
  });
  toast('Kamar diperbarui.'); refreshOwner();
}
async function accTenant(id, act) { await callApi('apiAccTenant', state.kodeKos, state.ownerPin, id, act); toast('Status penghuni diperbarui.'); refreshOwner(); }
async function accPayment(id, st) { await callApi('apiAccPayment', state.kodeKos, state.ownerPin, id, st); toast('Pembayaran diperbarui.'); refreshOwner(); }
async function resetPinPrompt(id) {
  const np = prompt('Masukkan PIN baru untuk penghuni (min 4 karakter):');
  if (!np) return;
  try { await callApi('apiResetTenantPin', state.kodeKos, state.ownerPin, id, np); toast('PIN penghuni direset.'); } catch (e) { toast(e.message); }
}
async function manualEmail(id) { try { const r = await callApi('apiSendManualEmail', state.kodeKos, state.ownerPin, id); toast(r.pesan); } catch (e) { toast(e.message); } }
async function addGuest() {
  await callApi('apiAddGuestStay', state.kodeKos, state.ownerPin, {
    id_penghuni: document.getElementById('gTenant').value, nama_tamu: document.getElementById('gNama').value,
    jumlah_malam: document.getElementById('gMalam').value, status_bayar: document.getElementById('gStatus').value
  });
  toast('Tamu menginap dicatat.'); refreshOwner();
}
async function addExpense() {
  await callApi('apiAddExpense', state.kodeKos, state.ownerPin, {
    kategori: document.getElementById('eKat').value, nominal: document.getElementById('eNom').value, catatan: document.getElementById('eCat').value
  });
  toast('Pengeluaran dicatat.'); refreshOwner();
}
async function saveSettings() {
  await callApi('apiUpdateOwnerSettings', state.kodeKos, state.ownerPin, {
    nama_kos: document.getElementById('sNama').value, alamat: document.getElementById('sAlamat').value,
    nama_bank: document.getElementById('sBank').value, no_rekening: document.getElementById('sRek').value,
    atas_nama: document.getElementById('sAn').value, tarif_tamu_malam: document.getElementById('sTamu').value,
    email_reminder_aktif: document.getElementById('sEmOn').value, email_reminder_hari: document.getElementById('sEmHari').value,
    email_subject: document.getElementById('sEmSubj').value, email_template_html: document.getElementById('sEmTpl').value
  });
  toast('Pengaturan disimpan.'); refreshOwner();
}
async function testEmail() { try { const r = await callApi('apiSendTestEmail', state.kodeKos, state.ownerPin); toast(r.pesan); } catch (e) { toast(e.message); } }
async function savePrice(tipe) {
  await callApi('apiUpdateRoomPrice', state.kodeKos, state.ownerPin, {
    tipe_kamar: tipe, harga_3bln: document.getElementById('p3_' + tipe).value,
    harga_6bln: document.getElementById('p6_' + tipe).value, harga_1thn: document.getElementById('p12_' + tipe).value
  });
  toast('Harga ' + tipe + ' diperbarui.'); refreshOwner();
}
async function changeOwnerPin() {
  try {
    const oldP = document.getElementById('oldOp').value;
    const newP = document.getElementById('newOp').value;
    const r = await callApi('apiChangeOwnerPin', state.kodeKos, oldP, newP);
    state.ownerPin = newP;
    toast(r.pesan || 'PIN diganti.');
  } catch (e) { toast(e.message); }
}

// ============================================================
// 4. SUPER ADMIN (Ubah PIN sendiri, tambah & reset PIN pemilik kos)
// ============================================================
function openAdmin() { state.role = 'admin'; setNav([], '', ''); render(); }

function renderAdmin(main) {
  if (!state.adminPin) {
    main.innerHTML = `
      <div class="card" style="max-width:480px;margin:0 auto;">
        <h2>Masuk Super Admin</h2>
        <p class="helper">${state.apiUrl ? 'PIN Super Admin tersimpan ter-hash di Script Properties (tidak tertulis di kode.js).' : 'Mode Demo: klik langsung Masuk untuk mencoba panel Super Admin.'}</p>
        <label for="admPin">PIN Super Admin</label><input id="admPin" type="password" inputmode="numeric">
        <div class="btn-row"><button type="button" class="btn primary full" onclick="doAdminLogin()">Masuk Panel Admin</button></div>
      </div>`;
    return;
  }
  main.innerHTML = `
    <div class="grid-2">
      <div class="card">
        <h3>Daftar Pemilik Kos</h3>
        ${state.adminOwners.map(o => `<div class="list-row">
          <div><strong>${o.nama_kos}</strong><div class="helper">${o.kode_kos} — ${o.email_pemilik}</div></div>
          <div class="btn-row" style="margin-top:0;">
            <button type="button" class="btn ghost sm" onclick="adminResetOwner('${o.kode_kos}')">Reset PIN</button>
            <button type="button" class="btn ${o.status_aktif==='Ya'?'secondary':'danger'} sm" onclick="toggleOwner('${o.kode_kos}','${o.status_aktif==='Ya'?'Tidak':'Ya'}')">${o.status_aktif==='Ya'?'Aktif':'Nonaktif'}</button>
          </div>
        </div>`).join('')}
      </div>
      <div>
        <div class="card">
          <h3>Tambah Pemilik Kos Baru</h3>
          <label>Kode Kos</label><input id="noKode" placeholder="KOS-02">
          <label>Nama Kos</label><input id="noNama">
          <label>Email Pemilik</label><input id="noEmail" type="email">
          <label>PIN Awal Pemilik (min 6 karakter)</label><input id="noPin" type="password" inputmode="numeric">
          <div class="btn-row"><button type="button" class="btn primary" onclick="adminCreateOwner()">Tambah Kos</button></div>
        </div>
        <div class="card">
          <h3>Ganti PIN Super Admin</h3>
          <label>PIN Baru (min 6 karakter)</label><input id="newAdmPin" type="password" inputmode="numeric">
          <div class="btn-row"><button type="button" class="btn ghost" onclick="adminChangeOwnPin()">Simpan PIN Baru</button></div>
        </div>
      </div>
    </div>`;
}

async function doAdminLogin() {
  try {
    const p = document.getElementById('admPin').value.trim();
    state.adminOwners = await callApi('apiAdminListOwners', p);
    state.adminPin = p || 'DEMO';
    render();
  } catch (e) { toast(e.message); }
}
async function toggleOwner(kode, st) {
  await callApi('apiAdminToggleOwner', state.adminPin, kode, st);
  state.adminOwners = await callApi('apiAdminListOwners', state.adminPin);
  render();
}
async function adminCreateOwner() {
  try {
    const r = await callApi('apiAdminCreateOwner', state.adminPin, {
      kode_kos: document.getElementById('noKode').value, nama_kos: document.getElementById('noNama').value,
      email_pemilik: document.getElementById('noEmail').value, pin_pemilik: document.getElementById('noPin').value
    });
    toast(r.pesan);
    state.adminOwners = await callApi('apiAdminListOwners', state.adminPin);
    render();
  } catch (e) { toast(e.message); }
}
async function adminResetOwner(kode) {
  const np = prompt('Masukkan PIN baru untuk pemilik ' + kode + ' (min 6 karakter):');
  if (!np) return;
  try { const r = await callApi('apiAdminResetOwnerPin', state.adminPin, kode, np); toast(r.pesan); } catch (e) { toast(e.message); }
}
async function adminChangeOwnPin() {
  try {
    const np = document.getElementById('newAdmPin').value.trim();
    const r = await callApi('apiAdminChangeOwnPin', state.adminPin, np);
    state.adminPin = np;
    toast(r.pesan);
  } catch (e) { toast(e.message); }
}

render();
