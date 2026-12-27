# LaundryMoe · Prototype PWA

Prototype interaktif untuk pelanggan dan user internal dengan **RBAC dinamis per cabang**. Role Admin, Operator, Kurir, Owner, dan Pengelola Sistem menjadi template awal yang dapat digunakan ulang. React, TypeScript, Vite, Tailwind CSS; seluruh cabang, tarif, kontak dan transaksi adalah **data demo**.

## Menjalankan

Node.js 22 dan pnpm direkomendasikan. Dependensi dikunci di `pnpm-lock.yaml`.

```bash
pnpm install --frozen-lockfile
pnpm dev
```

Alternatif: `npm install` lalu `npm run dev`. Jangan mencampur kedua pengelola paket pada checkout yang sama.

Build produksi:

```bash
pnpm build
pnpm preview
```

Buka URL yang dicetak Vite untuk melihat landing page, atau buka `/app/` langsung untuk mencoba prototipe. **Pratinjau akun** memilih identitas user, bukan privilege role. Menu dan tindakan mengikuti grant aktif pada cabang yang diizinkan. Tautan lama dari beranda (`/#customer`, `/#admin`, `/#operator`, `/#courier`, `/#owner`, `/#system`) tetap mengarah ke demo; nama role/hash tidak memberikan hak akses. Pilihan akun internal bertahan per tab setelah reload.

Landing page memakai struktur, gaya, aset, dan animasi Wilun (Temlis) dengan konten LaundryMoe. Font, ilustrasi, dan runtime animasi disajikan secara lokal; bundle React hanya dimuat saat membuka prototipe. Untuk skrip QA pelanggan yang menerima `APP_URL`, gunakan URL prototipe lengkap (misalnya `http://localhost:5173/app/`).

## RBAC dan workspace bergaya Asana

- Pilih **Nadia Rahma** untuk mencoba **Pengguna**, **Role & permission**, **Penugasan akses**, dan **Izin efektif**.
- Buat role kosong/dari template, pilih permission berkelompok dengan prasyarat baca yang terlihat. Katalog: **31 modul, 99 permission, 7 kelompok, 9 domain arsitektur**.
- Berikan beberapa role ke satu user dengan cabang yang berbeda. Pasangan role–cabang tidak dicampur. Grantor hanya dapat memberikan kemampuan dan cakupan yang dimiliki.
- Staf dapat mengerjakan sekaligus QC jika punya izin. QC-only dan packing-only juga dapat dipisahkan. Driver tetap membutuhkan assignment rute.
- Filter cepat/lanjutan, chip aktif, hitungan hasil, papan/daftar dan drawer membantu pekerjaan. Nominal keuangan, status transaksi, audit dan tindakan dibatasi permission.
- Akses dicabut/nonaktif segera memengaruhi menu/command lintas tab same-origin. Penugasan pekerjaan, custody dan riwayat tetap tersimpan untuk dialihkan.

Panduan: [RBAC_Workspace.md](docs/RBAC_Workspace.md), [katalog implementasi](docs/research/asana-rbac/MODULE_CATALOG.md), [kontrak backend](docs/api/RBAC.md), [mapping layar Mobbin](docs/research/asana-rbac/SCREEN_MAPPING.md).

## Mencoba perjalanan pesanan

1. **Pelanggan:** buat Pesan Jemput dengan alamat, layanan, instruksi, dan jadwal. Saat booking total masih estimasi.
2. **User berizin dispatch:** buka **Rute & pengantaran**, buat rute sesuai slot, lalu **Kunci & tugaskan**. **Driver yang ditugaskan:** buka **Tugas lapangan**, mulai perjalanan dan penjemputan, catat jumlah kantong, penyerah, serta bukti.
3. **Operator:** konfirmasi jumlah fisik di **Penerimaan kantong**, lalu timbang/periksa di **Inspeksi & harga** dan tekan **Simpan & terbitkan invoice**. Invoice terbit dan pekerjaan masuk antrean tanpa persetujuan pelanggan. Selisih kantong ditinjau Admin sebelum inspeksi diterbitkan.
4. **Pelanggan:** tekan **Bayar tagihan** untuk melihat rincian kuantitas, tarif, biaya jemput/antar, diskon, dan total. Saat API belum terhubung, **Bayar melalui DOKU** membuka checkout prototype dengan QRIS, VA BCA, dan VA Mandiri. Tekan **Lanjutkan pembayaran**, lalu **Simulasikan pembayaran berhasil** untuk melunasi tagihan demo. Menu **Skenario pengujian lainnya** menyediakan hasil gagal dan kedaluwarsa, yang dapat dicoba ulang. Pembayaran berjalan paralel dengan pencucian.
5. **User berizin produksi/QC/pengemasan:** buka **Produksi & QC**, gunakan Papan atau Daftar: Antrean → Dikerjakan → QC → Dikemas, dengan antrean **Perlu diperbaiki** jika gagal. Tombol mengikuti permission langkah berikutnya. Saat layanan terakhir dikemas, catat jumlah paket akhir/lokasi simpan. Waktu siap ditetapkan sekali; pelanggan memiliki 24 jam sejak siap untuk melunasi agar tetap mendapat layanan antar.
6. **Admin Cabang:** jadwalkan antar untuk pesanan siap/lunas. Setelah batas 24 jam tanpa pembayaran berhasil, pelanggan tetap bisa melunasi dan mengambil di cabang. Pembayaran terlambat tidak memulihkan layanan antar.
7. **Admin/Operator:** setelah rute antar dikunci, buka pesanan dan **Serahkan paket ke kurir** dengan jumlah yang sesuai. **Kurir:** mulai perjalanan/pengantaran, konfirmasi paket diterima dengan nama penerima dan bukti. Jika antar gagal, paket tetap pada kurir sampai cabang menekan **Terima kembali di cabang**; pengantaran ulang baru bisa dijadwalkan sesudahnya. Rute yang belum berangkat dapat dibatalkan dengan alasan; paket yang sudah dilepas harus diterima kembali dahulu.
8. **Admin:** panel keuangan menampilkan invoice dan status pembayaran; tab Smartlink hanya mencocokkan referensi/nominal dan tidak mengubah status lunas.
9. **Pelanggan:** setelah serah terima, ajukan klaim. **User berizin klaim/refund:** investigasi/escalasi/keputusan; persetujuan nominal dan pelaksanaan refund terpisah. Pelaksanaan perlu nominal yang sudah disetujui.

### Label kantong/paket thermal 80mm

Admin/Operator dapat membuka **Pratinjau & cetak label** dari detail pesanan, penerimaan, atau hasil produksi. Pilih kantong masuk/paket keluar dan semua/satu label. Setiap label memiliki identitas tetap dan QR menuju detail pesanan cabang. Paket keluar tersedia setelah seluruh layanan dikemas. Kuantitas sebelum inspeksi diberi tanda **ESTIMASI**; sesudah inspeksi memakai **AKTUAL**.

Pilih kertas printer **80mm**, skala **100%**, matikan header/footer browser. Dokumen cetak terpisah dari tampilan aplikasi. Cetak ulang mempertahankan identitas; audit mencatat permintaan cetak browser, bukan konfirmasi hasil fisik. Tiket menampilkan total layanan per pesanan, bukan inventaris isi masing-masing paket.

Data awal menyediakan contoh invoice selama perawatan, cucian dengan layanan antar gugur, riwayat pembayaran lama yang sudah lunas, dan klaim. Simulasi DOKU menyimpan sesi, kuitansi, notifikasi, dan audit di browser dengan sumber `demo`; tidak ada transaksi nyata. Sesi berlangsung 15 menit dan bisa dilanjutkan setelah sheet ditutup. Hasil terlihat di halaman pesanan serta panel keuangan. **Reset demo** mengembalikan data lokal tanpa menghubungi layanan eksternal.

## Kontrak pembayaran

[Kontrak OpenAPI](docs/api/payments.openapi.json), [panduan integrasi](docs/api/PAYMENTS.md), dan fixture pengujian sudah tersedia. Client TypeScript mendukung pembacaan invoice/status, checkout idempotent, finalisasi inspeksi, serta pencatatan kesiapan. Backend dan sandbox DOKU belum dihubungkan. `.env.example` menyiapkan base API kosong; jangan isi sebelum backend, autentikasi, dan hidrasi pesanan server tersedia. Merchant secret tidak boleh masuk bundle frontend.

## Batas prototype

- Pratinjau identitas dan cabang adalah alat demonstrasi. RBAC frontend memvalidasi kebijakan, tetapi bukan sesi/autentikasi/otorisasi server. Backend harus menerapkan kontrak yang sama.
- State pesanan, aktivitas, alamat, dan draft disimpan di browser yang sama. Belum ada sinkronisasi perangkat, transaksi database, locking, idempotency server, maupun konflik versi.
- Bukti operasional dapat memakai referensi atau foto JPG/PNG/WebP sampai 5MB yang diperkecil maksimal 768px dan disimpan lokal; belum diunggah ke penyimpanan media server. Riwayat custody, QC, kantong/paket dan cetak juga tersimpan di browser.
- DOKU, webhook, settlement, email autentikasi, MFA, queue, scheduler, R2, dan monitoring infrastruktur belum terhubung. Smartlink menggunakan rekonsiliasi manual.
- Peta OpenFreeMap memakai MapLibre yang dimuat saat editor alamat dibuka, membutuhkan internet. Jika gagal, alamat dapat disimpan untuk pemeriksaan; alamat tanpa pin belum dapat dipesan.
- Editor Data Induk adalah sandbox CRUD. Perubahan record di sana belum mengubah katalog booking, cakupan cabang, maupun kebijakan aktif.
- Manifest dan service worker tersedia pada build produksi. Aset shell dicache untuk offline; konfirmasi perubahan bisnis memerlukan koneksi. Evaluasi kelayakan antar 24 jam dan notifikasi otomatis belum dijalankan oleh scheduler server. Waktu kesiapan/deadline demo disimpan lokal dan tampilan tracking diperbarui saat aplikasi terbuka.
- Batas klaim 48 jam, cutoff 90 menit, dan kapasitas adalah baseline demo. Kebijakan final, tarif, dan data empat outlet harus disahkan sebelum pilot.
- Stack backend yang direkomendasikan dokumen adalah Laravel/PostgreSQL. Prototype React ini menjadi referensi interaksi untuk implementasi berikutnya.

Lihat [cakupan implementasi](docs/Prototype_Coverage.md) untuk pemetaan requirement dan fungsi yang masih perlu backend.

## Redesign antarmuka

Pelanggan dan driver memakai gaya mobile maksimal520px. Workspace tablet/laptop kini **bergaya Asana**, mempertahankan logo/merah LaundryMoe dan Inter lokal: sidebar charcoal, halaman putih, underlined view tabs, kartu ringkas, filter dan drawer detail. Gr8r tetap menjadi referensi historis. Sepuluh screenshot Mobbin full-resolution diunduh untuk mapping Asana/RBAC. Kode React direkonstruksi dari screenshot; viewer Mobbin tidak menyediakan source aplikasi Asana.

Revisi fidelity terbaru memakai dark global chrome/search, sidebar232px dengan grup ringkas, header/toolbar lebih padat, kartu dengan tag/avatar/footer, beranda panel tugas–modul, serta detail desktop nonmodal. Referensi dan hasil perbandingan: [Asana fidelity QA](docs/research/asana-fidelity/QA.md). Screenshot serta DOM/CSS lokal tersimpan di `docs/design-references/asana-fidelity-qa/`.

Halaman **Cabang & cakupan**, **Data induk**, dan **Kebijakan** memakai direktori bertabel, kategori konfigurasi, serta penjelasan kebijakan per bagian yang direkonstruksi dari referensi Asana melalui Mobbin MCP. Referensi, ekstraksi struktur komponen, pemetaan bisnis, dan hasil pemeriksaan responsif: [Settings workspace extraction & QA](docs/design-references/asana-settings/EXTRACTION.md).

Penyempurnaan keterbacaan internal memakai tema semantik bersama: Inter lokal, isi 14–15px, metadata 12–13px, judul lebih tegas, nominal charcoal, badge kontras, dan aksi utama merah LaundryMoe. Tema mencakup tabel, papan, pengaturan, dialog, pencarian, serta tooltip. Analisis MCP Mobbin terbaru, screenshot sebelum/sesudah, ekstraksi markup lokal, dan 101 capture QA tersedia di [Internal readability extraction & QA](docs/design-references/asana-readability/README.md). Implementasi visual terpusat di `src/workspace/internal-theme.css`.

16 ilustrasi transparan digenerasi dengan imagegen dan disimpan sebagai WebP di `src/assets/art/` (sekitar 0,5 MB total). Lihat [preview ikon](docs/design-references/icon-set-preview.jpg), [spesifikasi visual](docs/research/DESIGN_SYSTEM.md), dan [prompt aset](docs/research/ASSET_PROMPTS.md). Original PNG tersedia di `docs/design-references/generated-icons/`.

Dokumentasi desain lama menyimpan referensi historis. Spesifikasi operasional terbaru tersedia di [topologi](docs/research/PAGE_TOPOLOGY.md), [komponen](docs/research/components/), dan [panduan operasional](docs/Operations_Workspace.md).

Verifikasi produksi dan perilaku service worker:

```bash
npm run build
npm test
```

Tes service worker memakai simulasi browser API dengan Node. QA workspace menggunakan `scripts/verify-asana-rbac.mjs` (entry lama `verify-workspace.mjs` meneruskannya). Jalankan dengan server dev aktif dan Playwright tersedia; override `PLAYWRIGHT_MODULE`, `APP_URL`, `QA_OUTPUT` bila perlu. Hasil [Asana/RBAC QA](docs/research/asana-rbac/QA.md). Cetak fisik masih perlu dicoba pada printer thermal cabang.
