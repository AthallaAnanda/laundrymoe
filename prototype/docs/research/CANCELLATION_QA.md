# Pembatalan pesanan — implementasi dan QA

## Tahap referensi → kode → adaptasi

1. Mobbin MCP menemukan flow [talabat — Canceling an order](https://mobbin.com/flows/24df01d1-a4fb-4955-8867-8f64bf1d6c69), termasuk [konfirmasi](https://mobbin.com/screens/6fecc1f9-bba1-48f2-b759-37b478f98467) dan [hasil pembatalan yang sama dengan gambar pengguna](https://mobbin.com/screens/a02eeba5-8d85-4d80-866f-0050e2fb63c3).
2. Lima gambar resolusi tinggi diunduh ke `docs/design-references/talabat-cancellation/`; citation lengkap dalam `sources.json`.
3. Rekonstruksi HTML referensi, sebelum adaptasi aplikasi: `docs/design-references/talabat-cancellation/reconstruction.html`. Copy/reference orange/pale-red, merchant crop dan hierarchy asli dipertahankan untuk studi layout. Destination buttons di studi bersifat statis; modal konfirmasi dapat dipratinjau. Screenshot: `reconstruction.png` dan `reconstruction-confirm.png`.
4. Hierarki diterapkan ke komponen LaundryMoe, dengan informasi, domain policy dan warna laundry. Spec: `docs/research/components/cancellation.spec.md`.

Native screenshots tidak menyediakan computed CSS atau timing interaksi asal. Nilai styling dan animasi memakai adaptasi web serta primitive Sheet existing.

## Aturan bisnis

Pelanggan dapat membatalkan **paling lambat dua jam sebelum awal slot jemput**. Batas tepat dua jam masih diperbolehkan. Pickup10.00–12.00 WIB → batas08.00 WIB;08.00.00.001 sudah melewati batas.

- `src/cancellationPolicy.ts`: cutoff2jam, resolusi waktu pickup dan eligibility.
- Awal pickup berasal dari slot day/start dalam+07:00, disimpan sebagai `Order.pickupAt` pada create/reschedule. Slot lama dapat dipulihkan dari label yang cocok/canonical timestamp; jadwal ambigu tidak ditebak dari caption yang tidak memiliki tahun.
- Aturan pelaksanaan existing tetap berlaku: pelanggan tidak bisa membatalkan saat kurir sudah berjalan, batch dikunci, barang sudah diambil, invoice/payment sudah diproses, atau pesanan terminal.
- `src/prototype.ts`: memeriksa record yang tersimpan dan waktu terbaru saat mutation. Cancellation payload tidak boleh sekaligus mengganti detail/jadwal/stage/tagihan. Metadata alasan, waktu, actor, awal pickup dan deadline dicatat oleh boundary mutation.
- Cancellation idempotent: retry mempertahankan alasan/timestamp, tanpa audit/notification baru. Order cancelled tidak dapat diubah/diaktifkan ulang oleh pelanggan.
- Kunjungan pending dihapus dari draft route terkait. Draft yang masih memiliki kunjungan lain dipertahankan. Kapasitas stop/load otomatis lepas melalui `slotUsage` yang mengecualikan cancelled orders.
- Satu audit dan notification pelanggan dibuat. Cancelled order tidak dapat dimasukkan kembali ke dispatch.
- FAQ dan ketentuan di `src/screens/Info.tsx` memakai cutoff yang sama.

Implementasi berada pada boundary store prototype yang digunakan aplikasi ini. Timestamp/jadwal/persistensi disimpan di state lokal aplikasi; perubahan ini tidak menambahkan server API baru.

## UI

- `src/components/CancelOrderSheet.tsx`: pilih alasan (radio), alasan Lainnya minimum5/maksimum300 karakter, konfirmasi dua tombol, deadline/jadwal, validasi error inline. Eligibility berubah saat waktu lewat atau batch dikunci; konfirmasi dinonaktifkan. Klik akhir memanggil `cancelCustomerOrder` untuk pemeriksaan terbaru.
- `src/components/CancelledOrder.tsx`: pale-red hero dan white overlapping status card, reason/time/released slot/payment summary, alamat/layanan asli dan footer detail/reorder. Tidak ada progres normal yang seolah masih berjalan.
- `src/cancellation.css`: red/pale LaundryMoe, pill actions, accessible-sized controls, responsive layout.
- `src/screens/OrderDetail.tsx`: entry pembatalan/deadline, sheet dan result baru. Edit jadwal/catatan mengikuti alur existing.

Panel refund talabat menjadi informasi pembatalan. Pembatalan pelanggan yang eligible adalah pre-pickup estimated/unpaid, sehingga copy menyebut belum ada pembayaran. Pembayaran paid/pending pada data cancellation historis tetap ditampilkan sesuai record dengan akses bantuan, tanpa menyatakan refund otomatis.

## Verifikasi

- `npm run build`: lulus TypeScript, Vite dan PWA assets.
- `npm test`: **84 tes lulus**, termasuk **10 tes cancellation** baru.
- Policy/domain tests: exact boundary/1ms late, midnight/year rollover, afternoon slot, branch isolation, missing/retired schedule, metadata, ownership, empty/oversized reason, offline, stale confirmation, altered payload, snapshot create/reschedule, capacity release, mixed draft routes, locked dispatch, retry/undo/terminal edit dan fresh runtime reload.
- `scripts/verify-cancellation.mjs`: **tujuh kelompok browser QA lulus**, termasuk polish daftar aksi. Fixed clock menggunakan Playwright, fixture dalam context terisolasi.
- 320×640,390×844,768×1024,1440×900 dan landscape844×390: sheet/result tidak overflow, footer tidak menyembunyikan konten terakhir.
- Reason/custom validation, keep order, cutoff lewat saat modal terbuka, dispatch lock race, exact08.00 success, detail/reorder dan history setelah reload lulus.
- Tidak ada phantom refund atau JavaScript page error.
- `scripts/verify-tracking.mjs`: seluruh **11 kelompok QA tracking lulus kembali**, termasuk MapLibre nyata dan semua tahap/exceptions.
- Screenshot reference/app diperiksa visual; deliberate differences adalah LaundryMoe service art, factual cancellation fields,2-hour cutoff dan details/reorder actions.

Bukti: `docs/design-references/cancellation-qa/`:
- `01-cancel-entry.png`
- `02-custom-reason.png`
- `03-confirmation.png`
- `04-cutoff-while-confirming.png`, `05-cutoff-entry-disabled.png`
- `06-cancelled-result.png`
- `07-result-320.png`, `07-result-1440.png`
- `08-reloaded-cancellation.png`
- `09-order-actions-polish.png`
- `results.json`

## Polish daftar aksi tracking

Referensi tambahan melalui Mobbin MCP memakai baris Support/Cancel Order dari [screen ringkasan talabat](https://mobbin.com/screens/76af8b32-c54d-4f7c-9512-c6214020e907). Aksi kini satu kelompok flat dengan divider dan chevron: Catatan pesanan (ketika editable), Detail pesanan, Rincian perjalanan, pembatalan/cutoff. Accordion Ubah pesanan dan tombol jadwal kedua dihapus; Ubah jadwal hanya di panel jadwal jemput. Editor catatan mengambil nilai order terbaru saat dibuka. Spec: `docs/research/components/tracking-actions.spec.md`.

QA memverifikasi satu tombol Ubah jadwal, schedule/detail/journey sheet, simpan dan buka ulang catatan, seluruh ukuran viewport dan cancellation cutoff. Build lulus; screenshot close-up tersedia di `09-order-actions-polish.png`.

## Menjalankan ulang

Dengan Vite/Playwright/Chromium tersedia:

```sh
npm test
node scripts/verify-cancellation.mjs
```

`PLAYWRIGHT_MODULE`/`CHROMIUM_PATH` dapat menunjuk instalasi di luar dependency aplikasi. `APP_URL` default`http://localhost:5173`; `QA_OUTPUT` default`/tmp/opencode/cancellation-qa`. Gambar ditulis sementara lalu disalin setelah QA selesai agar watcher tidak me-reload flow saat berjalan. Browser QA memakai Chromium lokal; Mobbin MCP dipakai untuk reference discovery/download.
