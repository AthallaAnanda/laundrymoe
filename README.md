# LaundryMoe · Monorepo Produksi & PWA

Monorepo LaundryMoe mengikuti [ARCHITECTURE.md](docs/ARCHITECTURE.md): landing statis (`laundrymoe.id`), PWA pelanggan (`app.laundrymoe.id`), PWA staf + kurir (`staff.laundrymoe.id`), dan backend modular monolith Go + PostgreSQL/PostGIS (`apps/server`).

## Struktur repository

```
.
├─ api/                    # Kontrak tunggal OpenAPI 3.1 (modular via $ref)
├─ apps/
│  ├─ landing/             # Landing statis (laundrymoe.id) → dist/landing
│  ├─ customer/            # PWA pelanggan (app.laundrymoe.id) → dist/customer
│  ├─ staff/               # PWA staf + kurir (staff.laundrymoe.id) → dist/staff
│  └─ server/              # Go 1.23 modular monolith (serve, worker, migrate, seed)
├─ packages/
│  ├─ ui/                  # Komponen UI bersama, kit workspace, token CSS, aset brand/art
│  ├─ api-client/          # Typed client OpenAPI + mock transport + contract tests
│  ├─ domain/              # Model domain, RBAC catalog, workflow, billing, policy helpers
│  └─ fixtures/            # Fixture JSON & runtime bersama (payment-fixtures.json)
├─ deploy/                 # docker-compose.yml, Caddyfile, skrip backup & restore drill
├─ docs/                   # Arsitektur, blueprint, user story, ADR, runbook operasional
├─ scripts/                # Build, validasi kontrak/migrasi, load test & unit test
└─ .github/workflows/      # CI/CD
```

## Menjalankan

Node.js 22 dan pnpm direkomendasikan. Dependensi dikunci di `pnpm-lock.yaml`.

```bash
pnpm install --frozen-lockfile
pnpm dev:landing    # http://localhost:5173 (laundrymoe.id)
pnpm dev:customer   # http://localhost:5174 (app.laundrymoe.id -> proxy /api ke :8080)
pnpm dev:staff      # http://localhost:5175 (staff.laundrymoe.id -> proxy /api ke :8080)
```

Mode koneksi API frontend:
- **Mode Live API (produksi / staging / dev full-stack):** set `VITE_API_MODE=live` dan `VITE_DEMO=0` (lihat `.env.example`), atau klik tombol **Sambungkan Live API** pada toolbar dev (atau buka `?mode=live`). Vite dev server otomatis mem-proxy `/api` dan `/dev-r2` ke `http://127.0.0.1:8080` dengan header `Host` yang sesuai (`app.localhost` / `staff.localhost`).
- **Mode Demo lokal:** tetap tersedia untuk demo/presentasi saat `VITE_DEMO` tidak diset `0`.

Build produksi (menghasilkan `dist/landing`, `dist/customer`, `dist/staff`):

```bash
pnpm build
pnpm test
pnpm validate:contracts
```

## RBAC dan workspace bergaya Asana

- Pilih **Nadia Rahma** untuk mencoba **Pengguna**, **Role & permission**, **Penugasan akses**, dan **Izin efektif**.
- Buat role kosong/dari template, pilih permission berkelompok dengan prasyarat baca yang terlihat. Katalog: **31 modul, 99 permission, 7 kelompok, 9 domain arsitektur**.
- Berikan beberapa role ke satu user dengan cabang yang berbeda. Pasangan role–cabang tidak dicampur. Grantor hanya dapat memberikan kemampuan dan cakupan yang dimiliki.
- Staf dapat mengerjakan sekaligus QC jika punya izin. QC-only dan packing-only juga dapat dipisahkan. Driver tetap membutuhkan assignment rute.
- Filter cepat/lanjutan, chip aktif, hitungan hasil, papan/daftar dan drawer membantu pekerjaan. Nominal keuangan, status transaksi, audit dan tindakan dibatasi permission.
- Akses dicabut/nonaktif segera memengaruhi menu/command lintas tab same-origin. Penugasan pekerjaan, custody dan riwayat tetap tersimpan untuk dialihkan.

Panduan: [RBAC_Workspace.md](docs/RBAC_Workspace.md), [kontrak backend](docs/api/RBAC.md), dan [Operations_Workspace.md](docs/Operations_Workspace.md).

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
- Arsitektur produksi: React PWA (lanjutan prototype ini) + backend Go + PostgreSQL. Lihat [ARCHITECTURE.md](docs/ARCHITECTURE.md), yang menggantikan rekomendasi Laravel/Livewire di blueprint §8–9.

Lihat [cakupan implementasi](docs/Prototype_Coverage.md) untuk pemetaan requirement dan fungsi yang masih perlu backend.

## Verifikasi & pengujian

```bash
pnpm build
pnpm test
pnpm validate:contracts
```

Tes service worker (`scripts/pwa.test.mjs`), landing (`scripts/landing.test.mjs`), contract client (`packages/api-client/src/client.test.mjs`), dan load test race slot (`scripts/loadtest-slot-race.mjs`) berjalan dengan Node. Cetak label thermal 80mm perlu dicoba langsung pada printer cabang.
