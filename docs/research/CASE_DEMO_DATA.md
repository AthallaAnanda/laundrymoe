# Data demo bantuan, laporan, klaim dan refund

## Cara memuat
1. Pilih akun **Nadia Rahma** pada pratinjau akun.
2. Pilih satu cabang, misalnya **Surabaya Pusat**.
3. Buka **Bantuan & laporan**, lalu klik **Muat data demo** di baris ringkasan antrean.
4. Buka **Klaim & refund**, lalu klik **Muat data demo** pada halaman tersebut.

Tidak perlu reset data. Loader bersifat opt-in dan menambahkan contoh khusus; seed perjalanan awal tetap sama. Data lama, laporan pengguna, akses, slot dan rute tidak ditimpa. Tombol berubah menjadi **Data demo dimuat** setelah dimuat. Pemanggilan ulang tidak menduplikasi contoh atau mengembalikan status yang sudah diuji.

Loader berlaku per cabang. Mode Semua cabang perlu diganti ke satu cabang untuk memuat contoh. Akun dengan `support.update` dapat memuat laporan cabangnya; akun dengan `claims.investigate` dapat memuat contoh klaim cabangnya. Semua akses tindakan tetap memakai permission existing.

## Bantuan & laporan
| Pesanan contoh (Surabaya Pusat) | Kondisi awal | Yang dapat dicoba |
| --- | --- | --- |
| `LM-DEMO-SBY1-L01` | Baru; status pesanan tidak sesuai; ilustrasi foto | Tanggapi, minta informasi, perbesar bukti, selesaikan |
| `LM-DEMO-SBY1-L02` | Ditinjau; proses cucian terlalu lama | Lanjutkan percakapan dan penyelesaian |
| `LM-DEMO-SBY1-L03` | Menunggu pelanggan; pembayaran bermasalah | Balas lewat sisi pelanggan Rina, kemudian tinjau kembali |
| `LM-DEMO-SBY1-L04` | Selesai; jumlah cucian tidak sesuai | Baca riwayat terminal |
| Tanpa pesanan/cabang | Baru; masalah akun atau aplikasi | Antrean umum untuk pemegang izin global eksplisit |

Empat laporan cabang dibuat dengan pesanan demo terpisah. Laporan umum kelima hanya ditambahkan oleh akun yang memiliki izin global `support.update`, seperti Nadia. Jika Dina memuat empat contoh dahulu, Nadia tetap dapat menambahkan laporan umum tanpa menduplikasi contoh cabang.

## Klaim & refund
| Pesanan contoh (Surabaya Pusat) | Kondisi awal | Yang dapat dicoba |
| --- | --- | --- |
| `LM-DEMO-SBY1-K01` | Klaim barang rusak baru | Mulai investigasi, usulan refund, permintaan informasi |
| `LM-DEMO-SBY1-K02` | Investigasi kurang bersih; usulan Rp10.000 | Lanjutkan investigasi dan eskalasi |
| `LM-DEMO-SBY1-K03` | Menunggu pelanggan; barang hilang | Balasan pelanggan melalui Permintaan bantuan |
| `LM-DEMO-SBY1-K04` | Investigasi dengan eskalasi; usulan Rp15.000 | Putuskan setuju/tolak klaim |
| `LM-DEMO-SBY1-K05` | Klaim disetujui; Rp20.000 belum disahkan | Setujui nominal refund |
| `LM-DEMO-SBY1-K06` | Klaim dan nominal Rp10.000 disetujui | Isi catatan dan bukti lalu **Catat pelaksanaan demo** |
| `LM-DEMO-SBY1-K07` | Ditolak | Tinjau keputusan pada Riwayat |
| `LM-DEMO-SBY1-K08` | Refund Rp25.000 tercatat | Tinjau persetujuan dan referensi bukti |

Kondisi awal menghasilkan 6 klaim aktif, 2 riwayat, dan 3 contoh pada tab Refund (menunggu nominal, siap dicatat, sudah tercatat). Refund dan riwayat dapat beririsan karena menampilkan aspek berbeda dari kasus yang sama.

Semua pesanan klaim memiliki invoice final Rp55.000, pembayaran prototype lunas, custody penerima dan waktu penyerahan historis. Nominal refund tidak melebihi pembayaran. Seluruh pengajuan/catatan seed diberi konteks contoh demo; ilustrasi foto dilabeli sebagai ilustrasi.

## Akun testing
- **Nadia Rahma:** seluruh tahap, termasuk keputusan klaim, persetujuan nominal, pencatatan refund dan laporan umum.
- **Dina Safitri:** penanganan laporan, investigasi/eskalasi dan usulan refund di Surabaya Pusat. Keputusan akhir/persetujuan nominal/pelaksanaan tetap mengikuti permission yang dimiliki akun.
- **Pelanggan Rina:** contoh menggunakan `demo-rina`, sehingga kasus dapat dibuka pada Permintaan bantuan untuk mencoba balasan.

## Implementasi dan verifikasi
- `src/demoCases.ts`: generator contoh terpisah dari journey seed, ID stabil per cabang, riwayat, ilustrasi dan invoice/custody yang konsisten.
- `loadCaseDemoData` di `src/prototype.ts`: validasi cabang/izin, append-only loader, collision guards, satu commit/audit dan marker `caseDemoLoads`. Tidak menerbitkan notifikasi pembayaran atau mengubah grant.
- `CaseDemoButton.tsx`: tombol pada dua halaman, dinonaktifkan setelah dimuat; marker tersimpan dengan state prototype normal.
- `scripts/demo-cases.test.mjs`: 6 test lulus untuk additive loading, progress/reload/idempotensi, izin/global scope, offline atomicity, collision preservation dan alur penanganan nyata.
- Regresi general support 5 + claim submission 4 + RBAC 26 lulus: total bersama test baru **41 test**.
- `scripts/verify-case-demo.mjs` lulus: tombol nyata memuat contoh pada state yang sudah punya laporan, semua pesanan lama dipertahankan, tanggapan laporan dan pencatatan refund berhasil, reload mempertahankan hasil. Tombol terjangkau pada 1440/768/390/1280×600 tanpa overflow atau browser errors.
- TypeScript/production build lulus. Screenshot `docs/design-references/asana-cases/demo-*.png`; hasil mentah `docs/research/case-demo-verification.json`.
