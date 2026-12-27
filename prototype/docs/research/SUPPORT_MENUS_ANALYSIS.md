# Menu umum Talabat → LaundryMoe

Revisi khusus cabang berikutnya dijelaskan di [BRANCHES_POLISH_ANALYSIS.md](BRANCHES_POLISH_ANALYSIS.md): list ringkas, konteks satu alamat terpilih, filter kota dan Sheet detail menggantikan disclosure cabang pada studi awal ini.

Revisi Bantuan & FAQ dijelaskan di [HELP_POLISH_ANALYSIS.md](HELP_POLISH_ANALYSIS.md): pencarian lokal, empat topik datar, sepuluh jawaban dalam Sheet/hasil pencarian dan CTA kontekstual menggantikan daftar FAQ panjang pada studi awal ini.

## Referensi dan batas pengamatan

Preview dan screenshot diamati langsung dari Mobbin; tidak ada klaim salinan piksel.

- [Talabat Help Center](https://mobbin.com/screens/505e1c7d-59b2-4a90-ac1c-5b5ee90ffce4): judul "How can we help?", daftar topik datar berikon (My orders, support requests, Payments, langganan, Rewards, Cancellation policy) dengan chevron. Tidak ada banner promo di halaman bantuan.
- [Talabat refund topic](https://mobbin.com/screens/a6eb3558-9bfc-4dbc-81cf-0dfcdfae1b5b): konteks pesanan (nama, waktu, status Delivered) di atas daftar alasan refund datar. Konteks pesanan selalu menyertai alur bantuan.
- [Talabat Terms of use](https://mobbin.com/screens/d269d86a-02c5-4287-9590-1edec8154821): judul halaman kecil + judul besar "Terms and Conditions" + akordeon satu bagian per pasal dengan chevron; [versi terbuka](https://mobbin.com/screens/b1e72d33-983d-4996-b5cb-c7cd709475ed) menampilkan isi panjang di dalam kartu yang sama.
- Alur [Settings](https://mobbin.com/flows/dfd81ded-0330-4e2c-889e-9d04be67c7d1) sebelumnya: nilai status rata kanan (Enabled/English/Qatar) pada baris menu.

Detail isi tiap pasal Terms dan tiap layar Help Center tidak disalin; yang diadopsi hanya pola: daftar topik, konteks operasional, akordeon per bagian, nilai status di baris menu.

## Pemetaan ke LaundryMoe

| Area | Masalah sebelumnya | Perbaikan |
| --- | --- | --- |
| Menu Akun | 8 baris datar tanpa kelompok/status; "Pasang aplikasi" langsung memicu `alert` bila prompt tidak ada | 3 kelompok (Pesanan & dukungan, Alamat & cabang, Bantuan & aplikasi) + nilai status: pesanan aktif, kasus klaim/perlu info, notifikasi belum dibaca, jumlah alamat, jumlah cabang, status instalasi. Tamu mendapat varian ala referensi: sapaan + area, kartu ajakan masuk (ilustrasi mesin cuci, tombol Masuk), dan menu pendek 4 baris tanpa chevron: Pesananmu, Bantuan & FAQ, Cabang kami, Ketentuan & privasi |
| Klaim & refund | Daftar kartu longgar, progres tanpa label, form info tanpa validasi file, empty state tanpa aksi | Ringkasan 48 jam + refund ke metode awal; saringan Semua/Aktif/Selesai; progres berlabel; status pill via token; form info dengan validasi tipe/ukuran foto (maks. 5 MB), pesan error, dan bukti bernama; empty state dengan "Lihat pesanan" + "Cara mengajukan klaim"; tautan konteks ke detail pesanan |
| Cabang kami | Tombol "Kontak belum diisi" nonaktif di semua kartu; tanpa info cakupan/jam operasional | Pola daftar + info toko Talabat (analisis penuh: [BRANCHES_ANALYSIS.md](BRANCHES_ANALYSIS.md)): ubin monogram kode, meta status · jarak pin, pil tarif `Rp5.000`, detail ikon–label–nilai, tombol Rute; tanpa rating tiruan |
| Bantuan & FAQ | Akordeon 8 item tanpa topik dan tanpa jalan keluar tindakan | Kartu aksi cepat (Lihat pesanan, Buka notifikasi, Pantau klaim); saringan topik (Pemesanan, Harga & bayar, Jemput & antar, Klaim, Akun); label topik per item; isi jawaban tidak diubah |
| Pasang aplikasi | Satu aksi tanpa penjelasan; `alert` fallback | Halaman baru: status (terpasang/siap/manual), tombol instalasi memakai prompt bila ada, panduan manual Android/iPhone/Desktop, daftar manfaat, catatan demo tanpa listing toko aplikasi |
| Ketentuan & privasi | Satu kartu teks panjang 7 pasal | Akordeon per pasal ala Talabat (pasal pertama terbuka), kartu ringkasan demo, tautan terkait ke FAQ dan Cabang; `TermsContent` untuk sheet auth tidak diubah |

## Aturan bisnis yang dipertahankan

- Klaim maksimal 48 jam setelah serah terima (`claimExpired`, `policies.claimHours`); eskalasi lewat batas tetap ditinjau.
- Alur klaim pelanggan: `submitted → need_info/reviewing → approved/rejected → refunded`; refund ke metode awal setelah keputusan + bukti pelaksanaan (wewenang workspace tidak diubah).
- Penentuan cabang dari pin dalam radius 5 km; seluruh telepon cabang kosong pada data demo sehingga tidak ditampilkan sebagai tombol aktif.
- Halaman instalasi tidak mengklaim listing toko aplikasi, rating, atau pengiriman notifikasi push perangkat.

## Navigasi

Satu callback `SupportLink` (`orders/inbox/claims/addresses/branches/faq/terms/install`) dipetakan di `App.tsx`. Halaman umum kembali ke tab Akun; tautan cepat dari FAQ/Klaim/Terms menuju halaman tujuan (kembali ke Akun, bukan bertumpuk). `install` dibuka untuk tamu tanpa login, sama seperti `branches/faq/terms`.

## Verifikasi

- Build TypeScript/Vite/PWA lulus; total 89 tes otomatis lulus (85 existing + 4 `support.test.mjs`: bucket/saring klaim, proximity cabang, jam WIB).
- `scripts/verify-support.mjs` (Chromium lokal, 320/390/768/1440 px + landscape): kelompok menu + nilai status, saringan klaim + tautan pesanan, topik FAQ + akordeon + aksi cepat, 4 kartu cabang + tautan rute + disclosure cakupan, instalasi + panduan manual, akordeon ketentuan + tautan terkait, varian tamu (sapaan, kartu masuk, 4 menu, login → auth, FAQ publik) — tanpa page error.
- Regresi `scripts/verify-settings.mjs` tetap lulus.
- Screenshot 390 px diperiksa visual: `support-account/branches/faq/install/terms.png` di `/tmp/opencode/`.
