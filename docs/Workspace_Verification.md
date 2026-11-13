# Verifikasi workspace LaundryMoe — 14 Oktober 2026

Catatan historis untuk redesign Gr8r pertama. **Implementasi terbaru menggunakan RBAC dinamis dan Asana**; hasil build/tes/browser terkini di [Asana/RBAC QA](research/asana-rbac/QA.md). Script `verify-workspace.mjs` sekarang meneruskan QA baru.

## Hasil

- `npm run build`: lulus TypeScript dan build Vite/PWA. Peringatan ukuran chunk utama >500kB masih ada; juga muncul pada baseline.
- `npm test`: **18 suite, 137 tes, 0 gagal**.
- `node scripts/verify-workspace.mjs`: pemeriksaan browser nyata menggunakan Playwright/Chromium pada **1440,768,390px**. Semua role internal dan kurir tanpa overflow dokumen/main, tanpa pageerror.
- Smoke preview produksi juga lulus: lazy workspace/CSS, navigasi, detail scoped, logo lokal dan QR label berhasil dimuat tanpa pageerror.
- Browser MCP tidak dapat memulai Chrome yang dikonfigurasikan; Playwright langsung memakai Chromium cache yang tersedia. Tidak memerlukan instalasi browser atau perubahan izin sistem.

## Pemeriksaan browser

Script memakai konteks browser baru, bukan data pengguna yang sedang dibuka. Booking baru dan pembayaran dibuat melalui modul prototype untuk fixture; pekerjaan staf setelahnya dijalankan melalui tombol/form UI.

1. Semua menu Admin/Operator/Owner/System, akun kurir, board/list, pencarian, drawer, nested preview, Escape dialog paling atas dan pelepasan inert.
2. Jemput → bukti/nama/jumlah → penerimaan cabang → aktual inspeksi dan invoice → dua layanan diproduksi/QC → tiga paket/lokasi simpan. Produksi tetap berjalan ketika belum dibayar.
3. Pembayaran demo → jadwal cabang → rute terkunci → pelepasan jumlah paket yang tepat → driver berangkat. Jumlah salah menahan konfirmasi.
4. Antar gagal → custody tetap driver → diterima kembali cabang → jadwal ulang/rute baru → diterima pelanggan. Deadline dan readiness tetap setelah reload.
5. QR lookup pesanan dan identitas label, preview tiga paket unik/kuantitas aktual, dokumen cetak 80mm dengan margin4mm, audit cetak ulang dan cleanup iframe. Print browser diintersep untuk memeriksa request tanpa mengirim ke printer.
6. Pembatalan rute sebelum berangkat menjaga riwayat dan pesanan aktif; tidak menghasilkan riwayat kunjungan sukses palsu.
7. Tautan label yang memakai identitas asing/cabang lain ditolak.

Artifacts: `docs/design-references/workspace-qa/` termasuk screenshot, `report.json`, dan dokumen cetak terserialisasi. Script menerima `APP_URL`, `QA_OUTPUT`, `PLAYWRIGHT_MODULE`. Playwright adalah tooling eksternal, bukan dependensi aplikasi.

## Pemeriksaan domain

`scripts/operations.test.mjs` dan regresi workspace/delivery memeriksa:
- Transisi role/stage, akun aktif, assignment/slot/capacity, custody counts dan larangan generic-update bypass.
- QC per percobaan, rework beralasan, persetujuan Admin untuk perbaikan berulang, seluruh layanan packed sebelum ready.
- Jumlah penerimaan cabang menggantikan laporan pickup untuk keputusan Admin; kedua hitungan tetap tersimpan pada handoff history.
- Final packing melebihi kendaraan ditahan saat QC sehingga kemasan dapat disesuaikan, termasuk tambahan unit barang besar.
- Failed pickup retry yang dibatasi, obsolete draft cleanup, completed route history tetap.
- Recall/route cancellation, mixed routes, entitlement loss, effective branch handover.
- Identitas/reprint/stale snapshot, migration deterministic dan timestamps/deadline tidak ditulis ulang.

## Thermal terpisah

Pemeriksaan mendalam dijalankan dengan `/tmp/opencode/thermal-ticket.test.mjs` (Playwright + jsQR/pngjs tooling sementara):
- QR tiga identitas benar-benar didekode menjadi URL order/container yang tepat.
- PDF tiga halaman diperiksa dengan lebar **80mm**, isi72mm, margin4mm dan panjang dinamis.
- Escaping isi, kuantitas aktual/estimasi, biaya tidak ikut tiket, teks panjang, 390px/min44px, single-label/reprint.
- Gambar/font siap, stale cancellation/identity ditolak, image failure terlihat, afterprint/fallback cleanup.

Hasil: lulus. PDF/debug artifacts di `/tmp/opencode/thermal-ticket*`. Printer fisik dan perilaku print browser selain Chromium belum diuji.

## Visual QA

Referensi Gr8r diekstrak menjadi 11 screenshot beserta computed styles/DOM dan CSS/JS deploy di folder per-host. Implementasi mempertahankan sidebar252px, kolom284px/gap12px, warm-neutral/white surfaces, thin borders, hover ringan, serta drawer620px. Perubahan disengaja: logo/warna LaundryMoe, Inter, label Indonesia, target sentuh44px, toolbar demo, dan konten laundry. Ini adaptasi bisnis, bukan kesamaan pixel per pixel dengan produk project management.

Tidak ditemukan overflow atau error browser pada ukuran yang diuji. Bukti/upload memakai kompresi lokal; transaksi pembayaran/refund dan sinkronisasi lintas perangkat tetap membutuhkan backend sesuai scope prototype.

## Inventaris hasil redesign

- **8 area utama:** shell/dashboard internal, perjalanan pesanan, drawer detail, produksi/intake, driver, jadwal/dispatch, label thermal, daftar pesanan. Owner/system memakai foundation yang sama.
- **3 komponen UI utama baru:** OperationsBoard,OrderWorkspaceDetail,OrderTicket; shell/produksi/driver/jadwal/daftar existing direstrukturisasi.
- **7 spesifikasi baru** di `docs/research/components/`: domain,shell,production-driver,thermal-ticket,operations-board,order-workspace-detail,dispatch.
- **11 screenshot referensi** dan computed DOM/styles; **2 bundle source** reference (CSS/JS) disimpan. Tidak mengunduh gambar/video/font branding reference: logo dan Inter resmi LaundryMoe dipakai kembali; SVG reference tersimpan dalam ekstraksi untuk audit.
