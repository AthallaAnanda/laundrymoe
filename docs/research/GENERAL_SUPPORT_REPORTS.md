# Laporan bantuan umum untuk seluruh tahap LaundryMoe

## Tujuan

Help Center menerima keluhan dan pertanyaan di semua tahap, tidak hanya klaim cucian selesai. Alur pelanggan:

```text
Bantuan & FAQ
  ├─ Laporkan masalah pesanan
  │   └─ pilih Aktif/Riwayat → pesanan → Laporkan masalah
  │       └─ kategori → uraian + foto opsional → Kirim laporan
  ├─ Laporkan kendala tanpa pesanan
  │   └─ kategori → uraian + foto opsional → Kirim laporan
  └─ Permintaan bantuan saya
      └─ laporan umum + klaim/refund → thread/tanggapan/status
```

Tab pemilihan pesanan dimulai dari Aktif. Klaim/refund tetap menjadi tindakan tambahan setelah serah terima, dengan guard existing 48 jam/eskalasi dan kewenangan refund.

## Cakupan kategori

1. Kurir belum datang.
2. Status diambil, tetapi cucian masih di saya.
3. Kendala alamat atau jadwal jemput.
4. Kendala komunikasi atau perilaku kurir.
5. Proses cucian terlalu lama.
6. Harga atau berat tidak sesuai.
7. Pembayaran bermasalah.
8. Kendala pengantaran.
9. Status diserahkan, tetapi cucian belum diterima.
10. Barang atau jumlah cucian tidak sesuai.
11. Status pesanan tidak sesuai.
12. Masalah akun atau aplikasi.
13. Masalah lainnya.

Pilihan sesuai tahap ditampilkan lebih dulu; kategori lainnya tetap dapat dipilih. Ini penting untuk ketidaksesuaian status: pelanggan dapat melaporkan barang masih di rumah meskipun sistem mencatat diambil, tanpa dipaksa mengikuti status yang dipersoalkan. Masalah lainnya menjaga cakupan untuk kasus yang belum mempunyai kategori khusus.

## Model data

- `State.supportRequests` menyimpan tiket umum yang independen dari `Order.claim`.
- Data: ID, pemilik, optional order/branch, snapshot tahap ketika dilaporkan, jenis masalah, uraian, foto, status, created/updated timestamps dan history.
- Satu pesanan dapat mempunyai beberapa laporan dengan topik berbeda, serta klaim/refund existing.
- Topik yang sama untuk pesanan/pelanggan yang sama tidak dapat digandakan selama tiket masih terbuka. Pelanggan dapat menambahkan perkembangan pada tiket tersebut. Setelah selesai, laporan baru dapat dibuat untuk kendala baru.
- Laporan tanpa pesanan memiliki pemilik pelanggan tetapi tidak mengarang order/cabang. Masuk ke antrean Owner.
- Format storage lama tanpa supportRequests dinormalisasi ke array kosong; reset prototype membersihkan tiket bersama data operasional lainnya.

## Alur status dan respons

`submitted → reviewing / need_info → resolved`.

- Pelanggan dapat mengirim perkembangan tambahan selama laporan umum terbuka, tanpa menunggu permintaan info petugas.
- Ketika need_info dibalas, status menjadi reviewing. Pada submitted/reviewing, balasan mempertahankan status saat ini.
- Petugas dapat menanggapi, meminta informasi, atau menandai selesai dengan catatan.
- Setelah resolved, riwayat tetap terbaca dan composer dinonaktifkan.
- Semua aktivitas mencatat penulis dan waktu sebenarnya pada prototype.
- Laporan umum dan klaim/refund tampil bersama di Permintaan bantuan saya, dengan jenis permintaan yang jelas. Status resolved masuk filter Selesai.

## Penanganan petugas

Workspace memiliki halaman **Bantuan & laporan** dan **Klaim & refund**. Pembaruan desain antrean, percakapan, bukti, dan tindakan petugas didokumentasikan di `ASANA_SUPPORT_CLAIMS_REFUNDS.md`.

- Laporan cabang mengikuti izin `support.read` dan `support.update` pada cabang laporan, menggunakan identitas staf aktif.
- Laporan umum tanpa cabang memerlukan izin global yang eksplisit; tidak dipetakan ke cabang buatan.
- Penanganan mengikuti izin efektif, termasuk role kustom; nama role bukan otorisasi tindakan.
- Panel menampilkan uraian, konteks/snapshot tahap, bukti foto, history dan form tanggapan.
- Laporan status tidak sesuai tidak otomatis mengubah custody/stage, pembayaran, invoice, slot atau batch. Petugas memeriksa dan menggunakan alur operasional yang sah untuk koreksi terpisah.
- Menandai tiket selesai bukan menandai cucian selesai, dan bukan mengeksekusi refund.

## Implementasi

- `src/supportRequests.ts`: kategori, rekomendasi dan validasi draft/balasan umum.
- `src/prototype.ts`: submit/reply/handle laporan, storage, audit dan notifikasi setelah commit berhasil.
- `src/screens/Help.tsx`: laporan tersedia di setiap pesanan dan entry tanpa pesanan; autentikasi menjaga intent general ketika guest masuk.
- `src/screens/ReportIssue.tsx`: mode support/claim; layanan terkait hanya wajib pada klaim, bukan laporan operasional.
- `src/screens/RequestTracking.tsx`: daftar gabungan dan routing reply sesuai jenis request.
- `src/workspace/SupportRequests.tsx`: antrean dan penanganan nyata melalui workspace prototype.
- `src/helpContent.ts`: jawaban FAQ untuk kurir belum datang dan status pickup tidak sesuai.
- `src/screens/Account.tsx`: status permintaan juga menghitung laporan umum dan kebutuhan responsnya.

## Verifikasi

- Build TypeScript/Vite/PWA lulus.
- `pnpm test`: 106 tes lulus. Lima tes baru mencakup tahap 0–9, pesanan dibatalkan, laporan tanpa order, ownership, beberapa topik, duplicate gate, coexistence klaim, update pelanggan, role/cabang petugas, closure, dan offline tanpa mutasi.
- `verify-general-support.mjs` lulus: kedua contoh kurir pada stage 2, form tanpa layanan wajib, perkembangan sebelum respons petugas, topik ganda, tanpa-order/catch-all, penanganan Owner dari UI, need_info/reply/resolved, tracking gabungan dan orders/payment tidak berubah. Form pada 320/390/768/1440 px serta landscape; tidak ada page error.
- Regresi `verify-help-center.mjs`, `verify-request-tracking.mjs`, `verify-help.mjs` lulus; pengajuan klaim/foto/eskalasi/refund tetap mengikuti guard lama.
- Screenshot form/tracking/resolved 390 px diperiksa visual, artefak `/tmp/opencode/general-support-*.png`.

Penyimpanan dan penanganan tetap prototype lokal, bukan backend layanan produksi. Tidak ada klaim refund atau koreksi status otomatis dari laporan umum.
