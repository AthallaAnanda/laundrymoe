# Pasang aplikasi dan Ketentuan & privasi

## Referensi → ekstraksi → adaptasi

Referensi Talabat dari Mobbin diperiksa secara visual sebelum implementasi:

- [Terms of use — collapsed](https://mobbin.com/screens/d269d86a-02c5-4287-9590-1edec8154821): header kembali ringkas, judul dokumen, daftar accordion berwarna abu-abu dengan chevron aksen.
- [Terms of use — expanded](https://mobbin.com/screens/b1e72d33-983d-4996-b5cb-c7cd709475ed): isi paragraf di bawah topik terbuka; topik lain tetap mudah dipindai.
- [Benefit introduction — Expert pickers](https://mobbin.com/screens/4aed29dc-4d24-4338-899d-f4c52e4bec25): hero dominan, bidang krem melengkung, judul manfaat dan CTA lebar membulat.

Pencarian tidak menemukan layar instalasi PWA Talabat yang spesifik. Pola pengenalan manfaat digunakan sebagai referensi visual; mekanisme instalasi dibuat untuk PWA LaundryMoe.

Mobbin memberikan screenshot, bukan source code Talabat. Ekstraksi berupa rekonstruksi HTML/CSS manual: `docs/design-references/talabat-install-legal-extraction.html`. Screenshot resolusi tinggi diunduh dari image_url ke `docs/design-references/talabat-install-legal/`; URL Mobbin di atas menjadi sumber permanen. Aset Talabat hanya untuk riset, bukan aset UI aplikasi.

## Pasang aplikasi

- Hero memakai ikon brand dan ilustrasi cucian LaundryMoe; bidang krem dan tombol merah sesuai branding proyek.
- Manfaat: akses pesanan/invoice, pembaruan di inbox, akses layar utama. Tidak menjanjikan push notification atau sinkronisasi data.
- CTA sticky memanggil beforeinstallprompt jika tersedia; jika tidak tersedia, mengarahkan scroll dan fokus ke panduan.
- Panduan Android/Chrome, iPhone/Safari, Desktop/Chrome–Edge. Perangkat awal dipilih dari perangkat pengguna; pengguna dapat mengganti pilihan.
- Status sedang membuka, dialog diterima, dibatalkan, fallback gagal dan pemasangan selesai ditangani. Prompt dikonsumsi sekali; diterima tidak langsung dianggap terpasang. Konfirmasi terpasang berasal dari appinstalled atau standalone display.
- Pada status terpasang, CTA dan panduan diganti konfirmasi.
- Instalasi tidak dianggap memberi izin notifikasi/lokasi atau mencadangkan data.

## Ketentuan & privasi

Dua tab memisahkan kebutuhan membaca, dengan ringkasan pendek sebelum accordion:

- **Ketentuan layanan (7 topik):** layanan/cakupan; harga aktual/invoice; pembayaran; pengantaran/pengambilan; pembatalan; laporan/klaim/refund; akun/tanggung jawab.
- **Privasi (6 topik):** jenis data; penggunaan/akses petugas; izin lokasi/perangkat; inbox/preferensi; storage prototype; pengelolaan data/bantuan.

Ketentuan mengikuti perilaku aplikasi: invoice dan perawatan tanpa approval/pembayaran terlebih dahulu; lunas sebelum penyerahan; antar gugur jika belum lunas 24 jam setelah siap; laporan semua tahap; klaim 48 jam atau eskalasi; refund melalui keputusan petugas berwenang. Batas pembatalan memakai konstanta kebijakan aplikasi.

Privasi menjelaskan data dan foto laporan yang benar-benar digunakan, lokasi atas tindakan pengguna, preferensi promo berbeda dari izin push, serta storage lokal tanpa sinkronisasi antarperangkat. Label draft/demo tetap sesuai keadaan produk.

Komponen yang sama dipakai pada halaman publik dan sheet ketentuan saat registrasi. Membaca atau menutup dokumen tidak otomatis mencentang persetujuan.

## File implementasi

- `src/screens/Info.tsx`: routing halaman informasi dan export TermsContent untuk sheet.
- `src/screens/InstallGuide.tsx`: UI instalasi dan lifecycle prompt.
- `src/components/LegalContent.tsx`: tabs, summary, accordion, related navigation.
- `src/legalContent.ts`: satu sumber isi dokumen.
- `src/info.css`: polish visual responsif, focus state dan CTA.
- `src/main.tsx`: menghapus prompt tersimpan setelah appinstalled.

## Verifikasi

- `pnpm build` lulus.
- `scripts/verify-install-legal.mjs` lulus: 320, 390, 768, 1440 dan 844×390; tidak ada overflow; target tombol minimal 44 px; fallback manual/fokus; panduan perangkat; mock event prompt accepted/dismissed/consumed dan appinstalled; tabs keyboard; isi aturan; accordion; tautan cabang; akses tamu; sheet registrasi tanpa auto-consent; tidak ada page error.
- Regresi `verify-support.mjs` dan `verify-settings.mjs` lulus. Script mengikuti alur welcome terbaru sebelum input telepon.
- Screenshot visual diperiksa: `/tmp/opencode/install-polish-*.png`, `/tmp/opencode/legal-polish-*.png`.

Pengujian event browser memakai mock untuk lifecycle. Dialog pemasangan native dan langkah Safari bergantung pada browser/perangkat; tidak diklaim diuji langsung pada perangkat iOS.
