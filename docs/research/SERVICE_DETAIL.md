# Detail layanan LaundryMoe

## Referensi Talabat

- [Detail produk dengan pilihan varian](https://mobbin.com/screens/e26a7138-c252-411a-9396-f923456ab914): gambar pada latar netral, tombol kembali di atas gambar, panel putih dengan sudut atas membulat, hierarki nama/deskripsi, dan harga + CTA dalam dock bawah. Ini menjadi referensi utama.
- [Detail produk dengan pengatur jumlah](https://mobbin.com/screens/741d2580-5a1f-4d66-9cd2-e8b7c76103a1): pengatur jumlah outline dengan tanda minus/plus berwarna brand, informasi dipisahkan separator tipis.
- [Detail menu dengan opsi](https://mobbin.com/screens/8dc6310b-3285-4a0a-9c4c-799cd51a82fa): judul kelompok opsi yang jelas dan area tindakan tetap terlihat. Pilihan kopi tidak relevan untuk layanan laundry; pola kelompok digunakan untuk berat/jumlah.

## Adaptasi

- Warna brand LaundryMoe merah `#d92d20`, teks ink `#242424`, teks sekunder `#707070`, latar putih dan netral hangat.
- Pertahankan ilustrasi layanan lokal, kategori, nama, tagline, harga per satuan, durasi, dan minimum penagihan dari data layanan.
- Berat/jumlah dapat disunting dan diteruskan ke booking. Jumlah awal kiloan 5 kg, satuan/sepatu 1; minimum input 1. Minimum penagihan kiloan tetap mengikuti data layanan, bukan membatasi perkiraan berat pelanggan.
- Tampilkan cakupan sebagai paragraf singkat "Tentang layanan", mengikuti deskripsi produk Talabat, tanpa checklist dekoratif. Teks spesifik untuk tiap layanan; Setrika Saja menjelaskan bahwa pencucian tidak termasuk.
- Rincian estimasi = jumlah tertagih × harga layanan + `PICKUP_FEE`. Informasikan penimbangan/pemeriksaan cabang, tagihan final, serta pembayaran sebelum serah kembali.
- Dock menampilkan total estimasi, Pesan jemput, dan Tidak perlu bayar sekarang. Ketentuan demo tetap tersedia dalam disclosure.

## Verifikasi

Build TypeScript/Vite berhasil. Browser QA mencakup semua enam layanan, viewport 320/390/768/1440 px, pembaruan jumlah dan harga, minimum penagihan, disclosure, serta transfer jumlah ke booking. Tidak ditemukan overflow atau page error.
