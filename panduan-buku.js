/* Panduan interaktif Kartu Refleksi & Tantangan Kuis Buku BK Kelas 7 — memakai panduan.js */
(function () {
  "use strict";
  if (!window.PanduanTur) return;
  var q = function (s) { return document.querySelector(s); };
  var tampak = function (s) { var e = q(s); if (!e || e.hidden) return false; var r = e.getBoundingClientRect(); return r.width > 0 && r.height > 0; };
  var bab = !!window.BAB;

  PanduanTur.mulai({
    app: "bukubk", versi: 1,
    warna: { utama: "#093FB4", aksen: "#F1A34C" },
    teks: { tombol: "Panduan" },
    tombol: {
      tempat: function () {
        if (window.matchMedia("(max-width: 600px)").matches) return null;   // HP: tombol melayang
        var n = q("header.nav nav"); if (n) { n.style.display = "flex"; n.style.alignItems = "center"; }
        return n;
      },
      cara: "append", gaya: "margin-left:24px"
    },
    konteks: function () {
      if (!bab) return "beranda";
      if (tampak("#identitas")) return "bab-identitas";
      if (tampak("#menu")) return "bab-menu";
      return null;
    },
    syaratOtomatis: function () { return !document.getElementById("gerbang") && !tampak("#play") && !tampak("#kuis"); },
    tur: {
      beranda: [
        { el: "#bab", judul: "Pilih babmu", teks: "Ada 6 bab dari Buku BK Kelas 7: Dunia SMP, AKM, Masa Remaja, Teman, NAPZA, serta Minat dan Bakat. Klik salah satu untuk mulai bermain." },
        { el: "#cara", judul: "Cara mainnya", teks: "Setiap bab punya Kartu Refleksi untuk mengenal diri dan Tantangan Kuis dengan skor maksimal 12." },
        { el: "#ruang-bk", judul: "Mau cerita langsung?", teks: "Kalau ada yang ingin kamu bicarakan, pintu ruang BK selalu terbuka. Datang langsung atau hubungi guru BK." }
      ],
      "bab-identitas": [
        { el: "#identitas", judul: "Masuk dulu", teks: "Masuk dengan email dan PIN akun Web BK-mu. Nama dan kelasmu terisi otomatis dari akun itu." }
      ],
      "bab-menu": [
        { el: "#goRef", judul: "Kartu Refleksi", teks: "Kartu berisi pertanyaan dan tantangan untuk mengenal diri. Tulis jawabanmu lalu tekan Sudah kurefleksikan. Jawaban dikirim ke guru BK." },
        { el: "#goKuis", judul: "Tantangan Kuis", teks: "Menjodohkan, Benar–Salah, dan Pilih Semua yang Benar. Jawab semua soal lalu tekan Periksa jawaban untuk melihat skormu." },
        { el: ".bab.lain", judul: "Main bab lainnya", teks: "Sudah selesai? Lanjutkan ke bab berikutnya dari daftar ini." }
      ]
    }
  });
})();
