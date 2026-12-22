/**
 * KosMini v6 — Backend Google Apps Script (Produksi Lengkap, Semua Fitur v1–v5 + Perbaikan Bug)
 *
 * CARA SETUP AMAN (TANPA MENULIS PIN/PASSWORD DI KODE!):
 * 1. Tempel file ini ke Code.gs di Apps Script dari Google Sheets kamu.
 * 2. Jalankan fungsi `setupSpreadsheet()` SEKALI (izinkan akses Sheets, Drive, Mail).
 * 3. Buat akun Super Admin tanpa menulis PIN di kode:
 *    - Tambahkan sementara di bawah:
 *      function jalankanSekali() { setupAkunSuperAdmin('emailkamu@gmail.com', 'PIN-RAHASIA-6DIGIT'); }
 *    - Run `jalankanSekali`, lalu HAPUS kembali 3 baris itu & Save!
 * 4. Deploy -> Manage deployments -> Edit -> New version -> Deploy.
 *    (Atau New deployment -> Web app -> Execute as: Me, Who has access: Anyone)
 */

const SHEETS = {
  OWNERS: "kos_owners",
  ROOM_PRICES: "room_prices",
  PRICE_LOGS: "price_logs",
  ROOMS: "rooms",
  TENANTS: "tenants",
  PAYMENTS: "payments",
  GUEST_STAYS: "guest_stays",
  EXPENSES: "expenses",
  COMPLAINTS: "complaints",
  EMAIL_LOGS: "email_logs",
};

const HEADERS = {
  [SHEETS.OWNERS]: [
    "kode_kos", "nama_kos", "alamat", "email_pemilik", "pin_hash",
    "nama_bank", "no_rekening", "atas_nama", "tarif_tamu_malam", "status_aktif",
    "email_reminder_aktif", "email_reminder_hari", "email_sender_name",
    "email_reply_to", "email_subject", "email_template_html",
  ],
  [SHEETS.ROOM_PRICES]: ["kode_kos", "tipe_kamar", "harga_3bln", "harga_6bln", "harga_1thn", "updated_at"],
  [SHEETS.PRICE_LOGS]: ["id_log", "kode_kos", "tipe_kamar", "harga_lama_json", "harga_baru_json", "catatan", "tanggal"],
  [SHEETS.ROOMS]: ["id_kamar", "kode_kos", "nomor_kamar", "tipe_kamar", "status", "wifi_user", "wifi_pass", "catatan"],
  [SHEETS.TENANTS]: [
    "id_penghuni", "kode_kos", "id_kamar", "nomor_kamar", "tipe_kamar",
    "email", "nama_lengkap", "no_hp", "alamat_asal", "file_ktp_url",
    "nama_ortu", "no_hp_ortu", "tgl_masuk", "sistem_bayar", "bawa_motor",
    "plat_motor", "pin_hash", "locked_price", "tgl_jatuh_tempo", "status", "catatan_deposit",
  ],
  [SHEETS.PAYMENTS]: [
    "id_bayar", "kode_kos", "id_penghuni", "id_kamar", "nomor_kamar",
    "jenis", "nominal", "periode", "bukti_transfer_url", "tgl_bayar", "status",
  ],
  [SHEETS.GUEST_STAYS]: [
    "id_tamu", "kode_kos", "id_penghuni", "id_kamar", "nomor_kamar",
    "nama_tamu", "tgl_checkin", "tgl_checkout", "jumlah_malam",
    "tarif_per_malam", "total_biaya", "status_bayar",
  ],
  [SHEETS.EXPENSES]: ["id_keluar", "kode_kos", "tanggal", "kategori", "nominal", "catatan"],
  [SHEETS.COMPLAINTS]: ["id_keluhan", "kode_kos", "id_penghuni", "id_kamar", "nomor_kamar", "pesan", "foto_url", "tgl_lapor", "status"],
  [SHEETS.EMAIL_LOGS]: ["id_log", "kode_kos", "id_penghuni", "tgl_jatuh_tempo", "tgl_kirim", "status"],
};

// ============================================================
// KEAMANAN: HASH SHA-256 & SCRIPT PROPERTIES (TANPA HARDCODE PIN)
// ============================================================
function hashPin(rawPin, salt) {
  const input = String(salt || "kosmini") + "::" + String(rawPin || "").trim();
  const digest = Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, input, Utilities.Charset.UTF_8);
  return digest.map((b) => ("0" + ((b + 256) % 256).toString(16)).slice(-2)).join("");
}

function getScriptProps() {
  return PropertiesService.getScriptProperties();
}

function setupAkunSuperAdmin(email, pinBaru) {
  if (!email || !pinBaru || String(pinBaru).length < 6) {
    throw new Error("Isi email & PIN Super Admin minimal 6 karakter.");
  }
  const props = getScriptProps();
  props.setProperties({
    SUPER_ADMIN_EMAIL: String(email).trim().toLowerCase(),
    SUPER_ADMIN_PIN_HASH: hashPin(pinBaru, "SUPERADMIN"),
  });
  return "Akun Super Admin tersimpan aman di Script Properties.";
}

function assertSuperAdmin(pin) {
  const props = getScriptProps();
  const savedHash = props.getProperty("SUPER_ADMIN_PIN_HASH");
  if (!savedHash) {
    throw new Error("Super Admin belum diset. Atur lewat Script Properties atau jalankan setupAkunSuperAdmin().");
  }
  if (hashPin(pin, "SUPERADMIN") !== savedHash) {
    throw new Error("PIN Super Admin salah.");
  }
  return { email: props.getProperty("SUPER_ADMIN_EMAIL") || "" };
}

function verifyOwnerPin(owner, rawPin) {
  const stored = String(owner.pin_hash || "");
  if (!stored) return false;
  const expected = hashPin(rawPin, String(owner.kode_kos || "").trim().toUpperCase());
  if (stored === expected) return true;
  if (stored === String(rawPin)) {
    updateRowObj(SHEETS.OWNERS, owner._row, { pin_hash: expected });
    return true;
  }
  return false;
}

function verifyTenantPin(tenant, rawPin) {
  const stored = String(tenant.pin_hash || "");
  if (!stored) return false;
  const expected = hashPin(rawPin, String(tenant.kode_kos || "").trim().toUpperCase() + "_" + String(tenant.email || "").trim().toLowerCase());
  if (stored === expected) return true;
  if (stored === String(rawPin)) {
    updateRowObj(SHEETS.TENANTS, tenant._row, { pin_hash: expected });
    return true;
  }
  return false;
}

// ============================================================
// ENTRYPOINT: doGet & doPost (JSON API untuk GitHub Pages)
// ============================================================
function doGet(e) {
  if (e && e.parameter && e.parameter.ping) {
    return jsonResponse({ ok: true, service: "KosMini v6 API", time: new Date().toISOString() });
  }
  return HtmlService.createHtmlOutput("<h3>KosMini v6 API Aktif</h3><p>Gunakan frontend GitHub Pages yang sudah terhubung ke URL Web App ini.</p>")
    .setTitle("KosMini API")
    .addMetaTag("viewport", "width=device-width, initial-scale=1");
}

function doPost(e) {
  try {
    const raw = e && e.postData && e.postData.contents ? e.postData.contents : "{}";
    const body = JSON.parse(raw);
    const action = body.action || "";
    const args = body.args || [];
    const data = dispatchAction(action, args);
    return jsonResponse({ ok: true, data: data });
  } catch (err) {
    return jsonResponse({ ok: false, error: err && err.message ? err.message : String(err) });
  }
}

function jsonResponse(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}

function dispatchAction(action, args) {
  const routes = {
    apiGetPublicKosData,
    apiRegisterTenant,
    apiTenantLogin,
    apiGetTenantDashboard,
    apiUploadPaymentProof,
    apiSubmitComplaint,
    apiOwnerLogin,
    apiGetOwnerDashboard,
    apiUpdateRoom,
    apiAccTenant,
    apiResetTenantPin,
    apiAccPayment,
    apiAddGuestStay,
    apiUpdateGuestStayStatus,
    apiAddExpense,
    apiUpdateComplaintStatus,
    apiUpdateOwnerSettings,
    apiChangeOwnerPin,
    apiUpdateRoomPrice,
    apiSendTestEmail,
    apiSendManualEmail,
    apiAdminListOwners,
    apiAdminToggleOwner,
    apiAdminCreateOwner,
    apiAdminResetOwnerPin,
    apiAdminChangeOwnPin,
    apiAdminUpdateOwner,
    apiAdminListTenants,
    apiAdminUpdateTenant,
  };
  if (!routes[action]) throw new Error("Action tidak dikenal: " + action);
  return routes[action].apply(null, args);
}

// ============================================================
// SETUP AWAL SHEETS
// ============================================================
function setupSpreadsheet() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  Object.keys(HEADERS).forEach((name) => {
    let sh = ss.getSheetByName(name);
    if (!sh) sh = ss.insertSheet(name);
    if (sh.getLastRow() === 0) {
      sh.appendRow(HEADERS[name]);
      sh.getRange(1, 1, 1, HEADERS[name].length).setFontWeight("bold");
    }
  });

  const owners = readSheet(SHEETS.OWNERS);
  if (owners.length === 0) {
    const defaultTpl = `<p>Halo <b>{{nama}}</b>,</p>
<p>Ini pengingat bahwa sewa kos kamar <b>{{kamar}}</b> jatuh tempo pada <b>{{jatuh_tempo}}</b> sebesar <b>{{nominal}}</b>.</p>
<p>Transfer ke: <b>{{bank}}</b> - {{rekening}} a.n. <b>{{atas_nama}}</b></p>
<p>Setelah transfer, mohon unggah bukti bayar di aplikasi. Terima kasih!</p>`;

    appendRowObj(SHEETS.OWNERS, {
      kode_kos: "KOS-01",
      nama_kos: "Kost Griya Bangun Widadi",
      alamat: "Sleman, Yogyakarta",
      email_pemilik: Session.getActiveUser().getEmail() || "pemilik@kos.id",
      pin_hash: "",
      nama_bank: "BCA",
      no_rekening: "1234567890",
      atas_nama: "Pengelola Kost Griya Bangun Widadi",
      tarif_tamu_malam: 50000,
      status_aktif: "Ya",
      email_reminder_aktif: "Ya",
      email_reminder_hari: 7,
      email_sender_name: "Kost Griya Bangun Widadi",
      email_reply_to: Session.getActiveUser().getEmail() || "pemilik@kos.id",
      email_subject: "Pengingat Pembayaran Kos Kamar {{kamar}}",
      email_template_html: defaultTpl,
    });

    const today = todayStr();
    [
      { tipe_kamar: "Single Bed", harga_3bln: 2100000, harga_6bln: 4000000, harga_1thn: 7800000 },
      { tipe_kamar: "Double Bed", harga_3bln: 2850000, harga_6bln: 5500000, harga_1thn: 10500000 },
      { tipe_kamar: "Triple Bed", harga_3bln: 3600000, harga_6bln: 6900000, harga_1thn: 13200000 },
    ].forEach((p) => appendRowObj(SHEETS.ROOM_PRICES, { kode_kos: "KOS-01", ...p, updated_at: today }));

    const tipeList = ["Single Bed", "Single Bed", "Double Bed", "Double Bed", "Triple Bed"];
    for (let i = 1; i <= 18; i++) {
      const tipe = tipeList[(i - 1) % tipeList.length];
      appendRowObj(SHEETS.ROOMS, {
        id_kamar: "KMR-" + ("0" + i).slice(-2),
        kode_kos: "KOS-01",
        nomor_kamar: i,
        tipe_kamar: tipe,
        status: "Kosong",
        wifi_user: "GriyaWidadi-" + ("0" + i).slice(-2),
        wifi_pass: "widadi" + (1000 + i),
        catatan: "",
      });
    }
  }
  getOrCreateUploadFolder();
  return "Setup selesai! Langkah berikutnya: jalankan setupAkunSuperAdmin(email, pin) & set PIN pemilik lewat panel Super Admin.";
}

// ============================================================
// HELPER SHEETS & DRIVE
// ============================================================
function getSheet(name) {
  const sh = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(name);
  if (!sh) throw new Error("Sheet tidak ditemukan: " + name + ". Jalankan setupSpreadsheet() dulu.");
  return sh;
}

function readSheet(name) {
  const sh = getSheet(name);
  const values = sh.getDataRange().getValues();
  if (values.length <= 1) return [];
  const headers = values[0];
  return values.slice(1).map((row, idx) => {
    const obj = { _row: idx + 2 };
    headers.forEach((h, i) => {
      let v = row[i];
      if (v instanceof Date) v = Utilities.formatDate(v, Session.getScriptTimeZone(), "yyyy-MM-dd");
      obj[h] = v;
    });
    return obj;
  });
}

function appendRowObj(name, obj) {
  const sh = getSheet(name);
  const headers = HEADERS[name];
  const row = headers.map((h) => (obj[h] !== undefined ? obj[h] : ""));
  sh.appendRow(row);
  return obj;
}

function updateRowObj(name, rowIndex, updates) {
  const sh = getSheet(name);
  const headers = HEADERS[name];
  headers.forEach((h, i) => {
    if (updates[h] !== undefined) {
      sh.getRange(rowIndex, i + 1).setValue(updates[h]);
    }
  });
}

function genId(prefix) {
  return prefix + "-" + Date.now().toString(36).toUpperCase() + Math.floor(Math.random() * 90 + 10);
}

function todayStr() {
  return Utilities.formatDate(new Date(), Session.getScriptTimeZone(), "yyyy-MM-dd");
}

function addMonths(dateStr, months) {
  const parts = String(dateStr).split("-").map(Number);
  const d = new Date(parts[0], parts[1] - 1, parts[2]);
  d.setMonth(d.getMonth() + Number(months));
  return Utilities.formatDate(d, Session.getScriptTimeZone(), "yyyy-MM-dd");
}

function monthsForSistem(sistem) {
  if (sistem === "6bln") return 6;
  if (sistem === "1thn") return 12;
  return 3;
}

function getOrCreateUploadFolder() {
  const folderName = "KosMini_Uploads";
  const it = DriveApp.getFoldersByName(folderName);
  if (it.hasNext()) return it.next();
  return DriveApp.createFolder(folderName);
}

function saveBase64File(fileObj, prefix) {
  if (!fileObj || !fileObj.base64) return "";
  const folder = getOrCreateUploadFolder();
  const decoded = Utilities.base64Decode(fileObj.base64);
  const blob = Utilities.newBlob(decoded, fileObj.mimeType || "application/octet-stream", prefix + "_" + (fileObj.name || "file"));
  const file = folder.createFile(blob);
  file.setSharing(DriveApp.Access.PRIVATE, DriveApp.Permission.NONE);
  return file.getUrl();
}

function getOwner(kodeKos) {
  const kode = String(kodeKos || "").trim().toUpperCase();
  return readSheet(SHEETS.OWNERS).find((o) => String(o.kode_kos).trim().toUpperCase() === kode) || null;
}

function getRoomPricesMap(kodeKos) {
  const map = {};
  readSheet(SHEETS.ROOM_PRICES)
    .filter((p) => String(p.kode_kos).trim().toUpperCase() === String(kodeKos).trim().toUpperCase())
    .forEach((p) => { map[p.tipe_kamar] = p; });
  return map;
}

function calcPriceFor(priceRow, sistem) {
  if (!priceRow) return 0;
  if (sistem === "6bln") return Number(priceRow.harga_6bln) || 0;
  if (sistem === "1thn") return Number(priceRow.harga_1thn) || 0;
  return Number(priceRow.harga_3bln) || 0;
}

function sanitizeOwner(o) {
  const copy = { ...o };
  delete copy.pin_hash;
  return copy;
}

// ============================================================
// API PUBLIK (Calon Penghuni)
// ============================================================
function apiGetPublicKosData(kodeKos) {
  const owner = getOwner(kodeKos);
  if (!owner || String(owner.status_aktif) !== "Ya") {
    throw new Error("Kode kos tidak ditemukan atau sedang nonaktif.");
  }
  const kode = owner.kode_kos;
  const prices = getRoomPricesMap(kode);
  const rooms = readSheet(SHEETS.ROOMS)
    .filter((r) => String(r.kode_kos).toUpperCase() === String(kode).toUpperCase() && r.status === "Kosong")
    .sort((a, b) => Number(a.nomor_kamar) - Number(b.nomor_kamar));

  return {
    kos: {
      kode_kos: owner.kode_kos,
      nama_kos: owner.nama_kos,
      alamat: owner.alamat,
      nama_bank: owner.nama_bank,
      no_rekening: owner.no_rekening,
      atas_nama: owner.atas_nama,
      tarif_tamu_malam: Number(owner.tarif_tamu_malam) || 0,
    },
    prices: Object.values(prices),
    rooms: rooms,
  };
}

function apiRegisterTenant(payload) {
  const owner = getOwner(payload.kode_kos);
  if (!owner || String(owner.status_aktif) !== "Ya") throw new Error("Kode kos tidak valid.");
  const email = String(payload.email || "").trim().toLowerCase();
  if (!email || !payload.nama_lengkap || !payload.pin) throw new Error("Email, nama lengkap, dan PIN wajib diisi.");
  if (String(payload.pin).length < 4) throw new Error("PIN minimal 4 karakter.");

  const rooms = readSheet(SHEETS.ROOMS);
  const room = rooms.find(
    (r) => String(r.kode_kos).toUpperCase() === String(owner.kode_kos).toUpperCase() && String(r.nomor_kamar) === String(payload.nomor_kamar)
  );
  if (!room) throw new Error("Nomor kamar tidak ditemukan.");
  if (room.status !== "Kosong") throw new Error("Kamar sudah terisi atau sedang perbaikan.");

  const existing = readSheet(SHEETS.TENANTS).find(
    (t) => String(t.kode_kos).toUpperCase() === String(owner.kode_kos).toUpperCase() && String(t.email).toLowerCase() === email && t.status !== "Keluar"
  );
  if (existing) throw new Error("Email sudah terdaftar di kos ini.");

  const priceRow = getRoomPricesMap(owner.kode_kos)[room.tipe_kamar];
  const lockedPrice = calcPriceFor(priceRow, payload.sistem_bayar);
  const ktpUrl = saveBase64File(payload.ktp_file, owner.kode_kos + "_KTP_" + email.replace(/[^a-z0-9]/gi, ""));
  const tglMasuk = payload.tgl_masuk || todayStr();
  const jatuhTempo = addMonths(tglMasuk, monthsForSistem(payload.sistem_bayar));

  const idPenghuni = genId("T");
  appendRowObj(SHEETS.TENANTS, {
    id_penghuni: idPenghuni,
    kode_kos: owner.kode_kos,
    id_kamar: room.id_kamar,
    nomor_kamar: room.nomor_kamar,
    tipe_kamar: room.tipe_kamar,
    email: email,
    nama_lengkap: payload.nama_lengkap,
    no_hp: payload.no_hp || "",
    alamat_asal: payload.alamat_asal || "",
    file_ktp_url: ktpUrl,
    nama_ortu: payload.nama_ortu || "",
    no_hp_ortu: payload.no_hp_ortu || "",
    tgl_masuk: tglMasuk,
    sistem_bayar: payload.sistem_bayar || "3bln",
    bawa_motor: payload.bawa_motor || "Tidak",
    plat_motor: payload.bawa_motor === "Iya" ? payload.plat_motor || "-" : "Tidak Membawa",
    pin_hash: hashPin(payload.pin, String(owner.kode_kos).trim().toUpperCase() + "_" + email),
    locked_price: lockedPrice,
    tgl_jatuh_tempo: jatuhTempo,
    status: "Menunggu ACC",
    catatan_deposit: "",
  });

  return { ok: true, id_penghuni: idPenghuni, locked_price: lockedPrice, pesan: "Pendaftaran berhasil! Tunggu konfirmasi/ACC pengelola kos." };
}

// ============================================================
// API PENGHUNI KOS (Login Email + PIN)
// ============================================================
function apiTenantLogin(kodeKos, email, pin) {
  const owner = getOwner(kodeKos);
  if (!owner) throw new Error("Kode kos tidak ditemukan.");
  const e = String(email || "").trim().toLowerCase();
  const t = readSheet(SHEETS.TENANTS).find(
    (x) => String(x.kode_kos).trim().toUpperCase() === String(owner.kode_kos).trim().toUpperCase() && String(x.email).trim().toLowerCase() === e
  );
  if (!t || !verifyTenantPin(t, pin)) throw new Error("Email atau PIN salah.");
  return apiGetTenantDashboard(owner.kode_kos, t.id_penghuni, pin);
}

function apiGetTenantDashboard(kodeKos, idPenghuni, pin) {
  const owner = getOwner(kodeKos);
  const t = readSheet(SHEETS.TENANTS).find(
    (x) => String(x.kode_kos).trim().toUpperCase() === String(owner.kode_kos).trim().toUpperCase() && x.id_penghuni === idPenghuni
  );
  if (!t || !verifyTenantPin(t, pin)) throw new Error("Sesi penghuni tidak valid.");

  const room = readSheet(SHEETS.ROOMS).find(
    (r) => String(r.kode_kos).toUpperCase() === String(owner.kode_kos).toUpperCase() && r.id_kamar === t.id_kamar
  ) || {};
  const payments = readSheet(SHEETS.PAYMENTS).filter((p) => p.id_penghuni === t.id_penghuni).reverse();
  const guests = readSheet(SHEETS.GUEST_STAYS).filter((g) => g.id_penghuni === t.id_penghuni).reverse();
  const complaints = readSheet(SHEETS.COMPLAINTS).filter((c) => c.id_penghuni === t.id_penghuni).reverse();

  const safeTenant = { ...t };
  delete safeTenant.pin_hash;

  return {
    kos: {
      kode_kos: owner.kode_kos,
      nama_kos: owner.nama_kos,
      nama_bank: owner.nama_bank,
      no_rekening: owner.no_rekening,
      atas_nama: owner.atas_nama,
      tarif_tamu_malam: Number(owner.tarif_tamu_malam) || 0,
    },
    tenant: safeTenant,
    wifi: { wifi_user: room.wifi_user || "-", wifi_pass: room.wifi_pass || "-" },
    payments,
    guests,
    complaints,
  };
}

function apiUploadPaymentProof(payload) {
  const t = readSheet(SHEETS.TENANTS).find(
    (x) => String(x.kode_kos).toUpperCase() === String(payload.kode_kos).toUpperCase() && x.id_penghuni === payload.id_penghuni
  );
  if (!t || !verifyTenantPin(t, payload.pin)) throw new Error("Akses ditolak.");
  const url = saveBase64File(payload.bukti_file, t.kode_kos + "_BAYAR_" + t.id_penghuni);
  appendRowObj(SHEETS.PAYMENTS, {
    id_bayar: genId("BYR"),
    kode_kos: t.kode_kos,
    id_penghuni: t.id_penghuni,
    id_kamar: t.id_kamar,
    nomor_kamar: t.nomor_kamar,
    jenis: payload.jenis || "Sewa",
    nominal: Number(payload.nominal) || Number(t.locked_price) || 0,
    periode: payload.periode || "Perpanjang " + t.sistem_bayar,
    bukti_transfer_url: url,
    tgl_bayar: todayStr(),
    status: "Menunggu ACC",
  });
  return { ok: true, pesan: "Bukti transfer terkirim. Menunggu ACC pemilik kos." };
}

function apiSubmitComplaint(payload) {
  const t = readSheet(SHEETS.TENANTS).find(
    (x) => String(x.kode_kos).toUpperCase() === String(payload.kode_kos).toUpperCase() && x.id_penghuni === payload.id_penghuni
  );
  if (!t || !verifyTenantPin(t, payload.pin)) throw new Error("Akses ditolak.");
  const url = payload.foto_file ? saveBase64File(payload.foto_file, t.kode_kos + "_KELUHAN_" + t.nomor_kamar) : "";
  appendRowObj(SHEETS.COMPLAINTS, {
    id_keluhan: genId("KLH"),
    kode_kos: t.kode_kos,
    id_penghuni: t.id_penghuni,
    id_kamar: t.id_kamar,
    nomor_kamar: t.nomor_kamar,
    pesan: payload.pesan || "",
    foto_url: url,
    tgl_lapor: todayStr(),
    status: "Baru",
  });
  return { ok: true, pesan: "Keluhan berhasil dikirim ke pemilik kos." };
}

// ============================================================
// API PEMILIK KOS
// ============================================================
function assertOwner(kodeKos, pinPemilik) {
  const owner = getOwner(kodeKos);
  if (!owner || !verifyOwnerPin(owner, pinPemilik)) {
    throw new Error("Kode Kos atau PIN Pemilik salah.");
  }
  return owner;
}

function apiOwnerLogin(kodeKos, pinPemilik) {
  const owner = assertOwner(kodeKos, pinPemilik);
  return apiGetOwnerDashboard(owner.kode_kos, pinPemilik);
}

function apiGetOwnerDashboard(kodeKos, pinPemilik) {
  const owner = assertOwner(kodeKos, pinPemilik);
  const kode = String(owner.kode_kos).trim().toUpperCase();
  const filterByKos = (arr) => arr.filter((x) => String(x.kode_kos).trim().toUpperCase() === kode);

  return {
    owner: sanitizeOwner(owner),
    prices: filterByKos(readSheet(SHEETS.ROOM_PRICES)),
    price_logs: filterByKos(readSheet(SHEETS.PRICE_LOGS)).reverse(),
    rooms: filterByKos(readSheet(SHEETS.ROOMS)).sort((a, b) => Number(a.nomor_kamar) - Number(b.nomor_kamar)),
    tenants: filterByKos(readSheet(SHEETS.TENANTS)).map((t) => { const c = { ...t }; delete c.pin_hash; return c; }).reverse(),
    payments: filterByKos(readSheet(SHEETS.PAYMENTS)).reverse(),
    guests: filterByKos(readSheet(SHEETS.GUEST_STAYS)).reverse(),
    expenses: filterByKos(readSheet(SHEETS.EXPENSES)).reverse(),
    complaints: filterByKos(readSheet(SHEETS.COMPLAINTS)).reverse(),
  };
}

function apiChangeOwnerPin(kodeKos, oldPin, newPin) {
  const owner = assertOwner(kodeKos, oldPin);
  if (!newPin || String(newPin).length < 6) throw new Error("PIN baru minimal 6 karakter.");
  updateRowObj(SHEETS.OWNERS, owner._row, { pin_hash: hashPin(newPin, String(owner.kode_kos).trim().toUpperCase()) });
  return { ok: true, pesan: "PIN Pemilik berhasil diganti." };
}

function apiUpdateRoom(kodeKos, pinPemilik, data) {
  assertOwner(kodeKos, pinPemilik);
  const room = readSheet(SHEETS.ROOMS).find(
    (r) => String(r.kode_kos).toUpperCase() === String(kodeKos).toUpperCase() && r.id_kamar === data.id_kamar
  );
  if (!room) throw new Error("Kamar tidak ditemukan.");
  updateRowObj(SHEETS.ROOMS, room._row, {
    tipe_kamar: data.tipe_kamar,
    status: data.status,
    wifi_user: data.wifi_user,
    wifi_pass: data.wifi_pass,
    catatan: data.catatan || "",
  });
  return { ok: true };
}

function apiAccTenant(kodeKos, pinPemilik, idPenghuni, action) {
  assertOwner(kodeKos, pinPemilik);
  const t = readSheet(SHEETS.TENANTS).find(
    (x) => String(x.kode_kos).toUpperCase() === String(kodeKos).toUpperCase() && x.id_penghuni === idPenghuni
  );
  if (!t) throw new Error("Penghuni tidak ditemukan.");
  const room = readSheet(SHEETS.ROOMS).find(
    (r) => String(r.kode_kos).toUpperCase() === String(kodeKos).toUpperCase() && r.id_kamar === t.id_kamar
  );

  if (action === "acc") {
    updateRowObj(SHEETS.TENANTS, t._row, { status: "Aktif" });
    if (room) updateRowObj(SHEETS.ROOMS, room._row, { status: "Terisi" });
  } else if (action === "checkout") {
    updateRowObj(SHEETS.TENANTS, t._row, { status: "Keluar" });
    if (room) updateRowObj(SHEETS.ROOMS, room._row, { status: "Kosong" });
  } else if (action === "tolak") {
    updateRowObj(SHEETS.TENANTS, t._row, { status: "Keluar" });
  }
  return { ok: true };
}

function apiResetTenantPin(kodeKos, pinPemilik, idPenghuni, newPin) {
  assertOwner(kodeKos, pinPemilik);
  if (!newPin || String(newPin).length < 4) throw new Error("PIN baru minimal 4 karakter.");
  const t = readSheet(SHEETS.TENANTS).find(
    (x) => String(x.kode_kos).toUpperCase() === String(kodeKos).toUpperCase() && x.id_penghuni === idPenghuni
  );
  if (!t) throw new Error("Penghuni tidak ditemukan.");
  updateRowObj(SHEETS.TENANTS, t._row, {
    pin_hash: hashPin(newPin, String(t.kode_kos).trim().toUpperCase() + "_" + String(t.email).trim().toLowerCase()),
  });
  return { ok: true };
}

function apiAccPayment(kodeKos, pinPemilik, idBayar, status) {
  assertOwner(kodeKos, pinPemilik);
  const p = readSheet(SHEETS.PAYMENTS).find(
    (x) => String(x.kode_kos).toUpperCase() === String(kodeKos).toUpperCase() && x.id_bayar === idBayar
  );
  if (!p) throw new Error("Pembayaran tidak ditemukan.");
  updateRowObj(SHEETS.PAYMENTS, p._row, { status: status });

  if (status === "Lunas" && p.jenis === "Sewa") {
    const t = readSheet(SHEETS.TENANTS).find((x) => x.id_penghuni === p.id_penghuni);
    if (t) {
      const nextDue = addMonths(t.tgl_jatuh_tempo || todayStr(), monthsForSistem(t.sistem_bayar));
      const priceRow = getRoomPricesMap(kodeKos)[t.tipe_kamar];
      const newLocked = calcPriceFor(priceRow, t.sistem_bayar) || t.locked_price;
      updateRowObj(SHEETS.TENANTS, t._row, { tgl_jatuh_tempo: nextDue, locked_price: newLocked });
    }
  }
  return { ok: true };
}

function apiAddGuestStay(kodeKos, pinPemilik, data) {
  const owner = assertOwner(kodeKos, pinPemilik);
  const t = readSheet(SHEETS.TENANTS).find(
    (x) => String(x.kode_kos).toUpperCase() === String(owner.kode_kos).toUpperCase() && x.id_penghuni === data.id_penghuni
  );
  if (!t) throw new Error("Penghuni tidak ditemukan.");
  const tarif = Number(owner.tarif_tamu_malam) || 0;
  const malam = Math.max(1, Number(data.jumlah_malam) || 1);
  const total = tarif * malam;
  const statusBayar = data.status_bayar || "Belum Bayar";

  appendRowObj(SHEETS.GUEST_STAYS, {
    id_tamu: genId("TM"),
    kode_kos: owner.kode_kos,
    id_penghuni: t.id_penghuni,
    id_kamar: t.id_kamar,
    nomor_kamar: t.nomor_kamar,
    nama_tamu: data.nama_tamu || "Tamu",
    tgl_checkin: data.tgl_checkin || todayStr(),
    tgl_checkout: data.tgl_checkout || todayStr(),
    jumlah_malam: malam,
    tarif_per_malam: tarif,
    total_biaya: total,
    status_bayar: statusBayar,
  });

  if (statusBayar === "Lunas") {
    appendRowObj(SHEETS.PAYMENTS, {
      id_bayar: genId("BYR"),
      kode_kos: owner.kode_kos,
      id_penghuni: t.id_penghuni,
      id_kamar: t.id_kamar,
      nomor_kamar: t.nomor_kamar,
      jenis: "Tamu Menginap",
      nominal: total,
      periode: (data.nama_tamu || "Tamu") + " (" + malam + " malam)",
      bukti_transfer_url: "",
      tgl_bayar: todayStr(),
      status: "Lunas",
    });
  }
  return { ok: true, total };
}

function apiUpdateGuestStayStatus(kodeKos, pinPemilik, idTamu, statusBayar) {
  const owner = assertOwner(kodeKos, pinPemilik);
  const g = readSheet(SHEETS.GUEST_STAYS).find(
    (x) => String(x.kode_kos).toUpperCase() === String(owner.kode_kos).toUpperCase() && x.id_tamu === idTamu
  );
  if (!g) throw new Error("Data tamu tidak ditemukan.");
  const wasLunas = g.status_bayar === "Lunas";
  updateRowObj(SHEETS.GUEST_STAYS, g._row, { status_bayar: statusBayar });
  if (!wasLunas && statusBayar === "Lunas") {
    appendRowObj(SHEETS.PAYMENTS, {
      id_bayar: genId("BYR"),
      kode_kos: owner.kode_kos,
      id_penghuni: g.id_penghuni,
      id_kamar: g.id_kamar,
      nomor_kamar: g.nomor_kamar,
      jenis: "Tamu Menginap",
      nominal: Number(g.total_biaya) || 0,
      periode: (g.nama_tamu || "Tamu") + " (" + g.jumlah_malam + " malam)",
      bukti_transfer_url: "",
      tgl_bayar: todayStr(),
      status: "Lunas",
    });
  }
  return { ok: true };
}

function apiAddExpense(kodeKos, pinPemilik, data) {
  assertOwner(kodeKos, pinPemilik);
  appendRowObj(SHEETS.EXPENSES, {
    id_keluar: genId("OUT"),
    kode_kos: kodeKos,
    tanggal: data.tanggal || todayStr(),
    kategori: data.kategori || "Lainnya",
    nominal: Number(data.nominal) || 0,
    catatan: data.catatan || "",
  });
  return { ok: true };
}

function apiUpdateComplaintStatus(kodeKos, pinPemilik, idKeluhan, status) {
  assertOwner(kodeKos, pinPemilik);
  const c = readSheet(SHEETS.COMPLAINTS).find(
    (x) => String(x.kode_kos).toUpperCase() === String(kodeKos).toUpperCase() && x.id_keluhan === idKeluhan
  );
  if (!c) throw new Error("Keluhan tidak ditemukan.");
  updateRowObj(SHEETS.COMPLAINTS, c._row, { status: status });
  return { ok: true };
}

function apiUpdateOwnerSettings(kodeKos, pinPemilik, data) {
  const owner = assertOwner(kodeKos, pinPemilik);
  updateRowObj(SHEETS.OWNERS, owner._row, {
    nama_kos: data.nama_kos !== undefined ? data.nama_kos : owner.nama_kos,
    alamat: data.alamat !== undefined ? data.alamat : owner.alamat,
    nama_bank: data.nama_bank !== undefined ? data.nama_bank : owner.nama_bank,
    no_rekening: data.no_rekening !== undefined ? data.no_rekening : owner.no_rekening,
    atas_nama: data.atas_nama !== undefined ? data.atas_nama : owner.atas_nama,
    tarif_tamu_malam: data.tarif_tamu_malam !== undefined ? Number(data.tarif_tamu_malam) || 0 : owner.tarif_tamu_malam,
    email_reminder_aktif: data.email_reminder_aktif || owner.email_reminder_aktif || "Ya",
    email_reminder_hari: data.email_reminder_hari !== undefined ? Number(data.email_reminder_hari) || 7 : owner.email_reminder_hari,
    email_sender_name: data.email_sender_name || owner.nama_kos,
    email_reply_to: data.email_reply_to || owner.email_pemilik,
    email_subject: data.email_subject || owner.email_subject,
    email_template_html: data.email_template_html || owner.email_template_html,
  });
  return { ok: true };
}

function apiUpdateRoomPrice(kodeKos, pinPemilik, data) {
  assertOwner(kodeKos, pinPemilik);
  const rows = readSheet(SHEETS.ROOM_PRICES);
  const row = rows.find((r) => String(r.kode_kos).toUpperCase() === String(kodeKos).toUpperCase() && r.tipe_kamar === data.tipe_kamar);
  const lama = row ? { harga_3bln: row.harga_3bln, harga_6bln: row.harga_6bln, harga_1thn: row.harga_1thn } : {};
  const baru = {
    harga_3bln: Number(data.harga_3bln) || 0,
    harga_6bln: Number(data.harga_6bln) || 0,
    harga_1thn: Number(data.harga_1thn) || 0,
  };
  if (row) {
    updateRowObj(SHEETS.ROOM_PRICES, row._row, { ...baru, updated_at: todayStr() });
  } else {
    appendRowObj(SHEETS.ROOM_PRICES, { kode_kos: kodeKos, tipe_kamar: data.tipe_kamar, ...baru, updated_at: todayStr() });
  }
  appendRowObj(SHEETS.PRICE_LOGS, {
    id_log: genId("PLOG"),
    kode_kos: kodeKos,
    tipe_kamar: data.tipe_kamar,
    harga_lama_json: JSON.stringify(lama),
    harga_baru_json: JSON.stringify(baru),
    catatan: data.catatan || "Penyesuaian harga",
    tanggal: todayStr(),
  });
  return { ok: true };
}

// ============================================================
// PENGINGAT EMAIL OTOMATIS & MANUAL (MailApp)
// ============================================================
function renderTemplate(tpl, vars) {
  return String(tpl || "").replace(/\{\{(\w+)\}\}/g, (_, k) => (vars[k] !== undefined ? vars[k] : ""));
}

function formatRupiah(n) {
  return "Rp" + Number(n || 0).toLocaleString("id-ID");
}

function sendReminderEmail(owner, tenant) {
  const vars = {
    nama: tenant.nama_lengkap,
    kamar: tenant.nomor_kamar,
    nominal: formatRupiah(tenant.locked_price),
    jatuh_tempo: tenant.tgl_jatuh_tempo,
    bank: owner.nama_bank,
    rekening: owner.no_rekening,
    atas_nama: owner.atas_nama,
  };
  const subject = renderTemplate(owner.email_subject || "Pengingat Pembayaran Kos Kamar {{kamar}}", vars);
  const htmlBody = renderTemplate(owner.email_template_html || "Sewa kos kamar {{kamar}} jatuh tempo {{jatuh_tempo}}.", vars);

  MailApp.sendEmail({
    to: tenant.email,
    subject: subject,
    htmlBody: htmlBody,
    name: owner.email_sender_name || owner.nama_kos,
    replyTo: owner.email_reply_to || owner.email_pemilik,
  });

  appendRowObj(SHEETS.EMAIL_LOGS, {
    id_log: genId("EML"),
    kode_kos: owner.kode_kos,
    id_penghuni: tenant.id_penghuni,
    tgl_jatuh_tempo: tenant.tgl_jatuh_tempo,
    tgl_kirim: todayStr(),
    status: "Terkirim",
  });
}

function apiSendTestEmail(kodeKos, pinPemilik) {
  const owner = assertOwner(kodeKos, pinPemilik);
  const dummy = {
    id_penghuni: "TEST",
    nama_lengkap: "Contoh Penghuni",
    nomor_kamar: "01",
    locked_price: 2100000,
    tgl_jatuh_tempo: todayStr(),
    email: owner.email_reply_to || owner.email_pemilik,
  };
  sendReminderEmail(owner, dummy);
  return { ok: true, pesan: "Email tes dikirim ke " + dummy.email };
}

function apiSendManualEmail(kodeKos, pinPemilik, idPenghuni) {
  const owner = assertOwner(kodeKos, pinPemilik);
  const t = readSheet(SHEETS.TENANTS).find(
    (x) => String(x.kode_kos).toUpperCase() === String(kodeKos).toUpperCase() && x.id_penghuni === idPenghuni
  );
  if (!t) throw new Error("Penghuni tidak ditemukan.");
  sendReminderEmail(owner, t);
  return { ok: true, pesan: "Email pengingat dikirim ke " + t.email };
}

function kirimPengingatEmailOtomatis() {
  const owners = readSheet(SHEETS.OWNERS).filter((o) => o.status_aktif === "Ya" && o.email_reminder_aktif === "Ya");
  const tenants = readSheet(SHEETS.TENANTS).filter((t) => t.status === "Aktif");
  const logs = readSheet(SHEETS.EMAIL_LOGS);
  const now = new Date();
  now.setHours(0, 0, 0, 0);

  owners.forEach((owner) => {
    const hariSetting = Number(owner.email_reminder_hari) || 7;
    tenants.filter((t) => String(t.kode_kos).toUpperCase() === String(owner.kode_kos).toUpperCase()).forEach((t) => {
      if (!t.tgl_jatuh_tempo || !t.email) return;
      const parts = String(t.tgl_jatuh_tempo).split("-").map(Number);
      const due = new Date(parts[0], parts[1] - 1, parts[2]);
      const diffDays = Math.ceil((due - now) / (1000 * 60 * 60 * 24));
      if (diffDays <= hariSetting && diffDays >= -3) {
        const sudahKirim = logs.some(
          (l) => String(l.kode_kos).toUpperCase() === String(owner.kode_kos).toUpperCase() && l.id_penghuni === t.id_penghuni && String(l.tgl_jatuh_tempo) === String(t.tgl_jatuh_tempo)
        );
        if (!sudahKirim) {
          try {
            sendReminderEmail(owner, t);
          } catch (err) {
            Logger.log("Gagal kirim ke " + t.email + ": " + err.message);
          }
        }
      }
    });
  });
}

// ============================================================
// SUPER ADMIN (Tidak Ada Duplikat Fungsi — Semua Bug Fixed)
// ============================================================
function apiAdminListOwners(adminPin) {
  assertSuperAdmin(adminPin);
  return readSheet(SHEETS.OWNERS).map(sanitizeOwner);
}

function apiAdminToggleOwner(adminPin, kodeKos, statusAktif) {
  assertSuperAdmin(adminPin);
  const o = getOwner(kodeKos);
  if (!o) throw new Error("Kos tidak ditemukan.");
  updateRowObj(SHEETS.OWNERS, o._row, { status_aktif: statusAktif });
  return { ok: true };
}

function apiAdminCreateOwner(adminPin, data) {
  assertSuperAdmin(adminPin);
  const kode = String(data.kode_kos || "").trim().toUpperCase();
  if (!kode || !data.nama_kos || !data.pin_pemilik || String(data.pin_pemilik).length < 6) {
    throw new Error("Kode kos, nama kos, dan PIN pemilik (min 6 karakter) wajib diisi.");
  }
  if (getOwner(kode)) throw new Error("Kode kos sudah dipakai.");
  appendRowObj(SHEETS.OWNERS, {
    kode_kos: kode,
    nama_kos: data.nama_kos,
    alamat: data.alamat || "",
    email_pemilik: data.email_pemilik || "",
    pin_hash: hashPin(data.pin_pemilik, kode),
    nama_bank: data.nama_bank || "BCA",
    no_rekening: data.no_rekening || "",
    atas_nama: data.atas_nama || data.nama_kos,
    tarif_tamu_malam: Number(data.tarif_tamu_malam) || 50000,
    status_aktif: "Ya",
    email_reminder_aktif: "Ya",
    email_reminder_hari: 7,
    email_sender_name: data.nama_kos,
    email_reply_to: data.email_pemilik || "",
    email_subject: "Pengingat Pembayaran Kos Kamar {{kamar}}",
    email_template_html: "<p>Halo <b>{{nama}}</b>, sewa kamar <b>{{kamar}}</b> jatuh tempo <b>{{jatuh_tempo}}</b> sebesar <b>{{nominal}}</b>. Transfer ke <b>{{bank}}</b> {{rekening}} a.n. {{atas_nama}}.</p>",
  });
  return { ok: true, pesan: "Pemilik kos " + kode + " berhasil ditambahkan." };
}

function apiAdminResetOwnerPin(adminPin, kodeKos, newPin) {
  assertSuperAdmin(adminPin);
  if (!newPin || String(newPin).length < 6) throw new Error("PIN baru minimal 6 karakter.");
  const o = getOwner(kodeKos);
  if (!o) throw new Error("Kos tidak ditemukan.");
  updateRowObj(SHEETS.OWNERS, o._row, { pin_hash: hashPin(newPin, String(o.kode_kos).trim().toUpperCase()) });
  return { ok: true, pesan: "PIN Pemilik " + o.kode_kos + " berhasil direset." };
}

function apiAdminChangeOwnPin(oldPin, newPin) {
  assertSuperAdmin(oldPin);
  if (!newPin || String(newPin).length < 6) throw new Error("PIN baru minimal 6 karakter.");
  getScriptProps().setProperty("SUPER_ADMIN_PIN_HASH", hashPin(newPin, "SUPERADMIN"));
  return { ok: true, pesan: "PIN Super Admin berhasil diganti di Script Properties." };
}

function apiAdminUpdateOwner(adminPin, data) {
  assertSuperAdmin(adminPin);
  const oldKode = String(data.old_kode_kos || data.kode_kos || "").trim().toUpperCase();
  const newKode = String(data.kode_kos || oldKode).trim().toUpperCase();
  if (!newKode) throw new Error("Kode kos tidak boleh kosong.");

  const o = getOwner(oldKode);
  if (!o) throw new Error("Kos tidak ditemukan.");

  if (newKode !== oldKode) {
    if (getOwner(newKode)) throw new Error('Kode kos "' + newKode + '" sudah dipakai pemilik lain.');
    const dependentSheets = [
      SHEETS.ROOM_PRICES, SHEETS.PRICE_LOGS, SHEETS.ROOMS, SHEETS.TENANTS,
      SHEETS.PAYMENTS, SHEETS.GUEST_STAYS, SHEETS.EXPENSES, SHEETS.COMPLAINTS, SHEETS.EMAIL_LOGS,
    ];
    dependentSheets.forEach((sheetName) => {
      readSheet(sheetName).forEach((row) => {
        if (String(row.kode_kos).trim().toUpperCase() === oldKode) {
          updateRowObj(sheetName, row._row, { kode_kos: newKode });
        }
      });
    });
  }

  const ownerUpdates = {
    kode_kos: newKode,
    nama_kos: data.nama_kos !== undefined ? data.nama_kos : o.nama_kos,
    alamat: data.alamat !== undefined ? data.alamat : o.alamat,
    email_pemilik: data.email_pemilik !== undefined ? data.email_pemilik : o.email_pemilik,
    nama_bank: data.nama_bank !== undefined ? data.nama_bank : o.nama_bank,
    no_rekening: data.no_rekening !== undefined ? data.no_rekening : o.no_rekening,
    atas_nama: data.atas_nama !== undefined ? data.atas_nama : o.atas_nama,
    tarif_tamu_malam: data.tarif_tamu_malam !== undefined ? Number(data.tarif_tamu_malam) || 0 : o.tarif_tamu_malam,
  };
  if (data.new_pin && String(data.new_pin).trim().length >= 6) {
    ownerUpdates.pin_hash = hashPin(data.new_pin, newKode);
  }
  updateRowObj(SHEETS.OWNERS, o._row, ownerUpdates);

  return {
    ok: true,
    pesan: newKode !== oldKode
      ? `Kode kos diubah dari ${oldKode} ke ${newKode} (seluruh data terkait ikut diperbarui).`
      : `Data pengelola ${newKode} berhasil diperbarui.`,
  };
}

function apiAdminListTenants(adminPin, kodeKosFilter) {
  assertSuperAdmin(adminPin);
  const filter = String(kodeKosFilter || "").trim().toUpperCase();
  return readSheet(SHEETS.TENANTS)
    .filter((t) => !filter || String(t.kode_kos).trim().toUpperCase() === filter)
    .map((t) => { const c = { ...t }; delete c.pin_hash; return c; })
    .reverse();
}

function apiAdminUpdateTenant(adminPin, data) {
  assertSuperAdmin(adminPin);
  const t = readSheet(SHEETS.TENANTS).find((x) => x.id_penghuni === data.id_penghuni);
  if (!t) throw new Error("Penghuni tidak ditemukan.");

  const newKode = data.kode_kos ? String(data.kode_kos).trim().toUpperCase() : String(t.kode_kos).trim().toUpperCase();
  const newEmail = data.email !== undefined ? String(data.email).trim().toLowerCase() : String(t.email).trim().toLowerCase();

  const updates = {
    kode_kos: newKode,
    nama_lengkap: data.nama_lengkap !== undefined ? data.nama_lengkap : t.nama_lengkap,
    email: newEmail,
    no_hp: data.no_hp !== undefined ? data.no_hp : t.no_hp,
    alamat_asal: data.alamat_asal !== undefined ? data.alamat_asal : t.alamat_asal,
    nama_ortu: data.nama_ortu !== undefined ? data.nama_ortu : t.nama_ortu,
    no_hp_ortu: data.no_hp_ortu !== undefined ? data.no_hp_ortu : t.no_hp_ortu,
    nomor_kamar: data.nomor_kamar !== undefined ? data.nomor_kamar : t.nomor_kamar,
    sistem_bayar: data.sistem_bayar !== undefined ? data.sistem_bayar : t.sistem_bayar,
    plat_motor: data.plat_motor !== undefined ? data.plat_motor : t.plat_motor,
    locked_price: data.locked_price !== undefined ? Number(data.locked_price) || 0 : t.locked_price,
    tgl_jatuh_tempo: data.tgl_jatuh_tempo !== undefined ? data.tgl_jatuh_tempo : t.tgl_jatuh_tempo,
    status: data.status !== undefined ? data.status : t.status,
  };
  if (data.new_pin && String(data.new_pin).trim().length >= 4) {
    updates.pin_hash = hashPin(data.new_pin, newKode + "_" + newEmail);
  }
  updateRowObj(SHEETS.TENANTS, t._row, updates);
  return { ok: true, pesan: "Data penghuni " + updates.nama_lengkap + " berhasil diperbarui." };
}

// ============================================================
// MIGRASI DATA DARI GOOGLE FORM LAMA
// ============================================================
function importDariGForm(idFileGForm, kodeKosTarget) {
  const ID_FILE_GFORM = idFileGForm || "GANTI_DENGAN_ID_SPREADSHEET_GFORM";
  const KODE_KOS_TARGET = (kodeKosTarget || "KOS-01").toUpperCase();

  const srcSs = SpreadsheetApp.openById(ID_FILE_GFORM);
  const srcSheet = srcSs.getSheetByName("Form Responses 1") || srcSs.getSheets()[0];
  const values = srcSheet.getDataRange().getValues();
  if (values.length <= 1) return "Tidak ada data untuk diimpor.";

  const rooms = readSheet(SHEETS.ROOMS).filter((r) => String(r.kode_kos).toUpperCase() === KODE_KOS_TARGET);
  const prices = getRoomPricesMap(KODE_KOS_TARGET);
  const existingTenants = readSheet(SHEETS.TENANTS).filter((t) => String(t.kode_kos).toUpperCase() === KODE_KOS_TARGET);

  let imported = 0;
  let skipped = 0;

  for (let i = 1; i < values.length; i++) {
    const row = values[i];
    const email = String(row[1] || "").trim().toLowerCase();
    const nama = String(row[2] || "").trim();
    if (!email && !nama) continue;
    if (email && existingTenants.some((t) => String(t.email).toLowerCase() === email && t.status !== "Keluar")) {
      skipped++; continue;
    }

    const hp = String(row[3] || "").trim();
    const alamat = String(row[4] || "").trim();
    const ktpUrl = String(row[5] || "").trim();
    const namaOrtu = String(row[6] || "").trim();
    const hpOrtu = String(row[7] || "").trim();

    let tglMasuk = todayStr();
    if (row[8]) {
      const v = row[8];
      tglMasuk = v instanceof Date ? Utilities.formatDate(v, Session.getScriptTimeZone(), "yyyy-MM-dd") : String(v).slice(0, 10);
    }

    const rawSistem = String(row[9] || "").toLowerCase();
    let sistem = "3bln";
    if (rawSistem.includes("6")) sistem = "6bln";
    else if (rawSistem.includes("1") || rawSistem.includes("12") || rawSistem.includes("thn") || rawSistem.includes("tahun")) sistem = "1thn";

    const noKamar = String(row[10] || "").replace(/\D/g, "");
    const room = rooms.find((r) => String(r.nomor_kamar) === noKamar);

    const rawMotor = String(row[11] || "").toLowerCase();
    const bawaMotor = rawMotor.includes("ya") || rawMotor.includes("iya") ? "Iya" : "Tidak";
    const plat = bawaMotor === "Iya" ? String(row[12] || "").trim() || "-" : "Tidak Membawa";

    const hpDigits = hp.replace(/\D/g, "");
    const pinDefault = hpDigits.length >= 4 ? hpDigits.slice(-4) : "1234";

    const tipeKamar = room ? room.tipe_kamar : "Single Bed";
    const lockedPrice = calcPriceFor(prices[tipeKamar], sistem);
    const jatuhTempo = addMonths(tglMasuk, monthsForSistem(sistem));

    appendRowObj(SHEETS.TENANTS, {
      id_penghuni: genId("T"),
      kode_kos: KODE_KOS_TARGET,
      id_kamar: room ? room.id_kamar : "",
      nomor_kamar: room ? room.nomor_kamar : noKamar,
      tipe_kamar: tipeKamar,
      email: email,
      nama_lengkap: nama,
      no_hp: hp,
      alamat_asal: alamat,
      file_ktp_url: ktpUrl,
      nama_ortu: namaOrtu,
      no_hp_ortu: hpOrtu,
      tgl_masuk: tglMasuk,
      sistem_bayar: sistem,
      bawa_motor: bawaMotor,
      plat_motor: plat,
      pin_hash: hashPin(pinDefault, KODE_KOS_TARGET + "_" + email),
      locked_price: lockedPrice,
      tgl_jatuh_tempo: jatuhTempo,
      status: "Aktif",
      catatan_deposit: "Migrasi dari Google Form",
    });
    if (room) updateRowObj(SHEETS.ROOMS, room._row, { status: "Terisi" });
    imported++;
  }

  return `Migrasi selesai! Berhasil masuk: ${imported} penghuni, dilewati (duplikat): ${skipped}.`;
}
