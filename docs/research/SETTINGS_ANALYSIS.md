# Settings Talabat → LaundryMoe

## Referensi dan batas pengamatan

Alur yang diminta: [Talabat Settings, dua layar](https://mobbin.com/flows/dfd81ded-0330-4e2c-889e-9d04be67c7d1). Kedua preview diperiksa langsung, lalu screenshot settings resolusi tinggi diunduh dan diperiksa. Pengamatan berikut berasal dari gambar, bukan sekadar nama alur.

- [Account](https://mobbin.com/screens/33381e33-9c2d-426e-a761-07a5ce15b03d): avatar kecil dan nama di kiri, lokasi di bawah, tombol roda gigi di kanan. Banner kampanye berada sebelum daftar menu berikon. Navigasi bawah hanya pada halaman utama akun.
- [Settings](https://mobbin.com/screens/d0ad2b52-92d3-4433-9a13-b95e11d4d27b): tombol kembali bulat dan judul kecil; enam baris Account info, Saved addresses, Notifications, Language, Country, Log out. Nilai Enabled/English/Qatar digarisbawahi di kanan sebelum chevron. Latar putih, pemisah abu-abu tipis, banyak ruang kosong, tanpa banner, ikon per baris, maupun navigasi bawah.
- Pembanding [Settings versi lain](https://mobbin.com/flows/366189b6-c647-4503-a1c9-7e9b5871bd6d): menyertakan Change email dan Change password serta pembatas kelompok yang lebih tebal. Ini menunjukkan keamanan dapat dipisahkan sesuai kapabilitas autentikasi aplikasi.
- [Account tamu](https://mobbin.com/screens/ef01eaf3-9def-485c-96e0-53acf8f4476f): identitas tamu, ajakan masuk, menu yang lebih pendek. LaundryMoe mempertahankan akses masuk dari roda gigi untuk tamu.

Alur utama tidak memperlihatkan layar detail notifikasi, bahasa, atau konfirmasi logout. Bottom sheet di implementasi merupakan adaptasi LaundryMoe memakai komponen existing, bukan klaim salinan layar Talabat tersebut.

## Ekstraksi visual menjadi kode

Tahap statis: `docs/design-references/talabat-settings-extraction.html`. Rekonstruksi daftar, separator, nilai kanan, dan header; tidak menyimulasikan status bar iOS. Tahap fungsional: `src/screens/Settings.tsx` dan `src/settings.css`.

| Elemen | Pengamatan | Implementasi LaundryMoe |
| --- | --- | --- |
| Header | Kembali bulat, judul sebaris | `TopBar` existing; tombol 44 px, judul 18 px |
| Daftar | Baris datar, tanpa kartu atau ikon dekoratif | `settings-row`, inset 16 px, minimum tinggi 56 px |
| Separator | Garis tipis abu-abu | Token `--customer-separator` |
| Nilai | Rata kanan, underline, chevron | `settings-value`, wrapping untuk viewport sempit |
| Warna | Settings dominan netral; orange muncul pada identitas aplikasi | Token merah LaundryMoe untuk aksi/selected/switch; soft peach untuk informasi |
| Hirarki | Tidak ada promosi di Settings | Identitas ringan di footer; pengaturan langsung setelah header |
| Logout | Baris terakhir | Aksen merah, jarak/pemisah kelompok, konfirmasi melalui Sheet |
| Navigasi | Kembali ke Account, tanpa bottom nav | Halaman detail memakai routing existing; subhalaman kembali ke Settings |

Ukuran adalah estimasi visual yang disesuaikan dengan target sentuh dan font aplikasi, bukan pengambilan CSS sumber Talabat.

## Pemetaan kebutuhan bisnis

1. **Informasi akun** membuka profil, foto, email pemulihan/verifikasi, dan keamanan existing. Nomor telepon mengikuti aturan autentikasi existing. Penggantian kata sandi hanya muncul pada akun yang memiliki kata sandi.
2. **Alamat tersimpan** memakai jumlah aktual alamat pelanggan aktif, dengan keadaan kosong. Editor alamat dan pemeriksaan pin/cakupan tetap menggunakan alur existing.
3. **Preferensi notifikasi** memisahkan komunikasi transaksi dari promosi. Status pesanan, harga/invoice, pembayaran, dan klaim selalu masuk inbox. Toggle promo hanya mengendalikan promo baru; pesan lama tetap tersedia.
4. **Bahasa aplikasi** menampilkan Bahasa Indonesia yang memang tersedia. Sheet menjelaskan bahasa saat ini; tidak menawarkan terjemahan yang belum diimplementasikan.
5. **Area layanan** mengganti Country. Data cabang existing mencakup Surabaya dan Sidoarjo; branch assignment mengikuti pin, radius, dan prioritas cabang saat pemesanan. Sheet menautkan cabang dan alamat, serta menyebut lokasi prototype sebagai demo.
6. **Ketentuan & privasi** terhubung ke konten LaundryMoe existing.
7. **Keluar dari akun** mengakhiri sesi melalui mekanisme existing setelah konfirmasi. Tombol batal menjaga sesi tetap aktif.

## Data dan interaksi

- Preferensi opsional `CustomerState.preferences.promoNotifications` tersimpan pada record per pelanggan `lm-customer-v3:<id>`. Data lama tanpa preferensi tetap kompatibel, default promo aktif.
- `pushNotif` memeriksa preferensi **pemilik penerima**, termasuk saat notifikasi dibuat dari workspace staf. Nonaktif tidak menahan notifikasi transaksi.
- Persistensi dan storage event mengikuti store existing; reset demo membersihkan preferensi bersama record pelanggan.
- Preferensi berlaku untuk inbox prototype di browser, bukan browser push, SMS, email, atau WhatsApp. Keterangan cakupan ini ditampilkan di sheet.
- Sheet menggunakan focus trap, Escape, pemulihan fokus, scroll lock dan safe-area existing. Toggle memakai `role="switch"`, `aria-checked`, target 52×44 px, status penyimpanan live, serta reduced-motion.

## Verifikasi

- Build TypeScript/Vite/PWA lulus.
- Suite existing lulus (84 tes sebelum penambahan); tes preferensi baru lulus bersama seluruh 22 tes autentikasi/data pelanggan.
- Tes baru memeriksa persistensi reload, isolasi dua akun, penerima dari workspace, sinkronisasi lintas tab, penerimaan transaksi saat promo nonaktif, aktivasi kembali, dan reset.
- QA browser dijalankan dengan `scripts/verify-settings.mjs`, Chromium lokal, pada 320/390/768/1440 px dan landscape 844×390. Screenshot 390 px dan sheet preferensi diperiksa secara visual: daftar datar, nilai kanan, merah brand, sheet peach, tanpa overflow.
- QA browser lulus: roda gigi → Settings, profil/alamat/cabang/ketentuan/inbox → kembali ke Settings, kembali ke Account, preferensi sesudah reload, sheet bahasa, Escape, batal logout, dan logout terkonfirmasi hingga sesi terhapus. Tidak ada page error. Total cakupan tes otomatis setelah penambahan: 85 tes lulus.
