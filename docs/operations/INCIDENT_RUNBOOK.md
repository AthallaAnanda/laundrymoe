# Incident Runbook — LaundryMoe Produksi (1 VPS)

Acuan: Blueprint §14.4. Jalankan seluruh perintah dari `/opt/laundrymoe` di VPS.

## 0. Pemeriksaan cepat (triage 60 detik)

```bash
docker compose -f deploy/docker-compose.yml ps
curl -fsS https://app.laundrymoe.id/healthz
curl -fsS https://app.laundrymoe.id/readyz
docker compose -f deploy/docker-compose.yml logs --tail=100 api worker caddy
```

---

## 1. Aplikasi tidak dapat diakses (`502/503` atau timeout)

1. Periksa status container `caddy`, `api`, dan `postgres`.
2. Jika `api` crash-loop, baca log terakhir (`logs --tail=200 api`) untuk mencari error migrasi/konfigurasi.
3. Jika baru selesai deploy rilis bermasalah, rollback ke image tag sebelumnya:
   ```bash
   LMOE_SERVER_IMAGE=ghcr.io/laundrymoe/server:<tag-sebelumnya> \
     docker compose -f deploy/docker-compose.yml up -d api worker
   ```
   **Jangan** jalankan `goose down` destruktif di produksi; schema mengikuti pola expand-contract.
4. Selama downtime > 15 menit, aktifkan **SOP Catatan Darurat Cabang** (§8).

## 2. Worker berhenti (deadline 24 jam / Web Push tertunda)

1. Cek `docker compose -f deploy/docker-compose.yml ps worker` dan `logs --tail=100 worker`.
2. Restart worker dengan aman: `docker compose -f deploy/docker-compose.yml restart worker`.
3. Periksa antrean notifikasi tertunda:
   ```sql
   SELECT channel, delivery_state, count(*) FROM notifications GROUP BY 1, 2;
   ```
4. Worker bersifat idempoten (`FOR UPDATE SKIP LOCKED` & unique `dedupe_key`), sehingga restart aman tanpa pesan ganda.

## 3. Disk VPS / PostgreSQL penuh

1. Periksa penggunaan disk: `df -h` dan `du -sh /var/backups/laundrymoe`.
2. Pastikan foto bukti tidak tersimpan lokal (harus di R2). Hapus dump backup lokal yang sudah terverifikasi masuk R2 (> 7 hari) dan jalankan `docker image prune -f`.
3. Jika disk tetap > 85%, resize volume VPS melalui panel provider sebelum Postgres masuk mode read-only.

## 4. Upload bukti foto R2 gagal

1. Cek status Cloudflare R2 & validitas kredensial `R2_ENDPOINT`/`R2_ACCESS_KEY_ID` di `.env.production`.
2. Periksa clock VPS (`timedatectl status`): selisih waktu > 5 menit menyebabkan SigV4 ditolak R2.
3. Kurir/operator jangan menandai serah terima selesai sebelum foto berhasil terunggah (T10); simpan foto di galeri perangkat sampai R2 pulih lalu unggah ulang.

## 5. Pengiriman OTP WhatsApp gagal

1. Cek status Meta Cloud API / kuota template `laundrymoe_otp_id`.
2. Arahkan pelanggan memakai **fallback OTP Email** di layar login (tidak perlu deploy).
3. Jika gangguan Meta berkepanjangan, ubah sementara `LMOE_OTP_PROVIDER=email` di `.env.production` dan `docker compose up -d api`.

## 6. Pembayaran DOKU tidak otomatis lunas di aplikasi

1. Cek tabel `doku_webhook_events` dan `reconciliation_cases`:
   ```sql
   SELECT id, merchant_reference, provider_status, provider_amount_idr, processing_state, quarantine_reason, received_at
   FROM doku_webhook_events ORDER BY received_at DESC LIMIT 20;
   ```
2. Jika status `quarantined` (misal nominal beda), cocokkan di dashboard DOKU Merchant; jangan pernah memaksa status `paid` tanpa verifikasi settlement DOKU.
3. Jika webhook belum tiba karena gangguan jaringan DOKU, periksa status transaksi melalui dashboard DOKU / status API; saat webhook terlambat tiba, server otomatis memakai `provider_paid_at <= delivery_payment_deadline` (T08) untuk menjaga kelayakan antar.

## 7. Kesalahan penandaan / selisih Smartlink

1. Smartlink hanya dicatat via `pos_references` dan **tidak mengubah status lunas**.
2. Koreksi kewajiban tagihan hanya melalui `invoice_adjustments` (debit/credit) atau `receipt_reversals` berizin dan diaudit; jangan pernah meng-`UPDATE` tabel `payment_receipts` (diblokir trigger append-only).

## 8. SOP Catatan Darurat saat sistem down

- Cabang mencatat order darurat di buku/formulir dengan ID sementara (`EMG-CABANG-NNN`), nama pelanggan, nomor HP, jumlah kantong, dan foto bukti lokal.
- Setelah sistem pulih, Admin Cabang memasukkan ulang transaksi dengan catatan referensi `EMG-...` pada field `note`/audit agar tidak terjadi duplikasi.

## 9. Pemulihan bencana (Backup & Restore Drill)

- Backup otomatis harian: cron VPS menjalankan `bash /opt/laundrymoe/deploy/scripts/backup.sh` ke R2.
- Uji restore wajib sebelum pilot dan minimal 1x/bulan:
  ```bash
  bash deploy/scripts/restore-drill.sh /var/backups/laundrymoe/laundrymoe-<stamp>.dump
  ```
- Target awal (Blueprint §14.4): RPO ≤ 1 jam (dengan WAL archiving ke R2), RTO ≤ 4 jam.
