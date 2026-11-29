# Landing LaundryMoe dengan desain Wilun

Sumber: [Wilun](https://wilun.webflow.io/) oleh Temlis, dari ekspor lokal yang diberikan. Halaman mempertahankan markup, kelas CSS, dan pengenal interaksi asli agar Webflow IX3 bisa menjalankan timeline tanpa menulis ulang gerakannya. [Lisensi aset Wilun](https://wilun.webflow.io/licenses) menjelaskan penggunaan ilustrasi, mockup, potret, font, dan ikon.

Guliran roda mouse dan trackpad memakai Lenis di seluruh landing page, merujuk ke [Salix](https://salix.framer.website/). Jarak per input dikurangi 20%, dengan kurva perlambatan Lenis selama hingga satu detik. Guliran sentuh dan mode reduced motion tetap memakai browser.

| Bagian | Struktur dan aset | Interaksi |
| --- | --- | --- |
| Hero | Lekukan navigasi berbasis SVG, panel `#feddcc` ke putih, Boldonse 52 px pada 1440 px, empat lapisan perangkat dan tangan, dua kartu, busur dan fade. | Entrance pada load; parallax dari `top top` sampai `bottom top`, scrub 0,8. |
| Layanan | Tiga kartu ilustrasi dengan palet peach, biru, dan lilac. Bagian setinggi `220vh` dengan stage sticky pada desktop. | Kartu membuka mengikuti scroll, `top top` sampai `bottom bottom`, scrub 0,6. Stage menjadi relatif dan kartu ditumpuk pada tablet dan ponsel. |
| Cara kerja | Grid bento, dua kolom utama sekitar 424 px dan 873 px pada 1440 px, dengan mockup serta ilustrasi asli. | Reveal pada `top 84%`. Grid menyusun ulang kartu pada tablet, lalu menjadi satu kolom pada ponsel. |
| Tarif demo | Tiga kartu 286 × 326 px pada lebar 1440 px dan 343 × 210 px pada 390 px. Judul dan nominal mengikuti skala Wilun; CTA memakai skala judulnya sendiri. | Reveal grup pada `top 84%`. Kartu menjadi satu kolom pada ponsel. |
| FAQ | Label FAQ dan judul asli LaundryMoe di kiri. Di kanan, kartu bergaya Salix dengan garis tepi netral, chevron, dan latar abu-abu muda saat terbuka. Tipografi memakai Inter dan skala LaundryMoe. Di ponsel, daftar berada di bawah judul. Ruang scroll desktop dibatasi `min(36svh, 20rem)` setelah panggung. | Pada browser yang mendukung `::details-content`, baris grid kartu buka dan tutup selama 750 ms, lebih pelan dari Salix dengan kurva yang sama (`cubic-bezier(.44, 0, .56, 1)`). Kartu membuka ke bawah tanpa fade; saat ditutup, jawaban disembunyikan sebelum kartu menyusut. Chevron dan latar berubah selama 400 ms. Pada desktop yang mendukung animasi berbasis scroll, jawaban tetap berganti saat panggung menempel. Klik atau Enter menghentikan urutan sampai pengguna keluar dari bagian FAQ. Pada layar kecil atau mode reduced motion, FAQ tetap manual. |
| CTA dan footer | Panel gradasi, panah melingkar, footer gelap. Copy dan logo LaundryMoe. | Tombol membuka `/app/`; tautan footer menavigasi di halaman. Tidak ada form, pengiriman data, atau tautan sosial bawaan. |

CSS dan 34 aset visual/font ada di `public/wilun/`, bersama enam berkas runtime. Interaksi scroll menghormati preferensi reduced motion. Warna dan isi grafis antarmuka dalam ilustrasi masih milik Wilun; ilustrasi dekoratif itu bukan tangkapan layar aplikasi LaundryMoe.
