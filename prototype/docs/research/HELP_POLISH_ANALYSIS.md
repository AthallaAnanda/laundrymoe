# Bantuan & FAQ — studi Talabat → LaundryMoe

Revisi selanjutnya menyatukan pengajuan dan pemantauan klaim/refund ke Help Center. Lihat [HELP_CENTER_UNIFIED_FLOW.md](HELP_CENTER_UNIFIED_FLOW.md) untuk flow 12 layar Talabat, perubahan navigasi dan verifikasi terbaru.

## Referensi dan pengamatan

Tiga pencarian MCP dilakukan untuk Help Center, topik bantuan dan pembayaran. Delapan preview diperiksa; dua screenshot utama diunduh dari image URL dan diperiksa dalam resolusi tinggi (`/tmp/opencode/talabat-help-center.webp`, `talabat-help-order.webp`).

| Layar | Yang terlihat | Penerapan |
| --- | --- | --- |
| [Help Center](https://mobbin.com/screens/42e9b679-84a4-40b2-8b5c-7658520cb253) | Header ringkas, judul "How can we help?", baris berikon dan chevron, separator tipis. My orders/My support requests mendahului kategori Payments, subscription, agent, rewards, cancellation. | Hierarki: akses ke transaksi dahulu, baru topik. My support requests dipetakan ke klaim LaundryMoe. |
| [Help Center versi pro](https://mobbin.com/screens/505e1c7d-59b2-4a90-ac1c-5b5ee90ffce4) | Pola sama dengan baris pro support menggantikan agent. | Topik hanya mengikuti fitur LaundryMoe; tanpa langganan premium atau reward. |
| [Where is my order?](https://mobbin.com/screens/67ac4844-08f0-4556-9e69-f59e23ae9cb6) | Konteks restoran, waktu dan status Delivered di atas issue items/rider/payments-refunds. | Jawaban masalah transaksi mengarah ke pesanan atau klaim, sehingga pelanggan dapat melanjutkan tindakan pada objek miliknya. |
| [Pro support](https://mobbin.com/screens/bc9e41ac-4a16-447d-9604-3f21982162b1) | Ilustrasi, teks pendek, CTA chat utama dan hotline sekunder. | Hirarki tindakan jelas; bantuan cabang mengarah ke direktori yang tersedia, bukan layanan chat yang belum ada. |
| [Missing item chat](https://mobbin.com/screens/d112982a-89de-4cc2-9425-006d37f99a67) | Percakapan bantuan dengan konteks pesanan, Chat Ended dan I need more help. | Konteks pesanan penting; percakapan tidak dibangun karena backend agen/chat tidak tersedia. |
| [Cancellation confirmation](https://mobbin.com/screens/6fecc1f9-bba1-48f2-b759-37b478f98467) | Konfirmasi bottom sheet, nilai refund, tombol keep/cancel. | Memastikan FAQ tidak memperlakukan pembatalan sebagai aksi langsung; pelanggan diarahkan ke guard pesanan existing. |
| [Cancelled order](https://mobbin.com/screens/a02eeba5-8d85-4d80-866f-0050e2fb63c3) | Status cancelled, nilai/status/refund destination, rincian transaksi. | FAQ refund mengikuti keputusan dan bukti pelaksanaan LaundryMoe, bukan refund instan ke saldo Talabat. |
| [Order support entries](https://mobbin.com/screens/76af8b32-c54d-4f7c-9512-c6214020e907) | Order number, support row dan Cancel Order dekat rincian pembayaran. | Tindakan bantuan terhubung ke transaksi; bukan daftar teks tanpa langkah lanjutan. |

Referensi tidak menampilkan pencarian FAQ atau akordeon jawaban seperti implementasi ini. Pencarian, akordeon dan Sheet topik adalah adaptasi fungsional LaundryMoe, memakai komponen existing. Struktur daftar Talabat direkonstruksi; source code Talabat tidak diperoleh atau disalin.

## Masalah pada halaman sebelumnya

- Ringkasan berwarna, tiga kartu aksi, chip topik, badge kategori dan delapan pertanyaan berada di satu halaman. Untuk menemukan jawaban, pelanggan perlu melewati beberapa lapisan sebelum pertanyaan.
- Pertanyaan pemulihan akun berada pertama, padahal bantuan transaksi paling umum adalah jemput, harga, bayar, klaim.
- Jawaban tidak mempunyai CTA kontekstual. Misalnya informasi refund tidak langsung mengarahkan pelanggan ke status klaim.
- Tidak ada pencarian untuk istilah pelanggan seperti batal, QRIS, refund, atau lupa kata sandi.

## Keputusan hirarki informasi

### Halaman awal

1. Judul Bantuan & FAQ dan sapaan "Ada yang bisa kami bantu?".
2. Pencarian jawaban (mencari pertanyaan, isi, kategori dan keyword lokal).
3. Dua akses cepat: Lihat pesanan dan Pantau klaim.
4. Empat topik berupa baris datar: Pesanan & jemput–antar; Harga & pembayaran; Klaim & refund; Akun & akses.
5. Bantuan dari cabang sebagai jalur lokasi/kontak yang tersedia. Kontak belum terisi di demo dinyatakan jelas.

Tidak menampilkan seluruh jawaban pada halaman awal. Tiap topik membuka Sheet berisi 2–3 pertanyaan yang dapat diperluas. Hasil pencarian menampilkan pertanyaan relevan langsung pada halaman, dengan label topik dan akordeon yang sama.

### Sepuluh jawaban dan tindakan

| Pertanyaan | Informasi penting | Tindakan |
| --- | --- | --- |
| Cara pesan jemput | Alamat, layanan, serah terima, slot, kantong tertutup | Pesan jemput |
| Alamat terjangkau | Pin alamat dan cakupan cabang | Cek jangkauan cabang |
| Ubah jadwal/batal | Sebelum dikunci; paling lambat 2 jam sebelum slot untuk pembatalan | Buka pesananmu |
| Harga final berbeda | Berat/jumlah aktual cabang dan penerbitan invoice | Lihat invoice |
| Kapan/cara bayar | Setelah invoice; selama perawatan; lunas sebelum antar | Buka tagihan |
| Siap tetapi belum lunas | 24 jam sejak semua cucian siap; lewat batas menjadi ambil di cabang | Lihat status pesanan |
| Hilang/rusak | Bantuan pesanan → klaim, 48 jam; lewat batas menjadi eskalasi | Pilih pesanan |
| Perkembangan refund | Keputusan, informasi tambahan, metode pembayaran awal dan bukti pelaksanaan | Pantau klaim |
| Masuk akun | Nomor, kode telepon atau kata sandi yang tersedia | Informasi akun (login gate bagi tamu) |
| Lupa kata sandi/verifikasi | Email terverifikasi untuk pemulihan otomatis | Kelola email & keamanan |

## Ekstraksi dan implementasi

- `docs/design-references/talabat-help-extraction.html`: studi statis header, judul dan daftar ikon/chevron Talabat; sebagian baris ditampilkan untuk isolasi pola.
- `src/screens/Help.tsx`: halaman utama, pencarian, topik Sheet, komponen jawaban bersama dan CTA.
- `src/help.css`: list datar, separator 1 px, padding halaman 16 px, judul 22 px, topik/pertanyaan 15 px; merah dan peach mengikuti token LaundryMoe.
- `src/helpContent.ts`: konten dan pencarian terpisah dari UI; kategori bertipe dan action target memakai `SupportLink`.
- `Info.tsx` meneruskan `faq` ke Help. `App.tsx` menambahkan action booking dan tetap memakai autentikasi/navigasi existing untuk profil/pesanan/klaim.

## Aturan bisnis dan batas fungsi

- Durasi pembatalan dan deadline pembayaran memakai konstanta `CANCELLATION_LEAD_HOURS` dan `DEADLINE_HOURS` existing. Ketentuan klaim 48 jam sesuai batas demo aplikasi.
- FAQ memberi arah, bukan mengganti guard pembatalan, slot, invoice, pembayaran, klaim, atau hak akses.
- Refund tidak dijanjikan otomatis/instan; keputusan dan bukti petugas tetap menentukan status.
- Tamu dapat membaca seluruh bantuan dan memulai draft booking. Pesanan, klaim dan profil memerlukan login.
- Pembayaran dan kode telepon lokal diberi penjelasan simulasi pada jawaban terkait, bukan mengisi halaman awal dengan rincian teknis.
- Tidak ada chat bot atau hotline palsu. Jalur cabang memakai halaman existing dan data kontak yang benar-benar tersedia.
- Pencarian lokal case-insensitive, mengabaikan aksen/whitespace berlebih, dan mencocokkan seluruh kata query di konten. Tidak ada permintaan jaringan atau klaim pencarian semantik AI.
- Hasil kosong memberi contoh kata dan aksi kembali ke topik. Clear mengembalikan halaman awal.
- Accordion memakai `aria-expanded`, `aria-controls`, ID React unik dan panel `hidden`. Sheet menggunakan focus trap, Escape, scroll lock, safe area dan pemulihan fokus existing.

## Verifikasi

- `pnpm build` lulus; `pnpm test` lulus seluruh 92 tes.
- Dua tes baru: pencarian istilah Indonesia/case/aksen/whitespace/multikata/hasil kosong serta guardrail informasi transaksi.
- `scripts/verify-help.mjs` lulus pada 320/390/768/1440 px dan landscape 844×390: halaman ringkas, empat topik, Sheet, jawaban 24 jam, pencarian batal, hasil kosong/clear, aksi profil/klaim/cabang, tamu membaca bantuan/memulai booking/login untuk data pribadi. Tidak ada page error.
- Regresi `scripts/verify-support.mjs` dan `scripts/verify-settings.mjs` lulus.
- Screenshot halaman utama, topik pembayaran, dan pencarian pada 390 px diperiksa visual; tidak ada overflow. Artefak `/tmp/opencode/help-*.png`.
