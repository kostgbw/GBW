/**
 * KosMini v5 — Produksi (Desktop & Mobile, Sesuai Referensi UI)
 */
const DEFAULT_API_URL = 'https://script.google.com/macros/s/AKfycbyAsNPSOWWayCR_OWb3muq_UJ2vCbQC5awogycDytvOjzQh892-8IMXjMHYcoAmJtyTXQ/exec';
const LANDING_PAGE_URL = 'https://kostgbw.github.io/'; // ganti sesuai URL landing page resmi
const API_URL_KEY = 'kosmini_api_url';

const state = {
  apiUrl: localStorage.getItem(API_URL_KEY) || DEFAULT_API_URL,
  role: 'home', // home | public | bantuan | tenant_login | tenant | owner_login | owner | admin
  kodeKos: localStorage.getItem('kosmini_kode') || 'KOS-01',
  ownerPin: '',
  ownerTab: 'ringkas',
  tenantAuth: null,
  tenantTab: 'utama',
  adminPin: '',
  adminTab: 'owners', // owners | tenants | setting
  publicData: null,
  tenantData: null,
  ownerData: null,
  adminOwners: [],
  adminTenants: []
};

function rp(n) { return 'Rp' + Number(n || 0).toLocaleString('id-ID'); }
function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c])); }
function toast(msg) {
  const el = document.getElementById('toast');
  el.textContent = msg;
  el.style.display = 'block';
  clearTimeout(window._t);
  window._t = setTimeout(() => el.style.display = 'none', 3200);
}

function renderKtpPreview(url) {
  if (!url) return '';
  const safe = esc(url);
  const m = String(url).match(/\/d\/([a-zA-Z0-9_-]+)/) || String(url).match(/[?&]id=([a-zA-Z0-9_-]+)/);
  if (m && m[1]) {
    return `<div class="ktp-preview-wrap">
      <div class="ktp-preview-head"><span>Dokumen KTP / SIM</span><a href="${safe}" target="_blank" rel="noopener">Buka Penuh</a></div>
      <iframe class="ktp-preview-frame" src="https://drive.google.com/file/d/${m[1]}/preview" loading="lazy" title="Pratinjau KTP"></iframe>
    </div>`;
  }
  return `<div class="ktp-preview-wrap">
    <div class="ktp-preview-head"><span>Dokumen KTP / SIM</span><a href="${safe}" target="_blank" rel="noopener">Buka Penuh</a></div>
    <img class="ktp-preview-img" src="${safe}" alt="Foto KTP" loading="lazy">
  </div>`;
}

function promptGantiKode() {
  const k = prompt('Masukkan Kode Kos:', state.kodeKos);
  if (!k) return;
  state.kodeKos = k.trim().toUpperCase();
  localStorage.setItem('kosmini_kode', state.kodeKos);
  document.getElementById('topKodeText').textContent = state.kodeKos;
  toast('Kode kos diubah ke ' + state.kodeKos);
  if (state.role === 'home') render();
}

function salinKode() {
  if (navigator.clipboard) navigator.clipboard.writeText(state.kodeKos).then(() => toast('Kode ' + state.kodeKos + ' disalin.'));
}

async function callApi(action, ...args) {
  if (!state.apiUrl) throw new Error('URL API belum diatur. Atur di DEFAULT_API_URL (app.js) atau Panel Super Admin.');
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
  const html = items.map(it =>
    `<button type="button" class="${it.k === activeKey ? 'active' : ''}" onclick="${handlerName}('${it.k}')">${it.l}</button>`
  ).join('');
  document.getElementById('sideNav').innerHTML = html;
  const bot = document.getElementById('bottomNav');
  bot.innerHTML = html;
  bot.classList.toggle('hidden', !items.length);
}

function navPublic(k) {
  if (k === 'home') return goHome();
  if (k === 'cari') return openPublic();
  if (k === 'bantuan') { state.role = 'bantuan'; render(); }
}

function goHome() {
  state.role = 'home';
  document.getElementById('topTitle').textContent = 'Kost Griya Bangun Widadi';
  document.getElementById('topSub').textContent = 'Kelola kos dengan tenang dan jelas';
  document.getElementById('topKodeText').textContent = state.kodeKos;
  setNav([
    { k: 'home', l: 'Beranda' },
    { k: 'cari', l: 'Cari Kamar' },
    { k: 'bantuan', l: 'Bantuan' }
  ], 'home', 'navPublic');
  render();
}

function render() {
  document.getElementById('topKodeText').textContent = state.kodeKos;
  const m = document.getElementById('modeBadge');
  if (m) m.textContent = state.apiUrl ? 'Terhubung Live' : 'API Belum Diset';
  const main = document.getElementById('main-content');
  if (state.role === 'home') return renderHome(main);
  if (state.role === 'bantuan') return renderBantuan(main);
  if (state.role === 'public') return renderPublic(main);
  if (state.role === 'tenant_login') return renderTenantLogin(main);
  if (state.role === 'tenant') return renderTenant(main);
  if (state.role === 'owner_login') return renderOwnerLogin(main);
  if (state.role === 'owner') return renderOwner(main);
  if (state.role === 'admin') return renderAdmin(main);
}

function renderHome(main) {
  main.innerHTML = `
    <div class="hero-banner">
      <div class="hero-pill">Portal Kos Produksi</div>
      <h1>Tempat nyaman untuk tinggal, belajar, dan beristirahat.</h1>
      <p>Cek ketersediaan kamar kosong atau masuk ke akun Anda.</p>
      <div class="hero-actions">
        <span class="hero-code-badge">Kode Kos: <strong>${esc(state.kodeKos)}</strong></span>
        <button type="button" class="hero-btn-white" onclick="salinKode()">Salin</button>
        <button type="button" class="hero-btn-white" onclick="promptGantiKode()">Ganti Kode</button>
      </div>
    </div>

    <div class="action-card row-desktop">
      <div class="action-card-top">
        <div class="icon-box">🌐</div>
        <div>
          <h3>Kunjungi Landing Page Resmi</h3>
          <p>Lihat galeri foto kamar, daftar fasilitas lengkap, testimoni penghuni, dan info seputar Kost Griya Bangun Widadi.</p>
        </div>
      </div>
      <a class="btn primary action-cta" href="${LANDING_PAGE_URL}" target="_blank" rel="noopener">Kunjungi Landing Page &rarr;</a>
    </div>

    <div class="action-card highlight row-desktop">
      <div class="action-card-top">
        <div class="icon-box teal">🛏</div>
        <div>
          <h3>Cek Kamar Kosong &amp; Daftar</h3>
          <p>Lihat ketersediaan kamar (Single, Double, Triple Bed) yang masih kosong, cek harga, dan langsung daftar online.</p>
          <div class="chip-row">
            <span class="soft-chip">Single Bed</span>
            <span class="soft-chip">Double Bed</span>
            <span class="soft-chip">Triple Bed</span>
            <span class="soft-chip">Daftar Online</span>
          </div>
        </div>
      </div>
      <button type="button" class="btn primary action-cta" onclick="openPublic()">Cari Kamar &amp; Daftar Sekarang &rarr;</button>
    </div>

    <div class="login-grid">
      <div class="action-card" style="margin-bottom:0;">
        <div class="action-card-top">
          <div class="icon-box">👤</div>
          <div>
            <h3>Login Penghuni Kos</h3>
            <p>Cek tanggal jatuh tempo, akses WiFi kamar, upload bukti transfer pembayaran, dan lapor keluhan.</p>
          </div>
        </div>
        <button type="button" class="btn ghost full" onclick="openTenantLogin()">Masuk sebagai Penghuni &rarr;</button>
      </div>

      <div class="action-card" style="margin-bottom:0;">
        <div class="action-card-top">
          <div class="icon-box">🏢</div>
          <div>
            <h3>Login Pengelola / Pemilik Kos</h3>
            <p>Kelola kamar, keuangan, WiFi, verifikasi pendaftar, dan pengingat WA/email.</p>
          </div>
        </div>
        <button type="button" class="btn ghost full" onclick="openOwnerLogin()">Masuk sebagai Pengelola &rarr;</button>
      </div>
    </div>

    <div class="admin-foot-link">
      Memiliki akses penuh? <button type="button" onclick="openAdmin()">Masuk sebagai Super Admin</button>
    </div>
  `;
}

function renderBantuan(main) {
  setNav([{ k: 'home', l: 'Beranda' }, { k: 'cari', l: 'Cari Kamar' }, { k: 'bantuan', l: 'Bantuan' }], 'bantuan', 'navPublic');
  main.innerHTML = `<div class="card">
    <h2>Bantuan &amp; Kontak</h2>
    <p class="helper">Jika lupa PIN penghuni, silakan hubungi pengelola kos untuk reset PIN dari dashboard pengelola.</p>
    <div class="btn-row">
      <button type="button" class="btn primary" onclick="goHome()">Kembali ke Beranda</button>
    </div>
  </div>`;
}

// ============================================================
// 1. CALON PENGHUNI
// ============================================================
async function openPublic() {
  try {
    state.publicData = await callApi('apiGetPublicKosData', state.kodeKos);
    state.role = 'public';
    document.getElementById('topTitle').textContent = state.publicData.kos.nama_kos;
    document.getElementById('topSub').textContent = state.publicData.kos.alamat;
    setNav([{ k: 'home', l: 'Beranda' }, { k: 'cari', l: 'Cari Kamar' }, { k: 'bantuan', l: 'Bantuan' }], 'cari', 'navPublic');
    render();
  } catch (e) { toast(e.message); }
}

function renderPublic(main) {
  const { prices, rooms } = state.publicData;
  const priceGrid = prices.map((p, idx) => `
    <div class="card tight ${idx === 1 ? 'blue-band' : ''}">
      <div class="card-head"><h3>${esc(p.tipe_kamar)}</h3>${idx === 1 ? '<span class="pill">Populer</span>' : ''}</div>
      <div class="big-number ${idx === 1 ? '' : 'blue'}" style="${idx === 1 ? 'color:#fff;' : ''}">${rp(p.harga_3bln)}</div>
      <div class="helper">per 3 bulan</div>
      <hr class="divider">
      <div class="helper">6 bulan: <strong>${rp(p.harga_6bln)}</strong></div>
      <div class="helper">1 tahun: <strong>${rp(p.harga_1thn)}</strong></div>
    </div>`).join('');

  const roomOpts = rooms.map(r => `<option value="${r.nomor_kamar}">Kamar ${r.nomor_kamar} — ${esc(r.tipe_kamar)}</option>`).join('');
  main.innerHTML = `
    <h2>Paket Kamar Kos</h2>
    <div class="grid-3" style="margin-bottom:18px;">${priceGrid}</div>
    <div class="card">
      <div class="card-head"><h2>Formulir Pendaftaran Penghuni</h2><span class="pill warn">${rooms.length} kamar kosong</span></div>
      <div class="grid-2">
        <div><label>Pilih Kamar Kosong</label><select id="regKamar">${roomOpts}</select></div>
        <div><label>Sistem Pembayaran</label><select id="regSistem"><option value="3bln">3 Bulan</option><option value="6bln">6 Bulan</option><option value="1thn">1 Tahun</option></select></div>
        <div><label>Tanggal Masuk</label><input id="regMasuk" type="date" value="${new Date().toISOString().slice(0,10)}"></div>
        <div><label>Nama Lengkap</label><input id="regNama"></div>
        <div><label>Email</label><input id="regEmail" type="email"></div>
        <div><label>Nomor Telepon / WA</label><input id="regHp" type="tel"></div>
        <div><label>Nama Orang Tua</label><input id="regOrtu"></div>
        <div><label>Nomor HP Orang Tua</label><input id="regHpOrtu" type="tel"></div>
        <div><label>Membawa Motor?</label><select id="regMotor" onchange="document.getElementById('regPlatBox').classList.toggle('hidden', this.value!=='Iya')"><option value="Tidak">Tidak</option><option value="Iya">Iya</option></select></div>
        <div id="regPlatBox" class="hidden"><label>Plat Nomor Motor</label><input id="regPlat" placeholder="AB 1234 XX"></div>
      </div>
      <label>Alamat Asal</label><textarea id="regAlamat"></textarea>
      <label>Foto KTP / SIM (maks 10 MB)</label><input id="regKtp" type="file" accept="image/*,.pdf">
      <label>Buat PIN Login (minimal 4 angka)</label><input id="regPin" type="password" inputmode="numeric">
      <div class="btn-row"><button type="button" class="btn primary" onclick="submitRegister()">Kirim Pendaftaran</button></div>
    </div>`;
}

function readFileBase64(el) {
  return new Promise(res => {
    const f = el && el.files && el.files[0];
    if (!f) return res(null);
    const r = new FileReader();
    r.onload = () => res({ name: f.name, mimeType: f.type, base64: r.result.split(',')[1] });
    r.readAsDataURL(f);
  });
}
async function submitRegister() {
  try {
    const ktp = await readFileBase64(document.getElementById('regKtp'));
    const res = await callApi('apiRegisterTenant', {
      kode_kos: state.kodeKos, nomor_kamar: document.getElementById('regKamar').value,
      sistem_bayar: document.getElementById('regSistem').value, tgl_masuk: document.getElementById('regMasuk').value,
      nama_lengkap: document.getElementById('regNama').value, email: document.getElementById('regEmail').value,
      no_hp: document.getElementById('regHp').value, alamat_asal: document.getElementById('regAlamat').value,
      ktp_file: ktp, nama_ortu: document.getElementById('regOrtu').value, no_hp_ortu: document.getElementById('regHpOrtu').value,
      bawa_motor: document.getElementById('regMotor').value, plat_motor: document.getElementById('regPlat').value,
      pin: document.getElementById('regPin').value
    });
    toast(res.pesan); goHome();
  } catch (e) { toast(e.message); }
}

// ============================================================
// 2. PENGHUNI
// ============================================================
function openTenantLogin() { state.role = 'tenant_login'; setNav([], '', ''); render(); }
function renderTenantLogin(main) {
  main.innerHTML = `<div class="card" style="max-width:460px;margin:20px auto;">
    <h2>Masuk Penghuni Kos</h2>
    <label>Kode Kos</label><input id="tKode" value="${esc(state.kodeKos)}">
    <label>Email</label><input id="tEmail" type="email">
    <label>PIN</label><input id="tPin" type="password" inputmode="numeric">
    <div class="btn-row"><button type="button" class="btn primary full" onclick="doTenantLogin()">Masuk</button></div>
  </div>`;
}
async function doTenantLogin() {
  try {
    const k = document.getElementById('tKode').value.trim().toUpperCase();
    const e = document.getElementById('tEmail').value.trim();
    const p = document.getElementById('tPin').value.trim();
    state.tenantData = await callApi('apiTenantLogin', k, e, p);
    state.tenantAuth = { kode: k, id: state.tenantData.tenant.id_penghuni, pin: p };
    state.role = 'tenant'; state.tenantTab = 'utama';
    render();
  } catch (err) { toast(err.message); }
}
function setTenantTab(k) { state.tenantTab = k; render(); }
function renderTenant(main) {
  setNav([{ k: 'utama', l: 'Utama' }, { k: 'bayar', l: 'Bayar' }, { k: 'lapor', l: 'Keluhan' }], state.tenantTab, 'setTenantTab');
  const { kos, tenant: t, wifi, payments, complaints } = state.tenantData;
  if (state.tenantTab === 'utama') {
    main.innerHTML = `
      <div class="card">
        <div class="card-head"><h2>Halo, ${esc(t.nama_lengkap)}</h2><span class="pill">Kamar ${esc(t.nomor_kamar)}</span></div>
        <div class="grid-4">
          <div class="card tight"><div class="helper">Jatuh Tempo</div><div class="big-number" style="font-size:17px;">${esc(t.tgl_jatuh_tempo)}</div></div>
          <div class="card tight"><div class="helper">Tarif Sewa</div><div class="big-number blue" style="font-size:17px;">${rp(t.locked_price)}</div></div>
          <div class="card tight"><div class="helper">Plat Motor</div><div class="big-number" style="font-size:17px;">${esc(t.plat_motor)}</div></div>
          <div class="card tight"><div class="helper">Sistem</div><div class="big-number" style="font-size:17px;">${esc(t.sistem_bayar)}</div></div>
        </div>
      </div>
      <div class="card mint-band">
        <h3>Akun WiFi Kamar ${esc(t.nomor_kamar)}</h3>
        <div class="grid-2">
          <div class="card tight"><div class="helper">Username</div><div class="big-number" style="font-size:18px;">${esc(wifi.wifi_user)}</div></div>
          <div class="card tight"><div class="helper">Password</div><div class="big-number" style="font-size:18px;">${esc(wifi.wifi_pass)}</div></div>
        </div>
      </div>`;
    return;
  }
  if (state.tenantTab === 'bayar') {
    main.innerHTML = `
      <div class="grid-2">
        <div class="card blue-band"><h3>Rekening Pembayaran</h3><div class="big-number" style="color:#fff;">${esc(kos.nama_bank)} ${esc(kos.no_rekening)}</div><div class="helper">a.n. ${esc(kos.atas_nama)}</div></div>
        <div class="card"><h3>Kirim Bukti Transfer</h3>
          <label>Nominal</label><input id="bNom" type="number" value="${t.locked_price}">
          <label>Keterangan</label><input id="bPer" value="Perpanjang ${esc(t.sistem_bayar)}">
          <label>Foto / PDF Bukti</label><input id="bFile" type="file" accept="image/*,.pdf">
          <div class="btn-row"><button type="button" class="btn primary" onclick="submitPayProof()">Kirim Bukti</button></div>
        </div>
      </div>
      <div class="card"><h3>Riwayat</h3>${payments.map(p => `<div class="list-row"><div><strong>${rp(p.nominal)}</strong><div class="helper">${esc(p.tgl_bayar)}</div></div><span class="pill">${esc(p.status)}</span></div>`).join('') || '<div class="helper">Belum ada data.</div>'}</div>`;
    return;
  }
  main.innerHTML = `<div class="card"><h3>Lapor Keluhan</h3><label>Pesan</label><textarea id="cPesan"></textarea><label>Foto</label><input id="cFile" type="file" accept="image/*"><div class="btn-row"><button type="button" class="btn primary" onclick="submitComplaint()">Kirim</button></div></div>
    <div class="card"><h3>Status Keluhan</h3>${complaints.map(c => `<div class="list-row"><div><strong>${esc(c.pesan)}</strong><div class="helper">${esc(c.tgl_lapor)}</div></div><span class="pill">${esc(c.status)}</span></div>`).join('') || '<div class="helper">Belum ada keluhan.</div>'}</div>`;
}
async function submitPayProof() {
  try {
    const f = await readFileBase64(document.getElementById('bFile'));
    const r = await callApi('apiUploadPaymentProof', { kode_kos: state.tenantAuth.kode, id_penghuni: state.tenantAuth.id, pin: state.tenantAuth.pin, nominal: document.getElementById('bNom').value, periode: document.getElementById('bPer').value, bukti_file: f });
    toast(r.pesan); state.tenantData = await callApi('apiGetTenantDashboard', state.tenantAuth.kode, state.tenantAuth.id, state.tenantAuth.pin); render();
  } catch (e) { toast(e.message); }
}
async function submitComplaint() {
  try {
    const f = await readFileBase64(document.getElementById('cFile'));
    const r = await callApi('apiSubmitComplaint', { kode_kos: state.tenantAuth.kode, id_penghuni: state.tenantAuth.id, pin: state.tenantAuth.pin, pesan: document.getElementById('cPesan').value, foto_file: f });
    toast(r.pesan); state.tenantData = await callApi('apiGetTenantDashboard', state.tenantAuth.kode, state.tenantAuth.id, state.tenantAuth.pin); render();
  } catch (e) { toast(e.message); }
}

// ============================================================
// 3. PENGELOLA / PEMILIK
// ============================================================
function openOwnerLogin() { state.role = 'owner_login'; setNav([], '', ''); render(); }
function renderOwnerLogin(main) {
  main.innerHTML = `<div class="card" style="max-width:460px;margin:20px auto;">
    <h2>Masuk Pengelola / Pemilik Kos</h2>
    <label>Kode Kos</label><input id="oKode" value="${esc(state.kodeKos)}">
    <label>PIN Pengelola</label><input id="oPin" type="password" inputmode="numeric">
    <div class="btn-row"><button type="button" class="btn primary full" onclick="doOwnerLogin()">Masuk Dashboard</button></div>
  </div>`;
}
async function doOwnerLogin() {
  try {
    const k = document.getElementById('oKode').value.trim().toUpperCase();
    const p = document.getElementById('oPin').value.trim();
    state.ownerData = await callApi('apiOwnerLogin', k, p);
    state.kodeKos = k; state.ownerPin = p; state.role = 'owner'; state.ownerTab = 'ringkas';
    render();
  } catch (e) { toast(e.message); }
}
async function refreshOwner() { state.ownerData = await callApi('apiGetOwnerDashboard', state.kodeKos, state.ownerPin); render(); }
function setOwnerTab(k) { state.ownerTab = k; render(); }

function renderOwner(main) {
  setNav([{ k: 'ringkas', l: 'Ringkasan' }, { k: 'kamar', l: 'Kamar & WiFi' }, { k: 'penghuni', l: 'Penghuni' }, { k: 'uang', l: 'Keuangan' }, { k: 'atur', l: 'Pengaturan' }], state.ownerTab, 'setOwnerTab');
  const d = state.ownerData, o = d.owner;
  const pemasukan = d.payments.filter(p => p.status === 'Lunas').reduce((s, p) => s + Number(p.nominal || 0), 0);
  const pengeluaran = d.expenses.reduce((s, e) => s + Number(e.nominal || 0), 0);
  if (state.ownerTab === 'ringkas') {
    const terisi = d.rooms.filter(r => r.status === 'Terisi').length;
    main.innerHTML = `<div class="grid-4" style="margin-bottom:14px;">
      <div class="card tight blue-band"><div class="helper">Pemasukan</div><div class="big-number" style="color:#fff;">${rp(pemasukan)}</div></div>
      <div class="card tight"><div class="helper">Pengeluaran</div><div class="big-number danger">${rp(pengeluaran)}</div></div>
      <div class="card tight mint-band"><div class="helper">Laba Bersih</div><div class="big-number">${rp(pemasukan - pengeluaran)}</div></div>
      <div class="card tight"><div class="helper">Terisi</div><div class="big-number blue">${terisi}/${d.rooms.length}</div></div>
    </div>`;
    return;
  }
  if (state.ownerTab === 'kamar') {
    main.innerHTML = `<div class="grid-3">${d.rooms.map(r => `<div class="card tight">
      <div class="card-head"><h3>Kamar ${r.nomor_kamar}</h3><span class="pill blue">${esc(r.status)}</span></div>
      <label>Tipe</label><select id="rt_${r.id_kamar}">${['Single Bed','Double Bed','Triple Bed'].map(tp => `<option ${r.tipe_kamar===tp?'selected':''}>${tp}</option>`).join('')}</select>
      <label>Status</label><select id="rs_${r.id_kamar}">${['Kosong','Terisi','Perbaikan'].map(st => `<option ${r.status===st?'selected':''}>${st}</option>`).join('')}</select>
      <label>WiFi User</label><input id="wu_${r.id_kamar}" value="${esc(r.wifi_user)}">
      <label>WiFi Pass</label><input id="wp_${r.id_kamar}" value="${esc(r.wifi_pass)}">
      <div class="btn-row"><button type="button" class="btn secondary sm full" onclick="saveRoom('${r.id_kamar}')">Simpan</button></div>
    </div>`).join('')}</div>`;
    return;
  }
  if (state.ownerTab === 'penghuni') {
    main.innerHTML = `<div class="grid-2">${d.tenants.map(t => `<div class="card">
      <div class="card-head"><div><h3>${esc(t.nama_lengkap)}</h3><div class="helper">Kamar ${t.nomor_kamar} (${esc(t.tipe_kamar)})</div></div><span class="pill">${esc(t.status)}</span></div>
      <div class="helper">Jatuh tempo: <strong>${esc(t.tgl_jatuh_tempo)}</strong> | ${rp(t.locked_price)}</div>
      ${renderKtpPreview(t.file_ktp_url)}
      <div class="btn-row">
        ${t.status === 'Menunggu ACC' ? `<button type="button" class="btn primary sm" onclick="accTenant('${t.id_penghuni}','acc')">ACC</button><button type="button" class="btn danger sm" onclick="accTenant('${t.id_penghuni}','tolak')">Tolak</button>` : ''}
        ${t.status === 'Aktif' ? `<button type="button" class="btn secondary sm" onclick="manualEmail('${t.id_penghuni}')">Email</button><button type="button" class="btn ghost sm" onclick="resetPinPrompt('${t.id_penghuni}')">Reset PIN</button><button type="button" class="btn danger sm" onclick="accTenant('${t.id_penghuni}','checkout')">Check-out</button>` : ''}
      </div>
    </div>`).join('')}</div>`;
    return;
  }
  if (state.ownerTab === 'uang') {
    main.innerHTML = `<div class="card"><h3>Pembayaran</h3>${d.payments.map(p => `<div class="list-row"><div><strong>Kamar ${p.nomor_kamar} — ${rp(p.nominal)}</strong><div class="helper">${esc(p.tgl_bayar)}</div></div><div class="btn-row" style="margin:0;"><span class="pill">${esc(p.status)}</span>${p.status==='Menunggu ACC'?`<button type="button" class="btn primary sm" onclick="accPayment('${p.id_bayar}','Lunas')">ACC Lunas</button>`:''}</div></div>`).join('') || '<div class="helper">Belum ada transaksi.</div>'}</div>`;
    return;
  }
  main.innerHTML = `<div class="card"><h3>Pengaturan Kos</h3>
    <label>Nama Kos</label><input id="sNama" value="${esc(o.nama_kos)}">
    <label>Bank</label><input id="sBank" value="${esc(o.nama_bank)}">
    <label>No. Rekening</label><input id="sRek" value="${esc(o.no_rekening)}">
    <label>Atas Nama</label><input id="sAn" value="${esc(o.atas_nama)}">
    <div class="btn-row"><button type="button" class="btn primary" onclick="saveSettings()">Simpan</button><button type="button" class="btn secondary" onclick="testEmail()">Tes Email</button></div>
  </div>`;
}
async function saveRoom(id) { await callApi('apiUpdateRoom', state.kodeKos, state.ownerPin, { id_kamar: id, tipe_kamar: document.getElementById('rt_'+id).value, status: document.getElementById('rs_'+id).value, wifi_user: document.getElementById('wu_'+id).value, wifi_pass: document.getElementById('wp_'+id).value }); toast('Disimpan'); refreshOwner(); }
async function accTenant(id, act) { await callApi('apiAccTenant', state.kodeKos, state.ownerPin, id, act); toast('Diperbarui'); refreshOwner(); }
async function accPayment(id, st) { await callApi('apiAccPayment', state.kodeKos, state.ownerPin, id, st); toast('Diperbarui'); refreshOwner(); }
async function resetPinPrompt(id) { const np = prompt('PIN baru (min 4):'); if (!np) return; await callApi('apiResetTenantPin', state.kodeKos, state.ownerPin, id, np); toast('PIN direset'); }
async function manualEmail(id) { const r = await callApi('apiSendManualEmail', state.kodeKos, state.ownerPin, id); toast(r.pesan); }
async function saveSettings() { await callApi('apiUpdateOwnerSettings', state.kodeKos, state.ownerPin, { nama_kos: document.getElementById('sNama').value, nama_bank: document.getElementById('sBank').value, no_rekening: document.getElementById('sRek').value, atas_nama: document.getElementById('sAn').value }); toast('Disimpan'); refreshOwner(); }
async function testEmail() { const r = await callApi('apiSendTestEmail', state.kodeKos, state.ownerPin); toast(r.pesan); }

// ============================================================
// 4. SUPER ADMIN (Bisa EDIT data Pemilik & Penghuni Kos!)
// ============================================================
function openAdmin() { state.role = 'admin'; setNav([], '', ''); render(); }
function setAdminTab(k) { state.adminTab = k; render(); }

function renderAdmin(main) {
  if (!state.adminPin) {
    main.innerHTML = `<div class="card" style="max-width:460px;margin:20px auto;">
      <h2>Masuk Super Admin</h2>
      <p class="helper">PIN Super Admin tersimpan ter-hash di Script Properties.</p>
      <label>PIN Super Admin</label><input id="admPin" type="password" inputmode="numeric">
      <div class="btn-row"><button type="button" class="btn primary full" onclick="doAdminLogin()">Masuk Panel Super Admin</button></div>
    </div>`;
    return;
  }

  setNav([
    { k: 'owners', l: 'Pemilik Kos' },
    { k: 'tenants', l: 'Penghuni Kos' },
    { k: 'setting', l: 'Pengaturan API & PIN' }
  ], state.adminTab, 'setAdminTab');

  if (state.adminTab === 'owners') {
    main.innerHTML = `
      <div class="card">
        <h2>Daftar Pengelola / Pemilik Kos</h2>
        ${state.adminOwners.map(o => `<div class="list-row">
          <div>
            <strong>${esc(o.nama_kos)}</strong> <span class="pill blue">${esc(o.kode_kos)}</span>
            <div class="helper">${esc(o.email_pemilik)} &middot; ${esc(o.nama_bank)} ${esc(o.no_rekening)}</div>
          </div>
          <div class="btn-row" style="margin:0;">
            <button type="button" class="btn secondary sm" onclick="openEditOwner('${esc(o.kode_kos)}')">Edit Data</button>
            <button type="button" class="btn ghost sm" onclick="adminResetOwner('${esc(o.kode_kos)}')">Reset PIN</button>
            <button type="button" class="btn ${o.status_aktif==='Ya'?'ghost':'danger'} sm" onclick="toggleOwner('${esc(o.kode_kos)}','${o.status_aktif==='Ya'?'Tidak':'Ya'}')">${o.status_aktif==='Ya'?'Aktif':'Nonaktif'}</button>
          </div>
        </div>`).join('')}
      </div>
      <div class="card">
        <h3>Tambah Pemilik Kos Baru</h3>
        <div class="grid-2">
          <div><label>Kode Kos</label><input id="noKode" placeholder="KOS-02"></div>
          <div><label>Nama Kos</label><input id="noNama"></div>
          <div><label>Email Pemilik</label><input id="noEmail" type="email"></div>
          <div><label>PIN Awal (min 6)</label><input id="noPin" type="password" inputmode="numeric"></div>
        </div>
        <div class="btn-row"><button type="button" class="btn primary" onclick="adminCreateOwner()">Tambah Kos</button></div>
      </div>`;
    return;
  }

  if (state.adminTab === 'tenants') {
    main.innerHTML = `
      <div class="card">
        <h2>Data Seluruh Penghuni Kos</h2>
        <p class="helper">Super Admin dapat langsung mengedit data penghuni yang salah ketik tanpa membuka Google Sheets.</p>
        ${state.adminTenants.map(t => `<div class="list-row">
          <div>
            <strong>${esc(t.nama_lengkap)}</strong> <span class="pill blue">${esc(t.kode_kos)} · #${esc(t.nomor_kamar)}</span> <span class="pill">${esc(t.status)}</span>
            <div class="helper">${esc(t.email)} &middot; ${esc(t.no_hp)} &middot; Jatuh tempo: ${esc(t.tgl_jatuh_tempo)}</div>
          </div>
          <div class="btn-row" style="margin:0;">
            <button type="button" class="btn secondary sm" onclick="openEditTenant('${esc(t.id_penghuni)}')">Edit Data</button>
          </div>
        </div>`).join('') || '<div class="helper">Belum ada data penghuni.</div>'}
      </div>`;
    return;
  }

  main.innerHTML = `
    <div class="grid-2">
      <div class="card">
        <h3>Koneksi API Backend</h3>
        <label>URL Web App Google Apps Script</label>
        <input id="admApiUrl" type="url" value="${esc(state.apiUrl)}" placeholder="https://script.google.com/macros/s/.../exec">
        <div class="btn-row"><button type="button" class="btn primary" onclick="saveAdminApiUrl()">Simpan URL API</button></div>
      </div>
      <div class="card">
        <h3>Ganti PIN Super Admin</h3>
        <label>PIN Baru (min 6)</label>
        <input id="newAdmPin" type="password" inputmode="numeric">
        <div class="btn-row"><button type="button" class="btn ghost" onclick="adminChangeOwnPin()">Simpan PIN Baru</button></div>
      </div>
    </div>`;
}

async function doAdminLogin() {
  try {
    const p = document.getElementById('admPin').value.trim();
    state.adminOwners = await callApi('apiAdminListOwners', p);
    state.adminTenants = await callApi('apiAdminListTenants', p, '');
    state.adminPin = p; state.adminTab = 'owners';
    render();
  } catch (e) { toast(e.message); }
}

function openEditOwner(kode) {
  const o = state.adminOwners.find(x => x.kode_kos === kode);
  if (!o) return;
  document.getElementById('editDialogBody').innerHTML = `
    <h2>Edit Pengelola (${esc(o.kode_kos)})</h2>
    <label>Kode Kos</label><input id="eoKode" value="${esc(o.kode_kos)}">
    <p class="helper" style="margin-top:4px;">Jika kode kos diganti, semua kamar & penghuni ikut dipindahkan ke kode baru.</p>
    <label>Nama Kos</label><input id="eoNama" value="${esc(o.nama_kos)}">
    <label>Alamat</label><input id="eoAlamat" value="${esc(o.alamat)}">
    <label>Email Pemilik</label><input id="eoEmail" value="${esc(o.email_pemilik)}">
    <div class="grid-2">
      <div><label>Bank</label><input id="eoBank" value="${esc(o.nama_bank)}"></div>
      <div><label>No. Rekening</label><input id="eoRek" value="${esc(o.no_rekening)}"></div>
    </div>
    <label>Atas Nama</label><input id="eoAn" value="${esc(o.atas_nama)}">
    <label>Tarif Tamu/Malam (Rp)</label><input id="eoTamu" type="number" value="${o.tarif_tamu_malam || 0}">
    <label>PIN Baru (opsional, min 6 karakter)</label><input id="eoNewPin" type="password" inputmode="numeric" placeholder="Kosongkan jika tidak diubah">
    <div class="dialog-actions">
      <button type="button" class="btn ghost" onclick="document.getElementById('editDialog').close()">Batal</button>
      <button type="button" class="btn primary" onclick="saveEditOwner('${esc(o.kode_kos)}')">Simpan Perubahan</button>
    </div>`;
  document.getElementById('editDialog').showModal();
}

async function saveEditOwner(oldKode) {
  try {
    const r = await callApi('apiAdminUpdateOwner', state.adminPin, {
      old_kode_kos: oldKode,
      kode_kos: document.getElementById('eoKode').value.trim().toUpperCase(),
      nama_kos: document.getElementById('eoNama').value,
      alamat: document.getElementById('eoAlamat').value,
      email_pemilik: document.getElementById('eoEmail').value,
      nama_bank: document.getElementById('eoBank').value,
      no_rekening: document.getElementById('eoRek').value,
      atas_nama: document.getElementById('eoAn').value,
      tarif_tamu_malam: document.getElementById('eoTamu').value,
      new_pin: document.getElementById('eoNewPin').value.trim()
    });
    toast(r.pesan);
    document.getElementById('editDialog').close();
    state.adminOwners = await callApi('apiAdminListOwners', state.adminPin);
    state.adminTenants = await callApi('apiAdminListTenants', state.adminPin, '');
    render();
  } catch (e) { toast(e.message); }
}

function openEditTenant(id) {
  const t = state.adminTenants.find(x => x.id_penghuni === id);
  if (!t) return;
  document.getElementById('editDialogBody').innerHTML = `
    <h2>Edit Data Penghuni</h2>
    <div class="grid-2">
      <div><label>Kode Kos</label><input id="etKode" value="${esc(t.kode_kos)}"></div>
      <div><label>Nomor Kamar</label><input id="etKamar" value="${esc(t.nomor_kamar)}"></div>
      <div><label>Nama Lengkap</label><input id="etNama" value="${esc(t.nama_lengkap)}"></div>
      <div><label>Email</label><input id="etEmail" value="${esc(t.email)}"></div>
      <div><label>No. HP</label><input id="etHp" value="${esc(t.no_hp)}"></div>
      <div><label>Status</label><select id="etStatus">${['Aktif','Menunggu ACC','Keluar'].map(s => `<option ${t.status===s?'selected':''}>${s}</option>`).join('')}</select></div>
      <div><label>Nama Ortu</label><input id="etOrtu" value="${esc(t.nama_ortu)}"></div>
      <div><label>No. HP Ortu</label><input id="etHpOrtu" value="${esc(t.no_hp_ortu)}"></div>
      <div><label>Sistem Bayar</label><select id="etSistem">${['3bln','6bln','1thn'].map(s => `<option ${t.sistem_bayar===s?'selected':''}>${s}</option>`).join('')}</select></div>
      <div><label>Tarif Terkunci</label><input id="etHarga" type="number" value="${t.locked_price || 0}"></div>
      <div><label>Jatuh Tempo</label><input id="etTempo" type="date" value="${esc(t.tgl_jatuh_tempo)}"></div>
      <div><label>Plat Motor</label><input id="etPlat" value="${esc(t.plat_motor)}"></div>
    </div>
    <label>Alamat Asal</label><textarea id="etAlamat">${esc(t.alamat_asal)}</textarea>
    <label>PIN Baru (opsional, min 4 karakter)</label><input id="etNewPin" type="password" inputmode="numeric" placeholder="Kosongkan jika tidak diubah">
    <div class="dialog-actions">
      <button type="button" class="btn ghost" onclick="document.getElementById('editDialog').close()">Batal</button>
      <button type="button" class="btn primary" onclick="saveEditTenant('${esc(t.id_penghuni)}')">Simpan Perubahan</button>
    </div>`;
  document.getElementById('editDialog').showModal();
}

async function saveEditTenant(id) {
  try {
    const r = await callApi('apiAdminUpdateTenant', state.adminPin, {
      id_penghuni: id,
      kode_kos: document.getElementById('etKode').value.trim().toUpperCase(),
      nama_lengkap: document.getElementById('etNama').value,
      email: document.getElementById('etEmail').value,
      no_hp: document.getElementById('etHp').value,
      nomor_kamar: document.getElementById('etKamar').value,
      nama_ortu: document.getElementById('etOrtu').value,
      no_hp_ortu: document.getElementById('etHpOrtu').value,
      sistem_bayar: document.getElementById('etSistem').value,
      status: document.getElementById('etStatus').value,
      locked_price: document.getElementById('etHarga').value,
      tgl_jatuh_tempo: document.getElementById('etTempo').value,
      plat_motor: document.getElementById('etPlat').value,
      alamat_asal: document.getElementById('etAlamat').value,
      new_pin: document.getElementById('etNewPin').value.trim()
    });
    toast(r.pesan);
    document.getElementById('editDialog').close();
    state.adminTenants = await callApi('apiAdminListTenants', state.adminPin, '');
    render();
  } catch (e) { toast(e.message); }
}


async function toggleOwner(kode, st) { await callApi('apiAdminToggleOwner', state.adminPin, kode, st); state.adminOwners = await callApi('apiAdminListOwners', state.adminPin); render(); }
async function adminCreateOwner() {
  try {
    const r = await callApi('apiAdminCreateOwner', state.adminPin, { kode_kos: document.getElementById('noKode').value, nama_kos: document.getElementById('noNama').value, email_pemilik: document.getElementById('noEmail').value, pin_pemilik: document.getElementById('noPin').value });
    toast(r.pesan); state.adminOwners = await callApi('apiAdminListOwners', state.adminPin); render();
  } catch (e) { toast(e.message); }
}
async function adminResetOwner(kode) { const np = prompt('PIN baru (min 6):'); if (!np) return; const r = await callApi('apiAdminResetOwnerPin', state.adminPin, kode, np); toast(r.pesan); }
async function adminChangeOwnPin() { const np = document.getElementById('newAdmPin').value.trim(); const r = await callApi('apiAdminChangeOwnPin', state.adminPin, np); state.adminPin = np; toast(r.pesan); }
function saveAdminApiUrl() {
  const url = document.getElementById('admApiUrl').value.trim();
  if (!url.startsWith('https://script.google.com/')) return toast('URL tidak valid.');
  state.apiUrl = url; localStorage.setItem(API_URL_KEY, url); toast('URL API disimpan.');
}

goHome();
