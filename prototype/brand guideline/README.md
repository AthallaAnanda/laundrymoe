# LaundryMoe — Design library

Website dokumentasi React interaktif dengan dua dokumen yang bisa dibaca, disalin, dan diunduh sebagai **`design.md`** dan **`brandguideline.md`**. Pola halaman mengikuti detail dokumen DesignMD; identitas dan komponen menggunakan LaundryMoe.

## Menjalankan

Dari root proyek:

```sh
npm run dev
```

| Halaman | URL development |
| --- | --- |
| Design system | http://localhost:5173/brand%20guideline/?doc=design |
| Brand guideline | http://localhost:5173/brand%20guideline/?doc=brandguideline |
| Galeri komponen | http://localhost:5173/brand%20guideline/components.html |

Port mengikuti output Vite bila 5173 sudah digunakan. Kedua dokumen tersedia dalam satu website; tidak perlu menjalankan server terpisah.

```sh
npm run build
npm run preview
```

Build menghasilkan `dist/brand guideline/index.html` dan `components.html`. Gunakan URL yang sama pada port preview default 4173. Jalankan melalui HTTP, bukan membuka HTML langsung lewat `file://`.

## Fitur

- Dua dokumen, URL langsung lewat `?doc=...`, section hash, serta dukungan Back/Forward browser.
- Mode Baca dan Markdown; file unduhan berisi sumber Markdown asli, tanpa modifikasi.
- Salin Markdown/HEX/kode ke clipboard dengan feedback setelah hasil operasi diketahui.
- Token scope Customer UI, Brand / global, dan Beranda.
- Ekspor CSS, Tailwind v4, dan JSON dengan preview, salin, dan unduh nyata.
- Galeri komponen asli: Button, StatusPill, Sheet, TopBar, BottomNav, SectionTitle, HomeServiceRail, ServiceArt, BookingProgress, QuantityStepper.
- Ukuran preview lebar penuh/mobile; iframe menyesuaikan tinggi kontennya.
- Preview logo horizontal/default/dark/tinted dan toggle ruang aman.
- Daftar isi aktif mengikuti scroll; daftar isi mobile dapat dibuka/tutup.
- Tema terang/gelap dokumentasi tersimpan lokal; reduced motion; stylesheet cetak.

## Struktur

```text
index.html                    entry website
reference.tsx                 shell, routing, theme, scrollspy
documents.ts                  metadata dan import Markdown ?raw
types.ts / lib.ts             kontrak data, parser section, clipboard/download
tokens.ts                     token scoped dan generator ekspor
content/design.md             sumber asli design system
content/brandguideline.md      sumber asli brand guideline
components/                   reader, TOC, actions, tokens, identity, preview
components.html/.tsx          entry dan demo React asli aplikasi
styles.css                    tema/layout dokumentasi
playground.css                pembungkus layout demo
assets/logo-reference.svg     salinan logo utama SVG terbaru
```

`react-markdown` dan `remark-gfm` merender isi dokumen tanpa mengeksekusi HTML mentah. Preview aplikasi diisolasi dalam iframe agar reset Tailwind dan CSS aplikasi tidak mengubah layout dokumentasi. Demo memakai state lokal dan tidak menjalankan transaksi.

## Sumber dan cakupan

- `src/index.css`: token global dan Inter lokal.
- `src/customer.css`: override customer, ukuran kontrol, navigasi, kartu dan sheet.
- `src/home.css`: override beranda, kampanye dan kartu layanan.
- `src/ui.tsx`, `src/components/`: komponen yang benar-benar dirender galeri.
- `src/data.ts`: nama layanan, tarif demo, tone generik status.
- `src/assets/art/` dan `public/featured/`: ilustrasi/banner yang digunakan aplikasi.
- `copywriting-skill.md`: prinsip suara dan editorial.

Generator ekspor membedakan scope; ekspor adalah paket token portabel, bukan salinan lengkap seluruh stylesheet. `--lm-surface` adalah alias dokumentasi untuk permukaan putih. Tailwind v4 memakai nama `--color-*` sebagai pemetaan convenience. Nilai hardcoded beranda diekspor sebagai alias agar dapat dipakai konsisten dalam implementasi baru.

### Status logo

Logo utama dan ikon Default, Dark, serta Tinted berasal dari SVG asli di `../logo/`. Jalankan `npm run brand:sync` untuk memperbarui aset aplikasi, preview panduan, splash screen, serta ikon PWA. Logo pada permukaan gelap menggunakan turunan wordmark terang dengan warna maskot tetap. Unduhan SVG pada preview mengikuti varian yang dipilih.

### Referensi DesignMD

https://www.designmd.co/d/linear.app

Struktur halaman dan deklarasi SSR berhasil dibaca, tetapi akses browser dan stylesheet referensi mengembalikan 403. Implementasi mengikuti pola dokumentasi tersebut; kesamaan pixel-perfect terhadap live reference tidak diklaim. Tidak ada aset eksternal Linear/DesignMD yang diunduh atau dipasang ke LaundryMoe.

Spesifikasi dan QA:

- `docs/research/designmd.co/PAGE_TOPOLOGY.md`
- `docs/research/designmd.co/BEHAVIORS.md`
- `docs/research/designmd.co/QA.md`
- `docs/research/components/reference-*.spec.md`
- `docs/design-references/designmd.co/`

## Cetak

Gunakan **Cetak / simpan PDF** pada panel dokumen desktop atau dialog cetak browser. Aktifkan grafik latar belakang bila ingin mempertahankan warna. Interaksi hanya tersedia di website; versi Markdown tetap tersedia melalui tombol unduh pada semua ukuran layar.
