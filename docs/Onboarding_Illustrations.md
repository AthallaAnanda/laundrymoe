# Ilustrasi onboarding LaundryMoe

Tiga hero khusus onboarding dibuat dengan tool bawaan `image_gen.imagegen` melalui skill imagegen. Set memakai karakter dewasa muda Indonesia, seragam merah/krem/navy, wajah ekspresif, perspektif dinamis, dan pencahayaan 3D hangat. Ilustrasi kurir pertama menjadi referensi identitas untuk adegan penyerahan dan referensi gaya untuk operator.

## Aset final

Semua aset berada di `src/assets/onboarding/`, berukuran 1024 × 1024 piksel dengan alpha transparan:

| File | Adegan | Ukuran |
|---|---|---|
| `pickup.webp` | Kurir menyambut dengan tas cucian dan skuter | 146.174 byte |
| `care.webp` | Operator memeriksa pakaian bersama mesin cuci dan keranjang | 141.918 byte |
| `return.webp` | Kurir yang sama menyerahkan lipatan pakaian | 93.224 byte |

Prompt lengkap dan mode tool disimpan dalam [prompts.json](../src/assets/onboarding/prompts.json). File sumber generasi tetap tersimpan di lokasi keluaran imagegen; aplikasi hanya merujuk aset final di workspace. Konversi WebP mempertahankan alpha dan tidak menambahkan tulisan/logo ke ilustrasi.

## Perilaku antarmuka

Mobile/tablet menempatkan hero besar di atas judul; desktop menempatkannya di kiri. Panggung merah dengan bidang krem dibentuk melalui CSS, sehingga karakter dapat melampaui bidang dekoratif tanpa menutupi teks. Tinggi hero mobile dibatasi 46svh; layar pendek tetap dapat digulir.

Gambar pertama dimuat segera; dua berikutnya dimuat setelah gambar awal selesai atau gagal dimuat. Ketiga gambar menempati area tetap dan berpindah dengan transisi singkat opacity/geser, tanpa animasi berulang. Reduced motion menonaktifkan transisi. Judul menerima fokus preventScroll saat langkah berubah. Lewati, Kembali, Lanjut, indikator langkah, penyimpanan status, dan pembukaan ulang dari Akun dipertahankan.

## Verifikasi

Build TypeScript/Vite dan seluruh 58 tes lulus. Tes PWA memeriksa bahwa ketiga ilustrasi masuk app shell dan tersedia dari cache saat offline. Ketiga file final mempunyai alpha transparan dan berada di bawah target 300 KB per aset.

QA visual antarmuka 390/768/1440 piksel belum terverifikasi. Chromium yang tersedia gagal diluncurkan dengan `crashpad/util/linux/socket.cc:45 ... setsockopt: Operation not permitted`. Overflow, keterjangkauan tindakan, fokus keyboard, reduced motion, dan perpindahan langkah tetap perlu diperiksa pada browser yang dapat diakses.
