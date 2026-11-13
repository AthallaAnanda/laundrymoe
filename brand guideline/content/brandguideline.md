# LaundryMoe — Brand Guideline

Versi 2.0 · Oktober 2026 · Identitas visual, verbal, dan penerapan digital

Urusan cucian, sini kita urus. Kamu jalanin hari. Kami urus cuciannya.

Dokumen ini merapikan arahan visual dan verbal dari gambar referensi terbaru, lalu menghubungkannya dengan komponen LaundryMoe yang digunakan saat ini. Rekomendasi identitas dibedakan dari ukuran dan token UI aktual.

## Esensi merek

**LaundryMoe adalah teman yang membantu urusan cucian dengan jelas dan bisa diandalkan.** Kehadirannya terasa ringan, tetapi tanggung jawabnya nyata: memberi pilihan, menjelaskan proses, dan membantu pelanggan melanjutkan harinya.

- **Janji komunikasi:** membantu memahami keadaan dan langkah berikutnya.
- **Pesan utama:** Urusan cucian, sini kita urus.
- **Pesan pendukung:** Kamu jalanin hari. Kami urus cuciannya.
- **Karakter:** ramah, sigap, jujur, dan dekat dengan keseharian.
- **Prinsip ekspresi:** Dekat bahasanya. Beres urusannya.

Tagline bukan jaminan durasi, ketersediaan jemput, atau harga. Informasi operasional mengikuti layanan, jadwal, dan cabang yang tersedia.

## Logo & identitas

Logo terbaru menggunakan **maskot LaundryMoe yang memegang tumpukan pakaian**, dipasangkan dengan wordmark hitam yang lembut dan bersahabat. Simbol menyampaikan kesiapan membantu; pakaian yang rapi menghubungkannya dengan layanan laundry.

### Status aset

`brand guideline/assets/logo-reference.svg` adalah salinan SVG asli `../logo/Laundrymoe_Logo_Utama.svg`. Logo utama dan ikon Default, Dark, serta Tinted disinkronkan melalui `npm run brand:sync`.

Aplikasi, splash screen, struk, favicon, dan ikon PWA menggunakan identitas terbaru. Logo horizontal mempertahankan proporsi master 1299 × 397; ikon menggunakan bidang persegi.

### Komposisi

- Logo horizontal: simbol di kiri, wordmark di kanan, proporsi tetap.
- Simbol mandiri: untuk ikon atau ruang sempit yang memiliki konteks merek.
- Penulisan teks merek: **LaundryMoe**. Bentuk huruf di dalam wordmark mengikuti artwork master, bukan font ketik pengganti.
- Jangan meregangkan, memutar, mengganti ekspresi, menambah shadow, atau mengubah detail pakaian pada logo final.

### Ruang aman dan ukuran

**Rekomendasi ruang aman:** minimal 1x diameter mata di setiap sisi. **Rekomendasi minimum untuk penggunaan baru:** logo horizontal 160 px, simbol mandiri 48 px, lalu uji keterbacaan pada media akhir.

Ukuran aplikasi saat ini berbeda menurut konteks: `BrandLogo` customer horizontal 166 px dan simbol 34 px. Ukuran tersebut mendokumentasikan implementasi yang ada, bukan hasil validasi minimum untuk logo baru.

## Varian & latar

| Varian | Simbol | Latar | Pemakaian |
| --- | --- | --- | --- |
| Default | Dominan putih, detail sesuai master | Merah `#E60023` | Ikon dan aplikasi merek |
| Dark | Maskot sesuai SVG Dark asli | Hitam `#242424` | Permukaan gelap |
| Tinted | Maskot sesuai SVG Tinted asli | Netral sesuai master | Ikon bernuansa netral |
| Horizontal | Maskot + wordmark hitam | Putih atau sangat terang | Identitas utama |

Varian yang terlihat di website menggunakan file SVG asli dari folder logo. Tombol unduh mengambil varian yang sedang dipilih.

Jaga kontras terhadap latar. Aplikasi memakai turunan logo utama dengan wordmark terang di atas permukaan gelap; warna maskot tetap dipertahankan. Ikon Dark memakai artwork asli. Jangan menaruh logo langsung di atas foto yang ramai tanpa area tenang.

## Sistem warna merek

| Warna | HEX | Peran |
| --- | --- | --- |
| Merah LaundryMoe | `#E60023` | Identitas dan kampanye |
| Hitam merek | `#242424` | Wordmark dan teks utama |
| Putih | `#FFFFFF` | Ruang dan kontras |
| Oranye | `#FF7900` | Energi, ilustrasi, aksen |
| Kuning | `#FFD21A` | Sorotan dan promo |

**Merah memimpin, aksen mendukung.** Gunakan kuning dan oranye untuk penekanan yang bermakna. Permukaan putih atau netral memberi ruang bernapas bagi pesan.

Warna pendukung customer: peach `#FFF0E6`, kuning lembut `#FFF8DF`, teal `#16756B` dan `#EDF7F2`, ungu `#69558A` dan `#F4EFFA`, mint `#18794E`.

### Hubungan dengan UI

Merah UI customer aktif adalah `#D92D20`, hover `#B42318`. Beranda memakai `#E60023`, hover `#A9001A`; token hover global `#BF001D` juga dipakai dock jemput. Perbedaan ini berasal dari cascade aplikasi, bukan varian warna logo.

Jangan memakai oranye atau kuning sebagai warna teks kecil di atas putih tanpa memeriksa keterbacaannya. Pada sorotan kuning, gunakan teks gelap. Informasi status tetap memerlukan label, bukan hanya warna.

## Tipografi merek

### Plus Jakarta Sans — ekspresi merek

Gunakan untuk headline kampanye dan judul identitas. Rekomendasi weight Bold 700 atau ExtraBold 800. Rekomendasi display 48/56 px; headline 32/40 px; subheadline 24/32 px. Sesuaikan terhadap media tanpa mengorbankan keterbacaan.

### Inter — UI yang aktif

Customer memakai Inter lokal dengan weight 400, 500, 600, dan 650 sesuai komponen. Body dasar 16/24 px. Tombol utama 16 px / 600. Judul bagian customer 18 px / 650. Headline promo beranda menggunakan Inter 29–33 px / 850.

Pembagian Jakarta untuk brand dan Inter untuk UI adalah arahan identitas yang konsisten dengan sumber font proyek; jangan menganggap semua headline aplikasi saat ini memakai Jakarta.

### Aturan penulisan visual

- Gunakan sentence case, bukan huruf kapital untuk semua pesan.
- Rata kiri untuk instruksi dan informasi operasional.
- Maksimal dua keluarga font dalam satu komposisi.
- Pisahkan judul, penjelas, dan CTA dengan hierarki yang jelas.
- Tulis harga, satuan, waktu, dan syarat dengan ukuran yang tetap terbaca.

## Suara & nada

**Kayak teman yang tahu harus bantu apa.** Urutan prioritas: **benar → jelas → berguna → ringkas → akrab**. Keramahan tidak mengubah arti status, syarat, biaya, atau tindakan.

| Karakter | Prinsip | Contoh |
| --- | --- | --- |
| Jelas | Sebut keadaan dan langkah berikutnya | Tagihan final sudah tersedia. Cek rinciannya, yuk. |
| Akrab | Bahasa sehari-hari, tanpa basa-basi | Kamu lanjut aktivitas. Kami urus cuciannya. |
| Ringan | Humor keseharian di konteks yang tepat | Agenda padat. Cucian nggak usah ikut. |
| Empatik | Akui kendala dan bantu cari jalan keluar | Pembayaran belum berhasil. Coba lagi atau pilih metode lain. |

### Sapaan dan istilah

- Pelanggan: **kamu**, dengan akhiran “-mu” secukupnya.
- Layanan: **kami**. “Kita” boleh pada tagline yang inklusif.
- Gunakan **kurir**, **tagihan**, **cabang**, **kantong**, **jemput**, dan **antar**.
- Gunakan **tidak** pada instruksi dan transaksi; “nggak” terbatas pada kampanye ringan.
- Hindari julukan pelanggan, istilah proses internal, dan slang berlebihan.

### Nada mengikuti situasi

| Konteks | Nada | Fokus |
| --- | --- | --- |
| Promosi | Ringan, akrab, boleh jenaka | Manfaat yang relevan |
| Pemesanan dan status | Singkat, konkret, menenangkan | Fakta dan tindakan |
| Kendala dan pembayaran | Tenang, jujur, tanpa humor | Keadaan, dampak, solusi |

Sumber editorial: `copywriting-skill.md`. Contoh baru dalam panduan adalah rekomendasi; bukan klaim bahwa seluruh copy aplikasi sudah diganti.

## Contoh copy

### Pesan merek

**Pesan utama:** Urusan cucian, sini kita urus.

**Kampanye:** Agenda padat. Cucian nggak usah ikut.

**Pendukung:** Serahin cuciannya ke LaundryMoe. Kamu lanjut yang lain.

### Antarmuka

| Situasi | Contoh | Status |
| --- | --- | --- |
| Judul pilihan layanan | Mau cuci apa? | Ada di aplikasi |
| CTA booking | Pesan jemput | Ada di aplikasi |
| Memilih alamat | Jemput di mana? | Acuan copy proyek |
| Jadwal penuh | Jadwal ini sudah penuh. Pilih jam lain. | Rekomendasi |
| Alamat belum lengkap | Alamatnya belum lengkap. Tambah nama jalan dan nomor rumah, dulu. | Rekomendasi |
| Pembayaran gagal | Pembayaran belum berhasil. Coba lagi atau pilih metode lain. | Rekomendasi |
| Siap diambil | Cucianmu siap diambil di cabang. Cek detail pesanan untuk langkah berikutnya. | Rekomendasi; gunakan hanya pada status yang sesuai |

### Pola yang membantu

**Gunakan:** “Pembayaran belum terkonfirmasi. Cek status pembayaranmu.”

**Hindari:** “Yah, gagal nih! Coba lagi ya 😅” — tidak spesifik dan bercanda saat ada kendala.

**Gunakan:** “Harga awal adalah estimasi. Tagihan final tersedia setelah pemeriksaan di cabang.”

**Hindari:** “Harga pasti segini!” ketika berat, jumlah, atau hasil pemeriksaan belum final.

## Penerapan digital

Identitas terasa dari cara aplikasi membantu, bukan hanya logo. Gunakan tombol, kartu layanan, status, navigasi, dan bottom sheet yang sama dengan aplikasi.

- CTA customer berbentuk pil, tinggi minimum 48 px, dan teks tindakan yang spesifik.
- Kartu memakai radius 14–20 px sesuai jenisnya, garis tipis, dan ruang yang cukup.
- Navigasi utama memiliki tiga menu: Beranda, Pesanan, Akun.
- Ilustrasi layanan berasal dari `src/assets/art/`; ikon aksi memakai Lucide.
- Banner kampanye yang ada berada di `public/featured/`.
- Status pesanan selalu mempunyai label; warna mendukung informasi.
- Galeri dokumentasi memakai state lokal dan tarif demo, sehingga aman dicoba sebagai demonstrasi.

### Contoh alur pesan

1. **Judul:** Mau cuci apa?
2. **Penjelas:** Pilih layanan sesuai kebutuhanmu.
3. **Layanan:** Cuci Kering Lipat — Hemat untuk harian.
4. **CTA:** Pesan jemput.
5. **Informasi pendukung:** Harga final mengikuti berat atau jumlah yang diperiksa di cabang.

Panduan teknis komponen, token scope, responsive behavior, dan motion tersedia dalam `design.md`.

## Checklist penggunaan

- [ ] Artwork final berasal dari master logo terbaru.
- [ ] Proporsi dan ruang aman logo terjaga.
- [ ] Warna brand dibedakan dari token UI berdasarkan konteks.
- [ ] Font dan hierarki cocok dengan media.
- [ ] Copy menyatakan fakta, manfaat, atau langkah berikutnya dengan jelas.
- [ ] Tidak ada janji waktu, harga, atau ketersediaan tanpa data pendukung.
- [ ] Kendala ditulis tenang dan membantu.
- [ ] Komponen digital konsisten dengan aplikasi asli.
- [ ] Tampilan diuji di layar kecil dan dengan teks panjang.

**LaundryMoe — Dekat bahasanya. Beres urusannya.**
