# Analisis startup frame demi frame

## Koreksi lanjutan: merah polos dan animasi restart

Perbaikan warna dasar saja masih menyisakan frame merah polos sebelum React mount. Animasi masuk logo juga dimulai dari opacity nol setelah mount. Solusi terbaru memakai satu surface startup yang persisten di luar root React:

- Logo vector resmi di-inline ke HTML, bersama CSS kritis dan dots; tampil sejak HTML pertama tanpa menunggu request gambar/JavaScript.
- React mempertahankan surface dan instance animasi tersebut selama startup, tanpa mengganti elemen logo/dots atau memulai ulang timeline.
- Surface baru dilepas sesudah welcome commit dan decode gambar hero aktual selesai, pada animation frame berikutnya. Preload menggunakan aset hero yang diekspor oleh WelcomeScreen, sehingga mengikuti perubahan ilustrasi.
- Animasi opacity nol pada logo dihapus. Breathing dan dots tetap berjalan.
- Startup inline diregenerasi otomatis pada prebuild melalui `scripts/startup-assets.mjs`; sumber CSS ada di `src/startup.css`.

QA build produksi terbaru: normal 197 frame, aset lambat 202 frame (JavaScript ditunda 1600 ms, hero 2400 ms), reduced motion 243 frame, returning visitor 193 frame. Total 835 frame diperiksa. Semua frame startup memiliki logo/dots, tidak ada frame merah polos di antara startup dan konten, instance animasi tetap sama dan timeline tidak restart. Gambar hero siap saat welcome terlihat. Build dan tujuh tes PWA lulus.

Artefak terbaru: `/tmp/opencode/startup-continuity/` (urutan screenshot dan JSON per-frame). Bagian di bawah mencatat diagnosis/perbaikan sebelumnya.

## Penyebab

1. Root HTML kosong tanpa warna startup menampilkan putih sebelum React aktif.
2. Splash memudar selama 260 ms, tetapi welcome baru dirender sesudahnya. Opacity mendekati nol memperlihatkan customer shell putih.
3. Foto welcome belum siap pada frame pertama sesudah perpindahan.

## Rekaman sebelum perbaikan

Sampling DOM/computed style memakai `requestAnimationFrame`, disertai screenshot berurutan melalui Chromium lokal.

Startup normal: opacity splash 0.25 pada ~2328 ms, turun menjadi 0.057 pada ~2395 ms; welcome belum ada pada frame tersebut. Welcome pertama ~2465 ms dengan foto belum siap. Frame root tanpa konten juga ditemukan sebelum mount.

## Perbaikan

- CSS inline memberi warna dasar merah sebelum stylesheet eksternal/React siap, tanpa logo atau loading screen kedua.
- `useLayoutEffect` menghapus penanda startup setelah React commit, sebelum paint aplikasi.
- Splash tetap opaque; animasi logo/dots dipertahankan. Fade permukaan ke lapisan kosong dihapus.
- Foto welcome dipreload/didekode selama splash. Pergantian menunggu durasi minimum dan kesiapan foto; cleanup menangani StrictMode/unmount.

## Verifikasi

Tiga skenario direkam ulang: normal, JavaScript ditunda 900 ms/foto 2700 ms, dan reduced motion.

- Semua frame sebelum mount berwarna merah.
- Semua frame splash memiliki opacity 1.
- Tidak ditemukan frame React terpasang tanpa splash atau welcome.
- Foto siap pada seluruh frame welcome yang direkam.
- Welcome pertama pada rekaman terakhir: normal ~2082 ms, lambat ~3121 ms, reduced motion ~666 ms (hasil QA lokal).
- Build produksi serta tujuh tes PWA lulus; cache revision mengikuti HTML/aset baru.

Artefak lokal: `/tmp/opencode/startup-frames/`, berisi screenshot berurutan serta JSON per-frame setiap skenario.
