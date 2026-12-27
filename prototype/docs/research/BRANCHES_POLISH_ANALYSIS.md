# Cabang pelanggan — studi Talabat dan adaptasi LaundryMoe

## 1. Referensi yang diperiksa

Pencarian MCP Mobbin dilakukan terpisah untuk informasi toko dan daftar restoran. Enam preview diperiksa; dua screenshot utama diunduh dari `image_url` dalam resolusi tinggi ke `/tmp/opencode/talabat-branch-{list,info}.webp` dan diperiksa langsung.

| Screen | Pengamatan visual | Keputusan desain |
| --- | --- | --- |
| [All restaurants](https://mobbin.com/screens/cf09e2e7-30a9-4515-a6cb-d7ffe52ffe77) | Alamat pengiriman di header; rail kategori; chip filter; baris thumbnail di kiri, nama dan metadata singkat di kanan. Badge promo berada dekat restoran terkait. | Alamat menjadi konteks jangkauan, chip menjadi filter kota, baris lokasi tetap datar. Thumbnail diganti simbol outlet LaundryMoe. |
| [CUP N GO COFFEE — information](https://mobbin.com/screens/a869b0bf-9310-46e5-9f39-ea466d129ce9) | Logo + identitas, rating terpisah, daftar fakta berikon di kiri dan nilai rata kanan. Fakta: area, waktu antar, minimum order, biaya, preorder, pembayaran, nama legal. | Ekstrak struktur label–nilai untuk lokasi, jam layanan, dan jemput–antar; layanan tersedia menjadi satu bagian pendek. |
| [CUP N GO COFFEE — storefront](https://mobbin.com/screens/e7eeb36d-a645-4fd7-ba34-6d36514c12d4) | Identitas ringkas dengan chevron ke informasi; data layanan tepat di bawah identitas. | Daftar menjadi entry point ke detail. Detail LaundryMoe menggunakan Sheet existing. |
| [Exclusive Deals](https://mobbin.com/screens/11097d22-4cf4-4725-b504-b98daf638934) | Header kampanye, chip filter, list thumbnail dan metadata; badge diskon kuat. | Filter dan struktur list relevan, gaya kampanye tidak relevan untuk direktori cabang. |
| [Costa storefront](https://mobbin.com/screens/cfa9addc-62d4-49d8-9c50-b7af157035c0) | Hero foto, identitas toko, tab menu, promo dan katalog produk. | Lebih cocok untuk katalog layanan; hero besar tidak diperlukan untuk tugas memilih lokasi. |
| [Home campaign](https://mobbin.com/screens/8925472d-1fb8-4a57-8038-6ec792abfa27) | Alamat di header, hero ungu, kategori dan kampanye. | Konteks alamat relevan; warna kampanye tidak dipakai sebagai warna halaman cabang. |

Tidak ada rating, jumlah ulasan, foto outlet, ETA perjalanan, atau promo cabang yang ditambahkan karena data LaundryMoe belum menyediakan itu. Pencarian tidak memperlihatkan layar direktori cabang Talabat khusus; referensi adalah pola discovery dan fakta toko yang disesuaikan.

## 2. Analisis kebutuhan pelanggan

Pertanyaan utama: **cabangnya di mana, kapan buka, apakah alamat saya terjangkau, dan bagaimana menuju ke sana?**

Sebelumnya setiap cabang memuat fakta panjang: area, jam, biaya jemput, jumlah layanan, pembayaran, kode internal, aturan radius dan catatan kontak kosong. Cabang pertama terbuka otomatis sehingga halaman didominasi detail satu cabang. Jarak mengambil pin terdekat dari seluruh alamat tersimpan, membuat label "alamatmu" ambigu ketika pengguna punya Rumah dan Kantor.

### Informasi utama (list)

- Nama lokasi singkat: Surabaya Pusat/Barat/Timur dan Sidoarjo. Prefix LaundryMoe tetap ditampilkan pada detail.
- Area lokasi untuk membedakan cabang.
- Buka/tutup dan jam WIB.
- Jarak dan dalam/di luar jangkauan **hanya ketika alamat punya koordinat valid**.
- Satu badge "Melayani alamat ini" untuk hasil `coverage`, mengikuti prioritas cabang existing.

### Informasi lanjutan (detail)

- Nama cabang penuh dan status jam saat ini.
- Lokasi, jam layanan, cakupan jemput–antar.
- Layanan yang tersedia.
- Petunjuk arah Google Maps dengan koordinat cabang.
- Hubungi cabang hanya jika data telepon tersedia.

Kode internal dan informasi pembayaran tidak membantu memilih lokasi. Biaya jemput berada pada alur pesanan, sehingga tidak diulang di direktori ini. Data lokasi/jam demo tetap diberi keterangan yang terlihat.

## 3. Ekstraksi ke kode

Tahap statis: `docs/design-references/talabat-branches-extraction.html` — dua panel list dan facts dengan placeholder gambar. Ini adalah rekonstruksi struktur, bukan CSS atau source code Talabat.

Tahap aplikasi: `src/screens/Branches.tsx` dan `src/branches.css`. `Info.tsx` meneruskan halaman `branches` ke komponen khusus agar logika alamat dan detail terpisah dari FAQ/Terms/Install.

| Pola | Implementasi |
| --- | --- |
| Context address | Tombol alamat peach, label tugas "Cek layanan jemput–antar", Sheet untuk memilih alamat |
| Filter rail | Semua / Surabaya / Sidoarjo, chip existing dengan `aria-pressed` |
| Compact list | Tile 64 px, nama 16 px, metadata 13 px, separator 1 px, inset halaman 16 px |
| Store facts | `dl` dengan ikon/label kiri dan nilai kanan; 3 fakta yang relevan |
| Progressive disclosure | Ketuk cabang → Sheet informasi; daftar awal tidak membuka detail otomatis |
| Action hierarchy | Tombol pil merah Petunjuk arah di footer Sheet |
| Brand | Merah dan peach memakai token pelanggan existing; status buka hijau dan selected filter charcoal |

Tidak menyertakan peta interaktif pada direktori: lokasi ringkas dan tautan petunjuk arah memenuhi tugas pengguna tanpa memuat peta untuk setiap cabang.

## 4. Akurasi bisnis dan perilaku

- Alamat pertama menjadi konteks awal, lalu dapat diganti dalam Sheet. Saat alamat hilang dari store, fallback memakai alamat pertama yang tersedia.
- Jarak memakai Haversine (`distanceKm`) ke **satu pin terpilih**; bukan jarak rute atau ETA. Radius memakai `Branch.radiusKm`.
- Dalam jangkauan geometris tidak berarti cabang itu pasti ditugaskan. Badge penugasan hanya memakai `coverage` existing (radius → prioritas → kode). Di area tumpang tindih, bisa ada dua cabang dalam jangkauan dan hanya satu bertanda melayani.
- Pin harus berupa angka finite dan dalam batas lintang/bujur. Pin tidak valid tidak menghasilkan jarak atau badge.
- Belum punya pin: tampilkan ajakan memilih alamat. Tamu tetap dapat membaca lokasi/detail; mengelola alamat tersimpan mengikuti gate autentikasi existing.
- Alamat di luar cakupan: informasi jangkauan ditampilkan tanpa memblokir pembacaan lokasi atau petunjuk arah.
- Status jam memakai WIB dan membaca jam/menit dari string cabang, termasuk jadwal lintas tengah malam. `useNow` existing memperbarui status selama halaman aktif dan saat kembali ke app.
- Status buka adalah jam outlet, bukan janji slot kurir tersedia. Slot tetap divalidasi saat memesan.
- Sheet mempertahankan scroll lock, safe area, Escape, focus trap, dan pemulihan fokus existing. Tautan eksternal diberi label dan `rel="noreferrer"`.

## 5. Verifikasi

- `pnpm build` lulus (TypeScript/Vite/PWA).
- `pnpm test`: 90 tes lulus. Suite support mencakup saringan klaim, proximity existing, jam WIB, jam menit khusus, lintas tengah malam dan jam tidak tersedia.
- `scripts/verify-branches.mjs` lulus: list/detail pada 320/390/768/1440 dan 844×390, filter 3 cabang Surabaya/1 Sidoarjo, penggantian Rumah → Kantor, badge hasil coverage, href arah, target sentuh footer, guest tanpa jarak, gate alamat tamu, dan alamat luar cakupan. Tidak ada page error.
- `scripts/verify-support.mjs` dan `scripts/verify-settings.mjs` lulus setelah perubahan branch selectors.
- Screenshot list/detail/tamu 390 px diperiksa visual; metadata tidak overflow, detail terbaca dan footer arah terlihat. Screenshot QA disimpan di `/tmp/opencode/branches-*.png`.
