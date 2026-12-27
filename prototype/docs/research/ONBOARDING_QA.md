# Onboarding LaundryMoe — hasil implementasi dan QA

## Referensi dan analisis

- Flow: [talabat iOS — Onboarding, 18 screen](https://mobbin.com/flows/7948c0ed-12ca-46bb-90c8-b8567d3b944c).
- Semua 18 gambar resolusi tertinggi diunduh ke `docs/design-references/talabat-onboarding/`.
- Analisis setiap screen, pemetaan state, desain, dan penyesuaian konten: `docs/research/components/phone-onboarding.spec.md`.
- Referensi adalah gambar aplikasi native; angka CSS implementasi merupakan adaptasi visual, bukan nilai computed CSS aplikasi asal.

## Implementasi

Alur: splash singkat → pilih area → sambutan → nomor telepon → metode kode → kode simulasi → nama dan persetujuan → titik jemput → detail alamat → beranda.

`Onboarding.tsx` dan `PhoneOnboarding.tsx` menerapkan hero melengkung, wordmark berwarna yang overlap, tombol pill, input floating-label, footer tindakan, radio metode, panel error, dan bottom sheet. Warna mengikuti LaundryMoe; ilustrasi, logo dan Inter menggunakan aset lokal yang sudah ada.

Nomor yang sudah terdaftar masuk setelah kode benar tanpa pendaftaran ulang. Metode SMS/panggilan, kode 6 digit, kirim ulang 30 detik, limit 3 permintaan/menit, masa berlaku 5 menit, dan maksimal 5 percobaan kode adalah simulasi lokal. Kode ditampilkan eksplisit sebagai demo; nomor tidak diklaim terverifikasi melalui SMS nyata. Akun baru berbasis kode tetap dapat masuk ulang dari halaman Akun. Akun berkata sandi tetap mendapat pilihan masuk/pemulihan sebelumnya.

Area yang dipilih mengarahkan pusat peta awal. Penentuan cabang akhir tetap memakai aturan coverage/prioritas cabang existing. Detail alamat disimpan setelah konfirmasi pin sehingga alamat baru benar-benar dapat dipakai dalam pemesanan. Pengguna dapat memilih mengisi alamat nanti. Foto profil tetap tersedia di Profil.

## Hasil pemeriksaan

- `npm run build`: lulus TypeScript, bundling Vite dan pembuatan cache PWA.
- `npm test`: **69 tes lulus**, termasuk **21 tes akun**; 10 tes baru mencakup kode salah/kedaluwarsa, limit percobaan, invalidasi resend/lintas tab/reset, proof sekali pakai, persistensi dan isolasi akun.
- `scripts/verify-onboarding.mjs`: pemeriksaan browser Chromium berhasil. Bukti tersimpan di `docs/design-references/onboarding-qa/`.
- Tidak ada horizontal overflow pada area, welcome, phone, method sheet, code sheet, dan create account di 320×640, 390×844, 768×1024, 1440×900, dan landscape 844×390.
- Navigasi kembali dari phone/kata sandi mengembalikan welcome dengan area yang dipilih.
- Validasi nomor, tombol disabled/enabled, kedua metode kode, kode salah/benar, autofocus OTP, persetujuan wajib dan preferensi promo opsional berhasil.
- Privacy sheet dan Escape, resend/countdown, limit permintaan dan error panel berhasil.
- Pencarian titik peta, penyimpanan alamat, beranda, reload, masuk ulang dan skip berhasil.
- Tidak ada JavaScript page error.

Pemeriksaan visual juga menemukan stylesheet MapLibre yang dimuat asynchronous menimpa posisi absolut kontainer peta menjadi relatif, membuat tinggi peta 0. Selector diperkuat menjadi `.pin-map .pin-map-canvas`; tinggi terverifikasi 568px di screenshot mobile dan peta nyata tampil kembali.

## Menjalankan QA browser

Sediakan paket Playwright pada lingkungan QA dan Chromium, jalankan aplikasi, kemudian:

```sh
node scripts/verify-onboarding.mjs
```

Jika paket/browser berada di luar dependency aplikasi, gunakan `PLAYWRIGHT_MODULE` (path modul Playwright) dan `CHROMIUM_PATH` (path executable Chromium). `APP_URL` dapat mengganti default `http://localhost:5173`. Gambar QA ditulis sementara ke `QA_OUTPUT` (default `/tmp/opencode/onboarding-qa`) lalu disalin ke dokumentasi sesudah pemeriksaan, agar watcher development tidak me-reload aplikasi saat flow berlangsung.

## Perbedaan yang disengaja

Pilihan negara menjadi area layanan LaundryMoe, hero makanan menjadi ilustrasi laundry, social login menjadi jalur telepon/kata sandi/demo yang berfungsi. Keyboard dan status bar tetap ditangani perangkat/browser. Peta menggunakan MapLibre/OpenFreeMap existing dan memerlukan koneksi; foto profil tersedia melalui Profil, bukan langkah wajib onboarding.

## Polish sheet metode dan OTP

Dua close-up yang diberikan pengguna digunakan untuk menyempurnakan header sheet: tombol tutup di kiri atas, handle tipis, judul 18px, inset 20px, radio bermerek merah, dan divider hanya di antara pilihan. Field OTP 48px menggunakan angka 23px, spinner inline, serta link resend dan bantuan demo yang lebih ringan.

Kode kini diverifikasi otomatis ketika enam digit lengkap. Paste kode dengan spasi dinormalisasi; lima digit tidak mengirim permintaan. Error tetap inline dan helper demo tidak menutupi tindakan utama. Konten sheet dipertahankan selama animasi keluar agar tidak berkedip ke state lain.

Pemeriksaan terbaru: build penuh dan typecheck komponen lulus; QA browser onboarding lulus termasuk kode salah, paste, masuk ulang, resend, limit, serta semua ukuran viewport sebelumnya. Posisi sheet di atas keyboard diuji dengan simulasi penyusutan VisualViewport sebesar 280px. Screenshot metode dan spinner tersedia pada `05-method-mobile.png` dan `07-code-filled-mobile.png` di folder QA.
