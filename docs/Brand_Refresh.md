# Logo dan penyederhanaan onboarding

Label kategori/nomor di atas judul dihapus dari seluruh langkah onboarding, termasuk margin atas judul yang sebelumnya menyisakan ruang label. Ilustrasi, isi, navigasi, fokus, dan indikator langkah dipertahankan.

Logo SVG menggunakan kotak merah-oranye sebagai badan mesin cuci dan lingkaran putih besar sebagai pintu/drum. Garis serta titik putih di atas menjadi kontrol mesin. Bentuk kain putih dan mesin kecil di dalamnya telah dihapus sesuai revisi pengguna. Tulisan LaundryMoe tetap menggunakan tipografi antarmuka yang ada; warna utama antarmuka tidak berubah.

Revisi bentuk berikutnya memiringkan badan dan kontrol 8 derajat, memakai radius sudut asimetris yang lebih mengalir, dan mempertahankan drum bulat putih. Varian inverse memakai garis putih yang mengikuti siluet miring, bukan kotak gambar.

`public/icon.svg` menjadi sumber ikon yang digunakan BrandLogo, splash, kuitansi, dan favicon. Workspace memakai BrandLogo yang sama dengan pelanggan. Varian inverse mempertahankan tulisan putih dan memberikan garis tepi putih tipis pada ikon. Aset legacy `src/assets/icon.svg` dan `src/assets/logo.svg` diperbarui; aplikasi tidak lagi memakai logo workspace yang berbeda.

Ikon PWA 192/512 piksel dan Apple Touch 180 piksel diregenerasi dari sumber SVG melalui `node scripts/pwa-assets.mjs --generate-icons`. Manifest mempertahankan URL yang sama; build memperbarui revisi cache service worker berdasarkan isi aset.

## Verifikasi

Build TypeScript/Vite dan seluruh 58 tes lulus, termasuk instalasi serta cache offline PWA. Dimensi ketiga PNG dan kesamaan ikon legacy dengan sumber utama diperiksa. Pratinjau raster logo diperiksa untuk bentuk, warna, dan simbol.

QA visual halaman pada 390/768/1440 piksel belum terverifikasi. Chromium gagal diluncurkan dengan `crashpad/util/linux/socket.cc:45 ... setsockopt: Operation not permitted`. Logo pada header terang/merah, workspace, serta keterjangkauan navigasi onboarding masih perlu diperiksa pada browser yang dapat diakses.
