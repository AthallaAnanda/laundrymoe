# LaundryMoe — Design System

Versi 2.0 · Oktober 2026 · React 18 · TypeScript · Tailwind CSS 4 · Vite

Sistem desain ini mendokumentasikan implementasi customer LaundryMoe. Sumber utama adalah `src/index.css`, `src/customer.css`, `src/home.css`, `src/ui.tsx`, dan komponen React aplikasi. Nilai bertanda rekomendasi merupakan arahan penggunaan, bukan perubahan otomatis pada aplikasi.

## Overview

LaundryMoe membantu pelanggan memilih layanan, memesan jemput, mengikuti perkembangan cucian, dan menyelesaikan pembayaran. Antarmuka mengutamakan langkah berikutnya yang jelas, teks yang mudah dibaca, dan kontrol yang nyaman disentuh.

**Karakter:** dekat, praktis, tenang, dan bisa diandalkan. Warna merah memimpin aksi; putih dan netral memberi ruang bagi informasi; aksen hangat hadir pada penemuan layanan dan kampanye.

### Hierarki sumber

1. `src/index.css`: token global dan aturan akses keyboard.
2. `src/customer.css`: override antarmuka customer, dimuat setelah CSS global.
3. `src/home.css`: override khusus beranda, dimuat setelah customer.
4. CSS khusus fitur: menyesuaikan komponen pada konteksnya.

Jangan menyamakan token global dengan hasil akhir semua layar. Preview interaktif di website mengimpor komponen asli dengan urutan stylesheet aplikasi.

## Warna

### Konteks merah

| Konteks | Primary | Hover | Sumber |
| --- | --- | --- | --- |
| Brand / global | `#E60023` | `#BF001D` | `src/index.css` |
| Customer UI | `#D92D20` | `#B42318` | `src/customer.css` |
| Beranda | `#E60023` | `#A9001A` | `src/home.css` |

Dock jemput beranda memiliki hover eksplisit `#BF001D`. Pilih token berdasarkan konteks komponen; jangan mengganti semua merah dengan satu nilai tanpa meninjau override.

### Token customer

| Token | HEX | Fungsi |
| --- | --- | --- |
| `--color-brand` | `#D92D20` | Aksi utama |
| `--color-brand-dark` | `#B42318` | Hover |
| `--color-brand-soft` | `#FFF0E6` | Tombol soft dan peach |
| `--color-ink` | `#242424` | Teks utama |
| `--customer-secondary` | `#707070` | Teks sekunder |
| `--color-canvas` | `#F7F7F5` | Canvas |
| `--customer-separator` | `#ECECEC` | Garis pemisah |
| `--customer-tile` | `#F8F7F4` | Permukaan ilustrasi |
| `--color-sun` | `#FFD21A` | Sorotan |
| `--color-sun-soft` | `#FFF8DF` | Kuning lembut |
| `--color-tangerine` | `#FF7900` | Aksen oranye |
| `--color-sky` / soft | `#16756B` / `#EDF7F2` | Teal |
| `--color-grape` / soft | `#69558A` / `#F4EFFA` | Ungu |
| `--color-mint` | `#18794E` | Mint |

Permukaan kartu dan form putih `#FFFFFF`. Kategori beranda memakai `#F8F6F2`, berbeda dari tile customer. Latar shell customer aktual putih di atas background aplikasi `#F5F5F5`.

### Status bukan hanya warna

`StatusPill` generik mengambil tone dari `data.ts`: brand, amber, green, neutral. Strip kartu pesanan memiliki override konteks: aktif hijau `#078943`, dibatalkan merah `#C91522`, selesai abu `#F5F5F5` dengan teks `#707070`.

Selalu tampilkan label dan, bila perlu, penjelasan keadaan serta langkah berikutnya. Mint pendukung bukan pengganti otomatis warna status aktif.

## Tipografi

**Inter adalah font customer yang aktif.** Font variabel lokal tersedia di `src/assets/fonts/inter-latin-variable.woff2`. Plus Jakarta Sans dimuat sebagai font global; customer kemudian mengubah `--font-sans` menjadi Inter.

| Peran aktual | Ukuran | Tinggi baris | Weight |
| --- | --- | --- | --- |
| Judul halaman customer | 18 px | 1.35 | 600 |
| Judul bagian | 18 px | 1.35 | 650 |
| Headline promo beranda | 29–33 px | 1.24 | 850 |
| Body customer | 16 px | 1.5 | 400 |
| Tombol utama | 16 px | 1.5 | 600 |
| Nama layanan di rail | 13 px | 1.3 | 650 |
| Label navigasi bawah | 12 px | sesuai komponen | 400 |
| Status pill customer | 13 px | 1.25 | 500 |

`font-extrabold` di dalam customer dipetakan menjadi 650. Gunakan ukuran yang terlihat setelah cascade, bukan hanya nama utility awal. Rekomendasi brand display 48/56 px, Jakarta 800, dibahas terpisah dalam brand guideline.

Gunakan sentence case, rata kiri untuk informasi, dan format mata uang `Rp10.000`. Tulis satuan secara eksplisit: kg, item, pasang, dan kantong.

## Layout & spacing

Shell customer mempunyai `max-width: 520px`, terpusat, dengan halaman yang bergulir di `.customer-scroller`. Padding horizontal `.page-body` customer adalah 16 px. Bottom navigation menempel pada bagian bawah shell.

Pola aktual memakai jarak 8, 10, 12, 14, 16, 20, 24, dan 32 px. **Rekomendasi:** gunakan ritme 4/8 px untuk penambahan baru sambil mempertahankan pengecualian komponen yang sudah ada. Ini bukan klaim bahwa semua jarak aplikasi adalah kelipatan 8.

- Gunakan `min-width: 0` pada kolom fleksibel agar teks panjang bisa membungkus.
- Sisakan ruang bawah untuk navigation dan action dock.
- Elemen seperti katalog dan status harus mempertahankan label lengkap pada layar kecil.
- `.action-dock` customer menggunakan border atas, latar putih, dan padding 12 px 16 px dengan safe-area bawah.
- Halaman beranda memiliki dock jemput tersendiri di atas navigasi.

## Bentuk & kedalaman

| Elemen | Bentuk aktual |
| --- | --- |
| Tombol utama customer | Pill, `border-radius: 999px` |
| Ticket / form surface | Radius 14 px |
| Kartu pesanan | Radius 16 px |
| Kartu pesanan beranda | Radius 20 px |
| Kartu layanan rail | Radius 16 px |
| Kategori beranda | Radius 15 px |
| Bottom sheet | Radius atas 20 px |
| Icon button | Lingkaran 44 × 44 px |

Customer menghapus banyak shadow global. Gunakan garis tipis `#ECECEC` dan ruang kosong sebagai pemisah utama. Shadow lembut tetap hadir pada beberapa elemen beranda, misalnya dock jemput; jangan menerapkan outline tebal ke seluruh komponen.

## Komponen

Komponen berikut digunakan langsung di galeri interaktif website ini.

### Button — `src/ui.tsx`

Varian `primary`, `soft`, dan `ghost`; disabled memakai opacity 40% dan menonaktifkan pointer events. Tinggi minimum customer 48 px, padding 12 × 20 px, pil, teks 16 px / 600. Primary memakai brand customer dan hover brand-dark.

```tsx
import { Button } from './src/ui'

<Button onClick={handleBook}>Pesan jemput</Button>
<Button variant="soft" onClick={handleOrders}>Lihat pesanan</Button>
<Button variant="ghost" onClick={handleBack}>Kembali</Button>
<Button disabled>Lengkapi data dulu</Button>
```

Sesuaikan path import dengan lokasi file implementasi.

### StatusPill — `src/ui.tsx`

Props `s` menggunakan `StatusInfo`: label, tone, hint, dan aksi opsional. Warna strip kartu dapat menimpa tone generik. Jangan hardcode semua status menjadi hijau atau merah.

### HomeServiceRail & ServiceArt

`HomeServiceRail` memuat layanan dari `src/data.ts`. Ilustrasi transparan berasal dari `src/assets/art/`. Contoh layanan asli: Cuci Kering Setrika, Cuci Kering Lipat, Setrika Saja, Bed Cover, Denim & Jaket, dan Deep Clean Sepatu.

Harga pada galeri adalah **tarif demo**, bukan janji harga cabang. Harga final mengikuti pemeriksaan berat atau jumlah di cabang.

### BookingProgress & QuantityStepper

`BookingProgress` mengambil label dari `BOOKING_STEPS`, menandai langkah aktif dengan `aria-current="step"`, dan mengisi track sesuai kemajuan. `QuantityStepper` mendukung input angka, min/max, dan tombol tambah/kurang berlabel.

### TopBar, BottomNav & Sheet

TopBar customer putih dengan judul 18 px / 600. BottomNav memiliki tiga menu: **Beranda, Pesanan, Akun**. Ikon aktif merah tanpa latar pil.

Sheet memakai backdrop hitam 35%, footer terpisah, focus trap, pemulihan fokus, tombol Escape, dan handle drag untuk menutup. Render di dalam `.customer-shell`; pertahankan struktur scroller dan navigation ketika memakainya di preview.

## State & motion

- Kontrol keyboard menggunakan outline brand 2 px dengan offset 3 px dari aturan global.
- Customer memiliki durasi transisi kontrol 160 ms.
- Sheet masuk dengan transform 280 ms `cubic-bezier(.2,.8,.2,1)`; penutupan 260 ms. Perubahan tinggi 220 ms ease.
- Progress pesanan memakai animasi masuk dan aliran pada tahap aktif; state harus tetap dapat dipahami tanpa animasi.
- Carousel promo beranda berganti setiap 5 detik; berhenti saat hover/fokus/interaksi sentuh, dengan navigasi manual.
- `prefers-reduced-motion: reduce` mematikan animasi dan transisi global.
- Perlihatkan hasil tindakan setelah operasi benar-benar berhasil. Jangan memberi toast “tersalin” sebelum clipboard selesai.

## Responsive behavior

UI customer tetap berupa shell maksimal 520 px pada viewport desktop. Jangan mengubahnya menjadi layout desktop lebar hanya karena dokumentasi mempunyai ruang lebih besar.

Pada beranda, grid kategori menggunakan empat kolom. Ukuran art/label berubah melalui media query 440 px; beberapa komponen memiliki penyesuaian khusus untuk layar di bawah 360 px. Langkah “cara kerja” menjadi tiga kolom mulai 520 px.

Website dokumentasi memakai layout berbeda: isi + daftar isi sticky pada desktop, satu kolom dan navigasi ringkas pada mobile. Tema gelap dokumentasi merupakan kenyamanan membaca, bukan spesifikasi tema gelap aplikasi customer.

Uji 390, 768, dan 1440 px; teks panjang; kontrol keyboard; serta preferensi reduced motion. Tabel dan kode boleh bergulir di dalam panelnya, bukan menyebabkan seluruh halaman bergeser horizontal.

## Do & don't

| Lakukan | Hindari |
| --- | --- |
| Ambil komponen dan aset asli dari aplikasi | Menggambar ulang komponen jika implementasinya tersedia |
| Bedakan scope brand, customer, dan beranda | Meratakan semua override menjadi satu palet |
| Gunakan label tindakan spesifik | Tombol ambigu seperti “Oke” untuk semua konteks |
| Nyatakan harga awal sebagai estimasi | Menjanjikan harga final sebelum pemeriksaan |
| Pertahankan label status dan fokus keyboard | Mengandalkan warna atau animasi saja |
| Tinjau cascade CSS sebelum mengubah ukuran | Menyalin ukuran utility yang sudah ditimpa |

## Iteration guide

1. Baca komponen, handler, data, dan CSS konteksnya.
2. Gunakan komponen yang ada sebelum menambah varian baru.
3. Buat state lokal untuk demonstrasi; jangan memicu transaksi dari dokumentasi.
4. Uji keadaan awal, aktif, loading bila ada, disabled, sukses, dan gagal sesuai fitur.
5. Bandingkan pada mobile dan desktop dengan data realistis.
6. Jalankan `npx tsc --noEmit` dan `npm run build`.
7. Perbarui dokumentasi beserta sumber token jika implementasi berubah.

### Batas dokumentasi

Panduan ini berfokus pada UI customer. Workspace staf mempunyai aturan tambahan di `src/workspace/`. Logo dan ikon website menggunakan SVG asli terbaru dari folder logo, disinkronkan melalui `npm run brand:sync`. Spesifikasi logo dan suara merek tersedia dalam `brandguideline.md`.
