# Workspace operasional LaundryMoe

Keputusan: prototype end-to-end, produksi ringkas, printer thermal80mm. Driver mobile serasi pelanggan; internal tablet/laptop bergaya Asana dengan branding LaundryMoe. Nama role bukan kewenangan: semua tindakan kini mengikuti permission user/cabang. Lihat [RBAC_Workspace.md](RBAC_Workspace.md).

## Dua papan, satu sumber pesanan

- **Perjalanan pesanan**: satu kartu per order, mulai menunggu jemput hingga selesai. Admin mengoordinasikan driver/operator/payment/penyerahan; Owner memantau. Pembayaran dan posisi barang tampil terpisah dari tahap pekerjaan.
- **Papan produksi**: satu kartu per layanan, Antrean → Dikerjakan → QC → Dikemas; Perlu diperbaiki jika gagal. Multi-layanan tidak dinyatakan siap sampai seluruhnya dikemas. Tidak melacak cuci/kering/setrika secara granular.
- Tersedia Daftar, pencarian, filter perhatian dan detail. Staf memakai tombol langkah berikutnya; perpindahan tidak mengandalkan drag-and-drop.

## Serah-terima

| Perpindahan | Petugas | Pencatatan |
|---|---|---|
| Pelanggan → Kurir | Kurir | jumlah fisik, penyerah/lokasi serah-terima, bukti |
| Kurir → Cabang | Operator | jumlah tiba, catatan; selisih ditahan untuk Admin |
| Produksi → Simpan | Operator | QC per layanan, total paket akhir, lokasi rak |
| Cabang → Kurir antar | Admin/Operator | jumlah cocok, lunas/eligible, rute terkunci |
| Antar gagal → Cabang | Admin/Operator | seluruh paket diterima kembali, baru boleh jadwal ulang |
| Cabang/Kurir → Penerima | Admin/Operator/Kurir | jumlah cocok, penerima, bukti, pembayaran |

Pembatalan rute hanya sebelum berangkat. Paket yang sudah dilepas mesti ditarik secara fisik sebelum rute dibatalkan. Riwayat rute/kunjungan tidak dihapus. Batas kendaraan demo8titik/12unit dipakai pada jadwal/dispatch/finalpacking; kemasan melebihi batas antar perlu disesuaikan sebelum menyatakan siap. Split pengantaran satu order ke beberapa rute belum didukung.

## QC dan kendala

- QC lulus disimpan beserta pemeriksa/waktu. QC gagal butuh alasan; percobaan ulang menghapus hasil lulus sebelumnya.
- Rework pertama dapat dicatat Operator. Kegagalan berulang dicatat di QC lalu Admin menyetujui perbaikan lewat detail pesanan.
- Selisih diperiksa Admin sebelum finalisasi inspeksi. Jumlah keputusan mengikuti hitungan cabang terakhir, sedangkan riwayat jemput tetap tersimpan.
- Pickup gagal dapat diatur ulang pelanggan/Admin; rute lama yang selesai tetap tersimpan, draft obsolete dilepas.

## Tiket dan identitas

Kantong masuk dan paket akhir memiliki jenis/ID berbeda. Cetak berulang memakai identitas yang sama. QR berisi URL pesanan + opaque container ID; pembukaan mengecek branch/identity. Prototype role selector bukan autentikasi server.

Tiket80mm: logo monochrome, ordercode, pelanggan, cabang, urutan container, total layanan aktual/estimasi, catatan/rak, QR, timestampJakarta. Total layanan adalah seluruh order, bukan rincian isi per paket. Dokumen iframe terpisah; audit hanya membuktikan browser diminta mencetak, bukan printer berhasil. Gunakan100%,disableheadersfooters.

## Aturan invoice/payment

Invoice terbit setelah inspeksi dan produksi berjalan tanpa menunggu pembayaran. `readyAt` dan deadline24jam dicatat sekali setelah semua packed. Antar menunggu pembayaran terverifikasi dan kelayakan. Pembayaran lewat tenggat tetap diterima untuk ambil cabang tanpa memulihkan antar. Lihat `docs/api/PAYMENTS.md`.

## Persistensi

State lokal `lm-prototype-v2` dimigrasikan tanpa reset pesanan. User/role/grant disimpan dalam `access`; pencabutan tidak dipulihkan saat reload. Tab same-origin mendapat storage update. Belum ada sinkronisasi perangkat/locking/database/media privat. Foto lokal dibatasi5MB,resize768JPEG dan dataURLmaks700k. Audit lokal dipertahankan untuk riwayat/reprint; backend durable dan retensi tetap diperlukan untuk produksi.

Implementasi domain: `src/operations.ts`, `src/prototype.ts`, `src/workflow.ts`. UI: `src/workspace/`. Verifikasi: `docs/Workspace_Verification.md`; kontrak operasional berikutnya: `docs/api/OPERATIONS.md`.
