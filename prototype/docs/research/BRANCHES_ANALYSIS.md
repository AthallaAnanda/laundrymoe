# Cabang Talabat → LaundryMoe

## Referensi yang dipakai

- [Daftar toko](https://mobbin.com/screens/cf09e2e7-30a9-4515-a6cb-d7ffe52ffe77): baris berisi thumbnail + badge logo, nama tegas, baris meta `★4.6 (1k+) · 25–40 mins · Free`, dan pil penawaran hijau-limau di bawah meta. Tanpa pemisah, ritme dari ruang putih.
- [Info toko](https://mobbin.com/screens/a869b0bf-9310-46e5-9f39-ea466d129ce9): logo + nama kapital + kategori, lalu baris datar ikon–label–nilai (area, delivery time, minimum order, delivery fee, pre-order, payment options, legal name) setinggi ~64 px dengan pemisah tipis.
- Unduhan resolusi tinggi diperiksa di `docs/design-references/talabat-branches/`; ekstraksi statis di `docs/design-references/talabat-branches-extraction.html` (geometri perkiraan, tanpa chrome perangkat).

## Keputusan adaptasi

| Pola Talabat | Adopsi LaundryMoe | Alasan |
| --- | --- | --- |
| Thumbnail foto + badge logo | Ubin monogram kode cabang (SB01) di atas `brand-soft` | Tidak ada foto outlet; kode adalah identitas visual yang datanya ada |
| Baris meta rating · waktu · ongkir | Status buka/tutup · jarak ke pin alamat · (jam pindah ke detail) | **Rating bintang tidak ditiru** — tidak ada data rating; jarak dihitung nyata dari pin alamat via `distanceKm` |
| Pil penawaran limau | Pil kuning `Jemput–antar Rp5.000` | Tarif demo nyata dari `PICKUP_FEE`; warna sun LaundryMoe menggantikan limau Talabat |
| Baris info ikon–label–nilai | Area layanan, Jam operasional, Jemput–antar, Layanan tersedia, Pembayaran, Kode cabang | Seluruh nilai dari data existing; telepon dikosongkan → pernyataan jujur, bukan tombol mati |
| Tombol hati/favorit | Tidak diadopsi | Tidak ada fitur favorit cabang di LaundryMoe |
| Kategori rail + filter chips | Tidak diadopsi | Hanya 4 cabang; saringan tidak memberi nilai |

Detail baru yang jujur terhadap bisnis: jarak per cabang memakai pin alamat tersimpan ("di pin alamatmu" bila < 0,1 km, "X km dari alamatmu" dalam radius, "di luar jangkauan" bila lewat radius); tanpa pin berkoordinat tampil "Radius 5 km". Status buka/tutup mengikuti jam WIB. Rute memakai Google Maps eksternal; kontak cabang dinyatakan belum tersedia di demo.

## Verifikasi

- 4 tes `support.test.mjs` lulus (bucket/saring klaim, proximity cabang, jam WIB); total suite 89 tes lulus.
- `verify-support.mjs` lulus: 4 kartu, meta jarak, pil tarif, buka/tutup detail, tautan rute; screenshot `support-branches.png` diperiksa visual pada 390 px.
