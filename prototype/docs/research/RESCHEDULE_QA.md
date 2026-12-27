# Polish jadwal ulang penjemputan

## Desain dan interaksi

- Sheet berjudul **Ubah jadwal jemput** dengan ringkasan jadwal saat ini.
- Tanggal dan jam dipilih terpisah. Kalender memakai komponen `BookingDatePicker`, dengan grid empat kolom yang menampilkan seluruh rentang pemesanan dalam dua baris.
- Tanggal dan jam tersimpan dipilih ketika sheet dibuka. Pilihan diberi border merah, latar lembut, dan tanda centang pada jam.
- Pergantian tanggal mempertahankan jam yang dipilih jika tersedia; pengguna memilih ulang jam ketika pilihan itu tidak tersedia di tanggal baru.
- Slot berasal dari cabang pesanan dan menggunakan kapasitas aktual, termasuk tambahan unit layanan bed. Tanggal tanpa jam tersedia dinonaktifkan.
- Ringkasan **Jadwal baru** dan tombol **Simpan jadwal baru** berada pada footer terpisah dari konten yang bisa digulir. Tombol aktif hanya untuk perubahan yang valid.
- Menutup sheet membuang pilihan yang belum disimpan. Error penyimpanan tampil di sheet tanpa menutup pilihan pengguna.
- Perubahan ketersediaan dan dispatch lock ketika sheet terbuka langsung menonaktifkan penyimpanan.

## Verifikasi

- `npm run build`: lulus.
- `scripts/verify-tracking.mjs`: 11 kelompok regression browser lulus.
- QA khusus penjadwalan ulang melalui Playwright/Chromium lokal: 7 kelompok lulus, tanpa JavaScript page errors.
  1. Pemilihan tanggal/jam, ringkasan, dan footer responsive pada 320×640, 390×844, 768×1024, 1440×900, serta landscape 844×390.
  2. Menutup tanpa menyimpan tidak mengubah pesanan; membuka ulang menginisialisasi pilihan dari jadwal tersimpan.
  3. Penyimpanan memperbarui tracking dan timestamp canonical `pickupAt`; pilihan baru terlihat ketika dibuka ulang.
  4. Kegagalan offline mempertahankan pilihan serta menampilkan error.
  5. Perubahan slot saat sheet terbuka menonaktifkan tanggal/jam yang tidak tersedia.
  6. Dispatch lock saat mengedit menonaktifkan simpan tanpa mutasi jadwal.
  7. Tidak ada JavaScript page errors.

## Hasil visual

Direktori: `docs/design-references/reschedule-qa/`.

- `01-current-schedule.png`: jadwal awal terpilih dan simpan nonaktif.
- `02-new-schedule.png`: pilihan tanggal/jam baru, ringkasan, serta tombol aktif.
- `03-responsive-320.png`, `03-responsive-1440.png`: tampilan responsive.
- `04-unavailable.png`: pilihan yang tidak lagi tersedia.
- `results.json`: hasil QA khusus penjadwalan ulang.

Komponen: `src/components/PickupRescheduleSheet.tsx`. Styling: `src/reschedule.css`.
