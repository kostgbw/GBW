/**
 * KosMini — Frontend PRODUKSI (Desktop & Mobile) untuk GitHub Pages
 * Tanpa Mode Demo. Semua data langsung membaca & menulis ke Google Sheets via Google Apps Script Web App.
 *
 * Isi URL Web App Google Apps Script kamu di sini (atau lewat tombol "Koneksi API" di aplikasi):
 */
const DEFAULT_API_URL = 'https://script.google.com/macros/s/AKfycbyAsNPSOWWayCR_OWb3muq_UJ2vCbQC5awogycDytvOjzQh892-8IMXjMHYcoAmJtyTXQ/exec';

const API_URL_KEY = 'kosmini_api_url';

const state = {
  apiUrl: localStorage.getItem(API_URL_KEY) || DEFAULT_API_URL,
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

function rp(n) { return 'Rp' + Number(n || 0).toLocaleString('id-ID'); }
function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c])); }

function renderKtpPreview(url) {
  if (!url) return '';
  const safeUrl = esc(url);
  const m = String(url).match(/\/d\/([a-zA-Z0-9_-]+)/) || String(url).match(/[?&]id=([a-zA-Z0-9_-]+)/);
  if (m && m[1]) {
    const previewUrl = `https://drive.google.com/file/d/${m[1]}/preview`;
    return `<div class="ktp-preview-wrap">
      <div class="ktp-preview-head"><span>Dokumen KTP / SIM</span><a href="${safeUrl}" target="_blank" rel="noopener">Buka Penuh</a></div>
      <iframe class="ktp-preview-frame" src="${previewUrl}" loading="lazy" title="Pratinjau KTP/SIM"></iframe>
    </div>`;
  }
  return `<div class="ktp-preview-wrap">
    <div class="ktp-preview-head"><span>Dokumen KTP / SIM</span><a href="${safeUrl}" target="_blank" rel="noopener">Buka Penuh</a></div>
    <img class="ktp-preview-img" src="${safeUrl}" alt="Foto KTP/SIM" loading="lazy">
  </div>`;
}

function toast(msg) {
  const el = document.getElementById('toast');
  el.textContent = msg;
  el.style.display = 'block';
  clearTimeout(window._toastT);
  window._toastT = setTimeout(() => el.style.display = 'none', 3500);
}

function updateModeBadge() {
  const b = document.getElementById('modeBadge');
  if (b) {
    b.textContent = state.apiUrl ? 'Terhubung Live' : 'Belum Terhubung';
    b.style.background = state.apiUrl ? 'var(--mint)' : 'var(--yellow)';
  }
}

function openApiDialog() {
  document.getElementById('apiUrlInput').value = state.apiUrl;
  document.getElementById('apiDialog').showModal();
}

function saveApiUrl(e) {
  e.preventDefault();
  const url = document.getElementById('apiUrlInput').value.trim();
  if (!url.startsWith('https://script.google.com/')) {
    toast('URL harus diawali https://script.google.com/');
    return false;
  }
  state.apiUrl = url;
  localStorage.setItem(API_URL_KEY, url);
  document.getElementById('apiDialog').close();
  updateModeBadge();
  toast('Berhasil terhubung ke Google Apps Script!');
  render();
  return false;
}

async function callApi(action, ...args) {
  if (!state.apiUrl) {
    throw new Error('URL API belum diatur. Atur di DEFAULT_API_URL (app.js) atau lewat Panel Super Admin.');
  }
  const res = await fetch(state.apiUrl, {
    method: 'POST',
    headers: { 'Content-Type': 'text/plain;charset=utf-8' },
    body: JSON.stringify({ action, args })
  });
  const json = await res.json();
  if (!json.ok) throw new Error(json.error || 'Terjadi kesalahan server.');
  return json.data;
}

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
  document.getElementById('topTitle').textContent = 'Kost Griya Bangun Widadi';
  document.getElementById('topSub').textContent = 'Kelola kos dengan tenang dan jelas';
  document.getElementById('sideBrand').textContent = 'Kost GBW';
  document.getElementById('sideSub').textContent = 'Griya Bangun Widadi';
  setNav([], '', '');
  render();
}

function render() {
  updateModeBadge();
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
// BERANDA PRODUKSI
// ============================================================
function renderHome(main) {
  const setupBanner = '';

  main.innerHTML = `
    ${setupBanner}
    <div class="card blue-band">
      <span class="pill warn" style="margin-bottom:10px;">Portal Kos Produksi</span>
      <h1>Tempat nyaman untuk tinggal, belajar, dan beristirahat.</h1>
      <p class="helper">Pilih peran di bawah untuk melihat kamar kosong, masuk sebagai penghuni, mengelola kos, atau membuka panel Super Admin.</p>
      <label for="homeKode" style="color:#fff;">Kode Kos</label>
      <input id="homeKode" value="${state.kodeKos}" placeholder="Contoh: KOS-01" style="max-width:300px;">
    </div>

    <div class="role-grid">
      <button type="button" class="role-btn featured" onclick="openOwnerLogin()">
        <div class="role-btn-title">Pengelola / Pemilik Kos</div>
        <div class="helper">Kelola pemasukan, pengeluaran, kamar, WiFi, ACC pendaftar, dan pengingat email/WA.</div>
      </button>

      <button type="button" class="role-btn yellow-card" onclick="openPublic()">
        <div class="role-btn-title">Lihat Kamar Kosong &amp; Daftar</div>
        <div class="helper">Cek harga 3 tipe kamar (Single, Double, Triple Bed) dan kirim pendaftaran online.</div>
      </button>

      <button type="button" class="role-btn mint-card" onclick="openTenantLogin()">
        <div class="role-btn-title">Login Penghuni Kos</div>
        <div class="helper">Cek tanggal jatuh tempo, akun WiFi kamar, upload bukti transfer, dan lapor keluhan.</div>
      </button>

      <button type="button" class="role-btn" onclick="openAdmin()">
        <div class="role-btn-title">Super Admin</div>
        <div class="helper">Tambah pemilik kos baru, aktif/nonaktifkan kos, dan reset PIN pengelola.</div>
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
  const priceGrid = prices.map((p, idx) => `
    <div class="card tight ${idx === 1 ? 'blue-band' : ''}">
      <div class="card-head" style="margin-bottom:6px;">
        <h3 style="margin:0;">${p.tipe_kamar}</h3>
        ${idx === 1 ? '<span class="pill warn">Populer</span>' : ''}
      </div>
      <div class="big-number ${idx === 1 ? '' : 'blue'}" style="${idx === 1 ? 'color:#fff;' : ''}">${rp(p.harga_3bln)}</div>
      <div class="helper">per 3 bulan</div>
      <hr class="divider">
      <div class="helper">6 bulan: <strong>${rp(p.harga_6bln)}</strong></div>
      <div class="helper">1 tahun: <strong>${rp(p.harga_1thn)}</strong></div>
    </div>`).join('');

  const roomOpts = rooms.map(r => `<option value="${r.nomor_kamar}">Kamar ${r.nomor_kamar} — ${r.tipe_kamar}</option>`).join('');

  main.innerHTML = `
    <h2>Paket Kamar Kos</h2>
    <div class="grid-3" style="margin-bottom:22px;">${priceGrid}</div>

    <div class="card">
      <div class="card-head">
        <h2>Formulir Pendaftaran Penghuni</h2>
        <span class="pill warn">${rooms.length} kamar kosong</span>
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
        <button type="button" class="btn yellow" onclick="submitRegister()">Kirim Pendaftaran</button>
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
      <p class="helper">Gunakan email dan PIN yang Anda daftarkan.</p>
      <label for="tKode">Kode Kos</label><input id="tKode" value="${state.kodeKos}">
      <label for="tEmail">Email</label><input id="tEmail" type="email" placeholder="nama@email.com">
      <label for="tPin">PIN</label><input id="tPin" type="password" inputmode="numeric" placeholder="Masukkan PIN">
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
          <div class="card tight"><div class="helper">Tarif Sewa</div><div class="big-number blue" style="font-size:18px;">${rp(t.locked_price)}</div></div>
          <div class="card tight"><div class="helper">Plat Motor</div><div class="big-number" style="font-size:18px;">${t.plat_motor}</div></div>
        </div>
      </div>

      <div class="card mint-band">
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
        <div class="card blue-band">
          <h3>Rekening Pembayaran</h3>
          <div class="big-number" style="color:#fff;margin:6px 0;">${kos.nama_bank} ${kos.no_rekening}</div>
          <div class="helper">Atas nama: <strong>${kos.atas_nama}</strong></div>
        </div>
        <div class="card">
          <h3>Kirim Bukti Transfer</h3>
          <label for="bNom">Nominal Transfer</label><input id="bNom" type="number" value="${t.locked_price}">
          <label for="bPer">Keterangan</label><input id="bPer" value="Perpanjang ${t.sistem_bayar}">
          <label for="bFile">Foto / PDF Bukti Transfer</label><input id="bFile" type="file" accept="image/*,.pdf">
          <div class="btn-row"><button type="button" class="btn yellow" onclick="submitPayProof()">Kirim Bukti</button></div>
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
      ${complaints.map(c => `<div class="list-row"><div><strong>${c.pesan}</strong><div class="helper">${c.tgl_lapor}</div></div><span class="pill warn">${c.status}</span></div>`).join('') || '<div class="helper">Belum ada keluhan.</div>'}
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
      <p class="helper">PIN pemilik tersimpan aman (SHA-256) di Google Sheets dan tidak tertulis di kode.</p>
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
        <div class="card tight blue-band"><div class="helper">Pemasukan Lunas</div><div class="big-number" style="color:#fff;">${rp(pemasukan)}</div></div>
        <div class="card tight"><div class="helper">Pengeluaran</div><div class="big-number danger">${rp(pengeluaran)}</div></div>
        <div class="card tight mint-band"><div class="helper">Laba Bersih</div><div class="big-number">${rp(pemasukan - pengeluaran)}</div></div>
        <div class="card tight"><div class="helper">Kamar Terisi</div><div class="big-number blue">${terisi} / ${d.rooms.length}</div></div>
      </div>

      <div class="grid-2">
        <div class="card">
          <h3>Perlu Dicek Hari Ini</h3>
          <div class="list-row"><span>Pendaftar baru menunggu ACC</span><span class="pill warn">${pendingT} orang</span></div>
          <div class="list-row"><span>Bukti bayar menunggu ACC</span><span class="pill warn">${pendingP} transaksi</span></div>
          <div class="list-row"><span>Keluhan penghuni baru</span><span class="pill blue">${d.complaints.filter(c=>c.status==='Baru').length} laporan</span></div>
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
          <span class="pill ${r.status==='Kosong'?'':(r.status==='Terisi'?'blue':'warn')}">${r.status}</span>
        </div>
        <label>Tipe</label>
        <select id="rt_${r.id_kamar}">${['Single Bed','Double Bed','Triple Bed'].map(tp => `<option ${r.tipe_kamar===tp?'selected':''}>${tp}</option>`).join('')}</select>
        <label>Status</label>
        <select id="rs_${r.id_kamar}">${['Kosong','Terisi','Perbaikan'].map(st => `<option ${r.status===st?'selected':''}>${st}</option>`).join('')}</select>
        <label>WiFi User</label><input id="wu_${r.id_kamar}" value="${r.wifi_user}">
        <label>WiFi Password</label><input id="wp_${r.id_kamar}" value="${r.wifi_pass}">
        <div class="btn-row"><button type="button" class="btn yellow sm full" onclick="saveRoom('${r.id_kamar}')">Simpan Kamar</button></div>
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
        ${renderKtpPreview(t.file_ktp_url)}
        <div class="btn-row">
          ${t.status==='Menunggu ACC' ? `<button type="button" class="btn primary sm" onclick="accTenant('${t.id_penghuni}','acc')">ACC Penghuni</button><button type="button" class="btn danger sm" onclick="accTenant('${t.id_penghuni}','tolak')">Tolak</button>` : ''}
          ${t.status==='Aktif' ? `
            <a class="btn secondary sm" href="https://wa.me/${hpClean}?text=${waText}" target="_blank" rel="noopener">Kirim WA</a>
            <button type="button" class="btn yellow sm" onclick="manualEmail('${t.id_penghuni}')">Kirim Email</button>
            <button type="button" class="btn ghost sm" onclick="resetPinPrompt('${t.id_penghuni}')">Reset PIN</button>
            <button type="button" class="btn danger sm" onclick="accTenant('${t.id_penghuni}','checkout')">Check-out</button>` : ''}
        </div>
      </div>`;
    }).join('') || '<div class="card helper">Belum ada penghuni terdaftar.</div>'}</div>`;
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
          <div class="btn-row"><button type="button" class="btn yellow" onclick="addGuest()">Simpan Tamu</button></div>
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
          <div><strong>Kamar ${p.nomor_kamar} — ${rp(p.nominal)}</strong><div class="helper">${p.jenis} (${p.periode}) — ${p.tgl_bayar} ${p.bukti_transfer_url ? `· <a href="${p.bukti_transfer_url}" target="_blank" rel="noopener">Lihat Bukti</a>` : ''}</div></div>
          <div class="btn-row" style="margin-top:0;">
            <span class="pill ${p.status==='Lunas'?'':'warn'}">${p.status}</span>
            ${p.status==='Menunggu ACC' ? `<button type="button" class="btn primary sm" onclick="accPayment('${p.id_bayar}','Lunas')">ACC Lunas</button>` : ''}
          </div>
        </div>`).join('') || '<div class="helper">Belum ada transaksi pembayaran.</div>'}
      </div>`;
    return;
  }

  main.innerHTML = `
    <div class="grid-2">
      <div class="card">
        <h3>Pengaturan Kos &amp; Rekening</h3>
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
          <button type="button" class="btn yellow" onclick="testEmail()">Tes Kirim Email</button>
        </div>
      </div>

      <div>
        <div class="card">
          <h3>Penyesuaian Harga Kamar (Inflasi)</h3>
          <p class="helper">Hanya berlaku untuk pendaftar baru &amp; perpanjangan berikutnya.</p>
          ${d.prices.map(p => `
            <div style="border-top:1.5px solid var(--line-soft);padding:12px 0;">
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
  try {
    await callApi('apiUpdateRoom', state.kodeKos, state.ownerPin, {
      id_kamar: id, tipe_kamar: document.getElementById('rt_' + id).value, status: document.getElementById('rs_' + id).value,
      wifi_user: document.getElementById('wu_' + id).value, wifi_pass: document.getElementById('wp_' + id).value
    });
    toast('Kamar diperbarui.'); refreshOwner();
  } catch (e) { toast(e.message); }
}
async function accTenant(id, act) { try { await callApi('apiAccTenant', state.kodeKos, state.ownerPin, id, act); toast('Status penghuni diperbarui.'); refreshOwner(); } catch (e) { toast(e.message); } }
async function accPayment(id, st) { try { await callApi('apiAccPayment', state.kodeKos, state.ownerPin, id, st); toast('Pembayaran diperbarui.'); refreshOwner(); } catch (e) { toast(e.message); } }
async function resetPinPrompt(id) {
  const np = prompt('Masukkan PIN baru untuk penghuni (min 4 karakter):');
  if (!np) return;
  try { await callApi('apiResetTenantPin', state.kodeKos, state.ownerPin, id, np); toast('PIN penghuni direset.'); } catch (e) { toast(e.message); }
}
async function manualEmail(id) { try { const r = await callApi('apiSendManualEmail', state.kodeKos, state.ownerPin, id); toast(r.pesan); } catch (e) { toast(e.message); } }
async function addGuest() {
  try {
    await callApi('apiAddGuestStay', state.kodeKos, state.ownerPin, {
      id_penghuni: document.getElementById('gTenant').value, nama_tamu: document.getElementById('gNama').value,
      jumlah_malam: document.getElementById('gMalam').value, status_bayar: document.getElementById('gStatus').value
    });
    toast('Tamu menginap dicatat.'); refreshOwner();
  } catch (e) { toast(e.message); }
}
async function addExpense() {
  try {
    await callApi('apiAddExpense', state.kodeKos, state.ownerPin, {
      kategori: document.getElementById('eKat').value, nominal: document.getElementById('eNom').value, catatan: document.getElementById('eCat').value
    });
    toast('Pengeluaran dicatat.'); refreshOwner();
  } catch (e) { toast(e.message); }
}
async function saveSettings() {
  try {
    await callApi('apiUpdateOwnerSettings', state.kodeKos, state.ownerPin, {
      nama_kos: document.getElementById('sNama').value, alamat: document.getElementById('sAlamat').value,
      nama_bank: document.getElementById('sBank').value, no_rekening: document.getElementById('sRek').value,
      atas_nama: document.getElementById('sAn').value, tarif_tamu_malam: document.getElementById('sTamu').value,
      email_reminder_aktif: document.getElementById('sEmOn').value, email_reminder_hari: document.getElementById('sEmHari').value,
      email_subject: document.getElementById('sEmSubj').value, email_template_html: document.getElementById('sEmTpl').value
    });
    toast('Pengaturan disimpan.'); refreshOwner();
  } catch (e) { toast(e.message); }
}
async function testEmail() { try { const r = await callApi('apiSendTestEmail', state.kodeKos, state.ownerPin); toast(r.pesan); } catch (e) { toast(e.message); } }
async function savePrice(tipe) {
  try {
    await callApi('apiUpdateRoomPrice', state.kodeKos, state.ownerPin, {
      tipe_kamar: tipe, harga_3bln: document.getElementById('p3_' + tipe).value,
      harga_6bln: document.getElementById('p6_' + tipe).value, harga_1thn: document.getElementById('p12_' + tipe).value
    });
    toast('Harga ' + tipe + ' diperbarui.'); refreshOwner();
  } catch (e) { toast(e.message); }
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
// 4. SUPER ADMIN
// ============================================================
function openAdmin() { state.role = 'admin'; setNav([], '', ''); render(); }

function renderAdmin(main) {
  if (!state.adminPin) {
    main.innerHTML = `
      <div class="card" style="max-width:480px;margin:0 auto;">
        <h2>Masuk Super Admin</h2>
        <p class="helper">PIN Super Admin tersimpan ter-hash (SHA-256) di Script Properties Google Apps Script.</p>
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
          <div class="btn-row"><button type="button" class="btn yellow" onclick="adminCreateOwner()">Tambah Kos</button></div>
        </div>
        <div class="card">
          <h3>Koneksi API Backend (Super Admin)</h3>
          <p class="helper">Simpan URL Web App Google Apps Script untuk browser ini. Untuk permanen semua pengguna, isi <code>DEFAULT_API_URL</code> di <code>app.js</code>.</p>
          <label for="admApiUrl">URL Web App Google Apps Script</label>
          <input id="admApiUrl" type="url" value="${esc(state.apiUrl)}" placeholder="https://script.google.com/macros/s/.../exec">
          <div class="btn-row"><button type="button" class="btn primary" onclick="saveAdminApiUrl()">Simpan URL API</button></div>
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
    state.adminPin = p;
    render();
  } catch (e) { toast(e.message); }
}
async function toggleOwner(kode, st) {
  try {
    await callApi('apiAdminToggleOwner', state.adminPin, kode, st);
    state.adminOwners = await callApi('apiAdminListOwners', state.adminPin);
    render();
  } catch (e) { toast(e.message); }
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

function saveAdminApiUrl() {
  const url = (document.getElementById('admApiUrl').value || '').trim();
  if (!url.startsWith('https://script.google.com/')) {
    toast('URL harus diawali https://script.google.com/');
    return;
  }
  state.apiUrl = url;
  localStorage.setItem(API_URL_KEY, url);
  updateModeBadge();
  toast('URL API berhasil disimpan untuk Super Admin.');
}
