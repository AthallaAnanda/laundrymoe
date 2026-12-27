# LaundryMoe Home — implementasi dan verifikasi

## Referensi

Flow [talabat iOS — Home, delapan screen](https://mobbin.com/flows/9a66a184-32f4-49d6-ba4c-ae81bca711cc) ditemukan dan diperiksa melalui Mobbin MCP. Semua delapan gambar resolusi tinggi disimpan di `docs/design-references/talabat-home/`; `scripts/download-home-reference.mjs` mendokumentasikan sumber unduhan MCP.

Analisis per screen dan pemetaan ke LaundryMoe ada di:
- `docs/research/components/home.spec.md`
- `docs/research/components/home-promos.spec.md`
- `docs/research/components/home-service-rail.spec.md`

Referensi berupa screenshot aplikasi native. Nilai CSS dan perilaku responsive adalah adaptasi visual; tidak diklaim sebagai computed CSS dari talabat. Tampilan baru mengikuti hierarchy, grid 4×2 dengan badge, banner carousel berlapis, discovery section berwarna dengan kartu dua baris yang bergulir horizontal, dan CTA tetap di atas navigasi.

## Implementasi

- `src/screens/Home.tsx`: header pencarian/alamat, kategori, pesanan aktif, voucher sheet, penjelasan tiga tahap dan dock penjemputan.
- `src/components/HomePromos.tsx`: tiga banner HTML dengan ilustrasi lokal, scroll-snap, tombol arah dan pagination yang mengikuti scroll nyata.
- `src/components/HomeServiceRail.tsx`: enam layanan, informasi durasi/minimum, harga demo kondisional sesuai pin alamat dan coverage cabang.
- `src/home.css`: styling khusus home; merah #e60023, merah gelap, oranye dan kuning LaundryMoe, ilustrasi 3D dan font Inter lokal.
- `src/App.tsx`: theme-color home disesuaikan dengan header baru.
- `src/main.tsx`: mengimpor stylesheet home.

Promo mengambil nilai, minimum dan batas potongan dari `vouchers`. Pelanggan tanpa pesanan melihat HALOMOE; pelanggan yang sudah memesan melihat HEMAT10. Pemilihan promo diteruskan melalui `BookOpts.promo` dan diperiksa ulang pada checkout. Voucher pesanan pertama tidak ditampilkan kepada pelanggan lama. Tidak ada angka reward, rating atau promo gratis antar yang dibuat untuk meniru konten talabat.

Tarif pada rail hanya muncul bila pin alamat tersimpan tercakup cabang. Pengguna tanpa alamat melihat prompt memilih alamat. Harga demo dan tahap finalisasi dijelaskan mengikuti informasi LaundryMoe existing. Status pesanan, notifikasi, profil dan callback navigasi memakai data/alur yang sudah tersedia.

## Hasil QA

- `npm run build`: lulus TypeScript, bundling Vite dan pembuatan cache offline PWA.
- `npm test`: **74 tes lulus**, tanpa kegagalan.
- `scripts/verify-home.mjs`: sembilan kelompok pemeriksaan browser lulus.
- Tidak ada JavaScript page error.
- Tidak ada horizontal overflow pada 320×640, 390×844, 768×1024, 1440×900 dan landscape 844×390.
- Dock berada di atas navigasi dan konten paling bawah dapat digulir melewati dock.
- Carousel: next/previous, pagination mengikuti native scroll, mempertahankan panel saat resize, reduced motion dan smooth motion berhasil.
- Kategori/kartu discovery membuka detail layanan yang benar; query pencarian diteruskan ke katalog.
- Inbox tamu membuka masuk; dock membuka booking dan hilang pada halaman detail/booking.
- Sheet voucher menampilkan syarat, tutup dengan Escape dan menyimpan kode promo ke draft tamu/akun.
- Akun Rina menampilkan pesanan aktif miliknya, tarif cabang yang tercakup, promo pelanggan lama dan penjelasan personal.
- Kartu pesanan aktif membuka tracking pesanan yang sesuai.

Screenshot hasil QA dan laporan JSON ada di `docs/design-references/home-qa/`, termasuk:
- `01-guest-mobile.png`: tampilan awal tamu.
- `02-guest-320.png`, `02-guest-768.png`, `02-guest-1440.png`: responsive shell.
- `03-promo-voucher-mobile.png`, `04-promo-care-mobile.png`: variasi banner.
- `05-discovery-mobile.png`: kartu perawatan dan shortcut.
- `06-vouchers-mobile.png`: voucher sheet.
- `07-customer-mobile.png`, `08-active-order-mobile.png`: akun dan pesanan aktif.
- `09-how-it-works-mobile.png`: penjelasan tiga tahap.
- `10-returning-promo-mobile.png`: promo pelanggan lama dan tarif cabang.

Screenshot mobile dan desktop diperiksa secara visual terhadap referensi. Perbedaan yang disengaja: identitas/konten LaundryMoe, warna merah–oranye–kuning, enam layanan laundry ditambah dua aksi kategori, tiga langkah operasional, serta mempertahankan shell PWA 520px pada desktop. Sheet rating talabat tidak ditambahkan karena LaundryMoe belum memiliki alur penyimpanan rating.

## Menjalankan ulang

Jalankan aplikasi dengan `npm run dev`, sediakan Playwright dan Chromium, kemudian:

```sh
node scripts/verify-home.mjs
```

Jika Playwright dan Chromium berada di luar dependency aplikasi, set `PLAYWRIGHT_MODULE` dan `CHROMIUM_PATH`. `APP_URL` default `http://localhost:5173`; `QA_OUTPUT` default `/tmp/opencode/home-qa`. Screenshot ditulis ke folder sementara dan disalin ke dokumentasi setelah pemeriksaan untuk menghindari reload watcher selama flow.

Mobbin MCP berhasil memberikan flow dan aset. Browser MCP pada lingkungan ini mencari Chrome di `/opt/google/chrome/chrome`, yang tidak tersedia; QA dilakukan menggunakan Playwright dan Chromium lokal yang berhasil diluncurkan.
