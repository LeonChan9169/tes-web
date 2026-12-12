/* =============================================================================
   js/latar.js — Latar animasi SiTUASI (desktop saja)
   Hanya MEMBUAT elemen bintang/butiran SATU KALI saat halaman dimuat (< 5 ms).
   Semua gerak dikerjakan css/latar.css (keyframes): tanpa requestAnimationFrame, setInterval,
   canvas, library, atau request jaringan. Latar hanya membaca data-theme lewat CSS; tidak menyimpan data apa pun.
   Saklar ini terpisah dari konstanta ANIMASI di js/app.js.
   ============================================================================= */
(function () {
  "use strict";

  /* ===== Saklar dan konstanta (ubah di sini) ===== */
  var LATAR_ANIMASI = "penuh";   // "penuh" | "hemat" (bintang/butiran -50%, tanpa bintang jatuh/kilau, tanpa geser pembungkus) | "mati" (diam)
  var LATAR_HALAMAN = { dashboard: true, login: true, admin: true };   // false = halaman itu tanpa latar
  var LATAR_SEED = 20261202;     // benih PRNG tetap: pola latar sama di setiap halaman dan setiap kunjungan
  var KANDIDAT = 8;              // makin besar makin merata sebaran titik (biaya naik pelan)
  var RASIO = 16 / 9;            // koreksi jarak horizontal agar sebaran merata pada layar lebar

  // Bintang (mode gelap): dari kedalaman terdekat. n = jumlah, o1/o2 = rentang opacity awal/akhir kedip,
  // t = rentang periode kedip (dtk), aksen = tiap bintang ke-n memakai warna aksen (0 = tanpa aksen)
  var BINTANG = [
    { kelas: "lt-dekat",  n: 12, o1: [0.40, 0.50], o2: [0.85, 1.00], t: [2.5, 4.5], aksen: 10 },
    { kelas: "lt-tengah", n: 30, o1: [0.25, 0.35], o2: [0.65, 0.85], t: [3.5, 6.0], aksen: 10 },
    { kelas: "lt-jauh",   n: 50, o1: [0.15, 0.25], o2: [0.45, 0.60], t: [5.0, 8.0], aksen: 0 }
  ];
  var METEOR_X = [35, 98], METEOR_Y = [0, 35];   // posisi awal bintang jatuh (% layar): bagian atas, condong ke kanan
  var METEOR_JUMLAH = 5;                         // siklus 8/10/12/14/17 dtk diatur di latar.css

  // Butiran cahaya (mode cerah): s = ukuran px, n = jumlah (terbesar lebih dulu agar tersebar paling merata)
  var BUTIR = [ { s: 5, n: 6 }, { s: 3, n: 12 }, { s: 2, n: 22 } ];
  var BUTIR_T = [14, 26];        // rentang durasi naik (dtk)
  var BUTIR_AKSEN = 8;           // 1 dari 8 butiran memakai warna aksen
  var KILAU_X = [30, 80], KILAU_Y = [0, 30];     // posisi awal garis kilau (% layar)
  var KILAU_JUMLAH = 2;          // siklus 19/29 dtk diatur di latar.css

  /* ===== PRNG berbenih tetap (mulberry32) ===== */
  function mulberry32(a) {
    return function () {
      a |= 0; a = a + 0x6D2B79F5 | 0;
      var t = Math.imul(a ^ a >>> 15, 1 | a);
      t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
      return ((t ^ t >>> 14) >>> 0) / 4294967296;
    };
  }
  var R = mulberry32(LATAR_SEED);
  function ac(a, b) { return a + R() * (b - a); }            // acak dalam rentang [a, b)
  function p(v, d) { return +v.toFixed(d); }                 // bulatkan agar CSS ringkas

  /* Sebar n titik (persen layar) merata dengan "best-candidate": tiap titik dipilih dari beberapa kandidat
     yang paling jauh dari titik lain. Hasil tidak bergerombol dan tidak berderet; awalan daftar pun sudah merata. */
  function sebar(n) {
    var hasil = [], i, k, j, c, b, bd, d, dx, dy;
    for (i = 0; i < n; i++) {
      bd = -1;
      for (k = 0; k < KANDIDAT; k++) {
        c = { x: 1 + R() * 98, y: 1 + R() * 98 }; d = Infinity;
        for (j = 0; j < hasil.length; j++) {
          dx = (c.x - hasil[j].x) * RASIO; dy = c.y - hasil[j].y;
          if (dx * dx + dy * dy < d) d = dx * dx + dy * dy;
        }
        if (d > bd) { bd = d; b = c; }
      }
      hasil.push(b);
    }
    return hasil;
  }

  function el(tag, kelas, gaya) {
    var e = document.createElement(tag);
    if (kelas) e.className = kelas;
    if (gaya) e.style.cssText = gaya;
    return e;
  }

  /* ===== Bangun latar ===== */
  var host = document.getElementById("latar");
  if (!host || host.firstChild) return;                       // tidak ada layer, atau sudah terisi
  var halaman = host.getAttribute("data-halaman") || "dashboard";
  if (LATAR_HALAMAN[halaman] === false) return;               // latar dimatikan untuk halaman ini
  var mode = (LATAR_ANIMASI === "hemat" || LATAR_ANIMASI === "mati") ? LATAR_ANIMASI : "penuh";
  var faktor = mode === "hemat" ? 0.5 : 1;
  function jml(n) { return Math.max(1, Math.round(n * faktor)); }
  var i, n, w, e;

  host.setAttribute("aria-hidden", "true");
  host.setAttribute("data-mode", mode);

  /* Mode gelap: .lt-gelap = nebula, bintang (3 kedalaman), bintang jatuh */
  var gelap = el("div", "lt-gelap");
  for (i = 1; i <= 3; i++) gelap.appendChild(el("i", "lt-n lt-n" + i));
  var total = 0;
  BINTANG.forEach(function (c) { total += jml(c.n); });
  var titik = sebar(total), pos = 0, pembungkus = [];
  BINTANG.forEach(function (c) {
    w = el("div", "lt-pb " + c.kelas);
    n = jml(c.n);
    for (i = 0; i < n; i++) {
      var t = ac(c.t[0], c.t[1]), pt = titik[pos++];
      e = el("i", c.aksen && i % c.aksen === 4 ? "ak" : "",
        "--x:" + p(pt.x, 1) + ";--y:" + p(pt.y, 1) +
        ";--o1:" + p(ac(c.o1[0], c.o1[1]), 2) + ";--o2:" + p(ac(c.o2[0], c.o2[1]), 2) +
        ";--t:" + p(t, 1) + ";--d:" + p(-R() * t, 1));
      w.appendChild(e);
    }
    pembungkus.unshift(w);                                    // kedalaman jauh paling belakang
  });
  pembungkus.forEach(function (x) { gelap.appendChild(x); });
  if (mode === "penuh") {
    for (i = 1; i <= METEOR_JUMLAH; i++)
      gelap.appendChild(el("i", "lt-meteor lt-m" + i,
        "--x:" + p(ac(METEOR_X[0], METEOR_X[1]), 1) + ";--y:" + p(ac(METEOR_Y[0], METEOR_Y[1]), 1)));
  }

  /* Mode cerah: .lt-cerah = lingkaran lembut, butiran naik, garis kilau */
  var cerah = el("div", "lt-cerah");
  ["lt-la", "lt-lb", "lt-lc"].forEach(function (k) { cerah.appendChild(el("i", "lt-lg " + k)); });
  var totalB = 0;
  BUTIR.forEach(function (c) { totalB += jml(c.n); });
  var titikB = sebar(totalB), posB = 0, urut = 0;
  BUTIR.forEach(function (c) {
    n = jml(c.n);
    for (i = 0; i < n; i++, urut++) {
      var tb = ac(BUTIR_T[0], BUTIR_T[1]), pb = titikB[posB++];
      cerah.appendChild(el("i", "lt-butir" + (urut % BUTIR_AKSEN === 3 ? " ak" : ""),
        "--x:" + p(pb.x, 1) + ";--y:" + p(pb.y, 1) + ";--s:" + c.s + "px;--t:" + p(tb, 1) + ";--d:" + p(-R() * tb, 1)));
    }
  });
  if (mode === "penuh") {
    for (i = 1; i <= KILAU_JUMLAH; i++)
      cerah.appendChild(el("i", "lt-kilau lt-k" + i,
        "--x:" + p(ac(KILAU_X[0], KILAU_X[1]), 1) + ";--y:" + p(ac(KILAU_Y[0], KILAU_Y[1]), 1)));
  }

  host.appendChild(gelap);
  host.appendChild(cerah);

  /* Tab tidak terlihat: jeda semua animasi (class latar-jeda di <html>); lepas saat tab terlihat lagi */
  if (mode !== "mati") {
    var root = document.documentElement;
    var jeda = function () { root.classList.toggle("latar-jeda", document.hidden); };
    document.addEventListener("visibilitychange", jeda);
    jeda();
  }
})();
