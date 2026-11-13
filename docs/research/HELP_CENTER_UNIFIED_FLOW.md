# Help Center terpadu — pengajuan klaim/refund LaundryMoe

Revisi terbaru: tombol bantuan pesanan langsung ke halaman utama Bantuan & FAQ; tracking kini mempunyai list dan detail percakapan tersendiri. Lihat [REQUEST_TRACKING_FLOW.md](REQUEST_TRACKING_FLOW.md) untuk flow Talabat Support request dan verifikasi terbaru.

## Referensi utama

[Talabat: Reporting an issue — 12 layar](https://mobbin.com/flows/4029072c-24f8-4362-a395-a0774e68b203).

Seluruh screenshot diunduh dari image URL MCP ke `/tmp/opencode/talabat-reporting-issue/01.webp`–`12.webp` dan diperiksa langsung. Observasi tidak hanya berdasarkan nama flow.

| Posisi | Screen | Observasi dan ekstraksi |
| --- | --- | --- |
| 1 | [Help Center](https://mobbin.com/screens/42e9b679-84a4-40b2-8b5c-7658520cb253) | My orders dan My support requests berada sebelum kategori informasi. Satu pintu masuk untuk bantuan transaksi dan permintaan yang sudah ada. |
| 2 | [My orders — upcoming empty](https://mobbin.com/screens/54d04f44-5719-4e56-a293-212e4b43fc90) | Dua tab Upcoming/Past, indikator garis, empty state bila tidak ada pesanan aktif. |
| 3 | [My orders — past](https://mobbin.com/screens/6e603b20-b68a-4906-8bbe-715b7adfaf87) | Kartu pesanan berbingkai, identitas, waktu, status, jenis pesanan dan jumlah item. |
| 4 | [Where is my order?](https://mobbin.com/screens/67ac4844-08f0-4556-9e69-f59e23ae9cb6) | Konteks pesanan/status tetap di atas. Baris masalah mengarahkan ke alur yang sesuai, termasuk payments/refunds. |
| 5 | [Refund issue reasons](https://mobbin.com/screens/a6eb3558-9bfc-4dbc-81cf-0dfcdfae1b5b) | Daftar alasan datar dengan chevron: missing, incorrect, spilled, quality, instructions dan lain-lain. |
| 6 | [Select affected items — zero](https://mobbin.com/screens/117b73f4-e5e1-421d-96ec-933ccd5f220d) | Penjelasan pengembalian, pilihan item dengan stepper, kartu unggah foto. |
| 7 | [Select affected items — one](https://mobbin.com/screens/cbe79969-0993-42f1-afbd-c57752ec1cae) | Stepper menunjukkan item yang dipilih dan batas jumlah. |
| 8 | [Report form — empty](https://mobbin.com/screens/7662977d-7db4-4b82-a5b9-d9949d727b69) | Kartu unggah foto, info foto, textarea dan Submit nonaktif. |
| 9 | [Selected image](https://mobbin.com/screens/86031875-1faf-47e1-a0f1-5344333a6eb7) | Pratinjau gambar sebelum diterapkan, pilihan Send/Cancel. |
| 10 | [Image attached](https://mobbin.com/screens/839139c6-4f67-4a17-b097-0df7f8a09316) | Thumbnail foto, status terlampir dan hapus. Submit masih nonaktif ketika uraian kosong. |
| 11 | [Report form — ready](https://mobbin.com/screens/07d306b6-0697-4625-b0f0-29b2f8d781d4) | Foto dan uraian terisi, CTA Submit menjadi aktif. |
| 12 | [Report completion](https://mobbin.com/screens/5014e0db-c2c9-4779-8a28-60cb3cf7a5cb) | Ilustrasi cek, Thank You, penjelasan berikutnya dan Back to Help Center. |

## Konsep navigasi baru

Tab Akun mempunyai satu entry **Bantuan & FAQ**. Menu Klaim & refund yang terpisah digabung ke Help Center; jumlah permintaan atau kebutuhan informasi tampil sebagai status entry bantuan.

```text
Akun → Bantuan & FAQ (Help Center)
  ├─ Laporkan masalah pesanan
  │   └─ Pilih pesanan: Aktif / Riwayat
  │       └─ Bantuan pesanan + konteks transaksi
  │           ├─ Permintaan sudah ada → Permintaan bantuan saya
  │           ├─ Belum diserahkan → Rincian pesanan (status/jadwal/tagihan)
  │           └─ Sudah diserahkan → Klaim atau eskalasi
  │               └─ Pilih masalah
  │                   └─ Layanan terkait + foto opsional + uraian
  │                       └─ Permintaan terkirim
  │                           ├─ Kembali ke Help Center
  │                           └─ Lihat permintaan bantuan
  ├─ Permintaan bantuan saya
  │   └─ Status, bukti awal, keputusan/refund, informasi tambahan
  ├─ Pencarian dan empat topik FAQ
  └─ Bantuan dari cabang
```

Pengajuan lama di Sheet detail pesanan dihapus. Detail pesanan tetap memiliki Bantuan pesanan, dengan tombol **Buka Help Center** yang membawa ID pesanan tersebut. Help Center → rincian pesanan → kembali mempertahankan konteks bantuan.

Route internal `claims` tetap dapat membuka permintaan, tetapi merender komponen Help Center yang sama pada entry requests. FAQ yang mengarah ke orders/claims ditangani secara internal agar pengguna tidak dipindahkan ke halaman pengajuan terpisah.

## Adaptasi bisnis LaundryMoe

| Talabat | LaundryMoe |
| --- | --- |
| Restaurant/shop dan jenis produk | Nomor pesanan, layanan laundry, waktu dan status |
| Upcoming/Past Orders | Aktif/Riwayat; daftar hanya pesanan pelanggan aktif |
| Food/report incorrect items | Barang hilang, Barang rusak, Kurang bersih, Terlambat, Salah harga — kategori aplikasi existing |
| Affected product quantity stepper | Checkbox layanan yang ada pada pesanan; tidak mengarang jumlah barang dari berat kiloan |
| Return/perishable storage instructions | Ketentuan 48 jam dan investigasi; tidak menetapkan kewajiban retur baru |
| Refund request | Klaim atau eskalasi submitted; keputusan/refund ditetapkan petugas berwenang |
| Image upload and preview | JPG/PNG/WebP maks. 5 MB, decode dan kompresi JPEG maksimal dimensi 768 px, preview, gunakan/batal/hapus |
| Submit enabled after detail | Pilihan layanan dan uraian 5–2.000 karakter; foto opsional karena kehilangan barang mungkin tidak punya foto |
| Thank You and Back to Help Center | Konfirmasi permintaan tercatat, kembali atau lihat permintaan |

Warna memakai token merah dan peach LaundryMoe. List alasan, kartu konteks dan formulir mengikuti struktur netral Talabat; tombol utama berbentuk pil. Tidak ada janji SLA, dana langsung dikembalikan, agen chat, atau retur otomatis yang belum didukung aturan bisnis.

## Ekstraksi kode dan implementasi

- `docs/design-references/talabat-reporting-extraction.html`: studi statis Help Center, alasan laporan, formulir dan completion. Ini rekonstruksi struktur visual, bukan source code Talabat.
- `src/screens/Help.tsx`: state navigasi pusat (home/orders/order/report/requests), FAQ dan pencarian tetap tersedia.
- `src/screens/ReportIssue.tsx`: alasan → formulir → sukses, konteks pesanan dan aksi kembali.
- `src/components/ClaimPhoto.tsx`: decode, kompresi, pratinjau dan penghapusan gambar.
- `src/claimSubmission.ts`: validasi payload dan pembentukan Claim submitted/escalation.
- `src/prototype.ts`: `submitCustomerClaim` memakai jalur mutasi existing, audit dan notifikasi setelah mutasi berhasil.
- `src/screens/Claims.tsx`: digunakan sebagai Permintaan bantuan saya di dalam Help Center, termasuk foto bukti pengajuan, status/refund dan pengisian keterangan tambahan.
- `src/report.css`: tab, list pesanan/alasan, kartu konteks, upload, form dan completion.
- `App.tsx`, `Account.tsx`, `OrderDetail.tsx`: penggabungan entry, autentikasi dan konteks navigasi.

## Data, hak akses dan validasi

- Pelanggan hanya dapat memilih pesanan miliknya. Tamu tetap membaca FAQ, tetapi login diperlukan untuk pengajuan dan riwayat permintaan.
- Klaim baru hanya pada stage 9, bukan pesanan dibatalkan/dikembalikan, dan belum memiliki klaim. Pengajuan ulang tidak membuat tiket atau notifikasi kedua.
- Batas 48 jam diperiksa kembali pada submit; pengajuan lewat batas otomatis diberi escalation. Form tidak menentukan nilai refund atau keputusan.
- `affectedServices` hanya boleh berisi layanan yang ada di pesanan, minimal satu, deduplikasi saat submit.
- Foto awal disimpan sebagai evidence data URL JPEG pada record klaim lokal, bukan hanya nama file. Metadata nama juga masuk extra untuk kompatibilitas histori demo.
- Gambar upload maksimal 5 MB; hasil kompresi dibatasi 700.000 karakter data URL. Payload menolak URL eksternal atau MIME di luar JPEG/PNG/WebP.
- Jalur mutasi existing menolak konfirmasi offline, memeriksa ownership, transisi klaim, invoice dan status pembayaran. Pengajuan tidak mengubah status pembayaran.
- Pelanggan dapat mengisi informasi tambahan ketika need_info, lalu menjadi reviewing; tidak boleh mengganti kategori/uraian awal, layanan terdampak, foto awal, keputusan atau nominal refund melalui respons.
- Riwayat klaim lama tetap dibaca meski tidak memiliki field evidence/affectedServices.
- Foto dan laporan berada pada penyimpanan prototype browser. Belum ada pengiriman ke server atau cloud storage. Pengisian foto tambahan pada respons need_info mempertahankan perilaku demo existing (nama file); foto aktual baru diterapkan pada pengajuan awal.

## Verifikasi

- `pnpm build` lulus (TypeScript, Vite, PWA).
- `pnpm test`: **97 tes lulus**. Lima tes baru mencakup ownership/lifecycle, eskalasi, validasi layanan/alasan/uraian/foto, persistensi, audit/notifikasi sekali, duplicate prevention dan penolakan offline.
- `scripts/verify-help-center.mjs` lulus setelah perubahan akhir: alur lengkap, layanan wajib, file tidak valid, upload foto nyata dan preview, submit, sukses, evidence terbaca pada permintaan, persistensi reload, duplicate gate, late escalation, respons need_info, pesanan aktif, entry kontekstual dari tracking dan gate tamu. Form diperiksa pada 320/390/768/1440 px serta landscape 844×390. Tidak ada page error.
- Regresi `verify-support.mjs`, `verify-help.mjs`, `verify-settings.mjs` lulus dengan topology baru.
- Screenshot halaman pusat, daftar pesanan, formulir siap, preview, completion dan requests diperiksa; artefak `/tmp/opencode/help-center-*.png`.
