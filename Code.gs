/**
 * Backend Google Spreadsheet untuk game Buku BK Kelas 7 SMP Labschool Ciracas.
 *
 * Siswa masuk dengan akun Web BK Labscira. Setiap kiriman membawa token login;
 * server ini memeriksa token itu ke Web BK (aksi cekSesi), lalu memakai nama dan kelas
 * dari akun, bukan dari isian browser.
 *
 * Cara memperbarui (lengkapnya di README.md):
 * 1. Buka spreadsheet guru BK > Ekstensi > Apps Script, ganti isi Code.gs dengan file ini, simpan.
 * 2. Pilih fungsi "setup" lalu klik Jalankan. Google akan meminta izin baru
 *    ("terhubung ke layanan eksternal") karena server sekarang menghubungi Web BK: izinkan.
 * 3. Terapkan > Kelola deployment > ikon pensil > Versi: Versi baru > Terapkan.
 *    (URL /exec tetap sama, config.js tidak perlu diubah.)
 */

var WEB_BK_URL = 'https://script.google.com/macros/s/AKfycbyeJjc9_CExlc13c4Y8ctUousxoAYD7mk2WsOa_UM6jSqImuyIB72BqDHf6n8hRx9QU/exec';

var SHEET_REFLEKSI = 'Refleksi';
var SHEET_KUIS = 'Kuis';
var SHEET_REKAP = 'Rekap Skor';
var HEAD_REFLEKSI = ['Waktu', 'Nama', 'Kelas', 'No. Absen', 'Bab', 'Jenis Kartu', 'Pertanyaan', 'Jawaban'];
var HEAD_KUIS = ['Waktu', 'Nama', 'Kelas', 'No. Absen', 'Bab', 'Skor (maks 12)', 'Menjodohkan (5)', 'Benar-Salah (5)', 'MCMA (2)',
                 'Jawaban Menjodohkan', 'Jawaban Benar-Salah', 'Jawaban MCMA'];
var BAB_SAH = ['dunia', 'akm', 'remaja', 'teman', 'napza', 'minat'];   // urutan = Bab 1..6

/** Jalankan sekali dari editor untuk menyiapkan lembar, judul kolom, dan izin. */
function setup() {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  ss.setSpreadsheetTimeZone('Asia/Jakarta');
  siapkan_(ss, SHEET_REFLEKSI, HEAD_REFLEKSI, [150, 180, 70, 80, 200, 100, 380, 420]);
  siapkan_(ss, SHEET_KUIS, HEAD_KUIS, [150, 180, 70, 80, 200, 110, 120, 120, 90, 200, 200, 150]);
  var rk = ss.getSheetByName(SHEET_REKAP) || ss.insertSheet(SHEET_REKAP);
  rk.clear();
  rk.getRange('A1').setValue('Rekap skor terbaik per siswa per bab (otomatis dari lembar Kuis)').setFontWeight('bold');
  rk.getRange('A3').setFormula(
    "=IFERROR(QUERY(Kuis!A2:F, \"select B, C, E, max(F), count(F) where B is not null group by B, C, E order by C, B " +
    "label B 'Nama', C 'Kelas', E 'Bab', max(F) 'Skor Terbaik', count(F) 'Jumlah Percobaan'\", 0), \"Belum ada data\")");
  rk.setColumnWidths(1, 5, 170);
  // Memicu izin "layanan eksternal" sekali, supaya pemeriksaan token ke Web BK bisa berjalan.
  UrlFetchApp.fetch(WEB_BK_URL, { muteHttpExceptions: true });
}

function siapkan_(ss, nama, head, lebar) {
  var sh = ss.getSheetByName(nama) || ss.insertSheet(nama);
  sh.getRange(1, 1, 1, head.length).setValues([head]).setFontWeight('bold').setBackground('#13294B').setFontColor('#FFFFFF');
  sh.setFrozenRows(1);
  lebar.forEach(function (w, i) { sh.setColumnWidth(i + 1, w); });
  sh.getRange(2, 1, sh.getMaxRows() - 1, head.length).setWrap(true).setVerticalAlignment('top');
}

/** Cek cepat: buka URL /exec di browser, harus muncul {"ok":true,...}. */
function doGet() {
  return json_({ ok: true, pesan: 'Server Buku BK Kelas 7 aktif.', versi: 2 });
}

function doPost(e) {
  var d;
  try { d = JSON.parse(e.postData.contents); } catch (err) { return json_({ ok: false, error: 'Permintaan tidak valid.' }); }

  var akun = verifikasi_(d.token);
  if (!akun) return json_({ ok: false, auth: false, error: 'Sesi login berakhir. Silakan masuk lagi.' });

  if (d.aksi === 'progres') return json_(progres_(akun));

  if (!/^7/.test(akun.kelas)) return json_({ ok: false, error: 'Hasil hanya dicatat untuk siswa kelas 7.' });
  if (BAB_SAH.indexOf(d.babKey) < 0) return json_({ ok: false, error: 'Bab tidak dikenal.' });
  var bab = 'Bab ' + (BAB_SAH.indexOf(d.babKey) + 1) + ' · ' + teks_(String(d.bab || '').split('·').slice(1).join('·'), 60);

  var lock = LockService.getScriptLock();
  try {
    lock.waitLock(15000);
    var ss = SpreadsheetApp.getActiveSpreadsheet(), now = new Date();
    if (d.jenis === 'refleksi') {
      var list = (d.jawaban || []).slice(0, 30);
      if (!list.length) throw new Error('Tidak ada jawaban.');
      var rows = list.map(function (j) {
        return [now, akun.nama, akun.kelas, '', bab, teks_(j.jenis, 20), teks_(j.pertanyaan, 400), teks_(j.jawaban, 3000)];
      });
      var sr = ss.getSheetByName(SHEET_REFLEKSI);
      sr.getRange(sr.getLastRow() + 1, 1, rows.length, rows[0].length).setValues(rows);
    } else if (d.jenis === 'kuis') {
      ss.getSheetByName(SHEET_KUIS).appendRow([now, akun.nama, akun.kelas, '', bab, angka_(d.skor, 12), angka_(d.skorJodoh, 5),
        angka_(d.skorBS, 5), angka_(d.skorMCMA, 2), teks_(d.jawabJodoh, 100), teks_(d.jawabBS, 100), teks_(d.jawabMCMA, 100)]);
    } else {
      throw new Error('Jenis data tidak dikenal.');
    }
    return json_({ ok: true });
  } catch (err) {
    return json_({ ok: false, error: String(err.message || err) });
  } finally {
    lock.releaseLock();
  }
}

/** Periksa token login ke Web BK. Hasil disimpan 10 menit supaya tidak memanggil Web BK berulang-ulang. */
function verifikasi_(token) {
  token = String(token || '');
  if (!/^[a-f0-9]{64}$/.test(token)) return null;
  var cache = CacheService.getScriptCache(), simpan = cache.get('v_' + token);
  if (simpan) return JSON.parse(simpan);
  try {
    var r = UrlFetchApp.fetch(WEB_BK_URL, {
      method: 'post', contentType: 'text/plain', muteHttpExceptions: true, followRedirects: true,
      payload: JSON.stringify({ peran: 'siswa', action: 'cekSesi', token: token })
    });
    var j = JSON.parse(r.getContentText());
    if (!j || !j.ok || !j.nama) return null;
    var akun = { nama: teks_(j.nama, 80), kelas: teks_(j.kelas, 10).toUpperCase() };
    cache.put('v_' + token, JSON.stringify(akun), 600);
    return akun;
  } catch (err) {
    return null;
  }
}

/** Ringkasan per bab untuk dashboard siswa: refleksi (jumlah kartu) dan kuis (skor terbaik, jumlah percobaan). */
function progres_(akun) {
  var ss = SpreadsheetApp.getActiveSpreadsheet(), hasil = {};
  BAB_SAH.forEach(function (k) { hasil[k] = { refleksi: 0, refleksiTerakhir: '', kuis: null, kuisKali: 0, kuisTerakhir: '' }; });
  function kunci(babTeks) { var m = String(babTeks).match(/Bab\s*(\d)/); return m ? BAB_SAH[Number(m[1]) - 1] : null; }
  function sama(nama, kelas) { return norm_(nama) === norm_(akun.nama) && norm_(kelas) === norm_(akun.kelas); }
  function tgl(v) { return v instanceof Date ? Utilities.formatDate(v, 'Asia/Jakarta', 'yyyy-MM-dd') : ''; }

  var r = ss.getSheetByName(SHEET_REFLEKSI), k = ss.getSheetByName(SHEET_KUIS);
  if (r && r.getLastRow() > 1) r.getRange(2, 1, r.getLastRow() - 1, 5).getValues().forEach(function (row) {
    var b = kunci(row[4]); if (!b || !sama(row[1], row[2])) return;
    hasil[b].refleksi++; var t = tgl(row[0]); if (t > hasil[b].refleksiTerakhir) hasil[b].refleksiTerakhir = t;
  });
  if (k && k.getLastRow() > 1) k.getRange(2, 1, k.getLastRow() - 1, 6).getValues().forEach(function (row) {
    var b = kunci(row[4]); if (!b || !sama(row[1], row[2])) return;
    var s = Number(row[5]) || 0;
    hasil[b].kuisKali++; if (hasil[b].kuis === null || s > hasil[b].kuis) hasil[b].kuis = s;
    var t = tgl(row[0]); if (t > hasil[b].kuisTerakhir) hasil[b].kuisTerakhir = t;
  });
  return { ok: true, nama: akun.nama, kelas: akun.kelas, bab: hasil };
}

function norm_(s) { return String(s || '').toLowerCase().replace(/\s+/g, ' ').trim(); }
/** Potong panjang teks dan cegah isian dibaca sebagai rumus spreadsheet. */
function teks_(v, max) {
  var s = String(v == null ? '' : v).slice(0, max).trim();
  return /^[=+\-@]/.test(s) ? "'" + s : s;
}
function angka_(v, max) {
  var n = Math.round(Number(v));
  return isNaN(n) ? 0 : Math.max(0, Math.min(max, n));
}
function json_(o) {
  return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON);
}
