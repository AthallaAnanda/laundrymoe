# UAT, Matriks Perangkat, dan Rencana Pilot → Rollout 4 Cabang (Phase F5)

Acuan: Blueprint §15.2 & §16.1, [ARCHITECTURE.md](../ARCHITECTURE.md).

## 1. Prasyarat sebelum memulai UAT & Pilot

- [ ] Master 4 cabang (kode, alamat, pin, cakupan radius/polygon, jam buka) diverifikasi Owner via CRUD cabang.
- [ ] Tarif per cabang (`branch_rates`), biaya jemput/antar, voucher aktif, dan `policy_versions` v1 disahkan Owner.
- [ ] Akun staf dibuat dan diberi grant per cabang (tanpa berbagi akun). Owner & Pengelola Sistem sudah mengaktifkan TOTP.
- [ ] Akun DOKU Sandbox (untuk UAT) dan Merchant Produksi (untuk Go-Live) aktif; webhook `/webhooks/doku/notifications` lolos uji signature.
- [ ] Cloudflare R2 bucket privat aktif dan `deploy/scripts/restore-drill.sh` lulus pada dump terbaru (**T17**).
- [ ] Monitoring eksternal (Uptime Kuma → `/readyz`) aktif dengan alert ke tim on-call.

## 2. Skenario UAT Operasional Nyata (Blueprint §15.2)

Setiap skenario wajib dijalankan menggunakan perangkat staf & pelanggan nyata dan dicatat hasilnya:

| ID | Skenario | Yang dibuktikan | Status |
|---|---|---|---|
| U01 | Pesanan kiloan saja (estimasi kosong/terisi) | Booking estimasi → timbang cabang → invoice otomatis → lunas DOKU → selesai | [ ] |
| U02 | Pesanan satuan & campuran (kiloan + Bed Cover) | Beban unit (+1 ekstra Bed Cover) dihitung benar pada kapasitas slot & batch | [ ] |
| U03 | Pickup unattended | Wajib unggah foto lokasi kantong (R2) sebelum konfirmasi; kurir melihat foto via signed URL | [ ] |
| U04 | Selisih jumlah kantong saat jemput/intake | Discrepancy terbuka memblokir `finalize-inspection` sampai Admin menyelesaikan (`intake.resolve`) | [ ] |
| U05 | Rework QC ke-1 dan ke-2 (**T12**) | Operator bisa kirim rework #1; rework #2 ditolak 403 sampai pemegang `qc.approve_rework` menyetujui | [ ] |
| U06 | Pembayaran sebelum selesai cuci | Pelanggan bayar saat tahap `working`; begitu semua line `packed`, status langsung `ready_for_delivery` | [ ] |
| U07 | Lewat 24 jam sejak siap belum lunas (**T08**) | Cron worker menandai `self_pickup_required`; pelanggan tetap bisa bayar DOKU & ambil di cabang (tanpa memulihkan antar) | [ ] |
| U08 | Delivery gagal & pengembalian fisik (**T13**) | Kurir gagal antar → jadwal ulang ditolak 409 sampai cabang menekan `failed-return` → antar ulang berhasil | [ ] |
| U09 | Pembatalan mandiri vs pasca jemput (**T11**) | Mandiri berhasil ≥2 jam sebelum jemput & slot dilepas; pasca jemput hanya lewat staf dan masuk `return_required` | [ ] |
| U10 | Klaim & refund terpisah (**T14**) | Klaim >48 jam wajib eskalasi; approval refund terpisah dari pelaksanaan & wajib bukti transfer R2 + nominal tepat | [ ] |
| U11 | Label thermal 80mm & scan QR | Cetak label kantong (ESTIMASI) dan paket (AKTUAL) pada printer thermal cabang; scan QR membuka detail pesanan | [ ] |
| U12 | Isolasi lintas cabang & logout (**T03, T15**) | Admin Cabang A tidak bisa membaca/mengubah order Cabang B; logout membersihkan data privat & sesi | [ ] |

## 3. Matriks Perangkat Wajib Diuji

| Perangkat | Browser / Mode | Cakupan uji | Status |
|---|---|---|---|
| Android kelas menengah (360–390px) | Chrome + Install PWA (`app.` & `staff.`) | Install prompt, ikon terpisah, upload kamera ke R2, offline shell | [ ] |
| iPhone (Safari iOS 16.4+) | Safari + Add to Home Screen | Safe area, keyboard form alamat/peta MapLibre, Web Push pada PWA terpasang | [ ] |
| Tablet outlet (768–1024px) | Chrome / Safari | Workspace staf bergaya Asana: Papan Produksi/QC, Intake, Cetak 80mm | [ ] |
| Desktop admin/owner (1440px) | Chrome / Firefox | CRUD cabang + gambar polygon cakupan Terra Draw, RBAC, Keuangan, Audit | [ ] |

## 4. Uji Beban & Reliabilitas sebelum Pilot

Jalankan terhadap staging sebelum membuka pilot:
```bash
API_BASE_URL=https://app.staging.laundrymoe.id CONCURRENCY=30 node scripts/loadtest-slot-race.mjs
```
Gate lulus: `unexpected=0`, `succeeded == remainingStops` (nol oversell), `p95 < 2000ms`.

## 5. Tahapan Rollout (1 Cabang Pilot → 4 Cabang)

### Tahap A — Pilot 1 Cabang (7–14 hari)
1. Aktifkan 1 cabang percontohan (`SBY-PUSAT`); 3 cabang lain tetap berstatus `inactive` sementara.
2. Pantau setiap hari: antrean worker, `doku_webhook_events` quarantined, rekonsiliasi harian Smartlink, dan komplain kurir/operator.
3. **Gate lanjut ke 4 cabang:** nol kebocoran data/scope, nol oversell slot, staf menjalankan operasional penuh tanpa bypass manual di luar SOP, dan sign-off tertulis dari Owner + Kepala Operasional.

### Tahap B — Rollout 4 Cabang Penuh
1. Aktifkan `SBY-TIMUR`, `SBY-BARAT`, `SBY-SELATAN` (atau cabang baru hasil CRUD) beserta tarif, slot, dan grant staf per cabang.
2. Verifikasi peta tumpang tindih cakupan (`coverage/preview`) antar cabang agar prioritas & jarak sesuai pembagian armada.
3. Jalankan audit pasca-rollout hari ke-7: verifikasi laporan per cabang (`reports/summary`) dan backup restore drill bulanan pertama.
