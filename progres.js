/* Dashboard progres siswa.
   - Beranda: bagian "Progres belajarmu" (tabel 6 bab: kartu refleksi dan tantangan kuis, sudah atau belum).
   - Halaman bab: status singkat di tombol Kartu Refleksi dan Tantangan Kuis.
   Data dari server spreadsheet buku (aksi "progres"), dicocokkan dengan akun Web BK yang sedang masuk. */
(function () {
  "use strict";
  var CFG = window.BK_CONFIG || {}, URL = (CFG.SCRIPT_URL || "").trim(), SESI = "bk_siswa_sesi";
  var BAB = [["dunia", "Bab 1", "Dunia SMP"], ["akm", "Bab 2", "Literasi & Numerasi"], ["remaja", "Bab 3", "Masa Remaja"],
             ["teman", "Bab 4", "Teman & Relasi"], ["napza", "Bab 5", "Waspada NAPZA"], ["minat", "Bab 6", "Minat & Bakat"]];
  var $ = function (id) { return document.getElementById(id); };
  function sesi() { try { return JSON.parse(sessionStorage.getItem(SESI) || "null"); } catch (e) { return null; } }
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }
  function tgl(t) {
    if (!t) return "";
    var b = ["Jan", "Feb", "Mar", "Apr", "Mei", "Jun", "Jul", "Agu", "Sep", "Okt", "Nov", "Des"], p = t.split("-");
    return Number(p[2]) + " " + b[Number(p[1]) - 1];
  }
  var minta = 0;
  function ambil() {
    var s = sesi();
    if (!s || !s.token || !URL) return Promise.resolve(null);
    var n = ++minta;
    return fetch(URL, { method: "POST", body: JSON.stringify({ aksi: "progres", token: s.token }) })
      .then(function (r) { return r.json(); })
      .then(function (d) { return n === minta ? d : null; });
  }

  /* ---------- beranda ---------- */
  function renderBeranda() {
    var sec = $("progres"); if (!sec) return;
    var s = sesi();
    if (!s || !s.token) { sec.hidden = true; return; }
    sec.hidden = false;
    $("pgPesan").textContent = "Memuat progresmu…";
    ambil().then(function (d) {
      if (!d) return;
      if (!d.ok) { $("pgPesan").textContent = d.auth === false ? "Sesimu sudah berakhir. Keluar lalu masuk lagi untuk melihat progres." : "Progres belum bisa dimuat. Coba muat ulang halaman."; return; }
      var selesai = 0, saran = null, rows = "";
      BAB.forEach(function (b) {
        var p = d.bab[b[0]] || {}, ref = p.refleksi > 0, kuis = p.kuisKali > 0;
        selesai += (ref ? 1 : 0) + (kuis ? 1 : 0);
        if (!saran && !ref) saran = { b: b, apa: "Kartu Refleksi" };
        if (!saran && !kuis) saran = { b: b, apa: "Tantangan Kuis" };
        rows += '<tr><th scope="row"><a href="' + b[0] + '.html"><span>' + b[1] + "</span>" + esc(b[2]) + "</a></th>" +
          '<td data-l="Kartu Refleksi"><span class="chip ' + (ref ? "ya" : "belum") + '">' + (ref ? "Sudah" : "Belum") + "</span>" +
          (ref ? '<small>' + p.refleksi + " kartu · " + tgl(p.refleksiTerakhir) + "</small>" : "") + "</td>" +
          '<td data-l="Tantangan Kuis"><span class="chip ' + (kuis ? "ya" : "belum") + '">' + (kuis ? "Skor terbaik " + p.kuis + "/12" : "Belum") + "</span>" +
          (kuis ? "<small>" + p.kuisKali + "× main · " + tgl(p.kuisTerakhir) + "</small>" : "") + "</td>" +
          '<td><a class="btn lite kecil" href="' + b[0] + '.html#main-di-sini">' + (ref && kuis ? "Main lagi" : "Lanjutkan") + "</a></td></tr>";
      });
      $("pgTabel").innerHTML = rows;
      $("pgAngka").textContent = selesai + " dari 12 selesai";
      $("pgIsi").style.width = Math.round(selesai / 12 * 100) + "%";
      $("pgBar").setAttribute("aria-valuenow", selesai);
      $("pgPesan").innerHTML = selesai === 12 ? "Semua bab sudah kamu selesaikan. Keren!" :
        "Berikutnya: <a href=\"" + saran.b[0] + ".html#main-di-sini\">" + saran.b[1] + " · " + esc(saran.b[2]) + ", " + saran.apa + "</a>.";
    }).catch(function () { $("pgPesan").textContent = "Progres belum bisa dimuat. Cek internetmu, lalu muat ulang halaman."; });
  }

  /* ---------- halaman bab ---------- */
  function renderBab() {
    var k = window.BAB; if (!k) return;
    ["stRef", "stKuis"].forEach(function (id) { var e = $(id); if (e) e.textContent = ""; });
    ambil().then(function (d) {
      if (!d || !d.ok || !d.bab[k]) return;
      var p = d.bab[k];
      $("stRef").textContent = p.refleksi > 0 ? "Sudah kamu kerjakan · " + p.refleksi + " kartu" : "Belum dikerjakan";
      $("stRef").className = "status-main " + (p.refleksi > 0 ? "ya" : "belum");
      $("stKuis").textContent = p.kuisKali > 0 ? "Skor terbaikmu " + p.kuis + "/12 · " + p.kuisKali + "× main" : "Belum dikerjakan";
      $("stKuis").className = "status-main " + (p.kuisKali > 0 ? "ya" : "belum");
    }).catch(function () { });
  }

  function segarkan() { if (window.BAB) renderBab(); else renderBeranda(); }
  window.BK_PROGRES = { segarkan: segarkan };
  window.addEventListener("bk-akun", segarkan);
  window.addEventListener("bk-terkirim", segarkan);
  segarkan();
})();
