/**
 * KosMini v6 — Frontend Produksi Lengkap (Semua Fitur v1–v5 Restored + Bug Fixed)
 * Desain: Clean Editorial Blue + Hero Banner Ilustrasi Perempuan (Desktop & Mobile)
 */
const DEFAULT_API_URL = 'https://script.google.com/macros/s/AKfycbyAsNPSOWWayCR_OWb3muq_UJ2vCbQC5awogycDytvOjzQh892-8IMXjMHYcoAmJtyTXQ/exec';
const LANDING_PAGE_URL = 'https://kostgbw.github.io/';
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
  adminTab: 'owners',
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
  window._t = setTimeout(() => el.style.display = 'none', 3400);
}

function renderDocPreview(url, label) {
  if (!url) return '';
  const safe = esc(url);
  const m = String(url).match(/\/d\/([a-zA-Z0-9_-]+)/) || String(url).match(/[?&]id=([a-zA-Z0-9_-]+)/);
  if (m && m[1]) {
    return `<div class="ktp-preview-wrap">
      <div class="ktp-preview-head"><span>${esc(label || 'Dokumen')}</span><a href="${safe}" target="_blank" rel="noopener">Buka Penuh</a></div>
      <iframe class="ktp-preview-frame" src="https://drive.google.com/file/d/${m[1]}/preview" loading="lazy" title="${esc(label || 'Pratinjau Dokumen')}"></iframe>
    </div>`;
  }
  return `<div class="ktp-preview-wrap">
    <div class="ktp-preview-head"><span>${esc(label || 'Dokumen')}</span><a href="${safe}" target="_blank" rel="noopener">Buka Penuh</a></div>
    <img class="ktp-preview-img" src="${safe}" alt="${esc(label || 'Dokumen')}" loading="lazy">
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

// ============================================================
// 0. BERANDA & BANTUAN
// ============================================================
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
            <p>Kelola kamar, keuangan, WiFi, verifikasi pendaftar, rekap bulanan, dan pengingat WA/email.</p>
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
    <p class="helper">Jika lupa PIN penghuni, silakan hubungi pengelola kos untuk reset PIN dari dashboard pengelola. Untuk kendala teknis atau kode kos baru, hubungi Super Admin.</p>
    <div class="btn-row">
      <button type="button" class="btn primary" onclick="goHome()">Kembali ke Beranda</button>
    </div>
  </div>`;
}

// ============================================================
// 1. CALON PENGHUNI (Publik)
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
// 2. PENGHUNI KOS (Semua Fitur v1–v5 Lengkap!)
// ============================================================
function openTenantLogin() { state.role = 'tenant_login'; setNav([], '', ''); render(); }
function renderTenantLogin(main) {
  main.innerHTML = `<div class="card" style="max-width:460px;margin:20px auto;">
    <h2>Masuk Penghuni Kos</h2>
    <p class="helper">Gunakan email dan PIN yang telah terdaftar.</p>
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
    document.getElementById('topTitle').textContent = state.tenantData.kos.nama_kos;
    document.getElementById('topSub').textContent = 'Kamar ' + state.tenantData.tenant.nomor_kamar + ' — ' + state.tenantData.tenant.tipe_kamar;
    render();
  } catch (err) { toast(err.message); }
}
function setTenantTab(k) { state.tenantTab = k; render(); }

function renderTenant(main) {
  setNav([{ k: 'utama', l: 'Utama' }, { k: 'bayar', l: 'Bayar' }, { k: 'lapor', l: 'Keluhan' }], state.tenantTab, 'setTenantTab');
  const { kos, tenant: t, wifi, payments, guests, complaints } = state.tenantData;

  if (state.tenantTab === 'utama') {
    const today = new Date(); today.setHours(0, 0, 0, 0);
    const due = new Date(t.tgl_jatuh_tempo);
    const diff = isNaN(due) ? null : Math.ceil((due - today) / 86400000);
    let alertClass = '', alertTitle = '', alertMsg = '';
    if (diff !== null) {
      if (diff < 0) {
        alertClass = 'danger';
        alertTitle = `Pembayaran Terlambat ${Math.abs(diff)} Hari`;
        alertMsg = `Jatuh tempo Anda adalah ${esc(t.tgl_jatuh_tempo)}. Mohon segera melakukan pembayaran sebesar ${rp(t.locked_price)} dan unggah bukti transfer.`;
      } else if (diff <= 7) {
        alertClass = 'warn';
        alertTitle = diff === 0 ? 'Jatuh Tempo Hari Ini!' : `Tenggang Waktu ${diff} Hari Lagi`;
        alertMsg = `Sewa kamar ${esc(t.nomor_kamar)} jatuh tempo pada ${esc(t.tgl_jatuh_tempo)} sebesar ${rp(t.locked_price)}.`;
      } else {
        alertClass = 'blue';
        alertTitle = `Status Pembayaran Aman (${diff} hari lagi)`;
        alertMsg = `Jadwal bayar berikutnya pada ${esc(t.tgl_jatuh_tempo)}.`;
      }
    }

    main.innerHTML = `
      ${diff !== null ? `<div class="card" style="border-left:4px solid ${alertClass==='danger'?'#B91C1C':(alertClass==='warn'?'#D97706':'#1D56B3')};">
        <div class="card-head" style="margin-bottom:4px;"><h3>${alertTitle}</h3><span class="pill ${alertClass}">${esc(t.tgl_jatuh_tempo)}</span></div>
        <p class="helper" style="margin:0;">${alertMsg}</p>
      </div>` : ''}

      <div class="card">
        <div class="card-head"><h2>Halo, ${esc(t.nama_lengkap)}</h2><span class="pill">Kamar ${esc(t.nomor_kamar)} · ${esc(t.tipe_kamar)}</span></div>
        <div class="grid-4">
          <div class="card tight"><div class="helper">Tanggal Masuk</div><div class="big-number" style="font-size:17px;">${esc(t.tgl_masuk || '-')}</div></div>
          <div class="card tight"><div class="helper">Bayar Kembali</div><div class="big-number" style="font-size:17px;">${esc(t.tgl_jatuh_tempo || '-')}</div></div>
          <div class="card tight"><div class="helper">Tarif Sewa (${esc(t.sistem_bayar)})</div><div class="big-number blue" style="font-size:17px;">${rp(t.locked_price)}</div></div>
          <div class="card tight"><div class="helper">Plat Motor</div><div class="big-number" style="font-size:17px;">${esc(t.plat_motor || '-')}</div></div>
        </div>
      </div>

      <div class="card mint-band">
        <h3>Akun WiFi Kamar ${esc(t.nomor_kamar)}</h3>
        <div class="grid-2">
          <div class="card tight"><div class="helper">Username WiFi</div><div class="big-number" style="font-size:18px;">${esc(wifi.wifi_user)}</div></div>
          <div class="card tight"><div class="helper">Password WiFi</div><div class="big-number" style="font-size:18px;">${esc(wifi.wifi_pass)}</div></div>
        </div>
      </div>

      <div class="card">
        <h3>Data Diri Penghuni</h3>
        <div class="grid-2">
          <div class="helper">Email: <strong>${esc(t.email)}</strong></div>
          <div class="helper">No. HP / WA: <strong>${esc(t.no_hp || '-')}</strong></div>
          <div class="helper">Alamat Asal: <strong>${esc(t.alamat_asal || '-')}</strong></div>
          <div class="helper">Nama Orang Tua: <strong>${esc(t.nama_ortu || '-')}</strong></div>
          <div class="helper">No. HP Orang Tua: <strong>${esc(t.no_hp_ortu || '-')}</strong></div>
          <div class="helper">Membawa Motor: <strong>${esc(t.bawa_motor || '-')}</strong></div>
        </div>
      </div>

      ${guests && guests.length ? `<div class="card"><h3>Riwayat Tamu Menginap</h3>
        ${guests.map(g => `<div class="list-row"><div><strong>${esc(g.nama_tamu)}</strong><div class="helper">${g.jumlah_malam} malam · ${esc(g.tgl_checkin)}</div></div><span class="pill ${g.status_bayar==='Lunas'?'':'warn'}">${rp(g.total_biaya)} — ${esc(g.status_bayar)}</span></div>`).join('')}
      </div>` : ''}`;
    return;
  }

  if (state.tenantTab === 'bayar') {
    main.innerHTML = `
      <div class="grid-2">
        <div class="card blue-band"><h3>Rekening Pembayaran</h3><div class="big-number" style="color:#fff;">${esc(kos.nama_bank)} ${esc(kos.no_rekening)}</div><div class="helper">a.n. ${esc(kos.atas_nama)}</div></div>
        <div class="card"><h3>Kirim Bukti Transfer</h3>
          <label>Nominal Transfer (Rp)</label><input id="bNom" type="number" value="${t.locked_price}">
          <label>Keterangan / Periode</label><input id="bPer" value="Perpanjang ${esc(t.sistem_bayar)}">
          <label>Foto / PDF Bukti Transfer</label><input id="bFile" type="file" accept="image/*,.pdf">
          <div class="btn-row"><button type="button" class="btn primary" onclick="submitPayProof()">Kirim Bukti</button></div>
        </div>
      </div>
      <div class="card"><h3>Riwayat Pembayaran</h3>${payments.map(p => `<div class="list-row"><div><strong>${rp(p.nominal)}</strong><div class="helper">${esc(p.jenis)} · ${esc(p.periode)} (${esc(p.tgl_bayar)})</div></div><span class="pill ${p.status==='Lunas'?'':'warn'}">${esc(p.status)}</span></div>`).join('') || '<div class="helper">Belum ada data pembayaran.</div>'}</div>`;
    return;
  }

  main.innerHTML = `<div class="card"><h3>Lapor Keluhan / Kerusakan</h3><label>Apa yang perlu diperbaiki?</label><textarea id="cPesan"></textarea><label>Foto (opsional)</label><input id="cFile" type="file" accept="image/*"><div class="btn-row"><button type="button" class="btn primary" onclick="submitComplaint()">Kirim Keluhan</button></div></div>
    <div class="card"><h3>Status Keluhan Saya</h3>${complaints.map(c => `<div class="list-row"><div><strong>${esc(c.pesan)}</strong><div class="helper">${esc(c.tgl_lapor)}</div></div><span class="pill warn">${esc(c.status)}</span></div>`).join('') || '<div class="helper">Belum ada keluhan.</div>'}</div>`;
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
// 3. PENGELOLA / PEMILIK (Semua Fitur v1–v5 Restored!)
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
    document.getElementById('topTitle').textContent = state.ownerData.owner.nama_kos;
    document.getElementById('topSub').textContent = 'Dashboard Pengelola';
    render();
  } catch (e) { toast(e.message); }
}
async function refreshOwner() { state.ownerData = await callApi('apiGetOwnerDashboard', state.kodeKos, state.ownerPin); render(); }
function setOwnerTab(k) { state.ownerTab = k; render(); }

function renderOwner(main) {
  setNav([
    { k: 'ringkas', l: 'Ringkasan' },
    { k: 'kamar', l: 'Kamar & WiFi' },
    { k: 'penghuni', l: 'Penghuni' },
    { k: 'uang', l: 'Keuangan' },
    { k: 'atur', l: 'Pengaturan' }
  ], state.ownerTab, 'setOwnerTab');

  const d = state.ownerData, o = d.owner;
  const lunas = d.payments.filter(p => p.status === 'Lunas');
  const pemasukan = lunas.reduce((s, p) => s + Number(p.nominal || 0), 0);
  const pengeluaran = d.expenses.reduce((s, e) => s + Number(e.nominal || 0), 0);

  if (state.ownerTab === 'ringkas') {
    const terisi = d.rooms.filter(r => r.status === 'Terisi').length;
    const pendingT = d.tenants.filter(t => t.status === 'Menunggu ACC').length;
    const pendingP = d.payments.filter(p => p.status === 'Menunggu ACC').length;

    // Rekap Bulanan otomatis dari payments (Lunas) & expenses
    const rekapMap = {};
    lunas.forEach(p => {
      const bln = String(p.tgl_bayar || '').slice(0, 7) || 'Lainnya';
      if (!rekapMap[bln]) rekapMap[bln] = { masuk: 0, keluar: 0 };
      rekapMap[bln].masuk += Number(p.nominal || 0);
    });
    d.expenses.forEach(e => {
      const bln = String(e.tanggal || '').slice(0, 7) || 'Lainnya';
      if (!rekapMap[bln]) rekapMap[bln] = { masuk: 0, keluar: 0 };
      rekapMap[bln].keluar += Number(e.nominal || 0);
    });
    const bulanList = Object.keys(rekapMap).sort().reverse();

    main.innerHTML = `
      <div class="grid-4" style="margin-bottom:14px;">
        <div class="card tight blue-band"><div class="helper">Pemasukan Lunas</div><div class="big-number" style="color:#fff;">${rp(pemasukan)}</div></div>
        <div class="card tight"><div class="helper">Pengeluaran</div><div class="big-number danger">${rp(pengeluaran)}</div></div>
        <div class="card tight mint-band"><div class="helper">Laba Bersih</div><div class="big-number">${rp(pemasukan - pengeluaran)}</div></div>
        <div class="card tight"><div class="helper">Kamar Terisi</div><div class="big-number blue">${terisi}/${d.rooms.length}</div></div>
      </div>

      <div class="grid-2">
        <div class="card">
          <h3>Perlu Dicek Hari Ini</h3>
          <div class="list-row"><span>Pendaftar baru menunggu ACC</span><span class="pill warn">${pendingT} orang</span></div>
          <div class="list-row"><span>Bukti bayar menunggu ACC</span><span class="pill warn">${pendingP} transaksi</span></div>
          <div class="list-row"><span>Keluhan penghuni baru</span><span class="pill blue">${d.complaints.filter(c=>c.status==='Baru').length} laporan</span></div>
        </div>
        <div class="card">
          <h3>Keluhan Penghuni</h3>
          ${d.complaints.map(c => `<div class="list-row">
            <div><strong>Kamar ${esc(c.nomor_kamar)}</strong><div class="helper">${esc(c.pesan)} (${esc(c.tgl_lapor)})</div></div>
            <div class="btn-row" style="margin:0;">
              <span class="pill">${esc(c.status)}</span>
              ${c.status !== 'Selesai' ? `<button type="button" class="btn secondary sm" onclick="updateComplaint('${esc(c.id_keluhan)}','Selesai')">Selesai</button>` : ''}
            </div>
          </div>`).join('') || '<div class="helper">Semua kamar aman, belum ada keluhan.</div>'}
        </div>
      </div>

      <div class="card">
        <h3>Rekap Bulanan (Pemasukan vs Pengeluaran)</h3>
        ${bulanList.map(b => {
          const r = rekapMap[b];
          return `<div class="list-row">
            <strong>${esc(b)}</strong>
            <div class="helper">Masuk: <strong style="color:#065F46;">${rp(r.masuk)}</strong> &middot; Keluar: <strong style="color:#B91C1C;">${rp(r.keluar)}</strong> &middot; Bersih: <strong>${rp(r.masuk - r.keluar)}</strong></div>
          </div>`;
        }).join('') || '<div class="helper">Belum ada transaksi tercatat.</div>'}
      </div>`;
    return;
  }

  if (state.ownerTab === 'kamar') {
    main.innerHTML = `<div class="grid-3">${d.rooms.map(r => `<div class="card tight">
      <div class="card-head"><h3>Kamar ${r.nomor_kamar}</h3><span class="pill ${r.status==='Kosong'?'':(r.status==='Terisi'?'blue':'warn')}">${esc(r.status)}</span></div>
      <label>Tipe</label><select id="rt_${r.id_kamar}">${['Single Bed','Double Bed','Triple Bed'].map(tp => `<option ${r.tipe_kamar===tp?'selected':''}>${tp}</option>`).join('')}</select>
      <label>Status</label><select id="rs_${r.id_kamar}">${['Kosong','Terisi','Perbaikan'].map(st => `<option ${r.status===st?'selected':''}>${st}</option>`).join('')}</select>
      <label>WiFi User</label><input id="wu_${r.id_kamar}" value="${esc(r.wifi_user)}">
      <label>WiFi Pass</label><input id="wp_${r.id_kamar}" value="${esc(r.wifi_pass)}">
      <label>Catatan</label><input id="wc_${r.id_kamar}" value="${esc(r.catatan || '')}">
      <div class="btn-row"><button type="button" class="btn secondary sm full" onclick="saveRoom('${r.id_kamar}')">Simpan Kamar</button></div>
    </div>`).join('')}</div>`;
    return;
  }

  if (state.ownerTab === 'penghuni') {
    main.innerHTML = `<div class="grid-2">${d.tenants.map(t => {
      const waText = encodeURIComponent(`Halo ${t.nama_lengkap}, pengingat sewa kamar ${t.nomor_kamar} jatuh tempo ${t.tgl_jatuh_tempo} sebesar ${rp(t.locked_price)}. Transfer ke ${o.nama_bank} ${o.no_rekening} a.n. ${o.atas_nama}.`);
      const hpClean = String(t.no_hp || '').replace(/^0/, '62').replace(/\D/g, '');
      return `<div class="card">
        <div class="card-head"><div><h3>${esc(t.nama_lengkap)}</h3><div class="helper">Kamar ${esc(t.nomor_kamar)} (${esc(t.tipe_kamar)})</div></div><span class="pill ${t.status==='Aktif'?'':'warn'}">${esc(t.status)}</span></div>
        <div class="helper">Email: <strong>${esc(t.email)}</strong></div>
        <div class="helper">HP / WA: <strong>${esc(t.no_hp || '-')}</strong></div>
        <div class="helper">Alamat Asal: ${esc(t.alamat_asal || '-')}</div>
        <div class="helper">Ortu: ${esc(t.nama_ortu || '-')} (${esc(t.no_hp_ortu || '-')})</div>
        <div class="helper">Masuk: ${esc(t.tgl_masuk || '-')} &middot; Jatuh tempo: <strong>${esc(t.tgl_jatuh_tempo || '-')}</strong></div>
        <div class="helper">Tarif terkunci: <strong>${rp(t.locked_price)}</strong> (${esc(t.sistem_bayar)}) &middot; Motor: ${esc(t.plat_motor || '-')}</div>
        ${renderDocPreview(t.file_ktp_url, 'Dokumen KTP / SIM')}
        <div class="btn-row">
          ${t.status === 'Menunggu ACC' ? `<button type="button" class="btn primary sm" onclick="accTenant('${t.id_penghuni}','acc')">ACC Penghuni</button><button type="button" class="btn danger sm" onclick="accTenant('${t.id_penghuni}','tolak')">Tolak</button>` : ''}
          ${t.status === 'Aktif' ? `
            <a class="btn secondary sm" href="https://wa.me/${hpClean}?text=${waText}" target="_blank" rel="noopener">Kirim WA</a>
            <button type="button" class="btn secondary sm" onclick="manualEmail('${t.id_penghuni}')">Kirim Email</button>
            <button type="button" class="btn ghost sm" onclick="resetPinPrompt('${t.id_penghuni}')">Reset PIN</button>
            <button type="button" class="btn danger sm" onclick="accTenant('${t.id_penghuni}','checkout')">Check-out</button>` : ''}
        </div>
      </div>`;
    }).join('') || '<div class="card helper">Belum ada penghuni terdaftar.</div>'}</div>`;
    return;
  }

  if (state.ownerTab === 'uang') {
    const aktifOpts = d.tenants.filter(t => t.status === 'Aktif').map(t => `<option value="${t.id_penghuni}">Kamar ${t.nomor_kamar} — ${esc(t.nama_lengkap)}</option>`).join('');
    main.innerHTML = `
      <div class="grid-2">
        <div class="card">
          <h3>Catat Pengeluaran Operasional</h3>
          <label>Tanggal</label><input id="eTgl" type="date" value="${new Date().toISOString().slice(0,10)}">
          <label>Kategori</label><input id="eKat" placeholder="Listrik, Air, WiFi, Perbaikan">
          <label>Nominal (Rp)</label><input id="eNom" type="number" placeholder="0">
          <label>Catatan</label><input id="eCat" placeholder="Keterangan singkat">
          <div class="btn-row"><button type="button" class="btn primary" onclick="addExpense()">Simpan Pengeluaran</button></div>
        </div>
        <div class="card">
          <h3>Catat Tamu Menginap (${rp(o.tarif_tamu_malam)}/malam)</h3>
          <label>Penghuni</label><select id="gTenant">${aktifOpts}</select>
          <label>Nama Tamu</label><input id="gNama" placeholder="Nama tamu">
          <div class="grid-2">
            <div><label>Jumlah Malam</label><input id="gMalam" type="number" value="1" min="1"></div>
            <div><label>Status Bayar</label><select id="gStatus"><option value="Lunas">Lunas</option><option value="Belum Bayar">Belum Bayar</option></select></div>
          </div>
          <div class="btn-row"><button type="button" class="btn secondary" onclick="addGuest()">Simpan Tamu</button></div>
        </div>
      </div>

      <div class="card">
        <h3>Konfirmasi Pembayaran Masuk</h3>
        ${d.payments.map(p => `<div class="list-row">
          <div>
            <strong>Kamar ${esc(p.nomor_kamar)} — ${rp(p.nominal)}</strong>
            <div class="helper">${esc(p.jenis)} (${esc(p.periode)}) · ${esc(p.tgl_bayar)}</div>
            ${p.bukti_transfer_url ? `<div class="helper"><a href="${esc(p.bukti_transfer_url)}" target="_blank" rel="noopener">Lihat Bukti Transfer</a></div>` : ''}
          </div>
          <div class="btn-row" style="margin:0;">
            <span class="pill ${p.status==='Lunas'?'':'warn'}">${esc(p.status)}</span>
            ${p.status==='Menunggu ACC'?`<button type="button" class="btn primary sm" onclick="accPayment('${p.id_bayar}','Lunas')">ACC Lunas</button><button type="button" class="btn danger sm" onclick="accPayment('${p.id_bayar}','Ditolak')">Tolak</button>`:''}
          </div>
        </div>`).join('') || '<div class="helper">Belum ada transaksi.</div>'}
      </div>

      <div class="card">
        <h3>Riwayat Pengeluaran Operasional</h3>
        ${d.expenses.map(e => `<div class="list-row"><div><strong>${esc(e.kategori)}</strong><div class="helper">${esc(e.tanggal)} · ${esc(e.catatan || '-')}</div></div><strong style="color:#B91C1C;">-${rp(e.nominal)}</strong></div>`).join('') || '<div class="helper">Belum ada pengeluaran tercatat.</div>'}
      </div>

      <div class="card">
        <h3>Riwayat Tamu Menginap</h3>
        ${d.guests.map(g => `<div class="list-row">
          <div><strong>${esc(g.nama_tamu)} (Kamar ${esc(g.nomor_kamar)})</strong><div class="helper">${g.jumlah_malam} malam · ${rp(g.total_biaya)}</div></div>
          <div class="btn-row" style="margin:0;">
            <span class="pill ${g.status_bayar==='Lunas'?'':'warn'}">${esc(g.status_bayar)}</span>
            ${g.status_bayar !== 'Lunas' ? `<button type="button" class="btn primary sm" onclick="markGuestPaid('${esc(g.id_tamu)}')">Tandai Lunas</button>` : ''}
          </div>
        </div>`).join('') || '<div class="helper">Belum ada tamu menginap.</div>'}
      </div>`;
    return;
  }

  main.innerHTML = `
    <div class="grid-2">
      <div class="card">
        <h3>Pengaturan Kos, Rekening &amp; Email</h3>
        <label>Nama Kos</label><input id="sNama" value="${esc(o.nama_kos)}">
        <label>Alamat</label><input id="sAlamat" value="${esc(o.alamat)}">
        <div class="grid-2">
          <div><label>Bank</label><input id="sBank" value="${esc(o.nama_bank)}"></div>
          <div><label>No. Rekening</label><input id="sRek" value="${esc(o.no_rekening)}"></div>
        </div>
        <label>Atas Nama</label><input id="sAn" value="${esc(o.atas_nama)}">
        <label>Tarif Tamu/Malam (Rp)</label><input id="sTamu" type="number" value="${o.tarif_tamu_malam || 0}">
        <hr class="divider">
        <div class="grid-2">
          <div><label>Pengingat Email Otomatis</label><select id="sEmOn"><option ${o.email_reminder_aktif==='Ya'?'selected':''}>Ya</option><option ${o.email_reminder_aktif==='Tidak'?'selected':''}>Tidak</option></select></div>
          <div><label>Kirim H- (hari)</label><input id="sEmHari" type="number" value="${o.email_reminder_hari || 7}"></div>
        </div>
        <label>Subjek Email</label><input id="sEmSubj" value="${esc(o.email_subject || '')}">
        <label>Isi Email (HTML)</label><textarea id="sEmTpl">${esc(o.email_template_html || '')}</textarea>
        <div class="btn-row">
          <button type="button" class="btn primary" onclick="saveSettings()">Simpan Pengaturan</button>
          <button type="button" class="btn secondary" onclick="testEmail()">Tes Kirim Email</button>
        </div>
      </div>

      <div>
        <div class="card">
          <h3>Penyesuaian Harga Kamar (Inflasi)</h3>
          <p class="helper">Hanya berlaku untuk pendaftar baru &amp; perpanjangan berikutnya.</p>
          ${d.prices.map(p => `<div style="border-top:1px solid var(--line);padding:12px 0;">
            <strong>${esc(p.tipe_kamar)}</strong>
            <div class="grid-3" style="margin-top:6px;">
              <div><label>3 Bln</label><input id="p3_${esc(p.tipe_kamar)}" type="number" value="${p.harga_3bln}"></div>
              <div><label>6 Bln</label><input id="p6_${esc(p.tipe_kamar)}" type="number" value="${p.harga_6bln}"></div>
              <div><label>1 Thn</label><input id="p12_${esc(p.tipe_kamar)}" type="number" value="${p.harga_1thn}"></div>
            </div>
            <div class="btn-row"><button type="button" class="btn secondary sm" onclick="savePrice('${esc(p.tipe_kamar)}')">Update Harga</button></div>
          </div>`).join('')}
        </div>
        <div class="card">
          <h3>Ganti PIN Pengelola</h3>
          <label>PIN Lama</label><input id="oldOp" type="password" inputmode="numeric">
          <label>PIN Baru (min 6)</label><input id="newOp" type="password" inputmode="numeric">
          <div class="btn-row"><button type="button" class="btn ghost" onclick="changeOwnerPin()">Ganti PIN</button></div>
        </div>
      </div>
    </div>`;
}

async function saveRoom(id) { try { await callApi('apiUpdateRoom', state.kodeKos, state.ownerPin, { id_kamar: id, tipe_kamar: document.getElementById('rt_'+id).value, status: document.getElementById('rs_'+id).value, wifi_user: document.getElementById('wu_'+id).value, wifi_pass: document.getElementById('wp_'+id).value, catatan: document.getElementById('wc_'+id).value }); toast('Kamar disimpan.'); refreshOwner(); } catch(e){ toast(e.message); } }
async function accTenant(id, act) { try { await callApi('apiAccTenant', state.kodeKos, state.ownerPin, id, act); toast('Status penghuni diperbarui.'); refreshOwner(); } catch(e){ toast(e.message); } }
async function accPayment(id, st) { try { await callApi('apiAccPayment', state.kodeKos, state.ownerPin, id, st); toast('Pembayaran diperbarui.'); refreshOwner(); } catch(e){ toast(e.message); } }
async function resetPinPrompt(id) { const np = prompt('PIN baru (min 4):'); if (!np) return; try { await callApi('apiResetTenantPin', state.kodeKos, state.ownerPin, id, np); toast('PIN direset.'); } catch(e){ toast(e.message); } }
async function manualEmail(id) { try { const r = await callApi('apiSendManualEmail', state.kodeKos, state.ownerPin, id); toast(r.pesan); } catch(e){ toast(e.message); } }
async function updateComplaint(id, st) { try { await callApi('apiUpdateComplaintStatus', state.kodeKos, state.ownerPin, id, st); toast('Keluhan diperbarui.'); refreshOwner(); } catch(e){ toast(e.message); } }
async function addExpense() { try { await callApi('apiAddExpense', state.kodeKos, state.ownerPin, { tanggal: document.getElementById('eTgl').value, kategori: document.getElementById('eKat').value, nominal: document.getElementById('eNom').value, catatan: document.getElementById('eCat').value }); toast('Pengeluaran dicatat.'); refreshOwner(); } catch(e){ toast(e.message); } }
async function addGuest() { try { await callApi('apiAddGuestStay', state.kodeKos, state.ownerPin, { id_penghuni: document.getElementById('gTenant').value, nama_tamu: document.getElementById('gNama').value, jumlah_malam: document.getElementById('gMalam').value, status_bayar: document.getElementById('gStatus').value }); toast('Tamu dicatat.'); refreshOwner(); } catch(e){ toast(e.message); } }
async function markGuestPaid(id) { try { await callApi('apiUpdateGuestStayStatus', state.kodeKos, state.ownerPin, id, 'Lunas'); toast('Tamu ditandai lunas.'); refreshOwner(); } catch(e){ toast(e.message); } }
async function saveSettings() { try { await callApi('apiUpdateOwnerSettings', state.kodeKos, state.ownerPin, { nama_kos: document.getElementById('sNama').value, alamat: document.getElementById('sAlamat').value, nama_bank: document.getElementById('sBank').value, no_rekening: document.getElementById('sRek').value, atas_nama: document.getElementById('sAn').value, tarif_tamu_malam: document.getElementById('sTamu').value, email_reminder_aktif: document.getElementById('sEmOn').value, email_reminder_hari: document.getElementById('sEmHari').value, email_subject: document.getElementById('sEmSubj').value, email_template_html: document.getElementById('sEmTpl').value }); toast('Pengaturan disimpan.'); refreshOwner(); } catch(e){ toast(e.message); } }
async function testEmail() { try { const r = await callApi('apiSendTestEmail', state.kodeKos, state.ownerPin); toast(r.pesan); } catch(e){ toast(e.message); } }
async function savePrice(tipe) { try { await callApi('apiUpdateRoomPrice', state.kodeKos, state.ownerPin, { tipe_kamar: tipe, harga_3bln: document.getElementById('p3_'+tipe).value, harga_6bln: document.getElementById('p6_'+tipe).value, harga_1thn: document.getElementById('p12_'+tipe).value }); toast('Harga diperbarui.'); refreshOwner(); } catch(e){ toast(e.message); } }
async function changeOwnerPin() { try { const np = document.getElementById('newOp').value; const r = await callApi('apiChangeOwnerPin', state.kodeKos, document.getElementById('oldOp').value, np); state.ownerPin = np; toast(r.pesan); } catch(e){ toast(e.message); } }

// ============================================================
// 4. SUPER ADMIN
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
        <p class="helper">Super Admin dapat mengedit seluruh kolom data penghuni termasuk PIN dan kode kos.</p>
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
    <p class="helper" style="margin-top:4px;">Jika kode kos diganti, semua kamar &amp; penghuni ikut dipindahkan ke kode baru.</p>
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
      old_kode_kos: oldKode, kode_kos: document.getElementById('eoKode').value.trim().toUpperCase(),
      nama_kos: document.getElementById('eoNama').value, alamat: document.getElementById('eoAlamat').value,
      email_pemilik: document.getElementById('eoEmail').value, nama_bank: document.getElementById('eoBank').value,
      no_rekening: document.getElementById('eoRek').value, atas_nama: document.getElementById('eoAn').value,
      tarif_tamu_malam: document.getElementById('eoTamu').value, new_pin: document.getElementById('eoNewPin').value.trim()
    });
    toast(r.pesan); document.getElementById('editDialog').close();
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
      id_penghuni: id, kode_kos: document.getElementById('etKode').value.trim().toUpperCase(),
      nama_lengkap: document.getElementById('etNama').value, email: document.getElementById('etEmail').value,
      no_hp: document.getElementById('etHp').value, nomor_kamar: document.getElementById('etKamar').value,
      nama_ortu: document.getElementById('etOrtu').value, no_hp_ortu: document.getElementById('etHpOrtu').value,
      sistem_bayar: document.getElementById('etSistem').value, status: document.getElementById('etStatus').value,
      locked_price: document.getElementById('etHarga').value, tgl_jatuh_tempo: document.getElementById('etTempo').value,
      plat_motor: document.getElementById('etPlat').value, alamat_asal: document.getElementById('etAlamat').value,
      new_pin: document.getElementById('etNewPin').value.trim()
    });
    toast(r.pesan); document.getElementById('editDialog').close();
    state.adminTenants = await callApi('apiAdminListTenants', state.adminPin, '');
    render();
  } catch (e) { toast(e.message); }
}

async function toggleOwner(kode, st) { await callApi('apiAdminToggleOwner', state.adminPin, kode, st); state.adminOwners = await callApi('apiAdminListOwners', state.adminPin); render(); }
async function adminCreateOwner() { try { const r = await callApi('apiAdminCreateOwner', state.adminPin, { kode_kos: document.getElementById('noKode').value, nama_kos: document.getElementById('noNama').value, email_pemilik: document.getElementById('noEmail').value, pin_pemilik: document.getElementById('noPin').value }); toast(r.pesan); state.adminOwners = await callApi('apiAdminListOwners', state.adminPin); render(); } catch(e){ toast(e.message); } }
async function adminResetOwner(kode) { const np = prompt('PIN baru (min 6):'); if (!np) return; try { const r = await callApi('apiAdminResetOwnerPin', state.adminPin, kode, np); toast(r.pesan); } catch(e){ toast(e.message); } }
async function adminChangeOwnPin() { try { const np = document.getElementById('newAdmPin').value.trim(); const r = await callApi('apiAdminChangeOwnPin', state.adminPin, np); state.adminPin = np; toast(r.pesan); } catch(e){ toast(e.message); } }
function saveAdminApiUrl() { const url = document.getElementById('admApiUrl').value.trim(); if (!url.startsWith('https://script.google.com/')) return toast('URL tidak valid.'); state.apiUrl = url; localStorage.setItem(API_URL_KEY, url); toast('URL API disimpan.'); }

goHome();
