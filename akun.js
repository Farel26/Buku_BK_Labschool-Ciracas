/* Akun siswa Web BK Labscira untuk game Buku BK.
   - Beranda (tanpa window.BAB): siswa harus masuk dulu. Gerbang login menutupi halaman sampai berhasil.
   - Semua halaman: kalau sudah masuk, nama + tombol Keluar tampil di menu atas.
   Sesi disimpan di sessionStorage "bk_siswa_sesi", sama dengan Web BK (satu origin farel26.github.io). */
(function () {
  "use strict";
  var CFG = window.BK_CONFIG || {};
  var WEB = (CFG.BK_WEB_URL || "").trim(), MASUK = CFG.BK_WEB_MASUK || "#", SESI = "bk_siswa_sesi";
  function baca() { try { return JSON.parse(sessionStorage.getItem(SESI) || "null"); } catch (e) { return null; } }
  function simpan(s) { try { s ? sessionStorage.setItem(SESI, JSON.stringify(s)) : sessionStorage.removeItem(SESI); } catch (e) { } window._siswa = s; }
  function api(action, extra) {
    var body = { peran: "siswa", action: action };
    for (var k in extra || {}) body[k] = extra[k];
    return fetch(WEB, { method: "POST", body: JSON.stringify(body) }).then(function (r) { return r.json(); });
  }
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }

  /* nama + Keluar di menu atas */
  function navAkun() {
    setTimeout(function () { try { window.dispatchEvent(new Event("bk-akun")); } catch (e) { } }, 0);
    var ul = document.querySelector(".nav ul"); if (!ul) return;
    var li = document.getElementById("navAkun");
    var s = baca();
    if (!s || !s.token) { if (li) li.remove(); return; }
    if (!li) { li = document.createElement("li"); li.id = "navAkun"; li.className = "nav-akun"; ul.appendChild(li); }
    li.innerHTML = '<span>' + esc(String(s.nama).split(" ")[0]) + " · " + esc(s.kelas) + '</span><button type="button" class="linkbtn">Keluar</button>';
    li.querySelector("button").onclick = function () {
      api("logout", { token: s.token }).catch(function () { });
      simpan(null); location.href = "./";
    };
  }

  /* gerbang login di beranda */
  function gerbang() {
    var g = document.createElement("div");
    g.id = "gerbang"; g.className = "gerbang";
    g.setAttribute("role", "dialog"); g.setAttribute("aria-modal", "true"); g.setAttribute("aria-labelledby", "gJudul");
    g.innerHTML =
      '<div class="gerbang-isi">' +
      '<form class="form" id="gForm" novalidate>' +
      '<img class="g-logo" src="img/logo.png" alt="SMP Labschool Ciracas" width="123" height="40">' +
      '<h1 id="gJudul">Masuk dulu, yuk!</h1>' +
      '<p>Kartu Refleksi &amp; Kuis BK Kelas 7. Pakai akun siswa yang sama dengan <b>Web BK Labscira</b>.</p>' +
      '<label for="gEmail">Email<input id="gEmail" type="email" autocomplete="username" inputmode="email" required></label>' +
      '<label for="gPin">PIN <span class="hint">6 angka</span><input id="gPin" type="password" inputmode="numeric" maxlength="6" autocomplete="current-password" required></label>' +
      '<p id="gErr" role="alert"></p>' +
      '<div><button class="btn" id="gBtn" type="submit"><span class="bintang" aria-hidden="true"></span>Masuk</button></div>' +
      '<p class="hint">Belum punya akun atau lupa PIN? <a href="' + esc(MASUK) + '" target="_blank" rel="noopener">Aktifkan akun di Web BK</a>, atau tanya guru BK.</p>' +
      '</form>' +
      '<img class="g-siswa" src="img/siswa-2026-10.webp" alt="" width="1200" height="1109">' +
      '</div>';
    document.body.appendChild(g);
    document.documentElement.classList.add("terkunci");
    var em = g.querySelector("#gEmail"), pin = g.querySelector("#gPin"), err = g.querySelector("#gErr"), btn = g.querySelector("#gBtn");
    setTimeout(function () { em.focus(); }, 50);
    g.querySelector("#gForm").addEventListener("submit", function (e) {
      e.preventDefault();
      var a = em.value.trim(), p = pin.value.trim();
      if (!a || !p) { err.textContent = "Isi email dan PIN akun Web BK-mu."; (a ? pin : em).focus(); return; }
      if (!/^\d{6}$/.test(p)) { err.textContent = "PIN terdiri dari 6 angka."; pin.focus(); return; }
      if (!WEB) { err.textContent = "Login belum tersambung. Hubungi guru BK."; return; }
      err.textContent = ""; btn.disabled = true; btn.lastChild.textContent = "Memeriksa…";
      api("login", { email: a, pin: p }).then(function (d) {
        if (!d || !d.ok) { err.textContent = (d && d.error) || "Email atau PIN belum cocok."; pin.value = ""; pin.focus(); return; }
        simpan({ token: d.token, nama: d.nama, kelas: d.kelas });
        buka();
      }).catch(function () { err.textContent = "Koneksi bermasalah. Cek internetmu, lalu coba lagi."; })
        .then(function () { btn.disabled = false; btn.lastChild.textContent = "Masuk"; });
    });
  }
  function buka() {
    var g = document.getElementById("gerbang"); if (g) g.remove();
    document.documentElement.classList.remove("terkunci");
    navAkun();
  }

  function mulai() {
    var s = baca();
    navAkun();
    if (window.BAB) return;                       // halaman bab: login diurus app.js di panel permainan
    if (s && s.token) {
      if (WEB) api("cekSesi", { token: s.token }).then(function (d) {
        if (d && d.auth === false) { simpan(null); navAkun(); gerbang(); }
      }).catch(function () { });
      return;
    }
    gerbang();
  }
  window.BK_AKUN = { segarkanNav: navAkun };
  // Script ini dimuat di akhir <body>, jadi header sudah ada. Jalankan sekarang (sebelum skrip defer panduan),
  // supaya gerbang login sudah terpasang sebelum tur panduan sempat muncul.
  if (document.body && document.querySelector(".nav")) mulai(); else document.addEventListener("DOMContentLoaded", mulai);
})();
