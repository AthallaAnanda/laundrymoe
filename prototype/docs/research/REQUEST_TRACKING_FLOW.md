# Help Center — entry pesanan dan tracking request

Perluasan terbaru menerima laporan operasional di seluruh tahap dan laporan tanpa pesanan. Lihat [GENERAL_SUPPORT_REPORTS.md](GENERAL_SUPPORT_REPORTS.md). Tracking menggabungkan laporan umum dan klaim/refund; balasan laporan umum tersedia selama tiket terbuka.

## Referensi

- Pengajuan: [Talabat Reporting an issue, 12 layar](https://mobbin.com/flows/4029072c-24f8-4362-a395-a0774e68b203), direkonstruksi pada implementasi pengajuan sebelumnya.
- Tracking: [Talabat Support request, 7 layar](https://mobbin.com/flows/5fe15cba-0882-41fa-8d87-69aab0f2afde). Screenshot diunduh dari image URL MCP ke `/tmp/opencode/talabat-support-request/` dan diperiksa bersama preview flow.

| Posisi | Screen | Pola yang terlihat |
| --- | --- | --- |
| 1 | [Help Center](https://mobbin.com/screens/42e9b679-84a4-40b2-8b5c-7658520cb253) | My orders dan My support requests menjadi dua entry utama. |
| 2 | [Track requests kosong](https://mobbin.com/screens/031732b8-548d-4085-8713-236e85e9f6a8) | Empty state dan tombol Back to Help Center. |
| 3 | [Daftar request](https://mobbin.com/screens/2d1ee2a9-8c70-4868-be60-f4fcc3cd6bfc) | Kartu waktu pengajuan, In Progress/Closed, judul masalah, konteks pesanan dan chevron. |
| 4 | [Missing item, closed](https://mobbin.com/screens/d112982a-89de-4cc2-9425-006d37f99a67) | Riwayat percakapan, Chat Ended dan penjelasan tempat melihat histori. |
| 5 | [Wrong item, in progress](https://mobbin.com/screens/bef4b604-faf2-4858-9256-dd07ff58ddae) | Konteks order, waktu request, panel status dan composer. |
| 6 | [Tanggapan petugas](https://mobbin.com/screens/dfd5a72c-4509-4ab2-89e6-481788e1f13e) | Pesan petugas sebagai bubble dengan uraian panjang dan input balasan. |
| 7 | [Menunggu respons pelanggan](https://mobbin.com/screens/1d4f2bf3-3ba5-4931-b384-cc41b9d23ecc) | Panel status menerangkan agen menunggu respons; composer tetap tersedia. |

## Navigasi yang diminta

Semua tombol bantuan pada tracking pesanan — ikon header, kontak kurir, aksi bantuan, dan bantuan pada pesanan dibatalkan — langsung membuka **halaman utama Bantuan & FAQ**. Sheet bantuan perantara dihapus. Halaman utama tidak otomatis membuka pesanan yang sedang dilihat.

```text
Pesanan → Bantuan → Bantuan & FAQ
  ├─ Laporkan masalah pesanan → pilih pesanan → masalah → formulir → sukses
  └─ Permintaan bantuan saya → daftar → detail request → balasan bila diminta
```

Pengajuan tetap mengikuti aturan sebelumnya: klaim setelah diserahkan, batas 48 jam atau eskalasi, validasi layanan/uraian/foto, pencegahan duplikasi, dan kewenangan keputusan refund.

## Tracking pelanggan

- List menampilkan jenis masalah, nomor pesanan, waktu pengajuan bila tercatat, dan status. Filter Semua / Dalam proses / Selesai.
- Detail terpisah menggantikan ekspansi kartu lama. Header menunjukkan jenis masalah, konteks order dapat membuka rincian pesanan.
- Panel status membedakan Diajukan, Menunggu balasanmu, Sedang ditinjau, Refund disetujui, Ditolak, dan Refund selesai.
- Riwayat berupa bubble laporan pelanggan dan tanggapan petugas, dengan penulis dan waktu yang benar-benar dicatat.
- Foto awal ditampilkan bersama laporan. Nilai refund, metode awal dan bukti pelaksanaan ditampilkan ketika tersedia.
- Composer tersedia hanya saat `need_info`, sesuai aturan bisnis pelanggan boleh melengkapi informasi yang diminta. Balasan 3–2.000 karakter membuat status kembali `reviewing`.
- `rejected` dan `refunded` menjadi selesai/read-only. `approved` tetap dalam proses karena menunggu pelaksanaan refund.
- Riwayat lama dibaca dengan teks yang tersimpan; tidak mengarang waktu pengajuan atau respons agen. Data tanpa waktu diberi keterangan.
- Riwayat tidak dihapus otomatis setelah 30 hari dan tiket tidak otomatis dibuka ulang: kebijakan seperti itu belum ada pada LaundryMoe.

## Data dan implementasi

- `src/screens/RequestTracking.tsx`: list, detail, status, thread, refund dan composer.
- `src/request-tracking.css`: kartu Talabat-style, bubble, caption waktu dan form balasan; warna memakai merah/peach LaundryMoe.
- `src/requestTracking.ts`: label status, compatibility history, pembentukan event dan validasi balasan.
- `Claim.history` menyimpan id event, timestamp opsional, penulis, sisi pelanggan/petugas, status dan teks.
- `prototype.updateOrder` mencatat history setelah guard bisnis berhasil. Pengajuan awal, permintaan info, balasan, keputusan dan refund menjadi event yang tidak hilang ketika decision terbaru berubah.
- `replyToCustomerRequest` memeriksa kepemilikan dan status terbaru, memakai mutasi existing, lalu membuat notifikasi untuk pemilik request.
- `validateClaim` menolak perubahan history langsung dari caller. Klien tidak dapat memalsukan percakapan atau mengubah nominal/keputusan refund melalui balasan.
- `Help.tsx` memakai RequestTracking pada entry requests. `Claims.tsx` lama tidak lagi menjadi tampilan tracking pelanggan.
- `OrderDetail.tsx` dan `App.tsx`: semua help entry membuka Help Center home.
- Ekstraksi statis: `docs/design-references/talabat-request-tracking-extraction.html`.

Percakapan menggunakan aktivitas yang benar-benar terjadi dalam prototype lokal, bukan balasan agen otomatis atau jaringan live chat. Penanganan staf tetap melalui workspace existing; penyimpanan/history dan pembaruan antar tab mengikuti prototype store.

## Verifikasi

- Build TypeScript/Vite/PWA lulus.
- Seluruh **101 tes otomatis lulus**. Empat tes baru memeriksa history customer/staff, fallback legacy tanpa tanggal palsu, gate balasan, integrasi mutasi/history dan penolakan histori palsu/duplikasi.
- `verify-request-tracking.mjs`: list/detail pada 320/390/768/1440 px dan landscape, permintaan info nyata dari mutasi Admin, balasan pelanggan, persistensi reload, eskalasi/keputusan/refund Owner, closed read-only, nilai/bukti refund, serta tombol Bantuan pesanan langsung ke Help Center home. Lulus tanpa page error.
- `verify-help-center.mjs`: pengajuan + upload foto + eskalasi + tracking baru + balasan + gate tamu lulus.
- Regresi `verify-support.mjs` dan `verify-help.mjs` lulus setelah selector diperbarui.
- Screenshot list/detail pada 390 px dan closed case diperiksa visual; tidak ada overflow. Artefak `/tmp/opencode/requests-*.png`.
