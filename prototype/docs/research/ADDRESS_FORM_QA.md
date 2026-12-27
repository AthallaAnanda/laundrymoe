# Penambahan alamat — polish dan QA

## Hasil implementasi

Tiga screenshot pengguna dijadikan referensi untuk state kosong/sebagian terisi, state field lengkap, dan posisi scroll tombol simpan. Spesifikasi: `docs/research/components/address-form.spec.md`.

- Header sticky dengan tombol kembali; preview peta nyata horizontal dan kartu area dengan aksi Ubah.
- Chip Apartemen/Rumah/Kantor; chip aktif gelap seperti referensi.
- Nama gedung, unit/lantai dua kolom, alamat lengkap, nama penerima, nomor +62, petunjuk tambahan, serta label custom.
- Floating label dan centang dalam lingkaran gelap untuk isian valid. Textarea menyesuaikan tinggi saat nilai maupun lebar viewport berubah.
- Telepon divalidasi dan dinormalisasi saat blur/simpan. Petunjuk tambahan serta label opsional. Label kosong mengikuti jenis alamat.
- Tombol Simpan alamat setelah form. Form yang sama dipakai onboarding, daftar alamat, dan booking.
- Pengguna login mendapat tombol **Saya penerimanya** di bagian kontak; satu klik mengisi nama dan nomor telepon dari profil akun aktif. Isian tetap dapat diedit untuk penerima lain, dan detail alamat tidak berubah. QA memeriksa pengisian ulang setelah kontak tidak valid serta memastikan tombol tidak muncul untuk tamu.

Nama gedung dan jalan tersimpan terpisah untuk edit; teks alamat gabungan tetap tersedia pada `line` bagi checkout/tracking existing. Kontak lama tetap terbaca. Menukar jenis alamat tidak menghapus label custom atau detail gedung/unit/lantai.

Preview menggunakan MapLibre/OpenFreeMap existing. Kontainer preview diberi selector lebih spesifik agar stylesheet library tidak membuat tinggi canvas menjadi nol. Loading/fallback tetap mengizinkan pemilihan titik; informasi atribusi tetap terlihat dengan ukuran yang lebih sesuai preview.

## Verifikasi

- Build TypeScript/Vite dan pembuatan cache PWA: lulus.
- Suite aplikasi: **74 tes lulus**. Pengecekan PWA diperbarui untuk ilustrasi pickup/hero yang benar-benar digunakan pada onboarding saat ini.
- `scripts/verify-address-form.mjs`: tambah alamat, input terisi, validasi telepon, catatan kosong, memilih pin tanpa kehilangan field, simpan, edit, reload, parsing kontak legacy, delete/cancel, serta callback booking tamu berhasil.
- Tidak ada horizontal overflow pada 320×640, 390×844, 768×1024, 1440×900 dan 844×390; tiga chip tetap terlihat. Tinggi textarea ikut menyesuaikan teks saat layout mengecil.
- Perubahan gedung tidak menggandakan teks pada edit berikutnya; penyimpanan tidak mengubah profil pelanggan.
- Alamat tanpa pin tetap berstatus pending dan booking tetap meminta pin sebelum melanjutkan.
- QA onboarding juga berhasil setelah perubahan form, termasuk penyimpanan alamat dari pendaftaran baru.
- Tidak ada JavaScript page error.

Screenshot dan hasil terstruktur: `docs/design-references/address-form-qa/`.

## Menjalankan QA

Jalankan server aplikasi dan sediakan Playwright/Chromium, lalu `node scripts/verify-address-form.mjs`. Gunakan `PLAYWRIGHT_MODULE`, `CHROMIUM_PATH`, `APP_URL` dan `QA_OUTPUT` bila perlu menyesuaikan lingkungan. Output disimpan sementara di luar watcher aplikasi sebelum disalin ke dokumentasi.
