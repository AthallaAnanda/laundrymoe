# Cakupan prototype LaundryMoe

Tanggal: 14 Oktober 2026. Artefak ini adalah prototype frontend, bukan bukti kelulusan acceptance criteria atau kesiapan peluncuran. Redesign internal, produksi ringkas, serah-terima dan label80mm dijelaskan di [workspace operasional](Operations_Workspace.md) dan [hasil QA](Workspace_Verification.md).

Perubahan harga/pembayaran terbaru dijelaskan di [kontrak pembayaran](api/PAYMENTS.md) dan menggantikan aturan persetujuan, pembayaran manual, serta batas 72 jam pada dokumen awal.

Acuan: `LaundryMoe_User_Story_dan_Acceptance_Criteria.md` untuk kebutuhan yang lebih baru, dibantu `LaundryMoe_PWA_Blueprint_Implementasi.md`. Perbedaan DOKU/Midtrans, OpenFreeMap/Google Maps SDK, dan kebutuhan operasional mengikuti user story. Google Maps tetap dipakai sebagai tautan navigasi kurir. Empat cabang Surabaya/sekitarnya memakai data demo berdasarkan arahan pengguna.

| Feature | Representasi pada prototype | Batas / pekerjaan berikutnya |
|---|---|---|
| F01 | Beranda, layanan, rincian, cabang, FAQ, draft ketentuan | Konten, harga, kontak, dan ketentuan resmi |
| F02 | Splash, onboarding, tamu, daftar/masuk telepon-password lokal, profil/foto, verifikasi email dan recovery simulasi, isolasi akun serta sesi per tab | Backend identitas, verifikasi nomor/SMS, pengiriman email nyata, sesi server |
| F03 | Alamat, pin OpenFreeMap, geolokasi, radius cabang, fallback | PostGIS, review cakupan oleh petugas, validasi alamat server |
| F04 | Wizard 4 langkah (alamat,layanan,penjemputan,ringkasan), multi layanan, berat opsional, kantong, foto unattended, draft per akun/tamu, slot, ringkasan, masuk sebelum konfirmasi dan validasi ulang setelah transfer draft | Reservasi atomik server, snapshot kebijakan lengkap, autentikasi produksi |
| F05 | Daftar/filter/detail, timeline, catatan, pembatalan sebelum pickup, jadwal ulang, pesan lagi | Pengendalian cutoff server, ownership dan konflik versi |
| F06 | Enam workspace, scope tampilan cabang, record staf Owner | RBAC server, undangan, MFA, pencabutan sesi; role switch demo bukan kontrol akses |
| F07 | Ringkasan tindakan, papan/daftar perjalanan pesanan, pencarian identitas label, drawer detail, kendala lintas role | Custody/transaksi terverifikasi server, SLA eskalasi |
| F08 | Slot per cabang, kapasitas titik/unit, tutup/buka, validasi cutoff lokal | Locking PostgreSQL, reservasi atomik, kalender resmi |
| F09 | Draft batch, kurir, urutan kunjungan, kapasitas kantong/paket, penguncian, keberangkatan, pembatalan sebelum berangkat dan recall paket | Perhitungan muatan per segmen, snapshot rute server; split satu order antar beberapa rute belum didukung |
| F10 | UI mobile serasi pelanggan, tugas kurir ditugaskan, alamat/kontak/instruksi, riwayat kunjungan, detail dan tautan Google Maps tujuan tunggal | Multi tujuan, fallback navigasi dan scope assignment server |
| F11 | Menuju lokasi, bukti/nama/jumlah, pickup berhasil, kendala, intake cabang | Upload privat nyata, attempt terstruktur, review alternatif dan custody atomik |
| F12 | Penerimaan fisik/count/custody, selisih ditahan sampai keputusan Admin, berat/jumlah aktual, kondisi, bukti foto lokal/referensi, label kantong | Layanan di luar katalog, evidence privat dan transaksi server |
| F13 | Harga final dan invoice langsung terbit setelah inspeksi; produksi tidak menunggu persetujuan atau pembayaran | Perhitungan dan invoice atomik server sesuai kontrak terbaru |
| F14 | Papan/daftar per layanan: Antrean,Dikerjakan,QC,Perlu diperbaiki,Dikemas; tombol langkah berikutnya/assignee | Hold mesin, ETA rinci, audit server; granular cuci/kering/setrika tidak dipilih pada tahap ini |
| F15 | QC tersimpan per percobaan, rework beralasan, keputusan Admin berulang, final packageCount/rak/identitas, readiness seluruh line | Checklist resmi, bukti server, koreksi readiness/pengemasan terkontrol |
| F16 | Tagihan, kuitansi unduhan, rincian, saldo | Ledger immutable, kredit/debit, koreksi terkontrol, partial payment |
| F17–F18 | Kontrak OpenAPI, client typed, validasi respons; simulasi checkout QRIS/VA, berhasil/gagal/kedaluwarsa, coba ulang, kuitansi dan audit lokal; fixture dan tes | Backend checkout, webhook signature/idempotency, transaksi sandbox, penerimaan dana server |
| F19 | Pembayaran outlet/manual dihapus; riwayat lama dipertahankan tanpa diklaim sebagai DOKU | Pembayaran hanya melalui DOKU berdasarkan keputusan terbaru |
| F20 | Referensi Smartlink manual, cocok/selisih, referensi ganda ditolak | Riwayat koreksi dan rekonsiliasi nyata; tanpa endpoint fiktif |
| F21 | Tampilan kesiapan DOKU/settlement | Import settlement, pencocokan, biaya dan exception finansial |
| F22 | Deadline 24 jam sejak semua layanan siap; guard jadwal, batch, keberangkatan, serah terima; koreksi webhook terlambat berdasarkan paidAt | Scheduler server, rekonsiliasi DOKU, notifikasi durable |
| F23 | Jadwal delivery oleh Admin, batch, pelepasan paket, bukti/count/penerima, failed-return acknowledgment sebelum jadwal ulang, pengambilan cabang | Custody atomik server dan penerima berwenang |
| F24 | Ajukan klaim selesai, batas demo 48 jam, eskalasi, minta informasi, investigasi | Bukti nyata, lifecycle bantuan, scope item dan audit lengkap |
| F25 | Usulan refund ke Owner, pengesahan, bukti pelaksanaan | Limit wewenang resmi, ledger, idempotency dan refund gateway |
| F26 | Inbox lokal, status terbaca dan notifikasi akibat tindakan staf | Outbox, delivery/retry, preferensi dan deep link lengkap |
| F27 | Ringkasan cabang, laporan layanan, ekspor CSV, jejak aktivitas lokal | Audit server immutable, filter periode, sanitasi/otorisasi ekspor |
| F28–F29 | Sandbox CRUD 8 kelompok record, arsip/aktif, duplikasi nama | Belum mencakup seluruh 80 user story master; konfigurasi sandbox belum mengubah aturan operasional |
| F30 | Layout responsif, manifest, service worker shell, draft, indikator offline, focus dan reduced motion | Uji pemasangan Android/iOS, update PWA, aksesibilitas dan matriks perangkat |
| F31 | Foto operasional lokal JPG/PNG/WebP maks5MB,resize768px dan batasdataURL; referensi bukti; label80mm/QR/print-request audit | Upload dan media privat R2, status pending/available, signed URL, retry, retensi |
| F32 | Guard bisnis lokal dan jejak tindakan | Policies server, CSRF, cookie aman, version conflict dan transaksi atomik |
| F33 | Panel status integrasi yang eksplisit | Metrik/alert nyata, synthetic checks, monitoring queue/vendor |
| F34 | Checklist rencana backup/restore | Backup terenkripsi dan drill restore dengan RPO/RTO terukur |
| F35 | Record insiden demo dan progres penanganan | Bukti, owner insiden, eskalasi, problem dan service request lengkap |
| F36 | Checklist rilis | Pipeline CI/CD, rollback, baseline konfigurasi dan approval rilis |
| F37 | Checklist UAT dan parameter demo | Parameter outlet resmi, rekaman bukti UAT, penerimaan dan pilot cabang |

## Keputusan prototype

- Desain merah, ilustrasi, dan pola customer mobile dipertahankan. Staf mengadaptasi workspace Gr8r dengan branding LaundryMoe; kurir memakai shell mobile serasi pelanggan. Produksi memakai status ringkas dan tombol langkah berikutnya.
- Semua peran berbagi pesanan operasional lokal. Profil, alamat, notifikasi, dan draft pelanggan terpisah per ID akun; sesi pelanggan berlaku per tab. Akun demo Rina tetap tersedia melalui tombol berlabel demo.
- Alamat pesanan disnapshot saat dibuat. Perubahan katalog sandbox tidak menulis ulang tarif pada pesanan lama.
- Promo dan preferensi jadwal berulang tersedia pada booking aktif. Pemesanan berikutnya dikonfirmasi pelanggan, bukan reservasi background otomatis.
- Inspeksi menerbitkan invoice dan antrean perawatan tanpa persetujuan harga atau menunggu pembayaran.
- Semua refund demo diteruskan kepada Owner karena batas kewenangan nominal belum ditetapkan.
- Onboarding LaundryMoe tampil pada kunjungan awal dan dapat dibuka lagi dari Akun. `Subscriptions.tsx` tetap menjadi referensi yang tidak terhubung ke navigasi aktif.
- Verifikasi email, pemulihan kata sandi, pembayaran, dan refund tetap simulasi lokal. Rincian cakupan dan hasil uji akun ada di [verifikasi alur pelanggan](Customer_Entry_Verification.md).

## Validasi

- Build TypeScript dan Vite dijalankan terhadap implementasi; hasil final dilaporkan pada penyerahan.
- Playwright/Chromium langsung memverifikasi semua role pada1440/768/390px, E2E staf, recovery antar gagal, label/QR/cetak ulang, serta smoke preview produksi. Build dan137tes lulus; [hasil QA](Workspace_Verification.md). Pemasangan perangkat dan cetak printer fisik belum diuji.
- Seluruh 967 acceptance criteria tetap memerlukan implementasi dan bukti uji produksi masing-masing. Tabel ini bukan pernyataan AC telah lulus.
