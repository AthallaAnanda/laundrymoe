# Welcome, login/register dan splash LaundryMoe

Referensi: gambar lokal `LaundryMoe welcome and login screen.png` dan `LaundryMoe red splash with loading dots.png` dari folder Downloads.

## Implementasi

- Welcome memakai foto laundry yang dipotong dari bagian foto referensi, disimpan sebagai WebP lokal. Teks, logo dan tombol merupakan elemen UI interaktif.
- Hero foto, judul putih, panel putih, banner logo merah dan tombol berbentuk pil mengikuti komposisi referensi. Warna panel dikembalikan ke putih sesuai koreksi pengguna.
- Pilihan autentikasi mengikuti integrasi yang tersedia: nomor telepon, kata sandi, dan akun demo. Provider sosial pada referensi belum terintegrasi.
- Welcome digunakan pada onboarding dan pintu masuk akun. Form telepon, registrasi dan kata sandi memakai panel putih serta logo resmi yang sama.
- Splash memakai latar merah, banner gelap, animasi masuk logo, breathing ringan, dan dots putih–kuning. Pergantian ke welcome menunggu durasi minimum serta decode foto; splash tetap opaque agar tidak menampilkan white flash. Reduced motion menonaktifkan animasi dan mempercepat transisi. Analisis: `STARTUP_FRAME_QA.md`.
- Area layanan bisa dipilih dari welcome. Lewati membuka home tamu.

## Verifikasi

- Build produksi lulus.
- `npm test` lulus, termasuk autentikasi dan cache offline untuk foto welcome baru.
- `scripts/verify-onboarding.mjs`: 16 kelompok browser QA lulus, mencakup OTP, registrasi, pemilihan area, navigasi kembali, login pengguna lama dan layout responsive.
- QA tambahan memverifikasi animasi splash, reduced motion, masuk dari halaman Akun, registrasi kata sandi dan login ulang. Tidak ada JavaScript page errors.
- Ukuran diuji: 320×640, 390×844, 768×1024, 1440×900 dan landscape 844×390.

Screenshot: `docs/design-references/onboarding-qa/welcome-splash/`.

- `01-splash-animated.png`
- `02-welcome.png`
- `03-password-login.png`
- `04-password-register.png`
