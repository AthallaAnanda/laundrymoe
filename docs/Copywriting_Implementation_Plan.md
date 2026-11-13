# Implementasi copywriting pelanggan LaundryMoe

Tanggal: 14 Oktober 2026 · Acuan: [`../copywriting-skill.md`](../copywriting-skill.md)

## Tujuan

Membuat teks pelanggan lebih akrab, jelas, dan berorientasi tindakan. Prioritas: informasi benar, pengguna memahami keadaan, lalu mengetahui langkah berikutnya. Nada promosi lebih ringan; pembayaran, kendala, dan ketentuan tetap lugas.

## Pelaksanaan per batch

| Batch | Cakupan | Status |
| --- | --- | --- |
| A | Harga, pembayaran, bukti pembayaran, tenggat, ketentuan | Selesai |
| B | Onboarding, masuk, alamat, titik jemput | Selesai |
| C | Layanan, pilihan jadwal, cara serah terima, review, sukses | Selesai |
| D | Kartu pesanan, detail, progres layanan, pembatalan, jadwal rutin | Selesai |
| E | Pusat bantuan, pencarian, laporan, klaim, perkembangan permintaan | Selesai |
| F | Beranda, akun, pengaturan, notifikasi, cabang, instalasi | Selesai |

## Inventaris perubahan

Tabel berikut mencatat perubahan editorial utama, konteks, sumber, dan keputusan implementasinya. Pesan yang sudah membantu tetap digunakan setelah pemeriksaan konteks; variasi state mengikuti matriks pelacakan di skill.

| Lokasi / elemen | Sebelum | Sesudah / keputusan |
| --- | --- | --- |
| `WelcomeScreen.tsx`, headline | Hey there! | Halo! |
| Welcome, manfaat masuk | Pesan jemput antar dan pantau cucianmu | Pesan jemput dan pantau cucianmu |
| Welcome, tombol telepon | Lanjutkan dengan nomor telepon | Pakai nomor telepon |
| `Onboarding.tsx`, area | Di mana kami menjemput? | Di mana kami jemput? |
| Onboarding, lewati area | Lewati | Pilih nanti |
| `PhoneOnboarding.tsx`, nomor | Berapa nomor teleponmu? | Pakai nomor teleponmu |
| Telepon, penjelas | Lanjutkan dengan kode untuk masuk atau daftar | Masuk atau daftar dengan kode demo 6 digit |
| Telepon, sheet kode | Masukkan kode 6 digit | Masukkan kode demo; label input tetap menjelaskan 6 digit |
| Telepon, minta ulang | Belum mendapat kode? / Kirim ulang | Perlu kode baru? / Buat kode baru |
| `Auth.tsx`, masuk | Selamat datang kembali. | Masuk ke LaundryMoe |
| Auth, daftar | Mulai hari yang lebih ringan. | Buat akun LaundryMoe |
| Auth, pemulihan demo | Periksa email pemulihan. | Cek kotak pesan demo; jelaskan tidak mengirim email nyata |
| Auth, tautan bantuan | Bantuan & FAQ | Pusat bantuan |
| `Addresses.tsx`, kosong | Belum ada alamat tersimpan | Belum ada alamat; manfaat menyimpan alamat disebut langsung |
| Alamat, tambah | Tambah alamat baru | Tambah alamat |
| `AddressForm.tsx`, judul | Alamat baru | Tambah alamat |
| Form, nama alamat | Label alamat (opsional) | Nama alamat (opsional) |
| Form, contoh input | Placeholder mengulang label | Contoh gedung, jalan, nomor, patokan, dan nama alamat |
| Form, label | Label terlihat saat terisi/fokus | Label selalu terlihat; contoh tetap terbaca saat fokus |
| Form, unit/lantai | Nomor rumah / Lantai | Status opsional dinyatakan sesuai validasi |
| Form, titik belum lengkap | Alamat tanpa titik akan diperiksa cabang | Pilih titik jemput untuk mengecek jangkauan sebelum memesan |
| `LocationPicker.tsx` | Titik penjemputan / Konfirmasi titik jemput | Titik jemput / Gunakan titik ini |
| Peta, instruksi | Penjelasan hanya pada footer | Instruksi geser peta juga tampil di header |
| `MapPicker.tsx`, izin | Izin lokasi ditolak | Lokasi perangkat belum diizinkan; pilih titik dengan menggeser peta |
| `Booking.tsx`, judul | Pesan Jemput | Pesan jemput |
| Booking, layanan | Pilih layanan, lalu isi perkiraan jumlahnya | Bisa pilih beberapa layanan; isi perkiraan berat atau jumlah |
| Booking, navigasi langkah | Lanjut ke layanan/penjemputan/ringkasan | Pilih layanan / Pilih jadwal / Cek pesanan |
| Booking, sukses | Penjemputan terjadwal | Jadwal jemput sudah dibuat; siapkan kantong dan cek pesanan |
| `BookingPickup.tsx`, serah terima | Cara serah terima | Cara menyerahkan cucian |
| Serah terima, pilihan | Serah langsung / Dititipkan | Serahkan ke kurir / Titip ke orang lain; nama ringkas tetap tersedia pada pilihan kecil |
| Booking, pengembalian | Setelah selesai | Cara menerima cucian |
| Booking, jadwal penuh | Slot penuh | Jadwal penuh |
| `RepeatOrderPicker.tsx` | Pesanan berulang | Jadwal rutin; pesanan berikutnya perlu dikonfirmasi |
| `CheckoutSummary.tsx` | Checkout | Cek pesanan; penjelas layanan, alamat, jadwal tampil di header |
| Checkout, kosong | Tambahkan perawatan | Pilih layanan |
| Checkout, harga | Harga final setelah ditimbang | Harga final mengikuti berat atau jumlah yang diperiksa di cabang |
| Checkout, belum dihitung semua | Layanan yang sudah dihitung | Biaya yang sudah dihitung; Subtotal sementara tetap dipakai |
| Checkout, autentikasi | Masuk untuk konfirmasi penjemputan | Masuk untuk melanjutkan |
| `PaySheet.tsx`, loading | Menyiapkan pembayaran | Menyiapkan pembayaran… |
| Pembayaran pending, tombol | Lanjutkan ke DOKU | Lanjutkan pembayaran |
| Pembayaran demo, penjelas | Mode prototype, QRIS dan VA simulasi | Simulasi pembayaran; tidak ada uang yang ditransaksikan |
| `DemoDokuCheckout.tsx` | Invoice / Lihat kuitansi | Nomor tagihan / Lihat bukti pembayaran |
| Pembayaran berhasil saat perawatan | Kami kabari setelah siap | Cek pembaruannya di Notifikasi |
| QRIS demo | QRIS simulasi untuk validasi alur | QRIS demo, bukan untuk pembayaran nyata |
| `ReceiptSheet.tsx`, layar dan unduhan | Kuitansi / Invoice / Saldo | Bukti pembayaran / Tagihan / Sisa tagihan |
| `OrderDetailsContent.tsx` | Slot jemput | Jadwal jemput |
| Rincian, pembayaran pending | Menunggu pembayaran | Belum terkonfirmasi |
| Rincian, total | Subtotal diketahui / Total | Subtotal sementara / Estimasi total / Total tagihan, sesuai kondisi |
| `data.ts`, badge | Menunggu pickup / Sedang diproses | Jemput terjadwal atau Kurir menuju alamat / Sedang dirawat |
| Kartu, pembayaran pending | Menunggu pembayaran | Belum terkonfirmasi; CTA Lanjutkan pembayaran |
| Timeline bersama | Menuju pickup / Dijadwalkan kirim | Kurir menuju alamat jemput / Pengantaran dijadwalkan |
| Tagline denim dan sepatu | Warna tetap pekat / upper | Perawatan untuk denim favoritmu / bagian atas |
| `Orders.tsx`, tab kosong | Semua dan Riwayat memakai pesan sama | Copy khusus Semua, Aktif, Riwayat, dan pencarian |
| `orderTracking.ts`, orang | Driver | Kurir |
| Pelacakan, perawatan | Pantau pengerjaan tiap layanan | Cek progres tiap layanan; pembaruan tersedia di Notifikasi |
| Pelacakan, layanan antar habis | Layanan antar gugur | Layanan antar tidak lagi tersedia; lunasi lalu ambil di cabang |
| Pelacakan, pembayaran pending | Pembayaran belum dikonfirmasi | Pembayaran belum terkonfirmasi; cek status dan batas pembayaran |
| Pelacakan, siap dan lunas | Cucian sudah siap | Siap diantar kembali; pilih jadwal pengantaran |
| `OrderTracking.tsx`, progres | Perawatan cucian | Progres tiap layanan, termasuk N dari M layanan sudah siap jika job tersedia |
| Pelacakan, tenggat | Bayar dalam N / layanan antar berakhir | Lunasi dalam N; tanggal/jam WIB dan awal hitungan 24 jam dijelaskan |
| Pelacakan, dokumen | Lihat invoice & rincian / kuitansi | Lihat rincian tagihan / bukti pembayaran |
| `CourierMap.tsx`, teks/aksesibilitas | Posisi driver / lokasi driver live | Lokasi kurir / lokasi kurir diperbarui |
| `Fulfillment.tsx`, prasyarat | Masih berhak delivery | Semua layanan siap, tagihan lunas, layanan antar masih tersedia |
| Pengambilan | Tampilkan kode ambil | Lihat kode ambil; tindakan tetap hanya menampilkan kode |
| `CancelOrderSheet.tsx` | Yakin batalkan? / Ya, batalkan / Tetap pesan | Batalkan pesanan? / Batalkan pesanan / Tetap lanjutkan |
| Pembatalan/jadwal, alasan | Dikunci untuk pelaksanaan | Masuk jadwal pelaksanaan kurir; hubungi cabang |
| `OrderDetail.tsx`, jadwal rutin | Pengulangan | Jadwal rutin pada judul dan tombol |
| `Help.tsx`, nama tujuan | Bantuan & FAQ / Help Center | Pusat bantuan |
| Bantuan, pencarian | Cari, mis. pembayaran atau klaim | Cari topik, misalnya pembayaran |
| Bantuan, menu klaim terlambat | Ajukan eskalasi klaim | Ajukan peninjauan lanjutan |
| `ReportIssue.tsx`, sukses | Terima kasih! | Laporanmu / Klaimmu / Pengajuanmu sudah terkirim, sesuai alur |
| Laporan, langkah berikutnya | Kembali ke Help Center sebagai CTA utama | Lihat permintaan bantuan sebagai CTA utama |
| Klaim, penjelas | Refund mengikuti investigasi petugas | Pengembalian dana mengikuti hasil pemeriksaan tim kami |
| Klaim terlambat | Diteruskan sebagai eskalasi | Bisa meminta peninjauan lanjutan setelah 48 jam |
| Foto | Foto bukti / Unggah foto | Foto bukti (opsional) / Pilih foto |
| `RequestTracking.tsx` | Permintaan bantuan saya / Klaim/refund | Permintaan bantuan / Klaim |
| Status permintaan | Diajukan / Refund disetujui / Refund selesai | Terkirim / Pengembalian dana disetujui / Dana sudah dikembalikan |
| Pengajuan ditolak | Penjelas generik permintaan selesai | Pengajuan tidak disetujui; lihat alasan pada riwayat |
| `helpContent.ts`, pertanyaan | Kalimat prosedural panjang | Masalah pengguna, seperti Kurir belum datang dan Cucian saya hilang atau rusak |
| Pencarian bantuan | Istilah lama ada pada teks tampil | Istilah lama invoice, refund, driver dipertahankan sebagai kata kunci pencarian |
| `Home.tsx`, pesanan aktif | Tenang, kami urus. | Pesanan aktifmu, sesuai juga untuk kondisi bermasalah |
| Promo Beranda | Promo dibawa ke pesanan saat checkout | Pilih promo untuk pesanan; syarat dicek sebelum konfirmasi |
| `HomePromos.tsx`, sepatu | Sol, upper, tali / Lihat perawatan | Sol, bagian atas, tali / Lihat layanan sepatu |
| `Account.tsx`, tamu | Pengalaman memesan lebih personal | Masuk untuk pesan jemput dan lihat perkembangan cucian |
| Akun, bantuan | Help Center / perlu info | Pusat bantuan / perlu balasan |
| `Profile.tsx`, sukses | Profil berhasil disimpan | Profil sudah disimpan di browser ini |
| `Settings.tsx` | Invoice / inbox demo | Tagihan / kotak notifikasi aplikasi demo |
| Keluar dari akun | Ya, keluar | Keluar; Tetap masuk sebagai pilihan lain |
| `Inbox.tsx`, kosong | Semua tenang di sini | Belum ada notifikasi; pesanan, pembayaran, bantuan disebut |
| `Branches.tsx` | Cabang kami / pin / outlet | Cabang LaundryMoe / titik jemput / cabang |
| `InstallGuide.tsx` | Cucian beres, satu ketukan saja | Lebih mudah dari layar utama; tidak menjanjikan seluruh tugas selesai satu ketukan |
| `Info.tsx`, instalasi | Pasang aplikasi | Pasang LaundryMoe |
| `LegalContent.tsx`, tautan | Buka Bantuan & FAQ | Buka Pusat bantuan |
| `legalContent.ts` | Invoice, refund, layanan antar gugur | Tagihan, pengembalian dana, layanan antar tidak lagi tersedia |
| `App.tsx`, offline | Offline, data demo terakhir | Kamu sedang offline; data demo terakhir bisa dilihat, konfirmasi perlu koneksi |
| Dialog melanjutkan pesanan | Simpan alamat dari draft? | Simpan alamat ini? |
| `prototype.ts`, notifikasi | Nama tindakan operasional dari staf | Judul/deskripsi status pelanggan, atau perkembangan klaim |
| Notifikasi klaim/laporan | Klaim diterima / Laporan bantuan diterima | Klaimmu / Laporanmu sudah terkirim, disertai tujuan melihat tanggapan |
| Notifikasi harga | Harga final dan invoice terbit | Tagihanmu sudah tersedia; bayar sebelum cucian diserahkan |
| `store.ts`, notifikasi demo | Invoice, parameter demo | Tagihan, aturan demo; tenggat dihitung dari seluruh cucian siap |
| `payments/reconcile.ts`, error | Tidak sesuai invoice pesanan | Tidak sesuai tagihan pesanan; muat ulang untuk memeriksa |

## Keputusan implementasi dan kompatibilitas

- Nama katalog layanan, ID, enum status, nilai alasan bantuan/klaim, dan kode promo tetap menjadi sumber identitas data. Copy tampilan tidak mengganti nilai yang diperlukan untuk memvalidasi laporan atau mencocokkan rincian biaya.
- Riwayat laporan, keputusan staf, alasan pembatalan, catatan pelanggan, dan notifikasi yang sudah tersimpan tetap merupakan teks historis. Copy baru berlaku untuk tampilan status, seed baru, dan peristiwa yang dihasilkan setelah perubahan.
- Kondisi pembayaran, pengantaran, pembatalan, dan klaim tetap mengikuti modul aturan. Copy tidak menambah kanal pengiriman pesan atau menjanjikan kompensasi otomatis.
- `TopBar` menerima properti `sub`, tetapi tidak merendernya. Penjelas review pesanan dan titik jemput ditempatkan sebagai konten header supaya benar-benar terlihat.
- Label form alamat dibuat selalu terlihat dengan layout yang dapat membungkus. Ini mendukung contoh input baru tanpa membuat pengguna kehilangan nama isian saat kosong.
- `displayText.ts` tetap menormalkan sebagian tanda baca pada teks yang menggunakannya. Rentang jadwal yang tampil sebagai “sampai” diperiksa pada browser. Loading baru pada tombol/teks langsung menggunakan elipsis tanpa melewati normalisasi ini.
- `Services.tsx` dan `AccountSetup.tsx` ditinjau; copy yang sudah fungsional dipertahankan. AccountSetup memakai komponen alamat dan titik jemput yang telah diperbarui.
- `Claims.tsx` dan `Subscriptions.tsx` adalah layar lama yang bukan rute utama pelanggan pada `App.tsx`. Alur aktif klaim memakai Pusat bantuan dan Permintaan bantuan; jadwal rutin memakai booking serta detail pesanan.

## Verifikasi

### Tes otomatis

- `npm run build`: lulus; TypeScript, bundling Vite, dan pembuatan app shell PWA.
- `npm test`: seluruh 106 tes dari 14 file lulus, mencakup akun, booking, pembatalan, pembayaran, bantuan, klaim, riwayat permintaan, pelacakan, alur operasional, dan PWA.
- Assertion yang menyebut “dikunci” atau “invoice” pada error terkait diperbarui mengikuti istilah baru. Pemeriksaan penolakan, hak akses, dan perubahan state tetap dipertahankan.
- Tes pencarian bantuan ditambah dengan sinonim `invoice`, `refund`, dan `driver` untuk menjaga kemampuan menemukan informasi setelah istilah tampilan berubah.

### Browser Chromium

48 pemeriksaan layar/alur: 16 titik pada masing-masing lebar **320, 390, dan 768 px**:

1. Sambutan.
2. Beranda.
3. Daftar pesanan.
4. Pelacakan perawatan.
5. Tagihan.
6. Pilihan metode pembayaran.
7. Pembayaran demo berhasil.
8. Bukti pembayaran.
9. Pusat bantuan.
10. Pencarian bantuan tanpa hasil.
11. Laporan berhasil dikirim.
12. Daftar permintaan bantuan.
13. Form tambah alamat.
14. Pemilihan layanan.
15. Review pesanan dengan berat belum diketahui.
16. Pemesanan berhasil.

Alur pembayaran dan laporan dijalankan melalui UI. Pemesanan melewati alamat, pilihan layanan, jadwal, persetujuan, dan konfirmasi. Pemeriksaan memastikan tidak ada overflow horizontal pada dokumen dan tidak ada page error pada rangkaian tersebut. Label form serta kata kunci pencarian lama diperiksa di DOM.

18 pemeriksaan tambahan pada lebar **390 px**, dengan fixture state lokal terkontrol:

- Jemput terjadwal, kurir menjemput, cucian dijemput, pemeriksaan.
- Sebagian layanan siap: “1 dari 2 layanan sudah siap”.
- Siap belum lunas, pending, dan lunas.
- Antar dijadwalkan dan sedang diantar.
- Ambil di cabang dan batas pembayaran antar lewat.
- Penjemputan/pengantaran terkendala.
- Serah terima selesai dan pesanan dibatalkan.
- Instalasi dan ketentuan harga/tagihan.

Screenshot diperiksa untuk form alamat 320 px, review 320 px, pelacakan 320 px, daftar pesanan 390 px, daftar permintaan 320 px, sukses laporan 320 px, pembayaran berhasil 320 px, serta kondisi layanan sebagian siap dan tenggat lewat 390 px.

Pemeriksaan tambahan lewat UI pada 320 px: pengiriman klaim 1 jam sejak serah terima dan pengajuan peninjauan lanjutan setelah 49 jam, masing-masing sampai pesan sukses yang sesuai. Nama serta alamat panjang juga diperiksa setelah reload. Daftar alamat diperbesar memakai CSS zoom 125%, lalu diperiksa lewat screenshot dan ukuran dokumen; teks membungkus tanpa overflow horizontal.

### Batas cakupan verifikasi

Pengaturan pembesaran teks khusus browser dan pembaca layar belum diuji; pembesaran yang diperiksa memakai CSS zoom. Balasan informasi tambahan, pembatalan, serta offline dicakup tes perilaku yang ada; bukan seluruhnya diulang melalui UI browser. Peta dapat bergantung pada layanan eksternal. Pembayaran yang diperiksa lewat browser adalah simulasi lokal, bukan transaksi DOKU produksi.

## Hasil

Copy pelanggan kini memakai istilah utama yang konsisten, status dan langkah berikutnya lebih spesifik, pesan transaksi mempertahankan syarat yang diperlukan, serta bantuan menggunakan bahasa masalah pengguna. Dokumen skill tetap menjadi acuan perubahan berikutnya.
