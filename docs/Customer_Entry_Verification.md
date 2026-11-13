# Verifikasi alur awal pelanggan

> Pembaruan 13 Oktober 2026: onboarding kini mengikuti flow talabat 18 screen, dengan masuk berbasis kode telepon simulasi dan pemilihan titik jemput. QA browser sudah berhasil. Lihat [hasil onboarding terbaru](research/ONBOARDING_QA.md). Catatan di bawah mendokumentasikan implementasi sebelumnya.

Implementasi 12 Oktober 2026 memakai identitas visual LaundryMoe, ilustrasi laundry yang tersedia, Inter lokal, merah `#CC291F`, dan latar `#F0F3F1`. Splash HTML tampil selama aplikasi dimuat, tanpa menahan pengguna dengan timer.

## Alur yang tersedia

- Onboarding tiga langkah: penjemputan, inspeksi/perawatan, dan pembayaran/penyerahan. Dapat dilewati dan dibuka kembali dari Akun.
- Tamu dapat melihat layanan/cabang dan menyiapkan booking. Konfirmasi membutuhkan masuk atau daftar. Ringkasan, slot, promo, dan persetujuan diperiksa kembali sebelum pesanan dibuat.
- Daftar memakai nama, nomor Indonesia, kata sandi dan konfirmasi, persetujuan ketentuan, serta email pemulihan opsional. Akun baru tidak mendapat alamat, pesanan, atau notifikasi Rina.
- Setelah daftar, foto profil dan alamat jemput dapat diisi atau dilewati. Foto memiliki pratinjau, dapat diganti/dihapus, dan disimpan sebagai potongan persegi maksimal 256 piksel. Input JPEG/PNG/WebP dibatasi 5 MB.
- Profil menyediakan verifikasi email simulasi dan perubahan kata sandi. Pemulihan membutuhkan nomor serta email yang telah diverifikasi. Kotak pesan demo menyediakan tautan lokal 15 menit, sekali pakai; pengiriman ulang mengganti tautan sebelumnya.
- Reset kata sandi mencabut semua sesi lama. Perubahan kata sandi mempertahankan tab aktif dan mencabut tab lain, sekaligus menonaktifkan tautan reset lama.
- Draft tamu ditransfer secara eksplisit setelah masuk saat konfirmasi. Alamat dapat disimpan ke akun atau dipakai hanya dalam pesanan. Pesanan tetap menyimpan snapshot alamat dan invoice.

## Penyimpanan dan batas simulasi

Kredensial akun baru memakai PBKDF2 SHA-256, salt acak, dan 120.000 iterasi melalui Web Crypto. Kata sandi mentah tidak disimpan. Akun demo Rina tetap memiliki akses demo yang disengaja; seluruh mekanisme ini adalah simulator browser, bukan kontrol keamanan produksi.

Sesi menggunakan `sessionStorage`; identitas dan data per akun menggunakan `localStorage`. Perubahan data serta pencabutan sesi disinkronkan melalui storage event. Data Rina dari format lama dimigrasi khusus ke akun demo. Reset demo membersihkan akun baru, draft, alamat, notifikasi, dan status onboarding.

Tidak ada backend autentikasi, SMS, email nyata, atau pembayaran nyata. Perangkat/browser lain tidak berbagi akun lokal ini. Nomor telepon ditandai belum diverifikasi. Pemilih peran staf tetap menjadi fasilitas prototype.

## Pemeriksaan otomatis

Jalankan `npm run build` lalu `npm test`. Suite `scripts/auth.test.mjs` memakai modul aplikasi yang dibundel bersama dan penyimpanan browser simulasi untuk memeriksa:

- Validasi, normalisasi nomor, duplikasi nomor, hash, dan pembatasan percobaan.
- Login, reload, logout, verifikasi email, tautan kedaluwarsa/sudah dipakai/diganti, perubahan email, reset dan perubahan kata sandi lintas tab.
- Isolasi profil/alamat/draft/notifikasi/pesanan dua akun, ownership pembayaran, notifikasi staf kepada pemilik pesanan, dan promo pesanan pertama per akun.
- Transfer draft tamu, pilihan penyimpanan alamat, validasi ulang promo/slot, migrasi Rina, serta reset data.

Suite existing tetap memeriksa pembayaran, tracking, opsi pesanan, PWA, serta perjalanan operasional lintas peran.

Hasil pada lingkungan kerja: build TypeScript/Vite berhasil; seluruh 58 tes lulus (11 tes akun dan 47 tes existing).

## QA browser belum terverifikasi

Chromium melalui Playwright gagal diluncurkan di lingkungan ini dengan `sandbox_host_linux.cc:41 ... shutdown: Operation not permitted`. Karena itu tampilan 390/768/1440 piksel, overflow, navigasi keyboard dan pengembalian fokus, kamera/galeri, serta rekaman animasi panel per frame belum terverifikasi secara visual. Jalankan pemeriksaan tersebut pada browser yang dapat diakses sebelum menerima QA antarmuka.
