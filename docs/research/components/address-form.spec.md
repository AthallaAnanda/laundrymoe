# Polish penambahan alamat

## Referensi pengguna

Tiga screenshot menampilkan halaman yang sama: input sebagian terisi, semua field utama terisi, dan posisi scroll menuju tombol simpan. Struktur yang terlihat adalah header kembali, preview peta horizontal, kartu area, chip Apartemen/Rumah/Kantor, nama gedung, unit/lantai dua kolom, jalan, telepon, petunjuk tambahan, label alamat, dan tombol pill simpan.

Screenshot aplikasi native tidak menyediakan computed CSS. Nilai berikut merupakan token adaptasi visual untuk LaundryMoe.

## Implementasi dan desain

- `src/screens/AddressForm.tsx` menggunakan struktur yang sama untuk onboarding, Alamat tersimpan, dan booking.
- Header sticky 40px back button; preview peta sekitar rasio 3.1:1; kartu area 68px dengan ikon pin dan aksi Ubah merah.
- Chip Apartemen/Rumah/Kantor setinggi 44px; pilihan aktif gelap, ikon garis, radius pill, ketiganya tetap terlihat pada 320px.
- Field tinggi minimum 56px, radius 16px, label 11px saat focus/terisi, value 16px. Tanda centang putih dalam lingkaran gelap 18px menandai nilai valid.
- Unit/lantai dua kolom sama lebar. Alamat dan petunjuk memakai textarea auto-height agar teks panjang tetap terbaca.
- Telepon menggunakan prefix Indonesia +62 dan normalisasi nomor existing. Nama penerima tetap tersedia untuk pengiriman kepada orang lain.
- Petunjuk tambahan dan label alamat opsional; default label mengikuti jenis alamat. Nama gedung opsional.
- Tombol Simpan alamat berada setelah form seperti screenshot posisi scroll terakhir. Border, hint, error dan focus menggunakan token LaundryMoe.

## Data dan kompatibilitas

- Pertahankan kontrak `Address` existing: id, label, line, contact, note, unit, floor, lat/lng, verify.
- Tambahkan field opsional `kind`, `building`, `street`, `recipientName`, `recipientPhone`.
- `line` menyertakan gedung dan jalan agar data tetap terbaca di checkout/tracking tanpa migrasi. `street` mempertahankan nilai editable terpisah agar edit berikutnya tidak menduplikasi gedung.
- `contact` tetap menjadi nama dan nomor yang sudah dinormalisasi; kontak legacy dengan koma dipisah saat diedit. Label custom legacy tidak hilang ketika jenis alamat berubah.
- Form/peta bolak-balik mempertahankan input. Save/edit/delete memakai store atau callback booking yang sudah ada; tidak membuat record duplikat.
- Alamat tanpa pin tetap dapat disimpan untuk pemeriksaan cabang. Alamat di luar coverage tetap ditandai oleh aturan coverage existing.

## Preview peta

- Gunakan MapLibre/OpenFreeMap existing. Selector kontainer cukup spesifik agar CSS asynchronous library tidak mengubah posisi absolut/tinggi canvas.
- Tampilkan loading/fallback yang jelas dan tetap sediakan aksi memilih titik. Preview bukan screenshot peta palsu.

## QA

Periksa 320×640, 390×844, 768×1024, 1440×900 dan landscape. Verifikasi tambah/edit dengan gedung, unit/lantai, label custom, catatan kosong, validasi nomor, kembali dari picker tanpa kehilangan data, simpan/reload, delete, serta penggunaan alamat dalam booking. Ambil screenshot keadaan kosong, terisi dan posisi scroll tombol simpan.
