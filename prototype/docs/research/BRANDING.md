# Logo LaundryMoe

Sumber artwork resmi: `../logo/`, relatif terhadap root aplikasi.

| Sumber | Penggunaan |
| --- | --- |
| `LaundryMoe_01_Logo_Horizontal.svg` | Komponen BrandLogo, home, onboarding, autentikasi, workspace, loading awal, kuitansi dan ekspor HTML |
| `LaundryMoe_02_Simbol.svg` | BrandLogo dengan `markOnly`, aset simbol `src/assets/icon.svg` |
| `LaundryMoe_03_Ikon_Aplikasi.svg` | Favicon `public/icon.svg`, ikon PNG PWA 192/512, Apple Touch 180, ilustrasi aplikasi pada akun tamu |

Logo horizontal memakai lettering vector resmi. Ukuran mengikuti rasio artwork; tidak memakai tulisan ulang dari font UI. Versi inverse untuk latar merah berasal dari pertukaran fill merah dan putih pada SVG resmi, dengan kuning dipertahankan. Artwork asli tidak diubah.

Sinkronisasi logo dan regenerasi ikon PNG:

```bash
npm run brand:sync
npm run build
node --test scripts/pwa.test.mjs
```

Sinkronisasi memerlukan folder sumber logo dan ImageMagick (`magick`). Build biasa memakai aset yang sudah tersimpan, sehingga tidak membutuhkan folder eksternal atau renderer SVG.

Service worker memasukkan logo loading dan aset branding hasil bundling ke precache. Revisi cache mengikuti isi aset, termasuk ikon PNG baru.

## Verifikasi implementasi

- Build produksi lulus.
- Tujuh tes PWA lulus, termasuk logo dan ikon yang tersedia dari cache saat offline.
- Browser QA memverifikasi rasio logo dan layout header pada lebar 320, 390, 768, dan 1440 px.
- Favicon SVG memakai artwork ikon aplikasi baru; PNG PWA berukuran 192×192/512×512 dan Apple Touch 180×180.
- Logo horizontal, simbol, ikon aplikasi, dan versi inverse diperiksa visual; tidak ada JavaScript page errors saat QA branding.
