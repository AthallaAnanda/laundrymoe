# Spesifikasi User Story dan Kriteria Penerimaan PWA LaundryMoe

> Pembaruan alur harga dan pembayaran: [kontrak terbaru](api/PAYMENTS.md) menjadi acuan untuk harga final otomatis setelah penimbangan, pembayaran hanya DOKU, dan tenggat layanan antar 24 jam sejak seluruh cucian siap. Bagian persetujuan harga, pembayaran outlet, dan batas 72 jam di bawah merupakan rancangan sebelumnya.

| Elemen | Nilai |
|---|---|
| Kode dokumen | LM-UR-001 |
| Versi | 1.0 |
| Tanggal | 9 Oktober 2026 |
| Dokumen acuan | LM-SI-001, Spesifikasi Implementasi dan Operasi PWA LaundryMoe, versi 2.0 |
| Kedudukan | Rincian persyaratan turunan untuk implementasi dan penerimaan |
| Lingkup | Seluruh fungsi rilis operasional dasar, penerimaan, dan operasi produksi |
| Riwayat revisi | Versi 1.0: penyusunan hierarki Feature, User Story, dan Acceptance Criteria |

## 1. Penggunaan dokumen

Dokumen ini menetapkan 37 feature, 263 user story, dan 967 acceptance criteria. Setiap user story mempunyai satu feature induk. Setiap acceptance criterion mempunyai satu user story induk. ID menjadi acuan tetap bagi issue pengembangan, desain antarmuka, pengujian, UAT, dan catatan perubahan.

Kata kunci **As a**, **I want**, **so that**, **Given**, **When**, dan **Then** dipertahankan sesuai format yang diminta. Isi persyaratan menggunakan Bahasa Indonesia. *Given* menyatakan kondisi awal, *When* menyatakan tindakan atau kejadian, dan *Then* menyatakan hasil yang harus dapat diamati. Skenario terpisah harus diuji secara terpisah. Kalimat Then yang memuat beberapa hasil mewajibkan seluruh hasil tersebut terpenuhi.

Feature menjelaskan kapabilitas aplikasi. User Story menjelaskan kebutuhan satu aktor. Acceptance Criteria menjelaskan perilaku teruji, termasuk kondisi normal, validasi, kewenangan, kegagalan, waktu, konkurensi, dan pengulangan. User story teknis memakai aktor System Operator karena penguatan operasi menjadi kebutuhan pengelola layanan.

Struktur pengendalian identitas, versi, keterlacakan, verifikasi, validasi, dan rekaman penerimaan mengikuti tata kelola dokumen acuan yang mengadopsi prinsip ISO 9001:2015, ISO/IEC/IEEE 29148:2018, CMMI, dan ITIL 4. Hierarki backlog dan Given–When–Then adalah format internal spesifikasi ini. Penyusunan backlog bukan pernyataan sertifikasi atau bukti bahwa implementasi sudah lulus pengujian.

### 1.1 Aturan penggunaan dalam pengembangan

1. Gunakan ID user story sebagai referensi tugas. Implementasi satu cerita mencakup seluruh AC cerita itu serta pengendalian lintas fungsi yang relevan.
2. Pecah cerita menjadi tugas antarmuka, application action, database, policy, job, dan pengujian bila diperlukan. Tugas teknis tetap menautkan ID induk.
3. Jalankan skenario pada PostgreSQL/PostGIS dan kanal vendor yang sesuai. Perilaku browser dan perangkat diuji pada matriks perangkat penerimaan.
4. Rekam hasil, penguji, tanggal, versi rilis, bukti, dan temuan pada setiap AC. AC lulus setelah semua hasil Then terbukti.
5. Uji otomatis tidak menggantikan UAT peran, rekonsiliasi dana, atau drill restore.
6. Perubahan persyaratan memakai revisi dokumen dan alasan yang tercatat. ID yang tidak lagi berlaku diarsipkan dan tidak digunakan kembali untuk kebutuhan lain.

### 1.2 Ketentuan lintas fungsi

- Seluruh halaman, API, pencarian, ekspor, media, dan pekerjaan latar belakang menerapkan permission, scope cabang, ownership, assignment, dan guard domain. Visibilitas menu tidak menjadi pengganti otorisasi server.
- Seluruh mutasi yang dapat diulang memakai idempotency; objek versi memakai expected_version. Konflik tidak menimpa histori atau perubahan sah.
- Aksi yang memerlukan bukti belum berhasil sebelum media available atau alternatif yang sah telah ditelaah.
- Perubahan bisnis, audit sensitif, dan outbox disimpan atomik. Receipt, custody, serta histori keuangan tidak dihapus untuk mengoreksi transaksi.
- Waktu kejadian disimpan UTC dan ditampilkan Asia/Jakarta pada baseline. Batas waktu dinilai dari waktu server serta snapshot kebijakan, termasuk jeda readiness yang sah.
- Angka tarif, alamat, rekening, durasi retensi, dan kontak produksi berasal dari parameter aktual yang disahkan. Angka contoh tidak dipakai sebagai data produksi.

### 1.3 Aktor

| Aktor | Lingkup kebutuhan |
|---|---|
| Pengunjung | Informasi publik dan awal wizard sebelum autentikasi |
| Pelanggan | Akun, alamat, pesanan, persetujuan, pembayaran, penyerahan, notifikasi, dan klaim milik sendiri |
| Branch Admin | Pengendalian pesanan, dispatch, pembayaran manual, rekonsiliasi, handover cabang, dan klaim pada cabang penetapan |
| Laundry Operator | Intake, inspeksi, pekerjaan, QC, rework, dan kemasan pada cabang penetapan |
| Courier | Batch serta kunjungan yang ditugaskan, navigasi, attempt, dan custody operasional |
| Owner | Data strategis, akses staf, kebijakan, pengesahan finansial, serta pengawasan lintas cabang |
| System Operator | Konfigurasi, keamanan teknis, monitoring, insiden, rilis, dan recovery tanpa hak finansial otomatis |

## 2. Indeks feature

| Feature | Kapabilitas | Perjalanan | Tahap acuan | User Story | AC |
|---|---|---|---|---:|---:|
| F01 | Informasi publik, katalog, dan bantuan | J01 Penemuan layanan | R1 | 5 | 16 |
| F02 | Pendaftaran dan autentikasi pelanggan | J02 Akun pelanggan | R1 | 7 | 28 |
| F03 | Alamat, peta, geolokasi, dan cakupan | J03 Penetapan lokasi | R2 | 6 | 24 |
| F04 | Wizard pemesanan layanan | J04 Pemesanan | R2 | 8 | 32 |
| F05 | Pesanan pelanggan, riwayat, dan perubahan | J05 Pemantauan pesanan | R2 | 7 | 28 |
| F06 | Identitas staf dan RBAC | J10 Pengendalian akses | R1 | 8 | 32 |
| F07 | Workspace Admin dan pengendalian pesanan | J11 Pengendalian cabang | R2 | 4 | 16 |
| F08 | Kalender, slot, dan reservasi kapasitas | J12 Perencanaan jadwal | R2 | 4 | 16 |
| F09 | Batch, armada, dan dispatch | J13 Dispatch | R2 | 5 | 20 |
| F10 | Tugas kurir dan navigasi Google Maps | J14 Navigasi kurir | R2 | 4 | 16 |
| F11 | Pickup, attempt, dan custody kurir | J15 Penjemputan | R2 | 6 | 23 |
| F12 | Intake dan inspeksi aktual | J16 Inspeksi | R3 | 5 | 20 |
| F13 | Versi harga dan persetujuan pelanggan | J17 Persetujuan harga | R3 | 5 | 20 |
| F14 | Pekerjaan produksi per layanan | J18 Produksi | R3 | 4 | 16 |
| F15 | QC, rework, pengemasan, dan kesiapan | J19 Mutu dan kesiapan | R3 | 6 | 24 |
| F16 | Invoice, saldo, dan koreksi keuangan | J20 Tagihan | R3 | 5 | 20 |
| F17 | Checkout DOKU dan status pelanggan | J21 Pembayaran gateway | R3 | 6 | 24 |
| F18 | Webhook DOKU dan penerimaan dana | J22 Verifikasi gateway | R3 | 4 | 16 |
| F19 | Pembayaran outlet dan maker-checker | J23 Pembayaran outlet | R3 | 4 | 16 |
| F20 | Rekonsiliasi Smartlink manual | J24 Rekonsiliasi POS | R3 | 5 | 20 |
| F21 | Settlement dan biaya DOKU | J25 Rekonsiliasi settlement | R4 | 4 | 16 |
| F22 | Kelayakan penyerahan dan deadline pembayaran | J26 Kelayakan penyerahan | R3 | 5 | 20 |
| F23 | Delivery, pengambilan cabang, dan pengembalian | J27 Penyerahan barang | R3 | 6 | 24 |
| F24 | Klaim pelanggan, bantuan, dan investigasi | J28 Klaim dan layanan bantuan | R4 | 5 | 20 |
| F25 | Refund dan kompensasi terkendali | J29 Penyelesaian finansial | R4 | 5 | 20 |
| F26 | Inbox dan pengiriman notifikasi | J30 Komunikasi transaksi | R3 | 4 | 16 |
| F27 | Laporan, indikator, ekspor, dan audit | J31 Pengawasan usaha | R4 | 5 | 20 |
| F28 | CRUD umum dan siklus hidup data induk | J32 Pengelolaan data induk | R1 | 5 | 20 |
| F29 | CRUD khusus setiap kelompok data induk | J32 Pengelolaan data induk | R1 | 80 | 240 |
| F30 | PWA, konektivitas, dan aksesibilitas | J33 Penggunaan perangkat | R2 | 5 | 20 |
| F31 | Media privat dan bukti operasional | J34 Bukti digital | R1 | 4 | 16 |
| F32 | Keamanan aplikasi dan konsistensi transaksi | J35 Integritas sistem | R1 | 5 | 20 |
| F33 | Pemantauan teknis dan pemeriksaan harian | J36 Pemantauan layanan | R4 | 5 | 20 |
| F34 | Backup, restore, dan kesiapan pemulihan | J37 Pemulihan layanan | R4 | 4 | 16 |
| F35 | Insiden, masalah, dan permintaan layanan | J38 Pengelolaan layanan | R4 | 5 | 20 |
| F36 | Perubahan, rilis, dan baseline konfigurasi | J39 Pengendalian perubahan | R1 | 5 | 20 |
| F37 | Parameter produksi, UAT, dan peluncuran cabang | J40 Penerimaan implementasi | R4 | 3 | 12 |

Tahap R1 sampai R4 menunjukkan lokasi implementasi pada roadmap dokumen acuan. Semua kebutuhan termasuk lingkup rilis dasar. Persyaratan keamanan dan pemulihan harus terpenuhi sebelum pilot, meskipun diperiksa secara menyeluruh pada R4. R5 adalah pilot satu cabang dan R6 adalah perluasan empat cabang. Tahap bukan tanggal atau komitmen durasi.

## 3. Perjalanan pengguna dan batas fungsi

| Perjalanan | Urutan feature utama | Hasil akhir |
|---|---|---|
| Pelanggan, alur normal | F01 → F02 → F03 → F04 → F05 → F11 → F12 → F13 → F14 → F15 → F16 → F17/F19 → F22 → F23 | Barang diserahkan dengan saldo nol, bukti lengkap, dan custody selesai |
| Pelanggan, perubahan harga | F12 → F13 → F05 | Keputusan terikat versi, revisi atau disposition jelas |
| Pelanggan, klaim | F23 → F24 → F25 → F26 | Keputusan dan seluruh tindakan selesai dengan bukti |
| Admin cabang | F06 → F07 → F08 → F09 → F11/F12 → F19/F20/F21 → F22/F23 → F24 | Kendala, kapasitas, dana, dan custody terkendali |
| Operator | F06 → F12 → F13 → F14 → F15 | Seluruh line aktif lulus QC dan packed |
| Kurir | F06 → F09 → F10 → F11/F23 | Kunjungan serta perpindahan custody dicatat dengan bukti |
| Owner | F06 → F28/F29 → F25 → F27 → F37 | Akses, konfigurasi, finansial, dan penerimaan terkendali |
| Pengelola sistem | F31/F32 → F33 → F34 → F35 → F36 → F37 | Layanan terpantau, rilis terlacak, dan recovery terbukti |

Notifikasi F26, media F31, PWA F30, audit F27, dan konsistensi F32 berlaku pada perjalanan yang memerlukannya. Tanda panah menunjukkan urutan proses, bukan keharusan pembayaran terjadi setelah produksi. Pembayaran dapat dilakukan setelah invoice sah dan sebelum penyerahan. Pengerjaan dapat dimulai sebelum lunas setelah harga sah serta consent wajib selesai.

Pemesanan memakai wizard layanan dengan beberapa line, alamat dan cabang sebelum slot, serta aktual setelah inspeksi. Mesin mandiri bersifat informasional. Pembukuan lengkap, penggajian, pengadaan, persediaan bahan, langganan, optimasi rute otomatis, GPS terus-menerus, pengantaran sebagian, otomasi WhatsApp, dan API Smartlink tidak termasuk fungsi rilis dasar.

## 4. Feature, User Story, dan Acceptance Criteria

### F01. Informasi publik, katalog, dan bantuan

Menyediakan informasi layanan dan cabang sebelum pelanggan membuat pesanan.

**Perjalanan:** J01 Penemuan layanan. **Halaman:** PUB-01, PUB-02, PUB-03, PUB-04, PUB-05, PUB-06. **Tahap:** R1.

**Persyaratan feature:** FR04, FR05, FR21. **Aturan bisnis:** BR01, BR03, BR09.

#### US-F01-01. Beranda dan tindakan Pesan Jemput

As a Pengunjung, I want melihat ringkasan layanan dan membuka Pesan Jemput, so that saya dapat memulai pemesanan dengan memahami prosesnya.

**Persyaratan terkait:** FR04, FR05, FR21.

**AC-F01-01-01: Normal**

- **Given** beranda dapat diakses tanpa masuk akun.
- **When** saya membuka beranda.
- **Then** sistem menampilkan layanan antar-jemput dan tindakan Pesan Jemput yang menuju wizard alamat.

**AC-F01-01-02: Navigasi**

- **Given** saya menggunakan layar ponsel.
- **When** saya membuka menu publik.
- **Then** Layanan, Cabang, Cara Kerja, Bantuan, Ketentuan, dan Privasi dapat dibuka tanpa akun.

**AC-F01-01-03: Kondisi kosong**

- **Given** belum ada katalog antar-jemput aktif.
- **When** saya membuka beranda.
- **Then** sistem menjelaskan ketidaktersediaan layanan dan menyediakan kontak bantuan tanpa menawarkan pemesanan yang tidak dapat dipenuhi.

#### US-F01-02. Katalog dan dasar harga cabang

As a Pengunjung, I want membaca layanan serta tarif cabang yang berlaku, so that saya memahami satuan, biaya, dan ketentuan layanan.

**Persyaratan terkait:** FR04, FR05, FR21.

**AC-F01-02-01: Normal**

- **Given** cabang telah dipilih dan tarifnya aktif.
- **When** saya membuka katalog.
- **Then** sistem menampilkan layanan kiloan dan satuan, satuan harga, minimum, pembulatan, biaya pasti, masa berlaku, dan perkiraan durasi dari versi aktif.

**AC-F01-02-02: Validasi**

- **Given** cabang belum diketahui.
- **When** saya membuka daftar layanan.
- **Then** sistem meminta pilihan cabang atau pemeriksaan alamat sebelum menampilkan tarif khusus cabang.

**AC-F01-02-03: Batas waktu**

- **Given** versi tarif baru mulai berlaku pada waktu yang ditetapkan.
- **When** saya memuat ulang katalog.
- **Then** sistem memakai versi yang berlaku pada waktu server tanpa interval aktif yang ambigu.

**AC-F01-02-04: Batas layanan**

- **Given** cabang menyediakan mesin mandiri.
- **When** saya melihat layanan mesin mandiri.
- **Then** informasi jam dan lokasi dapat dibaca tetapi layanan tersebut tidak dapat ditambahkan ke pesanan antar-jemput.

#### US-F01-03. Direktori cabang

As a Pengunjung, I want menemukan lokasi, jam operasional, dan kontak resmi cabang, so that saya dapat menghubungi atau mengunjungi cabang yang benar.

**Persyaratan terkait:** FR04, FR05, FR21.

**AC-F01-03-01: Normal**

- **Given** cabang aktif memiliki informasi yang telah diterbitkan.
- **When** saya membuka detail cabang.
- **Then** sistem menampilkan alamat, pin, zona waktu, kalender operasional, dan kontak resmi cabang.

**AC-F01-03-02: Pengecualian**

- **Given** tile peta gagal dimuat.
- **When** saya membuka detail cabang.
- **Then** alamat tekstual, jam buka, dan kontak tetap tersedia dengan pesan bahwa peta tidak dapat dimuat.

**AC-F01-03-03: Status**

- **Given** cabang tidak menerima pesanan baru.
- **When** saya membuka direktori.
- **Then** status ketersediaan dijelaskan dan cabang tidak ditawarkan untuk konfirmasi pesanan baru.

#### US-F01-04. Panduan proses dan FAQ

As a Pengunjung, I want membaca cara kerja dan jawaban atas kendala umum, so that saya memahami inspeksi, pembayaran, dan penyerahan.

**Persyaratan terkait:** FR04, FR05, FR21.

**AC-F01-04-01: Normal**

- **Given** panduan aktif telah diterbitkan.
- **When** saya membuka Cara Kerja.
- **Then** urutan alamat, layanan, slot, pickup, inspeksi, harga final, pengerjaan, pembayaran, dan penyerahan dijelaskan.

**AC-F01-04-02: Isi**

- **Given** ketentuan harga dan penyerahan berlaku.
- **When** saya membaca FAQ.
- **Then** panduan menjelaskan berat perkiraan opsional, harga final setelah inspeksi, pembayaran sebelum penyerahan, dan batas hak delivery sesuai kebijakan.

**AC-F01-04-03: Bantuan**

- **Given** jawaban FAQ belum menyelesaikan kendala saya.
- **When** saya memilih kontak bantuan.
- **Then** sistem menampilkan kontak resmi cabang dan konteks pesanan hanya jika saya berhak mengaksesnya.

#### US-F01-05. Ketentuan layanan dan privasi yang berlaku

As a Pengunjung, I want membaca versi ketentuan dan pemberitahuan privasi, so that saya mengetahui kewajiban serta penggunaan data saya.

**Persyaratan terkait:** FR04, FR05, FR21.

**AC-F01-05-01: Normal**

- **Given** versi konten legal telah diterbitkan.
- **When** saya membuka Ketentuan atau Privasi.
- **Then** sistem menampilkan isi, nomor versi, dan tanggal berlaku yang dapat dibaca pada ponsel.

**AC-F01-05-02: Histori**

- **Given** pesanan saya memakai versi ketentuan lama.
- **When** saya membuka ketentuan dari detail pesanan.
- **Then** sistem menampilkan versi yang diterima ketika pesanan dikonfirmasi.

**AC-F01-05-03: Validasi**

- **Given** dokumen legal produksi belum dikonfigurasi.
- **When** pemeriksaan kesiapan peluncuran dijalankan.
- **Then** sistem mencatat parameter belum lengkap dan tidak menyatakan layanan produksi siap.

### F02. Pendaftaran dan autentikasi pelanggan

Mengelola identitas pelanggan, pemulihan, keamanan akun, dan sesi.

**Perjalanan:** J02 Akun pelanggan. **Halaman:** ACC-01, CUS-09. **Tahap:** R1.

**Persyaratan feature:** FR01, NFR03, NFR05. **Aturan bisnis:** BR25.

#### US-F02-01. Pendaftaran pelanggan

As a Pelanggan, I want mendaftar dengan nama, nomor telepon, dan kata sandi, so that saya memiliki akun untuk memesan dan melihat riwayat.

**Persyaratan terkait:** FR01, NFR03, NFR05.

**AC-F02-01-01: Normal**

- **Given** saya belum memiliki akun dan isian valid.
- **When** saya mengirim formulir pendaftaran.
- **Then** sistem menormalisasi nomor, menyimpan kata sandi sebagai hash, dan membuat akun pelanggan tanpa hak staf.

**AC-F02-01-02: Validasi**

- **Given** nomor yang sama ditulis dalam format lokal dan internasional.
- **When** pendaftaran kedua dikirim.
- **Then** sistem mengenali identitas nomor yang sama dan tidak membuat akun duplikat.

**AC-F02-01-03: Validasi**

- **Given** bidang wajib atau kata sandi tidak memenuhi aturan formulir.
- **When** saya mengirim pendaftaran.
- **Then** sistem memberikan kesalahan per bidang tanpa menyimpan akun parsial atau menampilkan kata sandi di log.

**AC-F02-01-04: Keamanan**

- **Given** pendaftaran hanya memakai nomor dan kata sandi.
- **When** akun dibuat.
- **Then** nomor tidak diberi status terverifikasi tanpa proses verifikasi yang sah.

#### US-F02-02. Masuk akun pelanggan

As a Pelanggan, I want masuk menggunakan nomor telepon dan kata sandi, so that saya dapat mengakses pesanan milik saya.

**Persyaratan terkait:** FR01, NFR03, NFR05.

**AC-F02-02-01: Normal**

- **Given** akun aktif dan kredensial benar.
- **When** saya masuk dengan format nomor yang dapat dinormalisasi.
- **Then** sistem membuat sesi baru dan mengarahkan saya ke beranda akun atau langkah konfirmasi yang saya lanjutkan.

**AC-F02-02-02: Keamanan**

- **Given** nomor tidak ditemukan atau kata sandi salah.
- **When** saya mencoba masuk.
- **Then** respons kegagalan tidak mengungkap keberadaan akun dan tidak membuka halaman privat.

**AC-F02-02-03: Pembatasan**

- **Given** batas percobaan autentikasi pada konfigurasi keamanan tercapai.
- **When** saya mengulangi percobaan.
- **Then** sistem membatasi permintaan dengan respons 429 dan petunjuk mencoba kembali tanpa membocorkan kredensial.

**AC-F02-02-04: Status**

- **Given** akun dinonaktifkan.
- **When** kredensial benar dikirim.
- **Then** sistem menolak pembuatan sesi aktif dan menawarkan bantuan resmi.

#### US-F02-03. Email pemulihan terverifikasi

As a Pelanggan, I want menambahkan dan memverifikasi email pemulihan, so that saya dapat memulihkan akun melalui saluran yang sah.

**Persyaratan terkait:** FR01, NFR03, NFR05.

**AC-F02-03-01: Normal**

- **Given** saya telah masuk dan memasukkan email valid.
- **When** saya menyimpan email pemulihan.
- **Then** sistem mencatat email belum terverifikasi dan mengirim tautan verifikasi melalui saluran yang dikonfigurasi.

**AC-F02-03-02: Normal**

- **Given** token verifikasi valid dan belum dipakai.
- **When** saya membuka tautan.
- **Then** sistem menandai email tersebut terverifikasi dan mengonsumsi token sekali pakai.

**AC-F02-03-03: Keamanan**

- **Given** token telah kedaluwarsa, digunakan, atau email telah berubah.
- **When** tautan lama dibuka.
- **Then** sistem menolak verifikasi dan menyediakan pengiriman ulang yang dibatasi.

**AC-F02-03-04: Validasi**

- **Given** email belum terverifikasi.
- **When** saya meminta reset melalui email tersebut.
- **Then** sistem tidak memakai email tersebut sebagai otoritas pemulihan.

#### US-F02-04. Reset kata sandi melalui email

As a Pelanggan, I want mereset kata sandi melalui email pemulihan terverifikasi, so that saya dapat memperoleh akses kembali secara aman.

**Persyaratan terkait:** FR01, NFR03, NFR05.

**AC-F02-04-01: Normal**

- **Given** akun memiliki email pemulihan terverifikasi.
- **When** permintaan pemulihan diterima.
- **Then** sistem mengirim tautan atau token sekali pakai tanpa mengungkap keberadaan akun pada respons publik.

**AC-F02-04-02: Normal**

- **Given** token valid dan kata sandi baru memenuhi aturan.
- **When** saya mengonfirmasi reset.
- **Then** hash kata sandi diperbarui, token dikonsumsi, sesi lama dicabut, dan perubahan diberitahukan.

**AC-F02-04-03: Keamanan**

- **Given** token telah dipakai atau tidak sah.
- **When** reset diminta lagi dengan token itu.
- **Then** sistem menolak perubahan dan mempertahankan kata sandi yang berlaku.

**AC-F02-04-04: Pembatasan**

- **Given** permintaan pemulihan berulang melampaui batas konfigurasi.
- **When** saya meminta tautan lagi.
- **Then** sistem membatasi percobaan dan tidak mencetak token ke log.

#### US-F02-05. Pemulihan dengan bantuan petugas

As a Branch Admin, I want memproses bantuan pemulihan pelanggan tanpa email terverifikasi, so that akses dipulihkan setelah pemeriksaan identitas yang tercatat.

**Persyaratan terkait:** FR01, NFR03, NFR05.

**AC-F02-05-01: Normal**

- **Given** pelanggan mengajukan bantuan dan bukti identitas sesuai prosedur telah diperiksa.
- **When** saya menyetujui proses pemulihan sesuai kewenangan.
- **Then** sistem mencatat pemeriksaan, alasan, petugas, dan menghasilkan token reset sekali pakai untuk pelanggan.

**AC-F02-05-02: Keamanan**

- **Given** pemeriksaan identitas belum lengkap.
- **When** saya mencoba menerbitkan reset.
- **Then** sistem menahan penerbitan dan mencatat kebutuhan informasi tambahan.

**AC-F02-05-03: Keamanan**

- **Given** pelanggan menetapkan kata sandi baru melalui token sah.
- **When** reset selesai.
- **Then** petugas tidak dapat melihat kata sandi dan pelanggan menerima pemberitahuan perubahan.

**AC-F02-05-04: Otorisasi**

- **Given** saya tidak memiliki permission pemulihan atau konteks cabang yang sah.
- **When** saya mengakses tindakan bantuan.
- **Then** server menolak tanpa membuka data identitas di luar cakupan.

#### US-F02-06. Pengubahan profil dan keamanan akun

As a Pelanggan, I want memperbarui profil dan kata sandi akun saya, so that informasi kontak serta keamanan akun tetap sesuai.

**Persyaratan terkait:** FR01, NFR03, NFR05.

**AC-F02-06-01: Normal**

- **Given** saya masuk dan profil valid.
- **When** saya memperbarui nama atau preferensi.
- **Then** sistem menyimpan profil milik saya dan pesanan lama tetap menggunakan snapshot kontaknya.

**AC-F02-06-02: Keamanan**

- **Given** saya akan mengubah kata sandi atau identitas login.
- **When** autentikasi ulang terakhir lebih dari sepuluh menit lalu.
- **Then** sistem meminta autentikasi ulang sebelum perubahan sensitif.

**AC-F02-06-03: Validasi**

- **Given** nomor baru telah digunakan akun lain.
- **When** saya mengubah identitas login.
- **Then** sistem menolak duplikasi dan tidak mengubah identitas lama.

**AC-F02-06-04: Otorisasi**

- **Given** permintaan profil menyertakan role atau branch assignment.
- **When** saya menyimpan profil.
- **Then** server menolak atribut kewenangan dan akun tetap berperan pelanggan.

#### US-F02-07. Keluar dan pengelolaan sesi pelanggan

As a Pelanggan, I want melihat serta mencabut sesi dan keluar dari akun, so that perangkat lain tidak mempertahankan akses yang tidak saya inginkan.

**Persyaratan terkait:** FR01, NFR03, NFR05.

**AC-F02-07-01: Normal**

- **Given** saya memiliki sesi aktif.
- **When** saya keluar.
- **Then** sesi server dicabut dan halaman privat berikutnya meminta masuk kembali.

**AC-F02-07-02: Batas waktu**

- **Given** sesi pelanggan mencapai usia absolut tujuh hari.
- **When** saya melakukan permintaan privat.
- **Then** sistem mengakhiri sesi meskipun terdapat aktivitas sebelumnya.

**AC-F02-07-03: Normal**

- **Given** saya telah melakukan autentikasi ulang yang sah.
- **When** saya mencabut sesi perangkat lain.
- **Then** sesi yang dipilih tidak dapat mengakses API maupun media baru.

**AC-F02-07-04: Privasi**

- **Given** saya keluar lalu akun lain masuk pada perangkat yang sama.
- **When** halaman privat dibuka.
- **Then** data, draft, dan notifikasi akun sebelumnya tidak muncul.

### F03. Alamat, peta, geolokasi, dan cakupan

Memastikan lokasi pelanggan valid dan menentukan satu cabang pemenuh.

**Perjalanan:** J03 Penetapan lokasi. **Halaman:** CUS-08, CUS-02, OWN-02. **Tahap:** R2.

**Persyaratan feature:** FR03, FR05, NFR18. **Aturan bisnis:** BR01, BR03, BR09.

#### US-F03-01. Membuat alamat tersimpan

As a Pelanggan, I want menyimpan alamat, pin, kontak, dan patokan, so that saya dapat memakai alamat yang jelas untuk penjemputan.

**Persyaratan terkait:** FR03, FR05, NFR18.

**AC-F03-01-01: Normal**

- **Given** saya masuk dan alamat serta pin telah dikonfirmasi.
- **When** saya menyimpan alamat baru.
- **Then** sistem menyimpan label, teks alamat, kontak, patokan, pin, dan sumber koordinat pada akun saya.

**AC-F03-01-02: Validasi**

- **Given** alamat atau kontak wajib kosong atau koordinat di luar rentang WGS84.
- **When** saya menyimpan alamat.
- **Then** sistem menunjukkan bidang yang perlu diperbaiki tanpa membuat alamat valid palsu.

**AC-F03-01-03: Otorisasi**

- **Given** ID pengguna lain dimasukkan pada payload.
- **When** saya menyimpan alamat.
- **Then** server menetapkan pemilik dari sesi dan tidak membuat alamat untuk akun lain.

**AC-F03-01-04: Normal**

- **Given** saya memilih alamat tersimpan di wizard.
- **When** alamat dimuat.
- **Then** sistem mengisi data yang dapat saya tinjau dan memeriksa ulang cakupan terkini sebelum konfirmasi.

#### US-F03-02. Membaca, mengubah, dan menghapus alamat

As a Pelanggan, I want mengelola alamat tersimpan milik saya, so that daftar alamat saya tetap relevan tanpa merusak histori pesanan.

**Persyaratan terkait:** FR03, FR05, NFR18.

**AC-F03-02-01: Normal**

- **Given** saya memiliki beberapa alamat.
- **When** saya membuka daftar dan detail.
- **Then** sistem hanya menampilkan alamat milik saya dan menyediakan ubah serta hapus.

**AC-F03-02-02: Normal**

- **Given** alamat pernah digunakan pesanan.
- **When** saya mengubah teks atau pin alamat tersimpan.
- **Then** alamat terbaru disimpan tetapi snapshot pickup dan pengembalian pesanan lama tidak berubah.

**AC-F03-02-03: Normal**

- **Given** alamat tersimpan tidak lagi diperlukan.
- **When** saya mengonfirmasi penghapusan.
- **Then** alamat hilang dari pilihan baru dan snapshot pesanan tetap tersedia.

**AC-F03-02-04: Otorisasi**

- **Given** ID alamat milik pelanggan lain diketahui.
- **When** saya membaca, mengubah, atau menghapus ID tersebut.
- **Then** server mengembalikan 404 tanpa membocorkan isi alamat.

#### US-F03-03. Memilih pin melalui OpenFreeMap

As a Pelanggan, I want menempatkan pin secara manual pada peta, so that lokasi pickup dapat diverifikasi dengan alamat yang saya tulis.

**Persyaratan terkait:** FR03, FR05, NFR18.

**AC-F03-03-01: Normal**

- **Given** peta MapLibre dan tile tersedia.
- **When** saya menggeser pin lalu mengonfirmasi.
- **Then** sistem menyimpan koordinat yang dipilih dan tetap meminta alamat tekstual serta patokan.

**AC-F03-03-02: Atribusi**

- **Given** peta tampil pada halaman alamat atau wizard.
- **When** saya membaca peta.
- **Then** atribusi yang diwajibkan OpenStreetMap dan OpenMapTiles tetap terlihat.

**AC-F03-03-03: Batas integrasi**

- **Given** saya mengetik alamat.
- **When** form diperbarui.
- **Then** sistem tidak mengklaim melakukan autocomplete atau reverse geocoding yang belum diintegrasikan.

**AC-F03-03-04: Pengecualian**

- **Given** tile gagal dimuat.
- **When** saya mengisi alamat dan patokan.
- **Then** form tetap dapat digunakan untuk permintaan pemeriksaan cabang tanpa membuat koordinat fiktif.

#### US-F03-04. Menggunakan lokasi perangkat

As a Pelanggan, I want memakai lokasi perangkat setelah memberikan izin, so that saya memperoleh pin awal yang dapat saya konfirmasi.

**Persyaratan terkait:** FR03, FR05, NFR18.

**AC-F03-04-01: Normal**

- **Given** halaman menggunakan HTTPS dan saya menekan Gunakan Lokasi Saya.
- **When** browser memberikan izin dan lokasi.
- **Then** sistem menampilkan pin awal serta mencatat sumber, accuracy, dan timestamp ketika tersedia.

**AC-F03-04-02: Persetujuan**

- **Given** hasil geolokasi telah diperoleh.
- **When** saya belum mengonfirmasi pin dan alamat.
- **Then** sistem tidak menganggap lokasi tersebut telah disetujui untuk pickup.

**AC-F03-04-03: Pengecualian**

- **Given** izin ditolak, timeout, atau perangkat tidak mendukung geolokasi.
- **When** saya meminta lokasi.
- **Then** sistem memberi pesan kendala dan pilihan pin manual atau bantuan tanpa memalsukan koordinat.

**AC-F03-04-04: Privasi**

- **Given** saya tidak menekan tombol lokasi.
- **When** halaman dibuka atau berada di latar belakang.
- **Then** sistem tidak meminta GPS secara otomatis atau melacak posisi terus-menerus.

#### US-F03-05. Menentukan cabang dari cakupan

As a Pelanggan, I want mengetahui cabang yang dapat melayani alamat dan layanan saya, so that slot serta harga berasal dari cabang yang dapat memenuhi pesanan.

**Persyaratan terkait:** FR03, FR05, NFR18.

**AC-F03-05-01: Normal**

- **Given** pin terverifikasi berada dalam area aktif dan layanan dapat dipenuhi.
- **When** saya memeriksa cakupan.
- **Then** backend menentukan cabang sebelum menampilkan slot dan hanya satu cabang digunakan untuk pesanan.

**AC-F03-05-02: Batas geometri**

- **Given** pin tepat berada pada batas polygon aktif.
- **When** cakupan diperiksa.
- **Then** ST_Covers memasukkan pin tersebut ke dalam cakupan.

**AC-F03-05-03: Deterministik**

- **Given** lebih dari satu cabang memenuhi alamat dan kemampuan layanan.
- **When** cakupan diperiksa.
- **Then** cabang dipilih menurut prioritas area kemudian kode cabang sebagai pemutus urutan yang sama.

**AC-F03-05-04: Validasi**

- **Given** alamat berada di luar cakupan, kalender tidak aktif, atau layanan tidak dapat dipenuhi.
- **When** saya melanjutkan pemesanan.
- **Then** sistem menjelaskan penyebab dan menawarkan perubahan isian atau bantuan tanpa mengonfirmasi reservasi.

#### US-F03-06. Pemeriksaan alamat melalui bantuan cabang

As a Branch Admin, I want menelaah alamat pelanggan yang belum terverifikasi, so that pelanggan mendapat keputusan lokasi berdasarkan bukti yang sah.

**Persyaratan terkait:** FR03, FR05, NFR18.

**AC-F03-06-01: Normal**

- **Given** pelanggan mengirim alamat dan patokan tanpa pin terverifikasi.
- **When** saya membuka permintaan bantuan cabang.
- **Then** sistem menampilkan isian pelanggan dan status menunggu pemeriksaan tanpa reservasi terkonfirmasi.

**AC-F03-06-02: Normal**

- **Given** lokasi dapat dipastikan melalui informasi tambahan yang sah.
- **When** saya mencatat hasil pemeriksaan.
- **Then** sistem menyimpan sumber koordinat, alasan, petugas, dan mengharuskan pemeriksaan cakupan sebelum pelanggan memilih slot.

**AC-F03-06-03: Pengecualian**

- **Given** alamat tidak dapat diverifikasi atau berada di luar cakupan.
- **When** saya menolak kelayakan lokasi.
- **Then** sistem mencatat alasan dan mengirim tindak lanjut kepada pelanggan.

**AC-F03-06-04: Otorisasi**

- **Given** permintaan bantuan milik cabang di luar penetapan saya.
- **When** saya membuka detail.
- **Then** sistem menolak akses sesuai scope cabang.

### F04. Wizard pemesanan layanan

Membentuk permintaan laundry dengan beberapa layanan dan persetujuan dasar harga.

**Perjalanan:** J04 Pemesanan. **Halaman:** CUS-02. **Tahap:** R2.

**Persyaratan feature:** FR04, FR06, FR07. **Aturan bisnis:** BR01, BR04, BR05, BR06, BR08, BR09, BR14.

#### US-F04-01. Memilih beberapa layanan dalam satu pesanan

As a Pelanggan, I want menambahkan layanan kiloan dan satuan dalam satu pemesanan, so that seluruh kebutuhan laundry saya dikelola dalam satu pesanan.

**Persyaratan terkait:** FR04, FR06, FR07.

**AC-F04-01-01: Normal**

- **Given** alamat telah menghasilkan cabang layak.
- **When** saya membuka langkah Layanan.
- **Then** sistem hanya menawarkan layanan antar-jemput aktif yang dapat dipenuhi cabang tersebut.

**AC-F04-01-02: Normal**

- **Given** saya memilih layanan kiloan dan beberapa item satuan.
- **When** saya melanjutkan wizard.
- **Then** sistem menyimpan beberapa requested line dengan satuan dan tarif masing-masing dalam satu pesanan induk.

**AC-F04-01-03: Validasi**

- **Given** layanan dinonaktifkan atau ID layanan cabang lain dikirim.
- **When** saya mengonfirmasi.
- **Then** server menolak rincian yang tidak berlaku dan meminta pemilihan ulang.

**AC-F04-01-04: Validasi**

- **Given** belum ada layanan dipilih.
- **When** saya melanjutkan.
- **Then** sistem menunjukkan kesalahan pemilihan layanan tanpa membuat pesanan kosong.

#### US-F04-02. Mengisi perkiraan kuantitas dan kebutuhan muatan

As a Pelanggan, I want mengisi jumlah kantong, barang besar, dan kuantitas perkiraan, so that penjemputan dapat direncanakan tanpa mewajibkan saya menimbang pakaian.

**Persyaratan terkait:** FR04, FR06, FR07.

**AC-F04-02-01: Normal**

- **Given** saya memesan kiloan dan belum mengetahui berat.
- **When** saya membiarkan perkiraan berat kosong.
- **Then** wizard tetap dapat dilanjutkan dengan tarif satuan dan biaya pasti yang diketahui.

**AC-F04-02-02: Normal**

- **Given** saya mengetahui perkiraan berat atau jumlah item.
- **When** saya mengisi kuantitas.
- **Then** sistem menampilkan estimasi berlabel perkiraan dan menjelaskan bahwa aktual ditentukan saat inspeksi.

**AC-F04-02-03: Kapasitas**

- **Given** saya mengisi kantong biasa dan barang besar.
- **When** estimasi muatan dihitung.
- **Then** barang besar memakai dua unit per item sesuai konfigurasi dan kebutuhan muatan dipakai memeriksa slot.

**AC-F04-02-04: Validasi**

- **Given** jumlah kantong tidak positif atau kuantitas perkiraan negatif atau pecahan item tidak sah.
- **When** saya melanjutkan.
- **Then** sistem menolak bidang yang tidak valid dan mempertahankan isian lain.

#### US-F04-03. Memilih metode pickup langsung atau titipan

As a Pelanggan, I want menentukan penyerahan langsung atau melalui orang yang saya tunjuk, so that kurir mengetahui cara menerima barang saya.

**Persyaratan terkait:** FR04, FR06, FR07.

**AC-F04-03-01: Normal**

- **Given** saya memilih serah terima langsung.
- **When** saya menyimpan instruksi.
- **Then** sistem mencatat metode, kontak, dan patokan untuk kunjungan pickup.

**AC-F04-03-02: Normal**

- **Given** saya memilih barang dititipkan.
- **When** saya memberikan informasi kontak dan petunjuk titipan.
- **Then** sistem mencatat instruksi yang tersedia bagi kurir penugasan tersebut.

**AC-F04-03-03: Validasi**

- **Given** informasi wajib metode yang dipilih belum lengkap.
- **When** saya melanjutkan.
- **Then** sistem meminta perbaikan sesuai metode tanpa mengubahnya secara diam-diam.

**AC-F04-03-04: Privasi**

- **Given** instruksi memuat data pelanggan.
- **When** kunjungan ditugaskan.
- **Then** hanya staf yang berwenang dan kurir yang ditugaskan dapat melihat instruksi operasional tersebut.

#### US-F04-04. Memesan pickup tanpa serah terima langsung

As a Pelanggan, I want meninggalkan kemasan tertutup pada lokasi yang saya dokumentasikan, so that kurir dapat menjemput barang sesuai instruksi yang saya setujui.

**Persyaratan terkait:** FR04, FR06, FR07.

**AC-F04-04-01: Normal**

- **Given** saya memilih pickup tanpa serah terima langsung.
- **When** foto lokasi tersedia, petunjuk dan jumlah kantong terisi, serta kemasan tertutup dikonfirmasi.
- **Then** sistem menerima metode tersebut dan menyimpan seluruh bukti serta instruksi.

**AC-F04-04-02: Validasi**

- **Given** salah satu dari foto lokasi, petunjuk, jumlah kantong, atau konfirmasi kemasan tertutup belum lengkap.
- **When** saya melanjutkan.
- **Then** sistem menolak langkah dengan kesalahan spesifik.

**AC-F04-04-03: Media**

- **Given** foto masih pending atau upload gagal.
- **When** saya mengonfirmasi pesanan.
- **Then** sistem belum menganggap persyaratan foto terpenuhi dan menyediakan retry atau bantuan.

**AC-F04-04-04: Kebutuhan pelanggan**

- **Given** seluruh persyaratan unattended telah lengkap.
- **When** saya mengonfirmasi.
- **Then** sistem tidak mewajibkan pencetakan label oleh pelanggan.

#### US-F04-05. Memilih jadwal pickup

As a Pelanggan, I want melihat dan memilih slot pickup yang tersedia, so that penjemputan sesuai waktu dan kapasitas cabang.

**Persyaratan terkait:** FR04, FR06, FR07.

**AC-F04-05-01: Normal**

- **Given** cabang dan kebutuhan muatan telah diketahui.
- **When** saya membuka daftar slot.
- **Then** sistem menampilkan slot kalender aktif, waktu Asia/Jakarta, cutoff, dan ketersediaan yang berlaku.

**AC-F04-05-02: Batas waktu**

- **Given** konfigurasi awal slot 10.00–12.00 atau 16.00–18.00 WIB dengan cutoff 90 menit berlaku.
- **When** waktu server mencapai cutoff.
- **Then** slot tidak dapat dikonfirmasi untuk reservasi baru pada atau setelah cutoff.

**AC-F04-05-03: Kapasitas**

- **Given** slot tidak memiliki kapasitas titik atau unit yang cukup.
- **When** saya memilih jadwal.
- **Then** slot tidak ditawarkan sebagai tersedia dan server menolak konfirmasi paksa.

**AC-F04-05-04: Cabang**

- **Given** slot cabang terpilih telah penuh.
- **When** daftar dimuat ulang.
- **Then** sistem menawarkan jadwal lain atau bantuan pada cabang itu tanpa mengganti cabang secara diam-diam.

#### US-F04-06. Menentukan metode pengembalian

As a Pelanggan, I want memilih delivery atau pengambilan di cabang, so that saya mengetahui cara memperoleh laundry setelah selesai.

**Persyaratan terkait:** FR04, FR06, FR07.

**AC-F04-06-01: Normal**

- **Given** cabang mendukung pengembalian dan alamat telah diverifikasi.
- **When** saya memilih delivery.
- **Then** sistem mencatat preferensi serta biaya yang diketahui dan menjelaskan bahwa jadwal delivery ditetapkan setelah siap serta memenuhi kelayakan.

**AC-F04-06-02: Normal**

- **Given** saya memilih ambil cabang.
- **When** ringkasan ditampilkan.
- **Then** sistem menampilkan cabang, ketentuan lunas sebelum pengambilan, dan biaya sesuai pilihan tersebut.

**AC-F04-06-03: Validasi**

- **Given** alamat pengembalian berbeda.
- **When** saya menyimpannya.
- **Then** sistem memvalidasi alamat dan cakupan terhadap cabang pesanan serta menyimpan snapshot terpisah ketika sah.

**AC-F04-06-04: Batas layanan**

- **Given** pesanan memiliki beberapa layanan.
- **When** saya meninjau pengembalian.
- **Then** sistem menjelaskan bahwa penyerahan normal menunggu seluruh rincian siap dan tidak menawarkan pengantaran sebagian.

#### US-F04-07. Meninjau dasar harga dan ketentuan

As a Pelanggan, I want meninjau ringkasan sebelum konfirmasi, so that saya menyetujui layanan, dasar biaya, dan ketentuan yang jelas.

**Persyaratan terkait:** FR04, FR06, FR07.

**AC-F04-07-01: Normal**

- **Given** isian wizard lengkap.
- **When** saya membuka ringkasan.
- **Then** alamat, cabang, rincian layanan, slot, kantong, instruksi, metode pengembalian, tarif, minimum, pembulatan, dan biaya pasti ditampilkan.

**AC-F04-07-02: Harga**

- **Given** berat belum diketahui.
- **When** ringkasan ditampilkan.
- **Then** total final tidak direkayasa dan sistem menjelaskan bahwa inspeksi menentukan aktual menurut dasar harga yang diterima.

**AC-F04-07-03: Persetujuan**

- **Given** versi ketentuan aktif tersedia.
- **When** saya menyetujui ketentuan dan dasar harga.
- **Then** sistem mencatat versi serta waktu persetujuan untuk disnapshot pada konfirmasi.

**AC-F04-07-04: Validasi**

- **Given** ketentuan belum diterima atau versi berubah sebelum submit.
- **When** saya mengonfirmasi.
- **Then** server meminta peninjauan versi yang berlaku dan tidak menganggap persetujuan lama mencakup perubahan baru.

#### US-F04-08. Masuk akun dan mengonfirmasi pesanan

As a Pelanggan, I want mengonfirmasi pesanan setelah masuk dan validasi ulang, so that saya memperoleh nomor pesanan serta reservasi yang sah.

**Persyaratan terkait:** FR04, FR06, FR07.

**AC-F04-08-01: Normal**

- **Given** saya mengisi wizard sebagai pengunjung.
- **When** saya menekan konfirmasi.
- **Then** sistem meminta masuk atau daftar dan mempertahankan isian yang aman untuk dilanjutkan.

**AC-F04-08-02: Normal**

- **Given** saya masuk dan seluruh validasi server sah.
- **When** konfirmasi berhasil.
- **Then** pesanan, rincian, snapshot alamat dan tarif, consent, reservasi, audit, dan outbox tersimpan atomik lalu nomor pesanan ditampilkan.

**AC-F04-08-03: Konflik**

- **Given** slot habis atau layanan berubah saat konfirmasi.
- **When** server menolak konfirmasi.
- **Then** sistem mempertahankan isian, menjelaskan konflik, dan meminta pilihan ulang tanpa pesanan parsial.

**AC-F04-08-04: Idempotensi**

- **Given** respons konfirmasi hilang setelah commit.
- **When** saya mengulangi payload dengan Idempotency-Key yang sama.
- **Then** sistem mengembalikan pesanan semula dan tidak membuat reservasi kedua.

### F05. Pesanan pelanggan, riwayat, dan perubahan

Menyediakan status, tindakan, penjadwalan ulang, pembatalan, dan pesan ulang.

**Perjalanan:** J05 Pemantauan pesanan. **Halaman:** CUS-01, CUS-03, CUS-04, CUS-02. **Tahap:** R2.

**Persyaratan feature:** FR06, FR07, FR16, FR18, FR22. **Aturan bisnis:** BR01, BR02, BR09, BR21, BR25.

#### US-F05-01. Beranda akun dan tindakan prioritas

As a Pelanggan, I want melihat pesanan aktif dan tindakan yang harus saya jawab, so that saya dapat melanjutkan proses pesanan tanpa mencari setiap halaman.

**Persyaratan terkait:** FR06, FR07, FR16, FR18, FR22.

**AC-F05-01-01: Normal**

- **Given** saya memiliki pesanan aktif.
- **When** saya membuka beranda akun.
- **Then** sistem menampilkan ringkasan pesanan dan tindakan persetujuan, pembayaran, atau penyerahan berdasarkan keadaan server.

**AC-F05-01-02: Kondisi kosong**

- **Given** saya belum memiliki pesanan.
- **When** beranda dimuat.
- **Then** sistem menyediakan tindakan Pesan Jemput dan panduan awal tanpa data pesanan pelanggan lain.

**AC-F05-01-03: Status**

- **Given** harga belum sah atau invoice belum aktif.
- **When** beranda ditampilkan.
- **Then** sistem tidak menawarkan Bayar atas harga perkiraan.

**AC-F05-01-04: Konsistensi**

- **Given** status pesanan berubah pada server.
- **When** saya kembali ke beranda.
- **Then** tindakan yang ditawarkan mengikuti data terbaru dan tindakan lama divalidasi ulang ketika dijalankan.

#### US-F05-02. Daftar pesanan dan riwayat

As a Pelanggan, I want mencari serta memfilter pesanan milik saya, so that saya dapat menemukan pesanan aktif maupun terdahulu.

**Persyaratan terkait:** FR06, FR07, FR16, FR18, FR22.

**AC-F05-02-01: Normal**

- **Given** saya memiliki beberapa pesanan.
- **When** saya membuka daftar.
- **Then** sistem menampilkan nomor, cabang, waktu, status, dan tindakan relevan dengan pagination.

**AC-F05-02-02: Filter**

- **Given** saya memilih periode atau status.
- **When** pencarian dijalankan.
- **Then** hasil hanya mencakup pesanan saya yang memenuhi filter dengan waktu cabang yang jelas.

**AC-F05-02-03: Validasi**

- **Given** parameter filter atau pagination tidak sah.
- **When** permintaan dikirim.
- **Then** server menolak atau menormalisasi sesuai kontrak tanpa membocorkan query internal.

**AC-F05-02-04: Otorisasi**

- **Given** nomor pesanan pelanggan lain dicari.
- **When** hasil ditampilkan.
- **Then** pesanan tersebut tidak muncul dalam hasil atau jumlah total.

#### US-F05-03. Detail, timeline, dan bukti pesanan

As a Pelanggan, I want membaca status dan bukti yang berhak saya lihat, so that saya memahami posisi laundry dan tindak lanjutnya.

**Persyaratan terkait:** FR06, FR07, FR16, FR18, FR22.

**AC-F05-03-01: Normal**

- **Given** saya membuka pesanan milik saya.
- **When** detail dimuat.
- **Then** sistem menampilkan cabang, slot, rincian, harga aktif, pembayaran, metode penyerahan, ETA, dan timeline dari event server.

**AC-F05-03-02: Histori**

- **Given** pickup, inspeksi, harga, produksi, atau penyerahan telah tercatat.
- **When** saya membaca timeline.
- **Then** urutan dan waktu kejadian ditampilkan tanpa mengganti histori akibat perubahan master.

**AC-F05-03-03: Privasi**

- **Given** bukti ditautkan ke pesanan saya.
- **When** saya membuka bukti yang diizinkan.
- **Then** akses media diperiksa terhadap parent dan URL sementara tidak ditampilkan kepada pelanggan lain.

**AC-F05-03-04: Otorisasi**

- **Given** UUID pesanan pelanggan lain digunakan.
- **When** saya membuka detail.
- **Then** server mengembalikan 404 dan tidak mengungkap status atau invoice.

#### US-F05-04. Menjadwal ulang sebelum pickup

As a Pelanggan, I want memindahkan pickup ke slot yang masih tersedia sebelum penjemputan, so that saya dapat menyesuaikan jadwal tanpa kehilangan reservasi yang sah.

**Persyaratan terkait:** FR06, FR07, FR16, FR18, FR22.

**AC-F05-04-01: Normal**

- **Given** pesanan belum dipickup, perubahan masih diizinkan, dan slot baru sah.
- **When** saya mengirim slot baru serta expected_version.
- **Then** server memindahkan reservasi secara atomik dan mencatat timeline serta notifikasi.

**AC-F05-04-02: Konflik**

- **Given** slot baru habis pada saat submit.
- **When** penjadwalan ulang gagal.
- **Then** reservasi lama tetap aktif dan isian slot alternatif dapat dipilih lagi.

**AC-F05-04-03: Konflik**

- **Given** versi pesanan telah berubah.
- **When** saya mengirim expected_version lama.
- **Then** server mengembalikan 409 dan meminta pemuatan ulang tanpa menimpa perubahan petugas.

**AC-F05-04-04: Batas status**

- **Given** pickup telah berhasil atau kunjungan sedang membutuhkan penanganan petugas.
- **When** saya meminta perubahan jadwal.
- **Then** sistem menolak perubahan mandiri yang tidak sah dan menyediakan bantuan Admin.

#### US-F05-05. Mengubah instruksi dan alamat sebelum pelaksanaan

As a Pelanggan, I want meminta koreksi instruksi atau lokasi pesanan, so that kurir menerima informasi yang telah divalidasi.

**Persyaratan terkait:** FR06, FR07, FR16, FR18, FR22.

**AC-F05-05-01: Normal**

- **Given** pickup belum dilaksanakan dan koreksi tidak mengubah kewajiban harga.
- **When** saya mengajukan koreksi instruksi.
- **Then** perubahan tervalidasi dan versi baru tersedia bagi petugas yang ditugaskan.

**AC-F05-05-02: Lokasi**

- **Given** koreksi alamat mengubah pin atau cakupan.
- **When** permintaan diproses.
- **Then** cabang, kelayakan, slot, dan biaya diperiksa ulang sebelum perubahan disahkan.

**AC-F05-05-03: Batas status**

- **Given** pickup sudah berhasil.
- **When** perubahan cabang diminta.
- **Then** server menolak perubahan cabang pesanan dan menawarkan penanganan melalui Admin.

**AC-F05-05-04: Konflik**

- **Given** koreksi menimbulkan biaya di luar dasar yang telah diterima.
- **When** Admin menerbitkan koreksi.
- **Then** perubahan biaya mengikuti persetujuan versi dan tidak diterapkan diam-diam.

#### US-F05-06. Mengajukan pembatalan

As a Pelanggan, I want meminta pembatalan dengan alasan dan melihat penyelesaiannya, so that saya memahami kewajiban yang harus diselesaikan.

**Persyaratan terkait:** FR06, FR07, FR16, FR18, FR22.

**AC-F05-06-01: Normal**

- **Given** pickup belum berhasil.
- **When** saya mengajukan pembatalan yang sah.
- **Then** sistem mencatat alasan, membatalkan kunjungan dan reservasi secara atomik, serta menampilkan hasil kebijakan biaya yang sudah diterima.

**AC-F05-06-02: Custody**

- **Given** pickup telah berhasil.
- **When** saya meminta pembatalan.
- **Then** sistem membuat alur disposition atau pengembalian dan tidak langsung menandai pesanan cancelled.

**AC-F05-06-03: Penyelesaian**

- **Given** barang belum dikembalikan atau kewajiban finansial sah masih terbuka.
- **When** pembatalan diproses.
- **Then** status terminal ditahan dan tindakan yang masih diperlukan terlihat.

**AC-F05-06-04: Idempotensi**

- **Given** permintaan pembatalan sudah diproses.
- **When** saya mengirim ulang kunci dan payload sama.
- **Then** sistem mengembalikan hasil semula tanpa pelepasan kapasitas atau refund ganda.

#### US-F05-07. Memesan ulang dari riwayat

As a Pelanggan, I want menggunakan pesanan lama sebagai isian awal pesanan baru, so that saya dapat memesan kembali dengan pemeriksaan harga dan layanan terkini.

**Persyaratan terkait:** FR06, FR07, FR16, FR18, FR22.

**AC-F05-07-01: Normal**

- **Given** saya memilih pesanan terdahulu milik saya.
- **When** saya menekan Pesan Ulang.
- **Then** sistem membuka wizard baru dengan isian relevan untuk ditinjau dan tidak menyalin invoice atau consent lama.

**AC-F05-07-02: Harga**

- **Given** tarif telah berubah.
- **When** wizard baru dimuat.
- **Then** sistem menggunakan tarif aktif terkini dan meminta persetujuan ketentuan baru saat konfirmasi.

**AC-F05-07-03: Layanan**

- **Given** layanan atau alamat lama tidak lagi layak.
- **When** wizard dibuka.
- **Then** sistem menandai pilihan yang perlu diganti dan tidak mengonfirmasi rincian tidak aktif.

**AC-F05-07-04: Identitas**

- **Given** pesanan baru dikonfirmasi.
- **When** transaksi berhasil.
- **Then** pesanan baru memperoleh nomor dan reservasi sendiri serta histori pesanan lama tetap utuh.

### F06. Identitas staf dan RBAC

Mengendalikan akun staf, penetapan peran, scope cabang, MFA, dan pencabutan.

**Perjalanan:** J10 Pengendalian akses. **Halaman:** ACC-01, OWN-03, ADM-01, CUR-01, CUS-09. **Tahap:** R1.

**Persyaratan feature:** FR01, FR02, FR21, NFR02, NFR03, NFR14. **Aturan bisnis:** BR25.

#### US-F06-01. Membuat akun staf melalui undangan

As a Owner, I want membuat akun staf dan undangan aktivasi sekali pakai, so that hanya personel yang saya tetapkan dapat memperoleh akses kerja.

**Persyaratan terkait:** FR01, FR02, FR21, NFR02, NFR03, NFR14. **Data induk:** MD21.

**AC-F06-01-01: Normal**

- **Given** saya memiliki sesi Owner dengan MFA dan autentikasi ulang sah.
- **When** saya membuat akun dengan identitas unik.
- **Then** sistem membuat undangan sekali pakai dan mencatat penerbit tanpa mengirim kata sandi buatan staf.

**AC-F06-01-02: Normal**

- **Given** undangan valid belum dipakai.
- **When** staf menetapkan kata sandi dan mengaktifkan akun.
- **Then** token dikonsumsi dan staf memperoleh akses hanya dari assignment yang sah.

**AC-F06-01-03: Keamanan**

- **Given** token telah digunakan atau kedaluwarsa.
- **When** aktivasi dicoba.
- **Then** sistem menolak aktivasi dan penerbitan ulang memerlukan tindakan Owner yang tercatat.

**AC-F06-01-04: Otorisasi**

- **Given** Branch Admin atau pelanggan memanggil endpoint pembuatan staf.
- **When** permintaan diterima.
- **Then** server mengembalikan 403 dan tidak membuat akun staf.

#### US-F06-02. Membaca dan memperbarui akun staf

As a Owner, I want melihat identitas, status, MFA, sesi, dan histori staf, so that saya dapat mengelola personel dan menelaah perubahan akses.

**Persyaratan terkait:** FR01, FR02, FR21, NFR02, NFR03, NFR14. **Data induk:** MD21.

**AC-F06-02-01: Normal**

- **Given** akun staf telah dibuat.
- **When** saya membuka daftar dan detail.
- **Then** sistem menampilkan identitas, status akun, role assignment, cabang, tanggal berlaku, MFA, sesi, dan histori pemberian akses.

**AC-F06-02-02: Normal**

- **Given** identitas administratif staf perlu dikoreksi.
- **When** saya menyimpan perubahan valid dengan expected_version.
- **Then** sistem memperbarui profil tanpa mengubah permission melalui atribut profil.

**AC-F06-02-03: Validasi**

- **Given** perubahan menimbulkan nomor login duplikat.
- **When** saya menyimpan.
- **Then** sistem menolak duplikasi dan mempertahankan identitas sebelumnya.

**AC-F06-02-04: Histori**

- **Given** staf memiliki transaksi atau audit terdahulu.
- **When** penghapusan diminta.
- **Then** sistem menggunakan penonaktifan dan mempertahankan referensi petugas dalam histori.

#### US-F06-03. Menetapkan peran dan cabang

As a Owner, I want menetapkan peran bawaan dengan cabang serta masa berlaku, so that kewenangan staf sesuai tanggung jawab yang disetujui.

**Persyaratan terkait:** FR01, FR02, FR21, NFR02, NFR03, NFR14. **Data induk:** MD21.

**AC-F06-03-01: Normal**

- **Given** role katalog tersedia dari seed versi.
- **When** saya menetapkan role, cabang, starts_at, ends_at, alasan.
- **Then** sistem menyimpan granter dan periode serta menolak duplikasi assignment aktif.

**AC-F06-03-02: Validasi**

- **Given** role cabang tidak memiliki branch_id.
- **When** assignment dikirim.
- **Then** server menolak karena cakupan cabang wajib tersedia.

**AC-F06-03-03: Scope global**

- **Given** role Owner yang sah ditetapkan.
- **When** saya menyimpan assignment global.
- **Then** branch_id dapat null untuk cakupan Owner dan tidak digunakan untuk memberikan akses global role cabang.

**AC-F06-03-04: Batas fungsi**

- **Given** saya membuka pengelolaan peran.
- **When** halaman dimuat.
- **Then** sistem menyediakan penetapan role bawaan dan tidak menyediakan CRUD bebas komposisi permission.

#### US-F06-04. Menerapkan permission dan scope pada semua jalur

As a Branch Admin, I want mengakses hanya tindakan dan data yang menjadi kewenangan saya, so that operasi cabang terlaksana tanpa membuka data cabang lain.

**Persyaratan terkait:** FR01, FR02, FR21, NFR02, NFR03, NFR14. **Data induk:** MD21.

**AC-F06-04-01: Normal**

- **Given** assignment aktif mengizinkan tindakan pada cabang saya.
- **When** saya membuka halaman, API, pencarian, ekspor, atau job terkait.
- **Then** server memeriksa permission dan scope pada masing-masing jalur.

**AC-F06-04-02: Otorisasi**

- **Given** objek berasal dari cabang lain.
- **When** saya mengganti UUID atau filter.
- **Then** server mengembalikan 404 untuk objek tak terlihat dan tidak mengungkap data lewat total, relasi, atau media.

**AC-F06-04-03: Otorisasi**

- **Given** objek terlihat tetapi tindakan tidak diizinkan.
- **When** saya memanggil mutasi langsung.
- **Then** server mengembalikan 403 meskipun tombol disembunyikan di UI.

**AC-F06-04-04: Keamanan**

- **Given** permission tidak ditetapkan secara eksplisit.
- **When** aksi baru dicoba.
- **Then** sistem menolak akses secara bawaan.

#### US-F06-05. Workspace dan batas akses kurir

As a Courier, I want melihat tugas yang ditugaskan dan informasi pickup yang diperlukan, so that saya dapat bekerja dengan data yang sesuai penugasan.

**Persyaratan terkait:** FR01, FR02, FR21, NFR02, NFR03, NFR14. **Data induk:** MD21.

**AC-F06-05-01: Normal**

- **Given** saya ditugaskan pada batch aktif cabang sah.
- **When** saya membuka workspace kurir.
- **Then** sistem menampilkan hanya batch dan stop yang menjadi penugasan saya.

**AC-F06-05-02: Privasi**

- **Given** saya membuka detail stop.
- **When** data dimuat.
- **Then** pin, alamat, kontak, instruksi, dan foto lokasi tersedia tetapi pembayaran, histori pelanggan, serta media klaim tidak terbuka.

**AC-F06-05-03: Otorisasi**

- **Given** saya menggunakan ID stop kurir lain.
- **When** detail atau attempt diminta.
- **Then** server menolak akses berdasarkan assignment.

**AC-F06-05-04: Workspace**

- **Given** pengguna memiliki beberapa role sah.
- **When** workspace diganti.
- **Then** server memeriksa role serta scope ulang dan antarmuka menampilkan role serta cabang aktif.

#### US-F06-06. MFA staf dan recovery code

As a Owner, I want mengaktifkan TOTP dan recovery code yang aman, so that akses administratif mendapat faktor autentikasi tambahan.

**Persyaratan terkait:** FR01, FR02, FR21, NFR02, NFR03, NFR14. **Data induk:** MD21.

**AC-F06-06-01: Normal**

- **Given** Owner atau Branch Admin belum mengaktifkan MFA.
- **When** aktivasi akses administratif dilakukan.
- **Then** sistem mewajibkan setup dan verifikasi TOTP sebelum tindakan terlindungi dapat dijalankan.

**AC-F06-06-02: Normal**

- **Given** TOTP aktif.
- **When** login administratif dilakukan.
- **Then** sistem menuntut kata sandi dan faktor kedua yang valid.

**AC-F06-06-03: Pemulihan**

- **Given** recovery code valid belum dipakai.
- **When** kode digunakan.
- **Then** sistem mengonsumsi kode sekali pakai, mencatat pemulihan, dan tidak menyimpan kode sebagai teks terbuka.

**AC-F06-06-04: Keamanan**

- **Given** kode tidak valid atau percobaan berlebih.
- **When** verifikasi dilakukan.
- **Then** sistem menolak faktor kedua dan menerapkan pembatasan percobaan.

#### US-F06-07. Batas sesi dan autentikasi ulang staf

As a Branch Admin, I want memakai sesi yang dibatasi dan mengautentikasi ulang tindakan sensitif, so that akses kerja tidak tertinggal aktif tanpa batas.

**Persyaratan terkait:** FR01, FR02, FR21, NFR02, NFR03, NFR14. **Data induk:** MD21.

**AC-F06-07-01: Batas waktu**

- **Given** sesi staf tidak aktif selama 30 menit.
- **When** permintaan privat baru dilakukan.
- **Then** server mengakhiri sesi dan meminta login kembali.

**AC-F06-07-02: Batas waktu**

- **Given** sesi staf berusia 12 jam meskipun aktif.
- **When** permintaan dilakukan.
- **Then** server mengakhiri sesi berdasarkan batas absolut.

**AC-F06-07-03: Keamanan**

- **Given** tindakan sensitif akan dijalankan dan autentikasi ulang lebih dari sepuluh menit lalu.
- **When** saya mengirim tindakan.
- **Then** sistem meminta autentikasi ulang sebelum memprosesnya.

**AC-F06-07-04: Keamanan**

- **Given** sesi baru dibuat setelah login.
- **When** cookie dikirim.
- **Then** cookie Secure, HttpOnly, dan SameSite yang sesuai digunakan serta identitas sesi diregenerasi.

#### US-F06-08. Mencabut akses dan menangani tugas terdampak

As a Owner, I want menonaktifkan staf atau mencabut assignment dengan alasan, so that akses terhenti dan tugas terkait dapat dialihkan.

**Persyaratan terkait:** FR01, FR02, FR21, NFR02, NFR03, NFR14. **Data induk:** MD21.

**AC-F06-08-01: Normal**

- **Given** saya memenuhi MFA dan autentikasi ulang.
- **When** saya mencabut assignment dengan alasan.
- **Then** sistem mencatat perubahan append-only dan mencabut sesi serta token yang terkait akses tersebut.

**AC-F06-08-02: Pencabutan**

- **Given** akses telah dicabut atau masa assignment berakhir.
- **When** staf mengakses API, ekspor, atau meminta URL media baru.
- **Then** server menolak akses berdasarkan kewenangan terbaru.

**AC-F06-08-03: Penugasan**

- **Given** kurir yang dicabut memiliki stop aktif.
- **When** pencabutan disimpan.
- **Then** tugas ditandai perlu penugasan ulang dan Admin diberi antrean tanpa menandai stop selesai.

**AC-F06-08-04: Pemisahan tugas**

- **Given** Owner hanya memiliki role global administratif.
- **When** Owner mencoba mencatat custody operasional.
- **Then** server menolak sampai terdapat role operasional terpisah yang sah.

### F07. Workspace Admin dan pengendalian pesanan

Menyediakan antrean pengecualian serta tindakan pesanan dengan jejak perubahan.

**Perjalanan:** J11 Pengendalian cabang. **Halaman:** ADM-01, ADM-02, OWN-01. **Tahap:** R2.

**Persyaratan feature:** FR02, FR07, FR09, FR10, FR18, FR22. **Aturan bisnis:** BR02, BR21, BR25.

#### US-F07-01. Dashboard tindakan cabang

As a Branch Admin, I want melihat antrean kendala dan tindakan cabang, so that saya dapat menindaklanjuti pesanan yang membutuhkan penanganan.

**Persyaratan terkait:** FR02, FR07, FR09, FR10, FR18, FR22.

**AC-F07-01-01: Normal**

- **Given** terdapat pickup gagal, persetujuan tertunda, atau barang siap belum lunas.
- **When** saya membuka dashboard.
- **Then** sistem menampilkan antrean per kategori dengan jumlah dan tautan objek yang dapat saya akses.

**AC-F07-01-02: Normal**

- **Given** webhook review, selisih POS, delivery gagal, dan klaim tersedia.
- **When** dashboard diperbarui.
- **Then** masing-masing kendala memiliki umur, pemilik atau kebutuhan penetapan pemilik, serta tindakan berikutnya.

**AC-F07-01-03: Otorisasi**

- **Given** saya mengganti parameter cabang di URL.
- **When** dashboard dimuat.
- **Then** server tetap membatasi hasil ke assignment saya.

**AC-F07-01-04: Kondisi kosong**

- **Given** kategori tidak memiliki kasus.
- **When** saya membuka dashboard.
- **Then** sistem menampilkan jumlah nol yang jelas tanpa menyembunyikan kategori penting.

#### US-F07-02. Pencarian dan detail pesanan staf

As a Branch Admin, I want mencari pesanan dan membuka tab sesuai permission, so that saya dapat memeriksa seluruh proses yang menjadi tanggung jawab cabang.

**Persyaratan terkait:** FR02, FR07, FR09, FR10, FR18, FR22.

**AC-F07-02-01: Normal**

- **Given** pesanan berada pada cabang saya.
- **When** saya mencari nomor, periode, atau status.
- **Then** sistem memberikan hasil terpaginasikan sesuai filter yang tervalidasi.

**AC-F07-02-02: Normal**

- **Given** saya memiliki permission yang relevan.
- **When** detail dibuka.
- **Then** tab Ringkasan, Penjemputan, Inspeksi dan Harga, Pengerjaan, Pembayaran, Penyerahan, Klaim, serta Riwayat tersedia sesuai hak tindakan.

**AC-F07-02-03: Otorisasi**

- **Given** permission pembayaran atau klaim tidak dimiliki.
- **When** saya memanggil endpoint tab tersebut.
- **Then** server menolak data dan tidak hanya menyembunyikan menu.

**AC-F07-02-04: Konflik**

- **Given** dua petugas mengubah pesanan yang sama.
- **When** petugas kedua mengirim versi lama.
- **Then** server mengembalikan 409 dan menampilkan kebutuhan memuat keadaan terbaru.

#### US-F07-03. Tindak lanjut persetujuan dan keterlambatan

As a Branch Admin, I want mencatat tindak lanjut harga dan memperbarui ETA dengan alasan, so that pelanggan memperoleh kepastian saat terjadi kendala.

**Persyaratan terkait:** FR02, FR07, FR09, FR10, FR18, FR22.

**AC-F07-03-01: Batas waktu**

- **Given** persetujuan harga belum dijawab.
- **When** usia versi mencapai 24 jam.
- **Then** antrean tindak lanjut tersedia bagi Admin tanpa persetujuan otomatis.

**AC-F07-03-02: Normal**

- **Given** mesin bermasalah atau pekerjaan terlambat.
- **When** saya menahan pekerjaan dan merevisi ETA dengan alasan.
- **Then** histori ETA tersimpan dan pelanggan mendapat pemberitahuan.

**AC-F07-03-03: Custody**

- **Given** kendala produksi memerlukan penanganan.
- **When** saya meninjau pesanan.
- **Then** barang tetap tercatat di cabang yang sama dan tidak dipindahkan cabang secara otomatis.

**AC-F07-03-04: Histori**

- **Given** tindak lanjut telah dilakukan.
- **When** saya mencatat kanal, waktu, hasil, dan tindakan.
- **Then** rekaman dapat ditelusuri tanpa menghapus kendala awal.

#### US-F07-04. Pembatalan dan disposition setelah pickup

As a Branch Admin, I want menyelesaikan permintaan pembatalan yang sudah berada dalam custody, so that barang dan kewajiban finansial selesai sebelum pesanan ditutup.

**Persyaratan terkait:** FR02, FR07, FR09, FR10, FR18, FR22.

**AC-F07-04-01: Normal**

- **Given** pesanan telah dipickup dan pembatalan diminta.
- **When** saya menentukan revisi atau pengembalian dengan alasan.
- **Then** sistem menahan pekerjaan terdampak dan membuat tindakan custody yang diperlukan.

**AC-F07-04-02: Biaya**

- **Given** biaya yang sudah diterima pelanggan tetap sah.
- **When** saya menyiapkan penyelesaian.
- **Then** tagihan mengikuti dasar yang disetujui dan perubahan di luar dasar memerlukan persetujuan versi.

**AC-F07-04-03: Penyelesaian**

- **Given** bukti pengembalian lengkap dan kewajiban sah telah selesai.
- **When** saya menutup pembatalan.
- **Then** sistem mencatat ReturnCompleted dan mengubah lifecycle menjadi cancelled dengan audit.

**AC-F07-04-04: Validasi**

- **Given** barang belum kembali atau kewajiban belum selesai.
- **When** penutupan terminal diminta.
- **Then** server menolak dan menunjukkan tindakan yang masih terbuka.

### F08. Kalender, slot, dan reservasi kapasitas

Mengendalikan slot cabang dan perpindahan reservasi tanpa overbooking.

**Perjalanan:** J12 Perencanaan jadwal. **Halaman:** ADM-03, CUS-02. **Tahap:** R2.

**Persyaratan feature:** FR06, NFR07. **Aturan bisnis:** BR01, BR03, BR04, BR05.

#### US-F08-01. Menerbitkan slot dari kalender cabang

As a Branch Admin, I want membuka slot dari kalender serta templat yang berlaku, so that kapasitas yang ditawarkan pelanggan sesuai operasi cabang.

**Persyaratan terkait:** FR06, NFR07.

**AC-F08-01-01: Normal**

- **Given** kalender buka dan templat slot cabang aktif.
- **When** slot tanggal operasional dibentuk.
- **Then** sistem menyimpan jendela, cutoff, batas titik, dan unit menurut versi konfigurasi.

**AC-F08-01-02: Kalender**

- **Given** tanggal memiliki penutupan cabang.
- **When** pembentukan slot dijalankan.
- **Then** slot baru yang bertentangan tidak ditawarkan untuk reservasi.

**AC-F08-01-03: Idempotensi**

- **Given** slot tanggal dan templat telah terbentuk.
- **When** pembentukan dijalankan ulang.
- **Then** sistem tidak membuat slot duplikat.

**AC-F08-01-04: Zona waktu**

- **Given** batas hari Asia/Jakarta berbeda dari UTC.
- **When** slot dibentuk.
- **Then** tanggal operasional mengikuti zona cabang dan timestamp disimpan UTC.

#### US-F08-02. Reservasi atomik dan kondisi kapasitas terakhir

As a Branch Admin, I want memiliki reservasi yang konsisten saat pelanggan memesan bersamaan, so that jadwal tidak melebihi batas titik dan unit.

**Persyaratan terkait:** FR06, NFR07.

**AC-F08-02-01: Normal**

- **Given** slot memiliki sisa titik dan unit yang mencukupi.
- **When** pesanan dikonfirmasi.
- **Then** kapasitas diperiksa di bawah lock dan satu reservasi aktif per pesanan serta jenis dibuat.

**AC-F08-02-02: Concurrency**

- **Given** dua konfirmasi bersaing untuk kapasitas terakhir.
- **When** transaksi berjalan bersamaan.
- **Then** hanya permintaan yang masih memenuhi kapasitas disahkan dan yang lain menerima 409.

**AC-F08-02-03: Muatan**

- **Given** sisa titik mencukupi tetapi sisa unit tidak mencukupi.
- **When** konfirmasi dilakukan.
- **Then** server menolak reservasi tanpa melebihi batas unit.

**AC-F08-02-04: Rollback**

- **Given** penyimpanan snapshot atau audit gagal.
- **When** konfirmasi diproses.
- **Then** pesanan dan reservasi tidak tersimpan sebagian serta kapasitas tidak berkurang.

#### US-F08-03. Perpindahan dan pelepasan reservasi

As a Branch Admin, I want memindahkan atau melepas reservasi melalui tindakan sah, so that kapasitas pulih tanpa merusak pesanan lain.

**Persyaratan terkait:** FR06, NFR07.

**AC-F08-03-01: Normal**

- **Given** slot baru valid.
- **When** reschedule dijalankan.
- **Then** slot lama dan baru dikunci dalam urutan ID yang tetap lalu reservasi dipindahkan dalam satu transaksi.

**AC-F08-03-02: Konflik**

- **Given** slot baru tidak dapat menerima muatan.
- **When** reschedule dijalankan.
- **Then** reservasi lama tidak dilepas dan alasan konflik tersedia.

**AC-F08-03-03: Normal**

- **Given** pembatalan sebelum pickup sah.
- **When** reservasi dilepas.
- **Then** kapasitas pulih sekali dan histori reservasi dipertahankan.

**AC-F08-03-04: Idempotensi**

- **Given** event pelepasan telah diterapkan.
- **When** retry dijalankan.
- **Then** kapasitas tidak bertambah dua kali dan hanya satu reservasi aktif tetap dimungkinkan.

#### US-F08-04. Menutup slot dan menurunkan kapasitas

As a Branch Admin, I want menutup slot atau menyesuaikan kapasitas dengan pemeriksaan dampak, so that pelanggan terjadwal tetap mendapatkan penanganan yang jelas.

**Persyaratan terkait:** FR06, NFR07.

**AC-F08-04-01: Normal**

- **Given** slot belum memiliki reservasi terdampak.
- **When** saya menutup atau menyesuaikan kapasitas.
- **Then** sistem mencatat alasan dan slot tidak menerima pesanan baru sesuai konfigurasi.

**AC-F08-04-02: Validasi**

- **Given** batas baru lebih rendah dari reservasi aktif.
- **When** saya menyimpan perubahan.
- **Then** server menolak penurunan langsung dan menunjukkan pesanan terdampak.

**AC-F08-04-03: Pengecualian**

- **Given** penutupan darurat diperlukan dan terdapat reservasi.
- **When** saya menyiapkan tindak lanjut.
- **Then** sistem mencatat daftar dampak serta proses reschedule atau bantuan sebelum perubahan diselesaikan.

**AC-F08-04-04: Histori**

- **Given** slot berubah.
- **When** saya melihat riwayat.
- **Then** versi, petugas, alasan, dan reservasi terdampak dapat ditelusuri.

### F09. Batch, armada, dan dispatch

Menyusun urutan kunjungan dengan muatan, kendaraan, dan kurir yang sah.

**Perjalanan:** J13 Dispatch. **Halaman:** ADM-04, CUR-01. **Tahap:** R2.

**Persyaratan feature:** FR08, NFR07. **Aturan bisnis:** BR03, BR05, BR11, BR23, BR25.

#### US-F09-01. Membuat draft batch cabang

As a Branch Admin, I want mengelompokkan kunjungan pickup dan delivery dalam draft batch, so that armada dapat menjalankan jadwal cabang secara terencana.

**Persyaratan terkait:** FR08, NFR07.

**AC-F09-01-01: Normal**

- **Given** kunjungan eligible berasal dari cabang dan jadwal sah.
- **When** saya membuat draft dan menambahkan stop.
- **Then** sistem menyimpan batch serta stop tanpa duplikasi kunjungan aktif pesanan dan jenis.

**AC-F09-01-02: Validasi**

- **Given** stop berasal dari cabang lain atau delivery belum eligible.
- **When** saya menambahkannya.
- **Then** server menolak stop dengan alasan kelayakan spesifik.

**AC-F09-01-03: Normal**

- **Given** batch masih draft.
- **When** saya mengubah atau menghapus stop.
- **Then** urutan dan proyeksi muatan dihitung ulang tanpa menandai kunjungan telah terlaksana.

**AC-F09-01-04: Validasi**

- **Given** kunjungan sudah masuk batch aktif lain.
- **When** saya menambahkannya.
- **Then** sistem menolak assignment ganda.

#### US-F09-02. Menetapkan kurir dan kendaraan

As a Branch Admin, I want memilih kurir dan kendaraan yang tersedia serta sah, so that penugasan sesuai kewenangan dan kapasitas armada.

**Persyaratan terkait:** FR08, NFR07.

**AC-F09-02-01: Normal**

- **Given** kurir memiliki role Courier aktif pada cabang dan kendaraan tersedia.
- **When** saya menetapkan keduanya.
- **Then** sistem mencatat assignment dan batas kendaraan pada batch.

**AC-F09-02-02: Validasi**

- **Given** role kurir berakhir atau profil tidak aktif.
- **When** penugasan disimpan.
- **Then** server menolak kurir tersebut.

**AC-F09-02-03: Validasi**

- **Given** kendaraan tidak tersedia atau berasal dari cabang lain.
- **When** penugasan disimpan.
- **Then** server menolak konfigurasi yang tidak sah.

**AC-F09-02-04: Kapasitas**

- **Given** batas kendaraan lebih rendah dari kapasitas awal batch.
- **When** muatan dihitung.
- **Then** batas kendaraan yang lebih rendah menjadi batas efektif.

#### US-F09-03. Menghitung muatan setiap tahap rute

As a Branch Admin, I want melihat proyeksi muatan sebelum dan setelah setiap stop, so that urutan rute tidak melebihi kapasitas angkut.

**Persyaratan terkait:** FR08, NFR07.

**AC-F09-03-01: Normal**

- **Given** batch memuat delivery dan pickup.
- **When** proyeksi dihitung.
- **Then** muatan awal berisi paket delivery, delivery mengurangi muatan, dan pickup menambah muatan pada tiap tahap.

**AC-F09-03-02: Batas**

- **Given** konfigurasi awal delapan titik dan dua belas unit berlaku.
- **When** stop kesembilan atau tahap bermuatan tiga belas unit ditambahkan.
- **Then** server menolak penguncian batch sampai kapasitas dipenuhi.

**AC-F09-03-03: Barang besar**

- **Given** stop memuat barang besar.
- **When** unit dihitung.
- **Then** setiap barang besar dihitung dua unit menurut konfigurasi yang berlaku.

**AC-F09-03-04: Aktual**

- **Given** jumlah kantong aktual atau jumlah kemasan berubah.
- **When** batch akan berangkat.
- **Then** sistem menghitung ulang muatan dan menahan keberangkatan bila terdapat tahap yang melebihi kapasitas.

#### US-F09-04. Mengurutkan dan mengunci batch

As a Branch Admin, I want menetapkan urutan kunjungan lalu mengunci batch, so that kurir memiliki rencana yang telah diperiksa.

**Persyaratan terkait:** FR08, NFR07.

**AC-F09-04-01: Normal**

- **Given** draft memiliki assignment dan proyeksi muatan sah.
- **When** saya mengubah urutan lalu mengunci dengan expected_version.
- **Then** sistem menyimpan urutan unik serta versi terkunci sebagai acuan kurir.

**AC-F09-04-02: Konflik**

- **Given** draft berubah sejak saya membukanya.
- **When** saya mengunci versi lama.
- **Then** server mengembalikan 409 tanpa menimpa urutan baru.

**AC-F09-04-03: Validasi**

- **Given** urutan mengandung nomor ganda atau stop yang hilang.
- **When** penguncian diminta.
- **Then** server menolak dan menunjukkan data yang perlu diperbaiki.

**AC-F09-04-04: Batas integrasi**

- **Given** batch terkunci.
- **When** navigasi dibuka.
- **Then** sistem mengikuti urutan PWA dan tidak mengklaim mengoptimalkan rute otomatis.

#### US-F09-05. Mengalihkan penugasan dan mengendalikan keberangkatan

As a Branch Admin, I want mengalihkan tugas serta memeriksa ulang batch sebelum berangkat, so that perubahan personel dan kelayakan tidak menghasilkan penyerahan yang salah.

**Persyaratan terkait:** FR08, NFR07.

**AC-F09-05-01: Normal**

- **Given** kurir tidak dapat bertugas dan belum terjadi serah custody yang tidak selesai.
- **When** saya mengalihkan batch ke kurir sah.
- **Then** assignment baru tercatat dan akses kurir lama terhadap stop dicabut.

**AC-F09-05-02: Custody**

- **Given** barang sudah dibawa kurir lama.
- **When** pengalihan diperlukan.
- **Then** serah custody dan bukti dicatat sebelum tugas dianggap beralih secara operasional.

**AC-F09-05-03: Pembayaran**

- **Given** receipt dibalik atau saldo delivery menjadi positif sebelum berangkat.
- **When** batch diperiksa.
- **Then** delivery terkait ditahan dan batch membutuhkan penyesuaian yang tercatat.

**AC-F09-05-04: Audit**

- **Given** pengalihan atau penahanan disimpan.
- **When** saya membuka histori.
- **Then** alasan, petugas, waktu, perubahan assignment, dan dampak stop tersedia.

### F10. Tugas kurir dan navigasi Google Maps

Menyediakan urutan kerja, peta operasional, dan URL navigasi tanpa pelacakan latar belakang.

**Perjalanan:** J14 Navigasi kurir. **Halaman:** CUR-01, CUR-02. **Tahap:** R2.

**Persyaratan feature:** FR08, FR23, NFR18. **Aturan bisnis:** BR23, BR25.

#### US-F10-01. Membaca tugas hari ini dan detail stop

As a Courier, I want melihat batch hari ini serta detail kunjungan saya, so that saya dapat menjalankan pekerjaan sesuai urutan dan instruksi.

**Persyaratan terkait:** FR08, FR23, NFR18.

**AC-F10-01-01: Normal**

- **Given** batch aktif ditugaskan kepada saya.
- **When** saya membuka Tugas.
- **Then** sistem menampilkan urutan stop, jenis pickup atau delivery, progres, dan tindakan berikutnya.

**AC-F10-01-02: Normal**

- **Given** saya membuka stop yang ditugaskan.
- **When** detail dimuat.
- **Then** alamat, pin, patokan, kontak, instruksi, foto lokasi yang diizinkan, serta jumlah kantong tersedia.

**AC-F10-01-03: Kondisi kosong**

- **Given** saya tidak memiliki batch aktif.
- **When** halaman dimuat.
- **Then** sistem menyatakan belum ada tugas tanpa mengambil batch milik kurir lain.

**AC-F10-01-04: Status**

- **Given** stop telah selesai atau dibatalkan.
- **When** detail dimuat.
- **Then** sistem menampilkan histori dan menolak pencatatan keberhasilan baru yang tidak sah.

#### US-F10-02. Membuka tujuan berikutnya

As a Courier, I want membuka navigasi ke stop berikutnya melalui Google Maps, so that saya dapat memakai lokasi perangkat untuk perjalanan.

**Persyaratan terkait:** FR08, FR23, NFR18.

**AC-F10-02-01: Normal**

- **Given** stop berikutnya memiliki koordinat terkonfirmasi.
- **When** saya menekan Navigasi.
- **Then** URL Google Maps memakai api=1, destination koordinat, travelmode=driving, dan dir_action=navigate dengan encoding yang benar.

**AC-F10-02-02: Geolokasi**

- **Given** origin dihilangkan.
- **When** Google Maps dibuka.
- **Then** Google Maps dapat menggunakan lokasi perangkat bila tersedia dan PWA tidak mengklaim menerima posisi balik.

**AC-F10-02-03: Privasi**

- **Given** URL navigasi dibentuk.
- **When** saya meninjau URL.
- **Then** URL hanya berisi koordinat serta parameter navigasi tanpa nama, telepon, atau identifier internal.

**AC-F10-02-04: Status**

- **Given** saya membuka lalu menutup Google Maps.
- **When** saya kembali ke PWA.
- **Then** stop belum otomatis succeeded dan memerlukan attempt serta bukti yang sah.

#### US-F10-03. Membuka rute beberapa tujuan

As a Courier, I want membuka segmen rute sesuai urutan PWA, so that saya dapat menavigasi beberapa kunjungan pada perangkat seluler.

**Persyaratan terkait:** FR08, FR23, NFR18.

**AC-F10-03-01: Normal**

- **Given** batch memiliki lebih dari empat tujuan.
- **When** saya membuka Rute Segmen.
- **Then** sistem membagi urutan menjadi segmen maksimum tiga waypoint dan satu destination.

**AC-F10-03-02: Batas URL**

- **Given** URL segmen dibentuk.
- **When** panjang setelah encoding diperiksa.
- **Then** URL tidak melebihi 2.048 karakter dan generator menyediakan fallback tujuan tunggal bila perlu.

**AC-F10-03-03: Kompatibilitas**

- **Given** perangkat tidak mendukung waypoint.
- **When** saya membuka navigasi.
- **Then** tujuan berikutnya tetap tersedia sebagai fallback tanpa mengubah urutan PWA.

**AC-F10-03-04: Urutan**

- **Given** Google Maps menampilkan pilihan mode kendaraan atau rute jalan.
- **When** saya kembali ke PWA.
- **Then** urutan tugas tetap berasal dari PWA dan tidak berubah karena pilihan navigasi eksternal.

#### US-F10-04. Menangani peta dan lokasi yang gagal

As a Courier, I want memakai alamat tekstual serta mencatat kendala GPS atau peta, so that saya tetap dapat menangani kunjungan dengan bukti yang benar.

**Persyaratan terkait:** FR08, FR23, NFR18.

**AC-F10-04-01: Pengecualian**

- **Given** OpenFreeMap tidak tersedia.
- **When** saya membuka stop.
- **Then** alamat, patokan, kontak, dan tombol tujuan tunggal tetap tersedia bila koordinat terkonfirmasi ada.

**AC-F10-04-02: Pengecualian**

- **Given** GPS tidak diizinkan atau tidak tersedia.
- **When** saya mencatat attempt.
- **Then** sistem menyatakan kondisi lokasi tidak tersedia dan menawarkan bukti alternatif untuk penelaahan Admin.

**AC-F10-04-03: Integritas**

- **Given** pin tujuan belum terverifikasi.
- **When** navigasi diminta.
- **Then** sistem menahan URL tujuan yang tidak sah dan meminta bantuan tanpa menciptakan koordinat.

**AC-F10-04-04: Privasi**

- **Given** saya berada di luar halaman tindakan lokasi.
- **When** PWA berjalan di latar belakang.
- **Then** sistem tidak melakukan pelacakan GPS terus-menerus.

### F11. Pickup, attempt, dan custody kurir

Mencatat penerimaan barang dan kendala penjemputan dengan bukti yang sah.

**Perjalanan:** J15 Penjemputan. **Halaman:** CUR-02, ADM-02. **Tahap:** R2.

**Persyaratan feature:** FR09, NFR07, NFR18. **Aturan bisnis:** BR06, BR07, BR25.

#### US-F11-01. Memulai perjalanan ke pickup

As a Courier, I want memulai kunjungan yang ditugaskan, so that progres penjemputan tercatat sesuai pelaksanaan.

**Persyaratan terkait:** FR09, NFR07, NFR18.

**AC-F11-01-01: Normal**

- **Given** stop pickup assigned kepada saya dan batch sah.
- **When** saya memulai perjalanan.
- **Then** sistem mengubah stop menjadi en_route dan mencatat waktu serta aktor.

**AC-F11-01-02: Validasi**

- **Given** stop tidak ditugaskan atau sudah dibatalkan.
- **When** saya memulai perjalanan.
- **Then** server menolak transisi tanpa membuat attempt baru.

**AC-F11-01-03: Concurrency**

- **Given** Admin membatalkan atau mengalihkan stop sebelum submit saya.
- **When** permintaan versi lama dikirim.
- **Then** server menolak perubahan yang sudah tidak sah dan meminta pemuatan ulang.

#### US-F11-02. Mencatat pickup langsung berhasil

As a Courier, I want mencatat penerimaan kantong, penerima titipan, dan bukti pickup, so that barang masuk custody LaundryMoe dengan jejak yang jelas.

**Persyaratan terkait:** FR09, NFR07, NFR18.

**AC-F11-02-01: Normal**

- **Given** stop pickup sah dan bukti telah tersedia.
- **When** saya mencatat jumlah kantong, pihak penyerah, waktu, dan hasil berhasil.
- **Then** sistem menyimpan attempt, mengubah stop succeeded, mencatat custody ke kurir, dan membuka antrean intake secara atomik.

**AC-F11-02-02: Validasi**

- **Given** jumlah aktual atau bukti wajib belum lengkap.
- **When** saya menandai berhasil.
- **Then** server menolak keberhasilan dan menunjukkan bidang yang harus dilengkapi.

**AC-F11-02-03: Batas tindakan**

- **Given** saya menerima kantong tertutup.
- **When** pickup dicatat.
- **Then** sistem tidak meminta inspeksi isi oleh kurir dan pencatatan kondisi isi tetap dilakukan di cabang.

**AC-F11-02-04: Idempotensi**

- **Given** attempt dengan client_event_id telah diterima.
- **When** saya mengulang payload sama.
- **Then** sistem mengembalikan hasil sebelumnya tanpa custody atau attempt ganda.

#### US-F11-03. Pickup unattended dan selisih kantong

As a Courier, I want mencocokkan lokasi serta jumlah kantong dengan instruksi unattended, so that pengambilan mengikuti bukti dan selisih tidak disembunyikan.

**Persyaratan terkait:** FR09, NFR07, NFR18.

**AC-F11-03-01: Normal**

- **Given** foto lokasi dan instruksi unattended tersedia.
- **When** saya menemukan kemasan yang sesuai.
- **Then** sistem menyediakan pencatatan foto aktual, jumlah kantong, waktu, dan pickup berhasil dengan custody.

**AC-F11-03-02: Selisih**

- **Given** jumlah kantong aktual berbeda dari permintaan.
- **When** saya mencatat jumlah dan alasan selisih.
- **Then** selisih tersimpan serta Admin mendapat antrean pemeriksaan tanpa mengubah permintaan awal.

**AC-F11-03-03: Pengecualian**

- **Given** barang tidak ditemukan atau lokasi tidak sesuai.
- **When** saya mencatat gagal dengan alasan dan bukti.
- **Then** stop gagal tercatat dan pesanan belum dianggap dipickup.

**AC-F11-03-04: Integritas**

- **Given** bukti foto masih pending.
- **When** saya menandai pickup berhasil.
- **Then** sistem menahan keberhasilan sampai bukti tersedia atau alternatif disahkan sesuai prosedur.

#### US-F11-04. Pickup gagal dan kunjungan ulang

As a Courier, I want mencatat attempt gagal dengan alasan yang sesuai, so that Admin dapat menindaklanjuti pelanggan dan jadwal.

**Persyaratan terkait:** FR09, NFR07, NFR18.

**AC-F11-04-01: Normal**

- **Given** pelanggan tidak tersedia atau barang tidak dapat diambil.
- **When** saya mencatat alasan, waktu, dan bukti yang diwajibkan reason code.
- **Then** sistem menyimpan attempt gagal dan menampilkan tindak lanjut Admin.

**AC-F11-04-02: Histori**

- **Given** kunjungan sebelumnya gagal.
- **When** Admin menjadwalkan kunjungan ulang.
- **Then** attempt awal tetap tersimpan dan kunjungan baru mengikuti pemeriksaan slot serta kapasitas.

**AC-F11-04-03: Validasi**

- **Given** reason code memerlukan bukti tetapi bukti belum tersedia.
- **When** attempt gagal disimpan.
- **Then** server meminta bukti atau alur alternatif yang diperiksa Admin.

**AC-F11-04-04: Custody**

- **Given** pickup tidak pernah berhasil.
- **When** status gagal dicatat.
- **Then** sistem tidak menciptakan custody barang yang belum diterima.

#### US-F11-05. Bukti alternatif saat kamera atau GPS gagal

As a Branch Admin, I want menelaah bukti alternatif kurir saat perangkat bermasalah, so that keberhasilan operasional tetap didukung bukti yang dapat diperiksa.

**Persyaratan terkait:** FR09, NFR07, NFR18.

**AC-F11-05-01: Pengecualian**

- **Given** kurir melaporkan kamera atau GPS tidak tersedia.
- **When** saya membuka eskalasi.
- **Then** sistem menampilkan kondisi perangkat, data yang tersedia, dan bukti alternatif yang diajukan.

**AC-F11-05-02: Normal**

- **Given** bukti alternatif memadai menurut checklist.
- **When** saya menyetujui dengan alasan.
- **Then** persetujuan, pemeriksa, dan bukti tercatat sebelum aksi yang bergantung pada bukti disahkan.

**AC-F11-05-03: Penolakan**

- **Given** bukti belum memadai.
- **When** saya menolak atau meminta tambahan.
- **Then** aksi operasional belum dinyatakan berhasil dan kebutuhan tindak lanjut ditampilkan.

**AC-F11-05-04: Integritas**

- **Given** koordinat atau foto asli tidak tersedia.
- **When** eskalasi diproses.
- **Then** sistem tidak mengisi GPS atau gambar buatan sebagai bukti aktual.

#### US-F11-06. Menyerahkan pickup ke cabang

As a Courier, I want mencatat serah barang kepada petugas cabang yang benar, so that custody berpindah secara jelas sebelum inspeksi.

**Persyaratan terkait:** FR09, NFR07, NFR18.

**AC-F11-06-01: Normal**

- **Given** barang telah diterima kurir dan tiba di cabang pesanan.
- **When** serah barang dicatat bersama petugas penerima.
- **Then** sistem menautkan jumlah kantong, bukti, waktu, dan custody ke cabang.

**AC-F11-06-02: Validasi**

- **Given** cabang penerima berbeda dari cabang pesanan.
- **When** serah barang diminta.
- **Then** server menolak perubahan cabang dan meminta penanganan Admin.

**AC-F11-06-03: Selisih**

- **Given** kantong yang diserahkan berbeda dari pickup.
- **When** petugas mencatat penerimaan.
- **Then** sistem menyimpan selisih dan rantai bukti untuk investigasi.

**AC-F11-06-04: Idempotensi**

- **Given** serah barang sudah tercatat.
- **When** retry dilakukan.
- **Then** sistem tidak membuat perpindahan custody kedua.

### F12. Intake dan inspeksi aktual

Menerima barang, mencatat kuantitas dan kondisi, serta menjaga jejak aktual.

**Perjalanan:** J16 Inspeksi. **Halaman:** OPS-01, ADM-02. **Tahap:** R3.

**Persyaratan feature:** FR09, FR10. **Aturan bisnis:** BR02, BR07, BR08, BR09, BR14.

#### US-F12-01. Antrean intake dan penerimaan cabang

As a Laundry Operator, I want menerima pesanan pickup berhasil pada cabang saya, so that inspeksi dilakukan pada barang dan pesanan yang benar.

**Persyaratan terkait:** FR09, FR10.

**AC-F12-01-01: Normal**

- **Given** pickup berhasil dan custody menuju cabang saya.
- **When** saya membuka antrean intake.
- **Then** sistem menampilkan nomor internal, bukti pickup, kantong, layanan yang diminta, dan instruksi.

**AC-F12-01-02: Normal**

- **Given** saya mencocokkan kantong dan mencatat penerimaan.
- **When** intake disimpan.
- **Then** penerima, waktu, jumlah aktual, dan referensi pickup tersimpan dengan custody cabang.

**AC-F12-01-03: Validasi**

- **Given** pickup belum berhasil atau pesanan berasal dari cabang lain.
- **When** intake diminta.
- **Then** server menolak penerimaan normal tersebut.

**AC-F12-01-04: Concurrency**

- **Given** intake yang sama telah dibuat petugas lain.
- **When** saya mengirim ulang.
- **Then** sistem mencegah intake aktif ganda dan meminta pemeriksaan rekaman yang ada.

#### US-F12-02. Menimbang layanan kiloan

As a Laundry Operator, I want mencatat berat aktual untuk setiap layanan kiloan, so that harga dihitung dari kuantitas yang benar.

**Persyaratan terkait:** FR09, FR10.

**AC-F12-02-01: Normal**

- **Given** line layanan menggunakan kilogram.
- **When** saya mencatat berat positif dalam presisi yang didukung.
- **Then** sistem menyimpan numeric(8,3) kilogram dan menghitung biaya dengan tarif, minimum, serta pembulatan tersnapshot.

**AC-F12-02-02: Validasi**

- **Given** berat negatif, nol yang tidak sah, atau melampaui presisi penyimpanan.
- **When** saya menyimpan.
- **Then** server menolak data dan tidak memakai float untuk menghitung nominal.

**AC-F12-02-03: Harga**

- **Given** berat aktual berbeda dari perkiraan tetapi dasar harga tidak berubah.
- **When** harga dihitung.
- **Then** sistem menampilkan selisih aktual tanpa meminta persetujuan tambahan hanya karena perbedaan kuantitas.

**AC-F12-02-04: Histori**

- **Given** kuantitas perlu dikoreksi setelah harga terbit.
- **When** saya mengajukan koreksi.
- **Then** sistem menghasilkan revisi tercatat dan tidak menimpa versi harga yang telah diterbitkan.

#### US-F12-03. Menghitung layanan satuan

As a Laundry Operator, I want mencatat jenis dan jumlah item aktual, so that tagihan satuan mencerminkan barang yang diterima.

**Persyaratan terkait:** FR09, FR10.

**AC-F12-03-01: Normal**

- **Given** layanan memiliki unit item.
- **When** saya mencatat jumlah item dan jenis layanan.
- **Then** sistem menyimpan jumlah bulat serta menghitung tarif per item sesuai snapshot.

**AC-F12-03-02: Validasi**

- **Given** jumlah item pecahan atau layanan tidak sesuai katalog cabang.
- **When** saya menyimpan.
- **Then** server menolak dan meminta perbaikan atau eskalasi harga kepada Admin.

**AC-F12-03-03: Selisih**

- **Given** jumlah aktual berbeda dari requested line.
- **When** inspeksi selesai.
- **Then** sistem mempertahankan permintaan awal dan menampilkan aktual serta selisih untuk ditinjau.

**AC-F12-03-04: Multi layanan**

- **Given** pesanan memuat kiloan dan satuan.
- **When** saya menyelesaikan inspeksi.
- **Then** rincian aktual tetap terpisah per layanan dan berada pada satu pesanan serta satu invoice aktif.

#### US-F12-04. Mencatat kondisi awal dan selisih

As a Laundry Operator, I want mendokumentasikan noda, kerusakan, atau perbedaan barang, so that kondisi awal dapat ditelusuri saat terjadi klaim.

**Persyaratan terkait:** FR09, FR10.

**AC-F12-04-01: Normal**

- **Given** checklist intake berlaku untuk layanan.
- **When** saya mencatat hasil setiap item pemeriksaan.
- **Then** hasil tersimpan bersama snapshot checklist dan petugas pemeriksa.

**AC-F12-04-02: Bukti**

- **Given** terdapat kondisi atau selisih yang memerlukan foto.
- **When** saya menyimpan temuan.
- **Then** sistem mewajibkan bukti available sebelum temuan dinyatakan lengkap.

**AC-F12-04-03: Pengecualian**

- **Given** jumlah kantong atau isi berbeda dari bukti pickup.
- **When** saya menandai discrepancy.
- **Then** Admin mendapat antrean pemeriksaan rantai bukti sebelum proses terdampak dilanjutkan.

**AC-F12-04-04: Histori**

- **Given** checklist master berubah sesudah inspeksi.
- **When** hasil dibaca kembali.
- **Then** hasil lama tetap memakai versi checklist yang digunakan saat pemeriksaan.

#### US-F12-05. Mengajukan layanan di luar katalog

As a Laundry Operator, I want mengeskalasi temuan yang memerlukan layanan atau biaya baru, so that perubahan tidak diterapkan tanpa kewenangan dan persetujuan pelanggan.

**Persyaratan terkait:** FR09, FR10.

**AC-F12-05-01: Normal**

- **Given** inspeksi menemukan kebutuhan layanan di luar permintaan.
- **When** saya mencatat usulan serta alasan.
- **Then** sistem menahan bagian terdampak dan meneruskan usulan kepada Branch Admin.

**AC-F12-05-02: Otorisasi**

- **Given** saya tidak memiliki kewenangan harga di luar katalog.
- **When** saya memasukkan tarif bebas langsung.
- **Then** server menolak penerbitan tarif tersebut.

**AC-F12-05-03: Persetujuan**

- **Given** Admin menyusun layanan atau biaya di luar dasar yang diterima.
- **When** harga diterbitkan.
- **Then** versi memerlukan persetujuan pelanggan sebelum pekerjaan terdampak dimulai.

**AC-F12-05-04: Penolakan**

- **Given** pelanggan menolak perubahan.
- **When** Admin menetapkan revisi atau pengembalian.
- **Then** sistem mempertahankan temuan dan keputusan tanpa menyetujui usulan secara otomatis.

### F13. Versi harga dan persetujuan pelanggan

Menerbitkan harga sah dan consent yang terikat versi aktif.

**Perjalanan:** J17 Persetujuan harga. **Halaman:** OPS-01, ADM-02, CUS-05. **Tahap:** R3.

**Persyaratan feature:** FR10, FR07, NFR07. **Aturan bisnis:** BR08, BR09, BR10, BR14.

#### US-F13-01. Menerbitkan harga aktual berdasarkan snapshot

As a Laundry Operator, I want menerbitkan harga hasil inspeksi menurut dasar yang telah diterima, so that pesanan memiliki harga yang sah dan dapat ditelusuri.

**Persyaratan terkait:** FR10, FR07, NFR07.

**AC-F13-01-01: Normal**

- **Given** intake lengkap dan seluruh item memakai dasar tarif yang diterima.
- **When** saya menerbitkan harga aktual.
- **Then** server menghitung rincian, minimum, pembulatan, biaya sah, total, dan ETA lalu menyimpan versi immutable.

**AC-F13-01-02: Validasi**

- **Given** client mengirim total yang berbeda dari hasil server.
- **When** harga diproses.
- **Then** server memakai perhitungan sah dan menolak manipulasi nilai.

**AC-F13-01-03: Harga**

- **Given** perbedaan hanya berupa kuantitas menurut dasar yang telah diterima.
- **When** versi diterbitkan.
- **Then** harga dapat disahkan tanpa persetujuan tambahan yang tidak diwajibkan.

**AC-F13-01-04: Histori**

- **Given** tarif master baru diterbitkan setelah booking.
- **When** harga aktual dihitung.
- **Then** tarif pesanan tetap memakai snapshot yang sah tanpa mengambil tarif terbaru secara diam-diam.

#### US-F13-02. Menerbitkan perubahan yang memerlukan persetujuan

As a Branch Admin, I want menjelaskan perubahan layanan, tarif, dan biaya melalui versi harga baru, so that pelanggan dapat menyetujui perubahan dengan informasi lengkap.

**Persyaratan terkait:** FR10, FR07, NFR07.

**AC-F13-02-01: Normal**

- **Given** terdapat perubahan di luar dasar yang diterima.
- **When** saya menerbitkan versi dengan alasan.
- **Then** sistem menetapkan awaiting_approval dan menampilkan sebelum, sesudah, rincian perubahan, total, serta ETA kepada pelanggan.

**AC-F13-02-02: Validasi**

- **Given** alasan perubahan atau item biaya wajib tidak lengkap.
- **When** saya menerbitkan.
- **Then** server menolak versi yang tidak lengkap.

**AC-F13-02-03: Histori**

- **Given** harga sebelumnya telah diterbitkan.
- **When** versi baru dibuat.
- **Then** versi sebelumnya tetap tersimpan dan tidak diperbarui in-place.

**AC-F13-02-04: Proses**

- **Given** persetujuan wajib belum diberikan.
- **When** Operator mencoba memulai pekerjaan terdampak.
- **Then** server menahan pekerjaan dan menunjukkan versi yang menunggu persetujuan.

#### US-F13-03. Menyetujui versi harga aktif

As a Pelanggan, I want menyetujui perubahan harga setelah membaca rinciannya, so that layanan dapat dilanjutkan sesuai keputusan saya.

**Persyaratan terkait:** FR10, FR07, NFR07.

**AC-F13-03-01: Normal**

- **Given** versi aktif awaiting_approval milik pesanan saya.
- **When** saya membaca perubahan dan menyetujuinya.
- **Then** sistem menyimpan keputusan untuk price_version_id aktif, aktor, kanal, serta waktu dan membuka pekerjaan yang sah.

**AC-F13-03-02: Konflik**

- **Given** versi baru diterbitkan saat halaman persetujuan lama terbuka.
- **When** saya menyetujui versi lama.
- **Then** server mengembalikan 409 dan meminta saya membaca versi aktif.

**AC-F13-03-03: Otorisasi**

- **Given** price version milik pelanggan lain.
- **When** saya mengirim approval.
- **Then** server menolak tanpa mengungkap isi harga.

**AC-F13-03-04: Idempotensi**

- **Given** approval versi tersebut telah tersimpan.
- **When** saya mengulangi keputusan yang sama.
- **Then** sistem tidak membuat consent atau event pembukaan produksi ganda.

#### US-F13-04. Menolak perubahan harga

As a Pelanggan, I want menolak versi harga dan membaca konsekuensi berikutnya, so that saya dapat memilih penyelesaian tanpa layanan baru berjalan otomatis.

**Persyaratan terkait:** FR10, FR07, NFR07.

**AC-F13-04-01: Normal**

- **Given** versi aktif memerlukan persetujuan.
- **When** saya menolak dan memberikan alasan yang diminta.
- **Then** sistem mencatat penolakan, menetapkan revision_required, dan meneruskan tindak lanjut kepada Admin.

**AC-F13-04-02: Proses**

- **Given** penolakan telah tercatat.
- **When** pekerjaan terdampak akan dimulai.
- **Then** server menolak sampai versi revisi sah atau disposition selesai.

**AC-F13-04-03: Custody**

- **Given** barang sudah diterima cabang.
- **When** saya menolak perubahan.
- **Then** sistem menjelaskan revisi atau pengembalian dan tidak menganggap barang sudah kembali.

**AC-F13-04-04: Biaya**

- **Given** terdapat biaya yang sebelumnya telah diterima.
- **When** Admin menindaklanjuti.
- **Then** penyelesaian memakai biaya sah tersebut dan tidak menambahkan biaya tanpa persetujuan.

#### US-F13-05. Menangani harga yang belum dijawab

As a Branch Admin, I want memantau versi harga yang belum mendapat keputusan, so that saya dapat menindaklanjuti pelanggan sebelum pekerjaan tertunda lama.

**Persyaratan terkait:** FR10, FR07, NFR07.

**AC-F13-05-01: Batas waktu**

- **Given** harga awaiting_approval diterbitkan.
- **When** 24 jam berlalu tanpa keputusan.
- **Then** sistem menampilkan tindak lanjut wajib dalam antrean Admin.

**AC-F13-05-02: Normal**

- **Given** saya melakukan kontak resmi.
- **When** hasil tindak lanjut dicatat.
- **Then** waktu, kanal, hasil, dan tindakan berikutnya tersimpan.

**AC-F13-05-03: Keamanan proses**

- **Given** pelanggan belum menjawab.
- **When** scheduler berjalan berulang.
- **Then** sistem tidak menyetujui harga, memulai layanan terdampak, atau membuang barang secara otomatis.

**AC-F13-05-04: Histori**

- **Given** versi diganti setelah tindak lanjut.
- **When** saya membaca histori.
- **Then** tindak lanjut lama tetap terhubung ke versi awal dan tindakan aktif mengacu versi baru.

### F14. Pekerjaan produksi per layanan

Mengendalikan pekerjaan terpisah per line dengan guard harga dan histori.

**Perjalanan:** J18 Produksi. **Halaman:** OPS-02, ADM-02. **Tahap:** R3.

**Persyaratan feature:** FR11, FR10. **Aturan bisnis:** BR10, BR14, BR15.

#### US-F14-01. Antrean pekerjaan dan informasi instruksi

As a Laundry Operator, I want melihat pekerjaan cabang menurut layanan, deadline, dan status, so that saya dapat mengerjakan line yang benar sesuai instruksi.

**Persyaratan terkait:** FR11, FR10.

**AC-F14-01-01: Normal**

- **Given** line aktual sah dan harga sudah valid.
- **When** job dibentuk.
- **Then** sistem membuat paling banyak satu job aktif per line dan menampilkan kode internal, layanan, instruksi, serta batas waktu.

**AC-F14-01-02: Filter**

- **Given** saya memilih status atau jenis layanan.
- **When** antrean dimuat.
- **Then** hasil hanya mencakup cabang dan permission saya dengan pagination.

**AC-F14-01-03: Validasi**

- **Given** job milik cabang lain diketahui.
- **When** saya membuka detail.
- **Then** server menolak akses sesuai scope.

**AC-F14-01-04: Persetujuan**

- **Given** line menunggu consent wajib.
- **When** antrean ditampilkan.
- **Then** job tidak ditawarkan sebagai dapat mulai dan alasan penahanan terlihat.

#### US-F14-02. Memulai dan memajukan pekerjaan

As a Laundry Operator, I want mencatat transisi pengerjaan yang sah, so that progres layanan tercatat sesuai pelaksanaan.

**Persyaratan terkait:** FR11, FR10.

**AC-F14-02-01: Normal**

- **Given** harga sah dan tidak ada consent wajib tertunda.
- **When** saya memulai job queued.
- **Then** sistem mencatat processing, aktor, dan waktu melalui transisi yang diperbolehkan.

**AC-F14-02-02: Pembayaran**

- **Given** invoice belum lunas tetapi harga telah sah.
- **When** saya memulai pekerjaan.
- **Then** sistem mengizinkan produksi sesuai ketentuan tanpa mengizinkan penyerahan sebelum lunas.

**AC-F14-02-03: Validasi**

- **Given** transisi melompati tahap wajib atau job sudah cancelled.
- **When** saya mengirim status baru.
- **Then** server menolak transisi dan mempertahankan status sebelumnya.

**AC-F14-02-04: Concurrency**

- **Given** versi job telah berubah oleh petugas lain.
- **When** saya mengirim expected_version lama.
- **Then** server mengembalikan 409 tanpa kehilangan histori.

#### US-F14-03. Menahan dan melanjutkan pekerjaan

As a Laundry Operator, I want menahan pekerjaan dengan alasan dan melanjutkannya setelah kendala selesai, so that kendala produksi serta dampaknya tercatat.

**Persyaratan terkait:** FR11, FR10.

**AC-F14-03-01: Normal**

- **Given** mesin atau kondisi barang menghalangi proses.
- **When** saya menetapkan on_hold dengan reason code dan bukti yang diwajibkan.
- **Then** sistem menyimpan alasan dan memberi antrean tindak lanjut Admin.

**AC-F14-03-02: Normal**

- **Given** kendala telah ditangani dan harga tetap sah.
- **When** saya melanjutkan transisi yang diizinkan.
- **Then** sistem mencatat penyelesaian hold dan melanjutkan tahap yang tepat.

**AC-F14-03-03: ETA**

- **Given** kendala mengubah perkiraan selesai.
- **When** Admin merevisi ETA.
- **Then** pelanggan menerima pemberitahuan dan ETA sebelumnya tidak dihapus.

**AC-F14-03-04: Cabang**

- **Given** pekerjaan ditahan.
- **When** pemindahan cabang otomatis dicoba.
- **Then** sistem mempertahankan cabang pesanan setelah pickup.

#### US-F14-04. Menangani beberapa pekerjaan dalam satu pesanan

As a Laundry Operator, I want melihat progres setiap line tanpa menyelesaikan pesanan terlalu dini, so that seluruh layanan dipenuhi sebelum penyerahan normal.

**Persyaratan terkait:** FR11, FR10.

**AC-F14-04-01: Normal**

- **Given** pesanan memiliki lebih dari satu line aktif.
- **When** saya menyelesaikan salah satu job.
- **Then** line itu maju ke tahap berikutnya tetapi pesanan belum dinyatakan siap jika line lain belum packed.

**AC-F14-04-02: Validasi**

- **Given** satu line dibatalkan melalui keputusan sah.
- **When** kesiapan dihitung.
- **Then** hanya line aktif yang wajib dipenuhi dan histori line batal tetap tersimpan.

**AC-F14-04-03: Konsistensi**

- **Given** worker menerima ulang event penyelesaian job.
- **When** event diproses.
- **Then** sistem tidak membuat job, kemasan, atau readiness kedua.

**AC-F14-04-04: Penyerahan**

- **Given** hanya sebagian line packed.
- **When** delivery diminta.
- **Then** server menolak pengantaran sebagian pada rilis dasar.

### F15. QC, rework, pengemasan, dan kesiapan

Menjamin mutu seluruh line serta menjaga waktu siap dan jeda deadline.

**Perjalanan:** J19 Mutu dan kesiapan. **Halaman:** OPS-03, ADM-02, CUS-04. **Tahap:** R3.

**Persyaratan feature:** FR11, FR16, FR17. **Aturan bisnis:** BR11, BR14, BR15, BR16.

#### US-F15-01. Mencatat QC dengan checklist versi

As a Laundry Operator, I want mengisi checklist QC dan hasil pemeriksaan, so that mutu laundry dapat dibuktikan sebelum dikemas.

**Persyaratan terkait:** FR11, FR16, FR17.

**AC-F15-01-01: Normal**

- **Given** job berada pada qc_pending.
- **When** saya mengisi seluruh item checklist wajib.
- **Then** sistem menyimpan snapshot checklist, outcome, petugas, waktu, dan bukti yang diwajibkan.

**AC-F15-01-02: Validasi**

- **Given** item wajib atau bukti belum lengkap.
- **When** saya menyelesaikan QC.
- **Then** server menolak penyelesaian dan menunjukkan item yang belum terpenuhi.

**AC-F15-01-03: Histori**

- **Given** QC telah dilakukan beberapa kali.
- **When** saya membaca riwayat.
- **Then** setiap hasil tersimpan terpisah dan hasil gagal tidak ditimpa hasil lulus.

**AC-F15-01-04: Versi**

- **Given** master checklist berubah setelah job terbentuk.
- **When** QC lama ditinjau.
- **Then** rekaman tetap menyajikan checklist yang benar-benar digunakan.

#### US-F15-02. Rework pertama

As a Laundry Operator, I want mengulangi pekerjaan setelah QC pertama gagal, so that hasil dapat diperbaiki dengan jejak mutu yang jelas.

**Persyaratan terkait:** FR11, FR16, FR17.

**AC-F15-02-01: Normal**

- **Given** QC gagal dan belum ada rework.
- **When** saya memulai rework dengan alasan.
- **Then** sistem mencatat rework pertama dan mempertahankan QC gagal sebagai histori.

**AC-F15-02-02: Proses**

- **Given** rework selesai.
- **When** saya mengirim kembali untuk QC.
- **Then** job kembali ke qc_pending dan memerlukan hasil QC baru sebelum packed.

**AC-F15-02-03: Validasi**

- **Given** QC belum gagal atau alasan tidak lengkap.
- **When** saya memulai rework.
- **Then** server menolak transisi yang tidak sah.

**AC-F15-02-04: Kesiapan**

- **Given** pesanan pernah siap lalu masuk rework.
- **When** rework dimulai.
- **Then** sistem menahan kelayakan penyerahan dan mencatat jeda readiness.

#### US-F15-03. Otorisasi rework kedua

As a Branch Admin, I want menyetujui rework kedua setelah menelaah hasil sebelumnya, so that pengulangan layanan mendapat pengawasan cabang.

**Persyaratan terkait:** FR11, FR16, FR17.

**AC-F15-03-01: Normal**

- **Given** job sudah menjalani rework pertama dan QC gagal kembali.
- **When** Operator mengajukan rework kedua.
- **Then** sistem menahan transisi sampai Admin cabang memberi persetujuan dengan alasan.

**AC-F15-03-02: Normal**

- **Given** saya menelaah histori dan menyetujui.
- **When** persetujuan disimpan.
- **Then** rework kedua dapat dimulai dan keputusan tertaut pada job serta hasil QC terkait.

**AC-F15-03-03: Otorisasi**

- **Given** Operator mencoba menyetujui sendiri atau Admin cabang lain menyetujui.
- **When** tindakan dikirim.
- **Then** server mengembalikan 403 atau 404 sesuai visibility.

**AC-F15-03-04: Penolakan**

- **Given** saya menolak permintaan.
- **When** keputusan disimpan.
- **Then** job tetap tertahan untuk disposition dan tidak otomatis packed.

#### US-F15-04. Pengemasan dan identifikasi paket

As a Laundry Operator, I want mencatat kemasan setelah QC lulus, so that seluruh barang dapat dicocokkan pada penyerahan.

**Persyaratan terkait:** FR11, FR16, FR17.

**AC-F15-04-01: Normal**

- **Given** QC sah telah lulus.
- **When** saya mengemas line dan mencatat jumlah unit.
- **Then** sistem memberi package code unik serta waktu packed dan tautan ke line pesanan.

**AC-F15-04-02: Validasi**

- **Given** QC belum lulus atau bukti wajib belum tersedia.
- **When** saya menandai packed.
- **Then** server menolak pengemasan final.

**AC-F15-04-03: Muatan**

- **Given** jumlah kemasan berbeda dari estimasi pickup.
- **When** kemasan disimpan.
- **Then** proyeksi muatan delivery diperbarui dan batch membutuhkan pemeriksaan kapasitas ulang.

**AC-F15-04-04: Idempotensi**

- **Given** kemasan telah tersimpan.
- **When** retry payload sama dilakukan.
- **Then** sistem tidak menambah paket atau unit ganda.

#### US-F15-05. Menetapkan siap pertama kali

As a Branch Admin, I want melihat kesiapan yang ditetapkan setelah seluruh line packed, so that pembayaran dan penyerahan memakai waktu acuan yang tepat.

**Persyaratan terkait:** FR11, FR16, FR17.

**AC-F15-05-01: Normal**

- **Given** seluruh line aktif baru selesai packed.
- **When** event AllLinesPacked diproses.
- **Then** sistem menetapkan ready_at pertama, snapshot kebijakan, payment_due_at, serta status penyerahan sesuai saldo dan preferensi.

**AC-F15-05-02: Validasi**

- **Given** satu line aktif belum packed.
- **When** readiness dievaluasi.
- **Then** sistem belum menetapkan seluruh pesanan siap.

**AC-F15-05-03: Idempotensi**

- **Given** event AllLinesPacked dikirim ulang.
- **When** worker memprosesnya.
- **Then** ready_at pertama dan deadline tidak direset.

**AC-F15-05-04: Status**

- **Given** invoice telah lunas saat seluruh line siap.
- **When** readiness dievaluasi.
- **Then** sistem menampilkan kelayakan sesuai hak delivery atau ambil cabang dan tetap mensyaratkan jadwal serta bukti penyerahan.

#### US-F15-06. Menjeda dan melanjutkan readiness

As a Branch Admin, I want mencatat jeda saat rework setelah siap, so that pelanggan tidak kehilangan waktu pembayaran akibat barang belum siap.

**Persyaratan terkait:** FR11, FR16, FR17.

**AC-F15-06-01: Normal**

- **Given** pesanan telah siap tetapi memerlukan rework.
- **When** readiness dijeda.
- **Then** ready_at pertama tetap tersimpan, kelayakan delivery ditahan, dan awal jeda tercatat.

**AC-F15-06-02: Normal**

- **Given** seluruh line kembali packed.
- **When** readiness dilanjutkan.
- **Then** deadline ditambah durasi jeda melalui deadline adjustment dengan alasan, waktu, dan audit.

**AC-F15-06-03: Notifikasi**

- **Given** deadline disesuaikan.
- **When** event diproses.
- **Then** pelanggan mendapat informasi kesiapan serta deadline terbaru.

**AC-F15-06-04: Idempotensi**

- **Given** resume event yang sama diulang.
- **When** penyesuaian dijalankan.
- **Then** durasi jeda tidak ditambahkan dua kali dan tidak ada jeda aktif yang tumpang tindih.

### F16. Invoice, saldo, dan koreksi keuangan

Menyediakan satu invoice aktif, saldo presisi, dan koreksi yang diaudit.

**Perjalanan:** J20 Tagihan. **Halaman:** CUS-06, ADM-07, OWN-05. **Tahap:** R3.

**Persyaratan feature:** FR10, FR12, FR13, FR15, NFR07. **Aturan bisnis:** BR08, BR14, BR18, BR20, BR22.

#### US-F16-01. Membentuk invoice dari harga sah

As a Branch Admin, I want memiliki invoice aktif yang mengacu versi harga sah, so that pembayaran dilakukan atas tagihan yang benar.

**Persyaratan terkait:** FR10, FR12, FR13, FR15, NFR07.

**AC-F16-01-01: Normal**

- **Given** harga aktif sudah sah.
- **When** invoice diterbitkan.
- **Then** sistem menyimpan rincian dan total dari versi harga tersebut dengan nomor publik unik.

**AC-F16-01-02: Integritas**

- **Given** pesanan sudah memiliki invoice aktif.
- **When** invoice revisi diperlukan.
- **Then** sistem mengendalikan pergantian versi sehingga tidak terdapat dua invoice aktif sekaligus.

**AC-F16-01-03: Validasi**

- **Given** harga estimated atau consent wajib tertunda.
- **When** invoice siap bayar diminta.
- **Then** server menolak penerbitan tagihan aktif untuk pembayaran yang belum sah.

**AC-F16-01-04: Histori**

- **Given** invoice sebelumnya diganti.
- **When** detail histori dibuka.
- **Then** invoice lama, alasan perubahan, receipt terkait, dan versi harga tetap dapat ditelusuri.

#### US-F16-02. Membaca rincian tagihan dan saldo

As a Pelanggan, I want melihat kuantitas aktual, biaya, pembayaran, dan saldo, so that saya mengetahui jumlah yang harus dibayar.

**Persyaratan terkait:** FR10, FR12, FR13, FR15, NFR07.

**AC-F16-02-01: Normal**

- **Given** invoice aktif milik saya tersedia.
- **When** saya membuka Tagihan.
- **Then** sistem menampilkan line aktual, tarif snapshot, minimum, pembulatan, biaya sah, total, receipt terverifikasi, dan saldo.

**AC-F16-02-02: Status**

- **Given** bukti manual baru diunggah.
- **When** saldo ditampilkan.
- **Then** bukti berstatus pending_verification dan belum mengurangi saldo terverifikasi.

**AC-F16-02-03: Presisi**

- **Given** nominal dan berat digunakan dalam perhitungan.
- **When** tagihan dihitung.
- **Then** rupiah disimpan integer, berat presisi tetap, dan hasil mengikuti aturan pembulatan yang ditetapkan.

**AC-F16-02-04: Otorisasi**

- **Given** invoice bukan milik saya.
- **When** saya membuka invoice atau attempt.
- **Then** server mengembalikan 404 tanpa membuka rincian.

#### US-F16-03. Mencatat pembayaran parsial dan kelebihan pembayaran

As a Branch Admin, I want melihat penerimaan dana nyata meskipun kurang atau lebih dari tagihan, so that selisih pembayaran dapat diselesaikan tanpa kehilangan catatan.

**Persyaratan terkait:** FR10, FR12, FR13, FR15, NFR07.

**AC-F16-03-01: Parsial**

- **Given** receipt verified lebih kecil dari kewajiban.
- **When** saldo dihitung.
- **Then** status menjadi partially_paid dan saldo tersisa tetap wajib dibayar tanpa menawarkan produk cicilan.

**AC-F16-03-02: Lunas**

- **Given** receipt sah menutup kewajiban yang berlaku.
- **When** saldo dihitung.
- **Then** status paid diperoleh dari perhitungan server dan kelayakan penyerahan dievaluasi ulang.

**AC-F16-03-03: Kelebihan**

- **Given** dana sah melebihi kebutuhan invoice.
- **When** receipt diterima.
- **Then** dana tetap dicatat dan kasus kelebihan pembayaran dibuka untuk keputusan Owner.

**AC-F16-03-04: Integritas**

- **Given** nominal client menyatakan lunas tanpa receipt verified.
- **When** status dikirim.
- **Then** server menolak perubahan status paid langsung.

#### US-F16-04. Koreksi invoice dengan debit atau kredit

As a Owner, I want mengesahkan penyesuaian invoice dengan alasan dan bukti, so that koreksi finansial memiliki jejak yang dapat diaudit.

**Persyaratan terkait:** FR10, FR12, FR13, FR15, NFR07.

**AC-F16-04-01: Normal**

- **Given** permintaan koreksi sah dan bukti tersedia.
- **When** saya menyetujui penyesuaian.
- **Then** sistem menyimpan adjustment debit atau kredit immutable serta menghitung saldo baru.

**AC-F16-04-02: Persetujuan**

- **Given** koreksi menambahkan layanan atau biaya di luar dasar yang diterima pelanggan.
- **When** penyesuaian diproses.
- **Then** persetujuan pelanggan terikat versi tetap diperlukan sebelum kewajiban baru dianggap sah.

**AC-F16-04-03: Histori**

- **Given** koreksi disahkan.
- **When** invoice ditinjau.
- **Then** total asli dan adjustment ditampilkan terpisah tanpa menghapus transaksi lama.

**AC-F16-04-04: Kelayakan**

- **Given** saldo berubah menjadi positif sebelum penyerahan.
- **When** adjustment diterapkan.
- **Then** delivery terjadwal atau handover ditahan sampai seluruh guard kembali terpenuhi.

#### US-F16-05. Reversal receipt yang salah

As a Owner, I want menyetujui pembalikan receipt yang terbukti salah, so that saldo dikoreksi tanpa menghapus catatan penerimaan.

**Persyaratan terkait:** FR10, FR12, FR13, FR15, NFR07.

**AC-F16-05-01: Normal**

- **Given** petugas mengajukan reversal dengan alasan dan bukti.
- **When** saya mengesahkan koreksi.
- **Then** sistem menyimpan reversal tertaut ke receipt, menghitung saldo, dan mencatat audit.

**AC-F16-05-02: Validasi**

- **Given** nilai reversal melebihi sisa nominal receipt yang dapat dibalik.
- **When** permintaan dikirim.
- **Then** server menolak nilai yang tidak sah.

**AC-F16-05-03: Kelayakan**

- **Given** reversal menyebabkan saldo positif sebelum handover.
- **When** koreksi disimpan.
- **Then** sistem menahan penyerahan dan memperbarui antrean serta notifikasi.

**AC-F16-05-04: Histori**

- **Given** receipt telah dibalik.
- **When** rekaman dibaca.
- **Then** receipt awal tetap tersedia dan tidak dihapus atau ditandai seolah dana belum pernah tercatat.

### F17. Checkout DOKU dan status pelanggan

Membuat checkout server yang sah dan menampilkan status pembayaran otoritatif.

**Perjalanan:** J21 Pembayaran gateway. **Halaman:** CUS-06, ADM-07. **Tahap:** R3.

**Persyaratan feature:** FR12, NFR03, NFR20. **Aturan bisnis:** BR20, BR22.

#### US-F17-01. Membuat DOKU Checkout

As a Pelanggan, I want membayar invoice aktif melalui DOKU, so that pembayaran saya diproses pada nominal dan merchant yang benar.

**Persyaratan terkait:** FR12, NFR03, NFR20.

**AC-F17-01-01: Normal**

- **Given** invoice aktif, harga sah, dan saldo positif.
- **When** saya menekan Bayar.
- **Then** backend menyimpan attempt, referensi merchant alfanumerik unik maksimum 30 karakter, Request-Id, dan payload hash sebelum memanggil DOKU.

**AC-F17-01-02: Nominal**

- **Given** client mengubah amount atau invoice ID pada permintaan.
- **When** checkout diproses.
- **Then** nominal berasal dari saldo server dan invoice harus milik pengguna yang sah.

**AC-F17-01-03: Batas waktu**

- **Given** checkout berhasil dibuat.
- **When** URL ditampilkan.
- **Then** masa checkout awal 60 menit dicatat dan tidak mengganti deadline kebijakan pembayaran pesanan.

**AC-F17-01-04: Rahasia**

- **Given** checkout dibuat.
- **When** frontend dan log diperiksa.
- **Then** merchant secret hanya digunakan backend dan tidak tercetak pada HTML, payload browser, atau log.

#### US-F17-02. Mencegah checkout aktif ganda

As a Pelanggan, I want melanjutkan checkout yang masih aktif, so that percobaan berulang tidak menawarkan pembayaran ganda.

**Persyaratan terkait:** FR12, NFR03, NFR20.

**AC-F17-02-01: Normal**

- **Given** invoice memiliki satu checkout aktif yang sah.
- **When** saya menekan Bayar lagi.
- **Then** sistem mengembalikan attempt aktif yang sesuai tanpa membuat sesi pembayaran kedua.

**AC-F17-02-02: Concurrency**

- **Given** dua tab membuat checkout bersamaan.
- **When** permintaan diproses.
- **Then** constraint dan lock memastikan hanya satu checkout aktif serta satu jalur yang ditawarkan.

**AC-F17-02-03: Idempotensi**

- **Given** kunci dan payload checkout sama dikirim ulang.
- **When** server menerima retry.
- **Then** hasil attempt sebelumnya dikembalikan.

**AC-F17-02-04: Konflik**

- **Given** Idempotency-Key sama dipakai untuk payload berbeda.
- **When** checkout diminta.
- **Then** server mengembalikan 409 tanpa memanggil vendor untuk pembayaran baru.

#### US-F17-03. Kembali dari halaman DOKU

As a Pelanggan, I want melihat hasil pembayaran berdasarkan status server, so that saya tidak menerima informasi lunas yang belum terbukti.

**Persyaratan terkait:** FR12, NFR03, NFR20.

**AC-F17-03-01: Normal**

- **Given** saya kembali dari DOKU setelah pembayaran.
- **When** PWA memuat status attempt.
- **Then** sistem menampilkan status dari server serta receipt verified ketika tersedia.

**AC-F17-03-02: Keamanan**

- **Given** URL redirect memuat tanda success tetapi receipt belum verified.
- **When** halaman dibuka.
- **Then** invoice tidak menjadi paid dan sistem menampilkan menunggu konfirmasi.

**AC-F17-03-03: Pengecualian**

- **Given** webhook belum tiba.
- **When** saya membuka Tagihan.
- **Then** status pending atau review_required ditampilkan dengan tindak lanjut tanpa membuat checkout baru secara buta.

**AC-F17-03-04: Otorisasi**

- **Given** ID attempt pelanggan lain digunakan.
- **When** status diminta.
- **Then** server mengembalikan 404.

#### US-F17-04. Checkout kedaluwarsa dan metode gagal

As a Pelanggan, I want memahami checkout kedaluwarsa atau metode pembayaran yang gagal, so that saya dapat melanjutkan pembayaran melalui jalur yang sah.

**Persyaratan terkait:** FR12, NFR03, NFR20.

**AC-F17-04-01: Batas waktu**

- **Given** masa checkout berakhir tanpa penerimaan sah.
- **When** status server diperiksa.
- **Then** attempt dinyatakan expired sesuai hasil yang sah dan invoice tetap memiliki saldo.

**AC-F17-04-02: Metode**

- **Given** DOKU mengirim FAILED untuk satu metode.
- **When** event diproses.
- **Then** seluruh sesi Checkout tidak langsung ditutup karena pelanggan dapat mengganti metode.

**AC-F17-04-03: Status**

- **Given** receipt SUCCESS sah telah ada.
- **When** event gagal atau kedaluwarsa terlambat datang.
- **Then** status pembayaran tidak turun menjadi pending atau unpaid akibat event tersebut.

**AC-F17-04-04: Lanjutan**

- **Given** attempt lama telah dipastikan selesai tanpa dana dan invoice masih aktif.
- **When** saya meminta checkout berikutnya.
- **Then** sistem membuat attempt baru dengan referensi unik serta tetap menjaga satu jalur aktif.

#### US-F17-05. Menangani timeout vendor

As a Branch Admin, I want menelaah checkout yang responsnya tidak pasti, so that pemeriksaan tidak menimbulkan pembayaran kedua.

**Persyaratan terkait:** FR12, NFR03, NFR20.

**AC-F17-05-01: Pengecualian**

- **Given** panggilan DOKU timeout setelah attempt tersimpan.
- **When** hasil diproses.
- **Then** attempt menjadi review_required dan referensi persisten tersedia untuk pemeriksaan.

**AC-F17-05-02: Normal**

- **Given** status vendor diperiksa memakai referensi yang sah.
- **When** hasil terverifikasi tersedia.
- **Then** sistem memetakan hasil pada attempt yang sama dan mencatat pemeriksaan.

**AC-F17-05-03: Keamanan transaksi**

- **Given** HTTP vendor sedang berjalan.
- **When** transaksi aplikasi lain dijalankan.
- **Then** panggilan tidak menahan lock database panjang lintas jaringan.

**AC-F17-05-04: Integritas**

- **Given** hasil pembayaran belum pasti.
- **When** petugas mencoba membuat charge pengganti.
- **Then** sistem menahan pembuatan baru secara buta dan mengarahkan pemeriksaan referensi.

#### US-F17-06. Mengganti jalur ke pembayaran outlet

As a Branch Admin, I want menutup atau menandai checkout lama sebelum menawarkan pembayaran outlet, so that pelanggan menerima satu jalur aktif yang terkendali.

**Persyaratan terkait:** FR12, NFR03, NFR20.

**AC-F17-06-01: Normal**

- **Given** pelanggan akan beralih dari DOKU ke outlet.
- **When** saya mencatat perubahan jalur.
- **Then** attempt lama ditutup atau diberi review_required sesuai kepastian status sebelum jalur outlet ditawarkan.

**AC-F17-06-02: Dana terlambat**

- **Given** pembayaran tetap masuk melalui checkout lama.
- **When** event sah diterima.
- **Then** dana dicatat sebagai penerimaan nyata dan kasus overpayment dibuka bila terdapat dana outlet juga.

**AC-F17-06-03: Invoice obsolete**

- **Given** invoice berubah setelah checkout dibuat.
- **When** dana nominal lama masuk.
- **Then** receipt tetap dicatat pada referensi asal dan tidak otomatis melunasi invoice baru yang berbeda.

**AC-F17-06-04: Audit**

- **Given** jalur pembayaran diubah.
- **When** histori dibuka.
- **Then** aktor, alasan, status attempt lama, dan jalur baru dapat ditelusuri.

### F18. Webhook DOKU dan penerimaan dana

Memverifikasi signature, memetakan event, dan mencegah receipt ganda.

**Perjalanan:** J22 Verifikasi gateway. **Halaman:** ADM-07. **Tahap:** R3.

**Persyaratan feature:** FR12, NFR03, NFR05, NFR07, NFR20. **Aturan bisnis:** BR20, BR22.

#### US-F18-01. Verifikasi kontrak dan signature webhook

As a System Operator, I want mengoperasikan handler webhook yang memvalidasi kontrak DOKU, so that dana diakui hanya dari notifikasi yang sah.

**Persyaratan terkait:** FR12, NFR03, NFR05, NFR07, NFR20.

**AC-F18-01-01: Normal**

- **Given** webhook non-SNAP masuk pada endpoint HTTPS yang benar.
- **When** handler memverifikasi raw body, digest SHA-256 base64, client, Request-Id, timestamp, request target, dan HMAC-SHA256 base64.
- **Then** signature dibandingkan secara aman sebelum event memengaruhi pembayaran.

**AC-F18-01-02: Keamanan**

- **Given** signature atau merchant tidak sah.
- **When** event diterima.
- **Then** server menolak pengakuan pembayaran dan mencatat alasan aman tanpa secret.

**AC-F18-01-03: Validasi**

- **Given** referensi, nominal, atau mata uang saat tersedia tidak sesuai kontrak IDR.
- **When** event diproses.
- **Then** invoice tidak dilunasi dan kasus pemeriksaan dibuat sesuai jenis kegagalan.

**AC-F18-01-04: Batas endpoint**

- **Given** body melampaui batas konfigurasi atau payload tidak valid.
- **When** webhook dikirim.
- **Then** handler membatasi permintaan dan tidak mencetak raw data sensitif berlebihan.

#### US-F18-02. Memetakan SUCCESS ke satu receipt

As a Branch Admin, I want melihat receipt dari SUCCESS yang tervalidasi, so that pembayaran pelanggan diakui tanpa pemeriksaan manual palsu.

**Persyaratan terkait:** FR12, NFR03, NFR05, NFR07, NFR20.

**AC-F18-02-01: Normal**

- **Given** SUCCESS sesuai attempt dan nominal.
- **When** handler melakukan commit.
- **Then** sistem membuat receipt verified dengan verifier_type system, paid_at yang terbukti, verified_at penerimaan sah, dan event evaluasi saldo.

**AC-F18-02-02: Idempotensi**

- **Given** notifikasi transaksi provider yang sama diterima ulang.
- **When** handler memproses event.
- **Then** tidak ada receipt kedua dan respons mengacu hasil yang telah disimpan.

**AC-F18-02-03: Keunikan**

- **Given** Request-Id saja sama atau berubah.
- **When** event diproses.
- **Then** receipt dideduplikasi berdasarkan identitas transaksi provider yang tervalidasi.

**AC-F18-02-04: Acknowledgement**

- **Given** penyimpanan event atau receipt gagal.
- **When** handler akan merespons.
- **Then** ACK keberhasilan tidak diberikan sebelum data penting tersimpan secara durable.

#### US-F18-03. Event tidak berurutan dan perubahan status

As a Branch Admin, I want memiliki pembayaran yang tetap konsisten saat event diulang atau terlambat, so that hasil sah tidak hilang karena urutan notifikasi.

**Persyaratan terkait:** FR12, NFR03, NFR05, NFR07, NFR20.

**AC-F18-03-01: Urutan**

- **Given** FAILED metode diterima sebelum SUCCESS.
- **When** kedua event diproses.
- **Then** kunci event mencakup referensi transaksi, status, dan digest sehingga SUCCESS tidak dibuang sebagai duplikat FAILED.

**AC-F18-03-02: Urutan**

- **Given** SUCCESS sah sudah membuat receipt.
- **When** FAILED atau pending lama diterima kemudian.
- **Then** receipt sah tetap berlaku dan invoice tidak diturunkan statusnya.

**AC-F18-03-03: Concurrency**

- **Given** beberapa SUCCESS identik tiba bersamaan.
- **When** handler berjalan paralel.
- **Then** constraint transaksi memastikan satu receipt dan saldo hanya berkurang sekali.

**AC-F18-03-04: Tambahan field**

- **Given** payload sah memuat field tambahan vendor.
- **When** handler memproses.
- **Then** field tambahan tidak menggagalkan parsing selama field otoritas dan nilai wajib tetap tervalidasi.

#### US-F18-04. Webhook sebelum respons checkout atau tanpa pemetaan

As a Branch Admin, I want menelaah event yang tiba cepat atau tidak dapat dipetakan, so that event tidak hilang dan dapat diselesaikan dengan referensi yang benar.

**Persyaratan terkait:** FR12, NFR03, NFR05, NFR07, NFR20.

**AC-F18-04-01: Urutan**

- **Given** attempt telah tersimpan tetapi respons checkout belum diterima.
- **When** webhook sah datang.
- **Then** handler menemukan attempt dari referensi persisten dan menerapkan event yang sah.

**AC-F18-04-02: Pengecualian**

- **Given** event tidak memiliki pemetaan attempt yang valid.
- **When** handler menerima event.
- **Then** event disimpan durable dalam antrean review dan tidak mengarang invoice tujuan.

**AC-F18-04-03: Normal**

- **Given** bukti pemetaan kemudian tersedia.
- **When** petugas berwenang menyelesaikan kasus.
- **Then** hasil tertaut ke event asli dengan alasan serta audit dan tidak membuat receipt duplikat.

**AC-F18-04-04: Privasi**

- **Given** petugas meninjau payload event.
- **When** detail dimuat.
- **Then** hanya field yang diperlukan serta aman ditampilkan, tanpa secret atau data pembayaran berlebihan.

### F19. Pembayaran outlet dan maker-checker

Mencatat bukti outlet serta verifikasi oleh petugas berbeda.

**Perjalanan:** J23 Pembayaran outlet. **Halaman:** CUS-06, ADM-05, ADM-07. **Tahap:** R3.

**Persyaratan feature:** FR13, NFR07. **Aturan bisnis:** BR18, BR20, BR22.

#### US-F19-01. Mengunggah bukti pembayaran pelanggan

As a Pelanggan, I want mengirim bukti dan referensi pembayaran outlet, so that petugas dapat memeriksa pembayaran yang telah saya lakukan.

**Persyaratan terkait:** FR13, NFR07.

**AC-F19-01-01: Normal**

- **Given** invoice milik saya aktif dan media valid available.
- **When** saya mengirim bukti serta referensi.
- **Then** sistem menampilkan pending_verification dan membuat antrean pemeriksaan.

**AC-F19-01-02: Status**

- **Given** bukti pelanggan belum diperiksa.
- **When** saldo dievaluasi.
- **Then** saldo verified belum berkurang dan deadline tidak dijeda hanya karena upload bukti.

**AC-F19-01-03: Validasi**

- **Given** bukti pending, referensi wajib kosong, atau parent invoice tidak sesuai.
- **When** submit dilakukan.
- **Then** server menolak atau menahan kelengkapan tanpa menandai paid.

**AC-F19-01-04: Idempotensi**

- **Given** bukti yang sama dikirim ulang memakai kunci sama.
- **When** permintaan diproses.
- **Then** sistem tidak membuat pengajuan atau receipt pending ganda.

#### US-F19-02. Mencatat receipt manual

As a Branch Admin, I want mencatat nominal, waktu dana, referensi, dan bukti sumber, so that penerimaan outlet memiliki data lengkap untuk diperiksa.

**Persyaratan terkait:** FR13, NFR07.

**AC-F19-02-01: Normal**

- **Given** bukti transaksi outlet atau bank tersedia.
- **When** saya mencatat amount, paid_at, kanal, referensi, dan bukti.
- **Then** sistem membuat receipt pending dengan recorded_by saya.

**AC-F19-02-02: Validasi**

- **Given** nominal tidak positif, waktu tidak sah, atau referensi wajib tidak lengkap.
- **When** receipt disimpan.
- **Then** server menolak dengan kesalahan per bidang.

**AC-F19-02-03: Duplikasi**

- **Given** identitas transaksi sumber telah tercatat.
- **When** receipt baru diminta.
- **Then** sistem menolak duplikasi dan mengarahkan petugas pada rekaman existing.

**AC-F19-02-04: Waktu**

- **Given** dana terjadi sebelum pemeriksaan.
- **When** receipt dicatat.
- **Then** paid_at menyimpan waktu dana yang terbukti dan verified_at belum diisi sebelum verifikasi.

#### US-F19-03. Memverifikasi receipt petugas lain

As a Branch Admin, I want memeriksa receipt yang dicatat petugas berbeda, so that pembayaran diakui setelah pemeriksaan independen.

**Persyaratan terkait:** FR13, NFR07.

**AC-F19-03-01: Normal**

- **Given** saya berbeda dari recorded_by dan bukti sumber sah.
- **When** saya memverifikasi nominal, waktu, referensi, serta kanal.
- **Then** receipt menjadi verified dan saldo, audit, serta outbox berubah atomik.

**AC-F19-03-02: Pemisahan tugas**

- **Given** saya adalah recorded_by receipt tersebut.
- **When** saya menekan Verifikasi.
- **Then** server menolak meskipun saya memiliki permission verifikasi.

**AC-F19-03-03: Otorisasi**

- **Given** Owner memeriksa receipt yang dibuat orang lain.
- **When** verifikasi sah dilakukan.
- **Then** sistem mengizinkan sesuai permission tetapi tetap menolak verifikasi receipt milik pencatat yang sama.

**AC-F19-03-04: Concurrency**

- **Given** dua pemeriksa menyetujui receipt yang sama.
- **When** transaksi berjalan.
- **Then** saldo hanya berubah sekali dan verifikasi yang telah selesai tidak digandakan.

#### US-F19-04. Menolak atau meminta koreksi bukti outlet

As a Branch Admin, I want mencatat ketidakcocokan dan meminta bukti tambahan, so that dana yang belum terbukti tidak dianggap lunas.

**Persyaratan terkait:** FR13, NFR07.

**AC-F19-04-01: Normal**

- **Given** nominal, referensi, atau sumber bukti belum sesuai.
- **When** saya menolak atau meminta informasi tambahan dengan alasan.
- **Then** receipt belum verified dan pelanggan serta pencatat memperoleh tindak lanjut.

**AC-F19-04-02: Koreksi**

- **Given** pencatat memberikan bukti atau data revisi.
- **When** pemeriksaan dilanjutkan.
- **Then** rekaman awal dan alasan koreksi tetap dapat ditelusuri.

**AC-F19-04-03: Integritas**

- **Given** receipt telah verified.
- **When** petugas mencoba mengubah nominal langsung.
- **Then** server menolak penyuntingan dan mewajibkan reversal atau adjustment terkendali.

**AC-F19-04-04: Otorisasi**

- **Given** receipt berada di cabang lain.
- **When** saya memeriksa.
- **Then** server menolak sesuai scope.

### F20. Rekonsiliasi Smartlink manual

Menghubungkan transaksi POS tanpa endpoint Smartlink dan tanpa receipt kedua.

**Perjalanan:** J24 Rekonsiliasi POS. **Halaman:** ADM-05, ADM-02. **Tahap:** R3.

**Persyaratan feature:** FR14, FR13, FR22. **Aturan bisnis:** BR18, BR20, BR22.

#### US-F20-01. Worklist entri POS setelah harga sah

As a Branch Admin, I want melihat pesanan yang harus dicatat pada Smartlink, so that transaksi outlet mengikuti harga pesanan yang disetujui.

**Persyaratan terkait:** FR14, FR13, FR22.

**AC-F20-01-01: Normal**

- **Given** harga pesanan telah sah.
- **When** worklist dimuat.
- **Then** sistem menampilkan pesanan cabang saya yang awaiting_pos_entry beserta rincian dan nomor PWA untuk referensi manual.

**AC-F20-01-02: Validasi**

- **Given** harga belum sah atau consent tertunda.
- **When** entri POS akan dimulai.
- **Then** sistem menandai belum eligible dan tidak menganggap sinkronisasi selesai.

**AC-F20-01-03: Batas integrasi**

- **Given** saya memilih tindakan Smartlink.
- **When** proses dijalankan.
- **Then** petugas melakukan entri manual dan PWA tidak memanggil endpoint Smartlink yang belum tersedia.

**AC-F20-01-04: Histori**

- **Given** harga direvisi setelah referensi POS dibuat.
- **When** worklist diperbarui.
- **Then** pesanan ditandai perlu pembaruan atau pemeriksaan POS dengan versi sebelumnya tetap tersimpan.

#### US-F20-02. CRUD referensi transaksi POS

As a Branch Admin, I want mencatat serta mengoreksi referensi Smartlink dengan histori, so that pesanan dan transaksi outlet dapat dicocokkan.

**Persyaratan terkait:** FR14, FR13, FR22.

**AC-F20-02-01: Normal**

- **Given** mapping outlet sah dan transaksi telah dibuat manual.
- **When** saya mencatat outlet, transaction_id, amount, waktu, status, serta bukti.
- **Then** referensi tertaut ke invoice dan actor tercatat.

**AC-F20-02-02: Validasi**

- **Given** provider, outlet, dan transaction_id sudah digunakan.
- **When** saya menambah referensi.
- **Then** server menolak duplikasi identitas transaksi.

**AC-F20-02-03: Koreksi**

- **Given** referensi salah tetapi catatan telah digunakan.
- **When** saya mengajukan koreksi dengan alasan.
- **Then** sistem mempertahankan histori dan tidak menghapus jejak transaksi lama.

**AC-F20-02-04: Otorisasi**

- **Given** referensi berasal dari cabang lain.
- **When** saya membaca atau mengubahnya.
- **Then** server membatasi akses menurut scope.

#### US-F20-03. Memetakan pembayaran DOKU ke Smartlink

As a Branch Admin, I want menandai pembayaran DOKU telah dicatat pada Smartlink, so that catatan POS selaras tanpa mengakui dana dua kali.

**Persyaratan terkait:** FR14, FR13, FR22.

**AC-F20-03-01: Normal**

- **Given** receipt DOKU verified telah ada.
- **When** saya mencatat referensi pembaruan pembayaran di Smartlink.
- **Then** sistem menautkan catatan POS ke receipt existing.

**AC-F20-03-02: Integritas**

- **Given** nominal DOKU sudah diakui.
- **When** pencatatan POS disimpan.
- **Then** tidak ada payment_receipt PWA kedua untuk dana yang sama.

**AC-F20-03-03: Selisih**

- **Given** amount atau kanal pada Smartlink berbeda.
- **When** saya meninjau pembayaran.
- **Then** sistem membuka discrepancy dengan nilai expected dan observed.

**AC-F20-03-04: Batas kewenangan**

- **Given** selisih memerlukan koreksi receipt.
- **When** saya menutup kasus.
- **Then** server menuntut pengesahan Owner atas koreksi sensitif sebelum kasus dinyatakan selesai.

#### US-F20-04. Menelaah dan menyelesaikan selisih harian

As a Branch Admin, I want mengelola kasus tanpa referensi, nominal berbeda, pembayaran ganda, dan refund belum selaras, so that selisih memiliki pemilik serta penyelesaian yang dapat diperiksa.

**Persyaratan terkait:** FR14, FR13, FR22.

**AC-F20-04-01: Normal**

- **Given** pemeriksaan harian menemukan selisih.
- **When** saya membuat atau membuka kasus.
- **Then** sistem mencatat jenis, pemilik, expected, observed, bukti sumber, tindakan, dan waktu.

**AC-F20-04-02: Normal**

- **Given** sumber telah dicocokkan dan tindakan sah selesai.
- **When** saya mengajukan penyelesaian.
- **Then** sistem menyimpan hasil serta bukti dan mengharuskan koreksi sensitif disahkan Owner.

**AC-F20-04-03: Validasi**

- **Given** tindakan atau bukti belum selesai.
- **When** penutupan kasus diminta.
- **Then** server menolak penutupan dan mempertahankan discrepancy.

**AC-F20-04-04: Histori**

- **Given** kasus sudah ditutup kemudian masalah baru ditemukan.
- **When** kasus ditelaah.
- **Then** histori keputusan awal tetap tersedia dan tindak lanjut baru tercatat.

#### US-F20-05. Penutupan harian oleh petugas kedua

As a Branch Admin, I want menyusun rekap dan meminta pemeriksaan petugas berbeda, so that hasil rekonsiliasi harian mendapat pemeriksaan independen.

**Persyaratan terkait:** FR14, FR13, FR22.

**AC-F20-05-01: Normal**

- **Given** periode harian cabang selesai diperiksa.
- **When** saya menghasilkan rekap.
- **Then** rekap memuat pesanan, invoice, receipt, referensi POS, koreksi, dan kasus terbuka.

**AC-F20-05-02: Pemisahan tugas**

- **Given** saya menyusun rekap.
- **When** saya mencoba mengesahkan rekap yang sama.
- **Then** sistem menolak pemeriksaan mandiri dan meminta petugas kedua.

**AC-F20-05-03: Kasus terbuka**

- **Given** masih terdapat selisih belum selesai.
- **When** rekap ditutup secara administratif.
- **Then** kasus tetap terbuka serta tercantum dan tidak otomatis reconciled.

**AC-F20-05-04: Audit**

- **Given** petugas kedua memeriksa rekap.
- **When** pemeriksaan disimpan.
- **Then** identitas kedua petugas, waktu, periode, hasil, dan temuan tercatat.

### F21. Settlement dan biaya DOKU

Mencocokkan pencairan vendor dengan penerimaan bruto dan fee secara terpisah.

**Perjalanan:** J25 Rekonsiliasi settlement. **Halaman:** ADM-07, ADM-05, OWN-06. **Tahap:** R4.

**Persyaratan feature:** FR15, FR22, NFR07. **Aturan bisnis:** BR20, BR22.

#### US-F21-01. Mengimpor laporan settlement

As a Branch Admin, I want mengimpor laporan merchant DOKU melalui pratinjau, so that pencairan dapat diperiksa tanpa duplikasi laporan.

**Persyaratan terkait:** FR15, FR22, NFR07.

**AC-F21-01-01: Normal**

- **Given** laporan merchant memiliki identifier dan format yang didukung.
- **When** saya mengunggah laporan.
- **Then** sistem menghitung checksum, menampilkan pratinjau baris, periode, dan kesalahan sebelum konfirmasi.

**AC-F21-01-02: Normal**

- **Given** pratinjau valid dan saya mengonfirmasi.
- **When** impor diproses.
- **Then** batch serta line settlement tersimpan dengan sumber, actor, dan waktu.

**AC-F21-01-03: Idempotensi**

- **Given** identifier laporan atau checksum telah diimpor.
- **When** file dikirim ulang.
- **Then** sistem mengenali batch sebelumnya dan tidak menggandakan line.

**AC-F21-01-04: Validasi**

- **Given** kolom wajib hilang atau nilai tidak valid.
- **When** pratinjau dijalankan.
- **Then** kesalahan baris dijelaskan dan impor belum dianggap selesai.

#### US-F21-02. Memisahkan bruto, fee, dan bersih

As a Branch Admin, I want melihat nominal bruto, biaya, pajak atau penyesuaian, dan bersih, so that pembayaran pelanggan tidak dikurangi biaya gateway.

**Persyaratan terkait:** FR15, FR22, NFR07.

**AC-F21-02-01: Normal**

- **Given** laporan berisi gross, fee, tax atau adjustment, dan net.
- **When** line dipetakan.
- **Then** setiap komponen disimpan terpisah dan hubungan perhitungan dapat ditinjau.

**AC-F21-02-02: Pembayaran**

- **Given** receipt DOKU verified telah melunasi invoice tetapi net lebih kecil karena fee.
- **When** settlement diperiksa.
- **Then** invoice pelanggan tetap paid berdasarkan dana bruto sah.

**AC-F21-02-03: Validasi**

- **Given** net tidak sesuai gross dikurangi fee serta penyesuaian laporan.
- **When** rekonsiliasi dijalankan.
- **Then** sistem membuka discrepancy tanpa menimpa nilai sumber.

**AC-F21-02-04: Batas sistem**

- **Given** laporan dibuka.
- **When** cakupan ditampilkan.
- **Then** rekap merupakan laporan operasional pembayaran dan tidak mengklaim sebagai buku besar keuangan lengkap.

#### US-F21-03. Mencocokkan line settlement ke receipt

As a Branch Admin, I want memetakan pencairan terhadap receipt DOKU yang sah, so that dana yang belum cair atau tidak cocok dapat ditelusuri.

**Persyaratan terkait:** FR15, FR22, NFR07.

**AC-F21-03-01: Normal**

- **Given** referensi transaksi provider cocok dengan receipt verified.
- **When** saya merekonsiliasi line.
- **Then** sistem menyimpan mapping, tanggal pencairan, nilai expected dan observed, serta hasil.

**AC-F21-03-02: Pengecualian**

- **Given** line tidak memiliki receipt cocok atau receipt belum muncul di laporan.
- **When** rekonsiliasi dijalankan.
- **Then** sistem membuka kasus unmatched atau expected dan tidak mengarang receipt.

**AC-F21-03-03: Keunikan**

- **Given** line yang sama telah dipetakan.
- **When** mapping kedua dicoba.
- **Then** sistem menolak duplikasi yang menggandakan settlement.

**AC-F21-03-04: Histori**

- **Given** mapping perlu dikoreksi.
- **When** petugas memperbaiki dengan alasan.
- **Then** riwayat perubahan serta sumber laporan tetap tersedia.

#### US-F21-04. Menyelesaikan selisih settlement

As a Branch Admin, I want mencatat bukti dan tindak lanjut selisih pencairan, so that kasus ditutup setelah sumber dana terbukti sesuai.

**Persyaratan terkait:** FR15, FR22, NFR07.

**AC-F21-04-01: Normal**

- **Given** kasus discrepancy memiliki pemilik.
- **When** saya mencatat pemeriksaan vendor atau laporan lanjutan.
- **Then** bukti, waktu, hasil, dan tindakan tersimpan.

**AC-F21-04-02: Validasi**

- **Given** nominal atau bukti masih berbeda.
- **When** penutupan requested.
- **Then** server mempertahankan discrepancy dan menjelaskan prasyarat yang belum selesai.

**AC-F21-04-03: Koreksi**

- **Given** kasus memerlukan perubahan receipt atau invoice.
- **When** saya mengajukan tindakan.
- **Then** Owner harus mengesahkan koreksi sensitif dan histori sumber tidak dihapus.

**AC-F21-04-04: Normal**

- **Given** seluruh tindakan sah selesai.
- **When** penutupan kasus disimpan.
- **Then** status reconciled memiliki pemeriksa, alasan, dan bukti penyelesaian.

### F22. Kelayakan penyerahan dan deadline pembayaran

Mengendalikan hak delivery, pengingat, jeda, dan pemulihan dengan bukti.

**Perjalanan:** J26 Kelayakan penyerahan. **Halaman:** CUS-04, CUS-06, ADM-02. **Tahap:** R3.

**Persyaratan feature:** FR16, FR17, NFR07. **Aturan bisnis:** BR11, BR12, BR13, BR15, BR19, BR20.

#### US-F22-01. Mengevaluasi kelayakan delivery

As a Branch Admin, I want memiliki daftar pesanan yang benar-benar layak delivery, so that pengantaran tidak dijadwalkan sebelum seluruh guard terpenuhi.

**Persyaratan terkait:** FR16, FR17, NFR07.

**AC-F22-01-01: Normal**

- **Given** semua line packed, saldo nol, hak delivery aktif, dan preferensi delivery berlaku.
- **When** kelayakan dievaluasi.
- **Then** sistem menampilkan ready_for_delivery dan tetap meminta slot, kapasitas, serta assignment sah.

**AC-F22-01-02: Pembayaran**

- **Given** satu receipt masih pending atau saldo positif.
- **When** kelayakan dihitung.
- **Then** delivery tidak dapat dijadwalkan dan alasan belum lunas terlihat.

**AC-F22-01-03: Kesiapan**

- **Given** sebagian line belum packed atau readiness dijeda.
- **When** kelayakan dihitung.
- **Then** penyerahan ditahan meskipun invoice paid.

**AC-F22-01-04: Concurrency**

- **Given** receipt reversal dan handover berjalan bersamaan.
- **When** guard dijalankan di bawah lock aggregate.
- **Then** penyerahan hanya sah jika saldo dan kesiapan terbaru memenuhi seluruh syarat.

#### US-F22-02. Pengingat 24 dan 48 jam

As a Pelanggan, I want menerima pengingat setelah laundry siap dan belum lunas, so that saya dapat membayar sebelum hak delivery berakhir.

**Persyaratan terkait:** FR16, FR17, NFR07.

**AC-F22-02-01: Batas waktu**

- **Given** ready_at dan deadline snapshot tersedia serta saldo positif.
- **When** 24 jam sejak siap yang memperhitungkan jeda tercapai.
- **Then** sistem membuat pengingat pertama pada inbox dan log pengiriman.

**AC-F22-02-02: Batas waktu**

- **Given** saldo tetap positif.
- **When** 48 jam yang memperhitungkan jeda tercapai.
- **Then** sistem membuat pengingat kedua dengan jumlah saldo dan tautan tagihan.

**AC-F22-02-03: Idempotensi**

- **Given** scheduler berjalan ulang pada waktu pengingat yang sama.
- **When** event diperiksa.
- **Then** pengingat identik tidak digandakan.

**AC-F22-02-04: Status**

- **Given** pembayaran sudah verified sebelum pengingat dieksekusi.
- **When** scheduler memeriksa ulang di bawah lock.
- **Then** pengingat belum lunas tidak dikirim berdasarkan data lama.

#### US-F22-03. Kehilangan hak delivery setelah 72 jam

As a Pelanggan, I want melihat perubahan menjadi wajib ambil cabang jika pembayaran terlambat, so that saya memahami cara memperoleh barang yang masih dalam custody.

**Persyaratan terkait:** FR16, FR17, NFR07.

**AC-F22-03-01: Batas waktu**

- **Given** preferensi delivery, saldo positif, dan deadline 72 jam telah tercapai.
- **When** scheduler mengevaluasi.
- **Then** status menjadi self_pickup_required dan pelanggan diberi alasan serta ketentuan lunas sebelum pengambilan.

**AC-F22-03-02: Preferensi**

- **Given** sejak awal saya memilih ambil cabang.
- **When** 72 jam terlewati.
- **Then** sistem tidak mencatat saya sebagai pelanggan yang kehilangan hak delivery.

**AC-F22-03-03: Custody**

- **Given** barang belum diambil.
- **When** deadline terlewati.
- **Then** custody tetap aktif tanpa biaya penyimpanan atau pemusnahan otomatis.

**AC-F22-03-04: Concurrency**

- **Given** receipt verified masuk bersamaan dengan evaluasi deadline.
- **When** aggregate dikunci dan dihitung ulang.
- **Then** keputusan menggunakan saldo sah terbaru tanpa perubahan yang saling menimpa.

#### US-F22-04. Memulihkan hak berdasarkan paid_at yang terbukti

As a Branch Admin, I want memulihkan kelayakan jika pembayaran terjadi sebelum deadline tetapi terlambat diverifikasi, so that pelanggan tidak dirugikan oleh jeda pemeriksaan yang dapat dibuktikan.

**Persyaratan terkait:** FR16, FR17, NFR07.

**AC-F22-04-01: Normal**

- **Given** paid_at terbukti sebelum deadline dan receipt telah verified setelah deadline.
- **When** saya memulihkan hak dengan alasan serta bukti.
- **Then** sistem mencatat keputusan dan menghitung kelayakan terbaru.

**AC-F22-04-02: Validasi**

- **Given** hanya upload mentah tanpa receipt verified atau paid_at tidak terbukti.
- **When** pemulihan diminta.
- **Then** server menolak pemulihan otomatis.

**AC-F22-04-03: Validasi**

- **Given** dana benar-benar terjadi setelah deadline.
- **When** pemulihan berdasarkan alasan keterlambatan verifikasi diminta.
- **Then** sistem tidak menganggap syarat paid_at sebelum deadline telah terpenuhi.

**AC-F22-04-04: Audit**

- **Given** hak dipulihkan.
- **When** histori dibuka.
- **Then** deadline awal, paid_at, verified_at, bukti, actor, dan alasan keputusan terlihat.

#### US-F22-05. Mengubah preferensi dan alamat pengembalian

As a Pelanggan, I want memilih ambil cabang atau mengajukan delivery yang masih sah, so that penyerahan mengikuti kebutuhan saya dan batas layanan.

**Persyaratan terkait:** FR16, FR17, NFR07.

**AC-F22-05-01: Normal**

- **Given** pesanan belum diserahkan dan perubahan diizinkan.
- **When** saya memilih ambil cabang.
- **Then** sistem menyimpan preferensi serta menghitung ulang biaya dan kelayakan sesuai ketentuan yang diterima.

**AC-F22-05-02: Validasi**

- **Given** hak delivery telah berakhir.
- **When** saya mengubah preferensi menjadi delivery.
- **Then** server menolak pemulihan hak hanya melalui perubahan preferensi.

**AC-F22-05-03: Lokasi**

- **Given** alamat pengembalian baru masih dalam cakupan cabang pesanan.
- **When** saya mengajukan perubahan.
- **Then** snapshot pengembalian baru dibuat setelah validasi dan cabang tidak berubah.

**AC-F22-05-04: Harga**

- **Given** perubahan menambah biaya di luar dasar awal.
- **When** perubahan diproses.
- **Then** sistem memerlukan persetujuan versi sebelum biaya baru berlaku.

### F23. Delivery, pengambilan cabang, dan pengembalian

Menyelesaikan penyerahan dengan bukti, penerima, saldo nol, dan custody.

**Perjalanan:** J27 Penyerahan barang. **Halaman:** ADM-02, ADM-04, CUR-02, CUS-04. **Tahap:** R3.

**Persyaratan feature:** FR16, FR18. **Aturan bisnis:** BR11, BR13, BR15, BR19, BR21.

#### US-F23-01. Menjadwalkan delivery setelah siap

As a Branch Admin, I want memilih slot pengantaran dan batch yang sah, so that pesanan layak dapat diserahkan pada kapasitas yang tersedia.

**Persyaratan terkait:** FR16, FR18.

**AC-F23-01-01: Normal**

- **Given** pesanan eligible delivery.
- **When** saya memilih slot, kapasitas, dan assignment.
- **Then** server mereservasi delivery secara atomik serta memberi jadwal kepada pelanggan dan kurir.

**AC-F23-01-02: Validasi**

- **Given** saldo positif, hak berakhir, atau sebagian line belum siap.
- **When** jadwal dikirim.
- **Then** server menolak dan menampilkan syarat yang belum terpenuhi.

**AC-F23-01-03: Konflik**

- **Given** slot delivery menjadi penuh.
- **When** konfirmasi jadwal dilakukan.
- **Then** server mengembalikan 409 tanpa reservasi sebagian.

**AC-F23-01-04: Revalidasi**

- **Given** kondisi berubah sebelum keberangkatan.
- **When** batch diperiksa.
- **Then** delivery terkait ditahan dan memerlukan penyelesaian guard terbaru.

#### US-F23-02. Menyerahkan delivery berhasil

As a Courier, I want mencatat penerima, paket lengkap, dan bukti penyerahan, so that custody selesai setelah barang diterima pihak yang sah.

**Persyaratan terkait:** FR16, FR18.

**AC-F23-02-01: Normal**

- **Given** stop ditugaskan, saldo nol, seluruh paket lengkap, dan bukti available.
- **When** saya mencatat penerima, waktu, serta keberhasilan.
- **Then** server memeriksa ulang guard, menyimpan handover dan custody, menetapkan handed_over_at, dan menyelesaikan pesanan atomik.

**AC-F23-02-02: Validasi**

- **Given** penerima atau bukti belum lengkap.
- **When** saya menandai berhasil.
- **Then** server menolak penyelesaian dan stop tidak otomatis succeeded.

**AC-F23-02-03: Integritas**

- **Given** hanya sebagian paket tersedia.
- **When** penyerahan normal diminta.
- **Then** server menolak pengantaran sebagian.

**AC-F23-02-04: Idempotensi**

- **Given** handover telah committed tetapi respons hilang.
- **When** retry kunci sama dilakukan.
- **Then** sistem mengembalikan hasil semula tanpa dua waktu penyerahan atau custody ganda.

#### US-F23-03. Delivery gagal dan kembali ke cabang

As a Courier, I want mencatat kegagalan serta pengembalian paket ke cabang, so that barang tetap terlacak sampai penyerahan berikutnya.

**Persyaratan terkait:** FR16, FR18.

**AC-F23-03-01: Normal**

- **Given** penerima tidak dapat ditemui atau penyerahan gagal.
- **When** saya mencatat attempt dengan alasan dan bukti.
- **Then** status delivery_failed tersimpan dan pesanan belum completed.

**AC-F23-03-02: Custody**

- **Given** barang masih berada pada saya setelah gagal.
- **When** saya kembali dan menyerahkan ke petugas cabang.
- **Then** custody return ke cabang dicatat dengan jumlah paket, penerima, dan bukti.

**AC-F23-03-03: Lanjutan**

- **Given** barang sudah kembali dan pelanggan memilih solusi.
- **When** Admin menjadwalkan ulang atau ambil cabang.
- **Then** slot, saldo, hak, serta kapasitas diperiksa kembali sebelum tindakan baru.

**AC-F23-03-04: Histori**

- **Given** delivery baru berhasil kemudian.
- **When** detail dibaca.
- **Then** attempt gagal dan custody kembali tetap tersedia.

#### US-F23-04. Pengambilan langsung di cabang

As a Branch Admin, I want menyerahkan barang lengkap kepada penerima di cabang setelah lunas, so that pengambilan memiliki bukti dan waktu yang sah.

**Persyaratan terkait:** FR16, FR18.

**AC-F23-04-01: Normal**

- **Given** semua line packed, saldo nol, dan penerima serta bukti tersedia.
- **When** saya mencatat branch handover.
- **Then** sistem menyimpan handover, mengakhiri custody, menetapkan handed_over_at, dan menyelesaikan pesanan.

**AC-F23-04-02: Validasi**

- **Given** receipt manual belum verified atau saldo positif.
- **When** pengambilan diminta.
- **Then** server menolak penyerahan meskipun pelanggan menunjukkan bukti mentah.

**AC-F23-04-03: Validasi**

- **Given** paket belum lengkap atau penerima belum dicatat.
- **When** penyerahan dikirim.
- **Then** server menolak dan menjelaskan kekurangan.

**AC-F23-04-04: Periode klaim**

- **Given** branch handover berhasil.
- **When** pesanan diperbarui.
- **Then** periode klaim standar dihitung dari handed_over_at sebagaimana delivery.

#### US-F23-05. Mengembalikan barang untuk pembatalan

As a Branch Admin, I want mencatat pengembalian pada alur pembatalan setelah pickup, so that custody dan kewajiban selesai sebelum status terminal.

**Persyaratan terkait:** FR16, FR18.

**AC-F23-05-01: Normal**

- **Given** disposition menetapkan pengembalian dan guard finansial sah terpenuhi.
- **When** barang dikembalikan dengan bukti serta penerima.
- **Then** sistem menyimpan return record dan custody returned.

**AC-F23-05-02: Validasi**

- **Given** hanya proses fisik selesai tetapi bukti atau kewajiban masih terbuka.
- **When** pembatalan terminal diminta.
- **Then** server menahan cancelled dan menampilkan tindakan tersisa.

**AC-F23-05-03: Histori**

- **Given** pengembalian selesai.
- **When** detail dibaca.
- **Then** alasan pembatalan, biaya sah, waktu, penerima, dan bukti return dapat ditelusuri.

**AC-F23-05-04: Idempotensi**

- **Given** return record telah ada.
- **When** retry diproses.
- **Then** custody dan pelepasan kewajiban tidak dicatat dua kali.

#### US-F23-06. Barang tidak diambil dan tindak lanjut custody

As a Branch Admin, I want memantau barang yang belum diambil, so that cabang tetap bertanggung jawab atas barang tanpa tindakan otomatis yang tidak ditetapkan.

**Persyaratan terkait:** FR16, FR18.

**AC-F23-06-01: Normal**

- **Given** barang siap belum diambil dalam jangka waktu operasional.
- **When** saya membuka daftar custody.
- **Then** sistem menampilkan lama penyimpanan, status pembayaran, kontak resmi, dan riwayat tindak lanjut.

**AC-F23-06-02: Normal**

- **Given** saya menghubungi pelanggan.
- **When** hasil dicatat.
- **Then** waktu, kanal, hasil, dan rencana penyerahan berikutnya tersimpan.

**AC-F23-06-03: Batas kebijakan**

- **Given** barang tetap belum diambil.
- **When** scheduler berjalan.
- **Then** sistem tidak menambahkan biaya penyimpanan atau memusnahkan barang otomatis.

**AC-F23-06-04: Integritas**

- **Given** barang masih dalam custody.
- **When** petugas mencoba completed tanpa handover.
- **Then** server menolak penyelesaian.

### F24. Klaim pelanggan, bantuan, dan investigasi

Mencatat klaim berbukti serta keputusan dan penyelesaian yang dapat dilacak.

**Perjalanan:** J28 Klaim dan layanan bantuan. **Halaman:** CUS-07, PUB-05, ADM-06. **Tahap:** R4.

**Persyaratan feature:** FR19, FR22. **Aturan bisnis:** BR17, BR18, BR19.

#### US-F24-01. Mengajukan klaim standar

As a Pelanggan, I want mengajukan klaim terhadap pesanan yang telah diserahkan, so that masalah barang dapat ditangani dengan bukti yang relevan.

**Persyaratan terkait:** FR19, FR22.

**AC-F24-01-01: Normal**

- **Given** pesanan milik saya sudah handed_over dan masih dalam 48 jam.
- **When** saya memilih kategori, line terkait, deskripsi, dan bukti yang diwajibkan.
- **Then** sistem membuat klaim submitted serta memberi nomor dan notifikasi.

**AC-F24-01-02: Batas waktu**

- **Given** pengajuan terjadi tepat 48 jam setelah handed_over_at.
- **When** klaim dikirim.
- **Then** klaim standar masih diterima sesuai batas sampai 48 jam.

**AC-F24-01-03: Validasi**

- **Given** line bukan bagian pesanan saya atau bukti wajib belum available.
- **When** klaim dikirim.
- **Then** server menolak dengan kesalahan yang dapat diperbaiki.

**AC-F24-01-04: Otorisasi**

- **Given** pesanan milik pelanggan lain.
- **When** saya mengirim klaim.
- **Then** server mengembalikan 404 tanpa membuka informasi barang.

#### US-F24-02. Eskalasi di luar periode klaim

As a Pelanggan, I want menghubungi bantuan untuk kasus di luar 48 jam, so that kasus tetap dapat dicatat untuk penelaahan.

**Persyaratan terkait:** FR19, FR22.

**AC-F24-02-01: Batas waktu**

- **Given** lebih dari 48 jam telah berlalu sejak penyerahan.
- **When** saya membuka formulir klaim standar.
- **Then** sistem menjelaskan batas periode dan menyediakan jalur bantuan.

**AC-F24-02-02: Normal**

- **Given** saya menyampaikan kasus melalui bantuan.
- **When** Admin mencatat eskalasi.
- **Then** kasus tersimpan dengan alasan di luar periode dan bukti tanpa persetujuan klaim otomatis.

**AC-F24-02-03: Keputusan**

- **Given** kasus eskalasi akan diselesaikan secara finansial.
- **When** keputusan diproses.
- **Then** Owner tetap harus menyetujui refund atau kompensasi.

**AC-F24-02-04: Histori**

- **Given** kasus dibuat.
- **When** saya memantau tindak lanjut.
- **Then** status serta komunikasi yang diizinkan dapat dilihat tanpa mengubah waktu penyerahan awal.

#### US-F24-03. Melengkapi informasi dan memantau klaim

As a Pelanggan, I want melihat status serta memberikan informasi tambahan, so that klaim dapat diperiksa tanpa kehilangan komunikasi.

**Persyaratan terkait:** FR19, FR22.

**AC-F24-03-01: Normal**

- **Given** klaim saya berstatus needs_information.
- **When** saya mengirim jawaban dan bukti tambahan.
- **Then** sistem menautkan informasi ke klaim dan memberi notifikasi kepada pemeriksa.

**AC-F24-03-02: Normal**

- **Given** klaim bergerak ke under_review atau resolving.
- **When** saya membuka detail.
- **Then** status, tindakan yang memerlukan respons, dan keputusan yang telah diterbitkan terlihat.

**AC-F24-03-03: Privasi**

- **Given** catatan investigasi internal memuat data pihak lain.
- **When** detail pelanggan dimuat.
- **Then** sistem hanya menampilkan komunikasi serta bukti yang diizinkan bagi pelanggan.

**AC-F24-03-04: Idempotensi**

- **Given** jawaban yang sama terkirim ulang.
- **When** retry dilakukan.
- **Then** komunikasi dan lampiran tidak digandakan.

#### US-F24-04. Investigasi kerusakan, kehilangan, atau tertukar

As a Branch Admin, I want menelaah pickup, intake, QC, custody, dan bukti klaim, so that keputusan didasarkan pada rantai bukti pesanan.

**Persyaratan terkait:** FR19, FR22.

**AC-F24-04-01: Normal**

- **Given** klaim cabang saya submitted.
- **When** saya memulai pemeriksaan.
- **Then** status under_review tersimpan dengan pemeriksa, waktu, dan daftar bukti relevan.

**AC-F24-04-02: Normal**

- **Given** informasi belum cukup.
- **When** saya meminta tambahan yang spesifik.
- **Then** status needs_information dan permintaan dicatat serta diberitahukan kepada pelanggan.

**AC-F24-04-03: Perlindungan bukti**

- **Given** klaim atau sengketa sedang berlangsung.
- **When** retensi media dijalankan.
- **Then** bukti terkait berada dalam legal hold dan tidak dihapus oleh proses retensi.

**AC-F24-04-04: Otorisasi**

- **Given** Courier mencoba membaca media klaim.
- **When** permintaan dikirim.
- **Then** server menolak karena penugasan navigasi tidak memberikan hak klaim.

#### US-F24-05. Keputusan klaim dan rencana tindakan

As a Branch Admin, I want menerbitkan keputusan beralasan dan tindakan penyelesaian, so that pelanggan mengetahui hasil serta pelaksanaan yang dijanjikan.

**Persyaratan terkait:** FR19, FR22.

**AC-F24-05-01: Normal**

- **Given** investigasi lengkap.
- **When** saya menerima atau menolak klaim dengan alasan.
- **Then** sistem menyimpan keputusan, bukti, dan komunikasi pelanggan.

**AC-F24-05-02: Tindakan**

- **Given** keputusan memerlukan rework atau pengembalian.
- **When** rencana diterbitkan.
- **Then** sistem membuat tindakan terkait dan klaim belum resolved sebelum tindakan selesai.

**AC-F24-05-03: Finansial**

- **Given** keputusan mencakup refund atau kompensasi.
- **When** rencana disimpan.
- **Then** permintaan finansial diteruskan kepada Owner dan bukan otomatis approved.

**AC-F24-05-04: Validasi**

- **Given** masih ada tindakan terbuka atau bukti pelaksanaan hilang.
- **When** penutupan klaim diminta.
- **Then** server menolak resolved dan menunjukkan prasyarat tersisa.

### F25. Refund dan kompensasi terkendali

Memisahkan pengajuan, persetujuan Owner, pelaksanaan, serta dampak saldo.

**Perjalanan:** J29 Penyelesaian finansial. **Halaman:** OWN-05, ADM-06, ADM-07. **Tahap:** R4.

**Persyaratan feature:** FR19, FR13, NFR07. **Aturan bisnis:** BR18, BR20, BR22.

#### US-F25-01. Mengajukan refund atau kompensasi

As a Branch Admin, I want mengajukan penyelesaian finansial dengan alasan dan bukti, so that Owner dapat menetapkan pengeluaran yang sah.

**Persyaratan terkait:** FR19, FR13, NFR07.

**AC-F25-01-01: Normal**

- **Given** klaim atau kelebihan pembayaran memiliki dasar yang terbukti.
- **When** saya mengajukan jenis, nilai, penerima, alasan, dan bukti.
- **Then** sistem menyimpan requested dan menautkan claim atau receipt sumber.

**AC-F25-01-02: Validasi**

- **Given** refund melampaui dana yang masih dapat dikembalikan atau dana yang sama telah dialokasikan.
- **When** permintaan disimpan.
- **Then** server menolak pengembalian berganda.

**AC-F25-01-03: Klasifikasi**

- **Given** tindakan berupa kompensasi kerugian.
- **When** saya memilih compensation payout.
- **Then** sistem memisahkannya dari pengembalian receipt dan tidak mengurangi pembayaran pelanggan lagi.

**AC-F25-01-04: Histori**

- **Given** permintaan diajukan.
- **When** detail dibuka.
- **Then** asal dana, dasar keputusan, nominal, dan pengaju dapat ditelusuri.

#### US-F25-02. Persetujuan atau penolakan oleh Owner

As a Owner, I want menyetujui atau menolak seluruh refund dan kompensasi, so that pengeluaran memiliki pengesahan yang tercatat.

**Persyaratan terkait:** FR19, FR13, NFR07.

**AC-F25-02-01: Normal**

- **Given** saya memenuhi MFA dan autentikasi ulang serta bukti memadai.
- **When** saya menyetujui dengan alasan.
- **Then** status approved tercatat dan belum dianggap dana telah keluar.

**AC-F25-02-02: Penolakan**

- **Given** dasar atau nilai tidak sah.
- **When** saya menolak dengan alasan.
- **Then** status rejected tersimpan dan petugas serta pelanggan memperoleh keputusan yang dapat ditampilkan.

**AC-F25-02-03: Otorisasi**

- **Given** Branch Admin mencoba endpoint approval Owner.
- **When** permintaan dikirim.
- **Then** server mengembalikan 403.

**AC-F25-02-04: Konflik**

- **Given** permintaan telah berubah setelah saya meninjaunya.
- **When** approval versi lama dikirim.
- **Then** server mengembalikan 409 dan meminta penelaahan ulang.

#### US-F25-03. Pelaksanaan oleh petugas berbeda

As a Branch Admin, I want melaksanakan pengeluaran yang disetujui dan mencatat bukti nyata, so that refund selesai hanya setelah dana benar-benar dikirim.

**Persyaratan terkait:** FR19, FR13, NFR07.

**AC-F25-03-01: Normal**

- **Given** refund approved dan saya bukan penyetuju.
- **When** saya mencatat pelaksanaan, referensi, nominal, waktu, dan bukti.
- **Then** sistem memperbarui processing lalu succeeded hanya setelah bukti pembayaran keluar sah tersedia.

**AC-F25-03-02: Pemisahan tugas**

- **Given** pelaksana sama dengan Owner penyetuju.
- **When** pelaksanaan dikirim.
- **Then** server menolak dan meminta petugas berbeda.

**AC-F25-03-03: Pengecualian**

- **Given** transfer keluar gagal atau bukti belum tersedia.
- **When** pelaksanaan dicatat.
- **Then** status failed atau processing tetap sesuai hasil dan bukan succeeded.

**AC-F25-03-04: Batas vendor**

- **Given** metode DOKU tidak memiliki refund API yang digunakan pada rilis dasar.
- **When** petugas melaksanakan refund.
- **Then** proses memakai pelaksanaan terkendali berbukti tanpa mengklaim otomasi API semua metode.

#### US-F25-04. Mengendalikan saldo saat refund dan kompensasi

As a Owner, I want memastikan koreksi harga dan pengeluaran tidak dihitung dua kali, so that saldo serta laporan tetap mencerminkan kewajiban yang sah.

**Persyaratan terkait:** FR19, FR13, NFR07.

**AC-F25-04-01: Koreksi harga**

- **Given** refund disebabkan pengurangan kewajiban layanan.
- **When** penyelesaian diproses.
- **Then** credit adjustment yang sah menyertai refund sehingga pelanggan tidak ditampilkan berutang kembali atas layanan yang dibatalkan.

**AC-F25-04-02: Kompensasi**

- **Given** payout berupa kompensasi di luar harga layanan.
- **When** payout succeeded.
- **Then** invoice yang telah paid tidak berubah menjadi unpaid hanya karena kompensasi.

**AC-F25-04-03: Integritas**

- **Given** dana telah dibalik atau dikembalikan.
- **When** refund lain menggunakan dana yang sama.
- **Then** server menolak pengurangan atau pembayaran keluar ganda.

**AC-F25-04-04: Laporan**

- **Given** refund sukses tersimpan.
- **When** rekonsiliasi dijalankan.
- **Then** receipt, adjustment, refund, dan payout tampil terpisah dengan hubungan sumber yang dapat ditelusuri.

#### US-F25-05. Verifikasi penyelesaian dan penutupan kasus

As a Branch Admin, I want menutup kasus setelah semua tindakan dan bukti lengkap, so that klaim serta rekonsiliasi menggambarkan pelaksanaan yang benar.

**Persyaratan terkait:** FR19, FR13, NFR07.

**AC-F25-05-01: Normal**

- **Given** refund atau kompensasi succeeded dan tindakan lain selesai.
- **When** saya menutup klaim.
- **Then** sistem menyimpan resolved dengan pemeriksa, waktu, bukti, dan komunikasi akhir.

**AC-F25-05-02: Validasi**

- **Given** Owner telah approved tetapi dana belum keluar.
- **When** penutupan diminta.
- **Then** server menolak karena approval bukan bukti pembayaran.

**AC-F25-05-03: Rekonsiliasi**

- **Given** pengeluaran harus diperbarui pada Smartlink atau laporan outlet.
- **When** rekap diperiksa.
- **Then** kasus tetap terlihat sampai catatan manual dan bukti selaras.

**AC-F25-05-04: Idempotensi**

- **Given** bukti execution atau penutupan dikirim ulang.
- **When** retry dijalankan.
- **Then** sistem tidak menggandakan payout, refund, atau event penyelesaian.

### F26. Inbox dan pengiriman notifikasi

Menyediakan pesan persisten, tautan tindakan, retry, serta tindak lanjut kegagalan.

**Perjalanan:** J30 Komunikasi transaksi. **Halaman:** CUS-10, CUS-01, ADM-01, OWN-02. **Tahap:** R3.

**Persyaratan feature:** FR20, NFR08, NFR20. **Aturan bisnis:** BR25.

#### US-F26-01. Inbox pelanggan dan status baca

As a Pelanggan, I want membaca notifikasi dan mengikuti tindakan pesanan, so that saya mengetahui perkembangan yang membutuhkan perhatian.

**Persyaratan terkait:** FR20, NFR08, NFR20.

**AC-F26-01-01: Normal**

- **Given** event pesanan telah menghasilkan notifikasi untuk saya.
- **When** saya membuka inbox.
- **Then** sistem menampilkan pesan terpaginasikan, waktu cabang, status baca, dan tautan tindakan yang sesuai.

**AC-F26-01-02: Normal**

- **Given** saya membuka pesan.
- **When** status baca disimpan.
- **Then** pesan tersebut menjadi read dan jumlah belum dibaca diperbarui.

**AC-F26-01-03: Otorisasi**

- **Given** tautan notifikasi mengacu objek yang tidak lagi dapat saya akses.
- **When** saya membukanya.
- **Then** server memeriksa kepemilikan terbaru dan tidak membuka data di luar hak saya.

**AC-F26-01-04: Kondisi kosong**

- **Given** belum ada notifikasi.
- **When** inbox dibuka.
- **Then** sistem menampilkan keadaan kosong yang jelas tanpa mengambil pesan pengguna lain.

#### US-F26-02. Notifikasi event penting

As a Pelanggan, I want menerima pesan pada perubahan penting pesanan, so that saya dapat mengikuti jadwal, harga, pembayaran, dan penyerahan.

**Persyaratan terkait:** FR20, NFR08, NFR20.

**AC-F26-02-01: Normal**

- **Given** OrderConfirmed, PickupSucceeded, atau PriceVersionIssued committed.
- **When** worker memproses event.
- **Then** inbox memuat informasi serta tindakan yang relevan dengan versi harga dan pesanan.

**AC-F26-02-02: Normal**

- **Given** ReceiptVerified, AllLinesPacked, HandoverRecorded, atau ClaimSubmitted committed.
- **When** event diproses.
- **Then** pesan memuat status terbaru tanpa mengungkap secret atau detail pembayaran berlebihan.

**AC-F26-02-03: Perubahan**

- **Given** ReadinessPaused, ReadinessResumed, atau DeliveryEntitlementExpired terjadi.
- **When** worker memproses.
- **Then** pelanggan menerima alasan dan deadline atau metode penyerahan terbaru.

**AC-F26-02-04: Idempotensi**

- **Given** event yang sama dikonsumsi lagi.
- **When** notifikasi dibuat.
- **Then** inbox tidak memiliki pesan ganda untuk identitas event serta tujuan yang sama.

#### US-F26-03. Retry dan tindak lanjut pesan gagal

As a Branch Admin, I want melihat notifikasi gagal dan mencatat kontak resmi, so that pelanggan tetap ditindaklanjuti ketika pengiriman bermasalah.

**Persyaratan terkait:** FR20, NFR08, NFR20.

**AC-F26-03-01: Pengecualian**

- **Given** pengiriman kanal gagal.
- **When** worker memproses.
- **Then** delivery attempt dan error aman dicatat dengan retry terbatas serta jeda meningkat.

**AC-F26-03-02: Normal**

- **Given** retry mencapai batas.
- **When** antrean gagal ditelaah.
- **Then** Admin memperoleh kasus tindak lanjut dengan pesan dan konteks yang diizinkan.

**AC-F26-03-03: Normal**

- **Given** saya menghubungi pelanggan melalui kontak resmi.
- **When** hasil dicatat.
- **Then** waktu, kanal, hasil, petugas, dan tindakan berikutnya tersimpan.

**AC-F26-03-04: Batas integrasi**

- **Given** rilis dasar menggunakan inbox PWA.
- **When** notifikasi diproses.
- **Then** sistem tidak mengklaim otomasi WhatsApp aktif atau menandai kontak manual sebagai pesan API terkirim.

#### US-F26-04. Templat dan konten pesan yang aman

As a Owner, I want menerbitkan templat pesan dengan variabel yang diizinkan, so that pesan konsisten dan tidak membocorkan data sensitif.

**Persyaratan terkait:** FR20, NFR08, NFR20.

**AC-F26-04-01: Normal**

- **Given** templat draft memuat variabel allowlist.
- **When** saya meninjau pratinjau lalu menerbitkan.
- **Then** versi, penerbit, dan tanggal berlaku tersimpan.

**AC-F26-04-02: Validasi**

- **Given** templat memuat variabel secret atau ekspresi bebas.
- **When** publish diminta.
- **Then** server menolak variabel di luar allowlist.

**AC-F26-04-03: Histori**

- **Given** templat diganti.
- **When** notifikasi lama dibuka.
- **Then** isi dan versi templat yang digunakan sebelumnya tetap tersedia.

**AC-F26-04-04: Keamanan**

- **Given** nilai variabel berisi karakter markup.
- **When** pesan dirender.
- **Then** output di-escape sesuai konteks dan tidak mengeksekusi skrip.

### F27. Laporan, indikator, ekspor, dan audit

Menyediakan laporan scoped, definisi metrik, serta audit sensitif append-only.

**Perjalanan:** J31 Pengawasan usaha. **Halaman:** OWN-01, OWN-06, ADM-01. **Tahap:** R4.

**Persyaratan feature:** FR22, NFR02, NFR04, NFR15. **Aturan bisnis:** BR22, BR24, BR25.

#### US-F27-01. Dashboard Owner lintas cabang

As a Owner, I want melihat indikator dan eskalasi lintas cabang, so that saya dapat memantau pemenuhan layanan dan kendala usaha.

**Persyaratan terkait:** FR22, NFR02, NFR04, NFR15.

**AC-F27-01-01: Normal**

- **Given** saya memiliki permission laporan global.
- **When** dashboard dimuat.
- **Then** sistem menampilkan KPI lintas cabang dan dapat difilter per cabang atau periode.

**AC-F27-01-02: Definisi**

- **Given** KPI menampilkan tingkat keterlambatan, pickup, atau delivery.
- **When** saya membuka penjelasan.
- **Then** numerator, denominator, cohort, status yang dihitung, dan zona waktu periode dinyatakan.

**AC-F27-01-03: Kondisi kosong**

- **Given** periode tidak memiliki populasi untuk suatu rasio.
- **When** KPI dihitung.
- **Then** sistem menunjukkan tidak tersedia atau tidak berlaku dan tidak menampilkan keberhasilan palsu.

**AC-F27-01-04: Keuangan**

- **Given** rekap pembayaran ditampilkan.
- **When** data dihitung.
- **Then** penerimaan bruto, refund, kompensasi, fee, dan settlement bersih tidak dicampur menjadi satu nilai tanpa definisi.

#### US-F27-02. Laporan operasional dan custody

As a Branch Admin, I want meninjau laporan cabang menurut periode dan status, so that saya dapat memeriksa penyelesaian serta barang yang masih ditahan.

**Persyaratan terkait:** FR22, NFR02, NFR04, NFR15.

**AC-F27-02-01: Normal**

- **Given** saya memiliki permission laporan cabang.
- **When** saya memilih periode.
- **Then** sistem menyajikan pesanan, pickup, produksi, kesiapan, handover, dan custody sesuai cabang saya.

**AC-F27-02-02: Waktu**

- **Given** batas hari operasional Asia/Jakarta dilalui.
- **When** laporan dibentuk.
- **Then** filter periode memakai zona cabang dengan timestamp sumber UTC.

**AC-F27-02-03: Konsistensi**

- **Given** event atau status berbeda dimensi.
- **When** laporan ditinjau.
- **Then** status pesanan, pembayaran, pekerjaan, dan handover tidak disamakan secara keliru.

**AC-F27-02-04: Otorisasi**

- **Given** saya meminta agregat cabang yang tidak ditetapkan.
- **When** laporan dimuat.
- **Then** server menolak atau membatasi scope tanpa membocorkan jumlah cabang lain.

#### US-F27-03. Ekspor yang terotorisasi dan aman

As a Owner, I want mengekspor laporan dengan scope dan kolom yang sesuai, so that data dapat diperiksa di luar aplikasi secara terkendali.

**Persyaratan terkait:** FR22, NFR02, NFR04, NFR15.

**AC-F27-03-01: Normal**

- **Given** filter serta permission ekspor sah.
- **When** saya meminta ekspor.
- **Then** job menyimpan pemohon dan scope kemudian menghasilkan CSV dengan kolom yang diizinkan.

**AC-F27-03-02: Pencabutan**

- **Given** akses pemohon dicabut sebelum job atau unduhan.
- **When** ekspor diproses.
- **Then** permission diperiksa ulang dan file tidak diberikan kepada pemohon yang tidak lagi berwenang.

**AC-F27-03-03: Privasi**

- **Given** laporan memuat kontak atau field sensitif.
- **When** ekspor dibentuk.
- **Then** kolom dibatasi atau disamarkan sesuai peran dan tujuan.

**AC-F27-03-04: Keamanan**

- **Given** nilai sumber diawali karakter formula spreadsheet.
- **When** CSV diekspor.
- **Then** nilai di-escape agar tidak menjadi formula berbahaya saat dibuka.

#### US-F27-04. Audit tindakan sensitif

As a Owner, I want menelaah histori perubahan sensitif, so that saya dapat mengetahui siapa melakukan perubahan dan alasannya.

**Persyaratan terkait:** FR22, NFR02, NFR04, NFR15.

**AC-F27-04-01: Normal**

- **Given** akses, master, harga, receipt, refund, atau status sensitif berubah.
- **When** transaksi committed.
- **Then** audit append-only memuat aktor, scope, objek, waktu, alasan, dan request_id.

**AC-F27-04-02: Keamanan**

- **Given** audit dibaca.
- **When** nilai sensitif ditampilkan.
- **Then** password, token, secret, serta URL bukti privat tidak dicetak dalam isi audit.

**AC-F27-04-03: Otorisasi**

- **Given** Branch Admin melihat audit.
- **When** query diproses.
- **Then** hanya histori cabang dan objek yang diizinkan tersedia sedangkan Owner memakai permission global yang ditetapkan.

**AC-F27-04-04: Integritas**

- **Given** petugas meminta pengubahan atau penghapusan audit.
- **When** permintaan dikirim.
- **Then** server menolak mutasi histori audit melalui fungsi operasional.

#### US-F27-05. Menelusuri transaksi dengan request ID

As a System Operator, I want menghubungkan insiden, log, dan request ID tanpa membuka data berlebihan, so that gangguan teknis dapat diperiksa dengan konteks yang cukup.

**Persyaratan terkait:** FR22, NFR02, NFR04, NFR15.

**AC-F27-05-01: Normal**

- **Given** request menghasilkan error atau event penting.
- **When** log tersimpan.
- **Then** request_id dapat dikaitkan ke incident_id dan komponen teknis terkait.

**AC-F27-05-02: Privasi**

- **Given** payload mengandung alamat, kredensial, atau media privat.
- **When** log ditulis.
- **Then** hanya metadata yang diperlukan dicatat dengan redaksi field sensitif.

**AC-F27-05-03: Pemisahan akses**

- **Given** saya memiliki akses infrastruktur.
- **When** saya membuka fungsi finansial aplikasi.
- **Then** akses teknis tidak otomatis memberikan permission approval refund atau perubahan receipt.

**AC-F27-05-04: Histori**

- **Given** insiden ditutup.
- **When** rekaman ditinjau.
- **Then** referensi log dan bukti diagnosis tetap tertaut sesuai retensi.

### F28. CRUD umum dan siklus hidup data induk

Menetapkan pola pengelolaan, validasi, publikasi versi, impor, dan pengarsipan.

**Perjalanan:** J32 Pengelolaan data induk. **Halaman:** ADM-08, OWN-02, OWN-04. **Tahap:** R1.

**Persyaratan feature:** FR21, NFR02, NFR04, NFR05, NFR07. **Aturan bisnis:** BR09, BR24, BR25.

#### US-F28-01. Daftar, pencarian, dan detail master

As a Owner, I want membaca data induk melalui daftar dan detail yang konsisten, so that saya dapat menemukan konfigurasi yang akan diperiksa.

**Persyaratan terkait:** FR21, NFR02, NFR04, NFR05, NFR07.

**AC-F28-01-01: Normal**

- **Given** resource berada dalam allowlist dan saya memiliki permission.
- **When** saya membuka daftar.
- **Then** sistem menyediakan pagination, pencarian, filter cabang, status, serta masa berlaku.

**AC-F28-01-02: Normal**

- **Given** saya memilih record.
- **When** detail dibuka.
- **Then** nilai, versi, referensi aktif, pembuat, penerbit, dan histori tersedia sesuai resource.

**AC-F28-01-03: Otorisasi**

- **Given** Branch Admin membuka resource strategis atau cabang lain.
- **When** permintaan dijalankan.
- **Then** server menolak berdasarkan policy resource dan scope.

**AC-F28-01-04: Keamanan**

- **Given** client mengirim nama tabel atau class bebas sebagai resource.
- **When** endpoint dipanggil.
- **Then** server menolak resource di luar allowlist tanpa query dinamis atas nama yang tidak sah.

#### US-F28-02. Membuat dan memperbarui draft master

As a Owner, I want menyimpan draft data induk sebelum diterbitkan, so that konfigurasi dapat ditelaah tanpa memengaruhi operasi aktif.

**Persyaratan terkait:** FR21, NFR02, NFR04, NFR05, NFR07.

**AC-F28-02-01: Normal**

- **Given** resource dan field valid.
- **When** saya membuat draft.
- **Then** record berstatus draft tersimpan serta belum dipakai katalog atau transaksi aktif.

**AC-F28-02-02: Normal**

- **Given** draft existing dan expected_version cocok.
- **When** saya memperbarui field.
- **Then** sistem menyimpan revisi serta audit tanpa memodifikasi versi terbit.

**AC-F28-02-03: Validasi**

- **Given** kode duplikat, referensi tidak sah, atau nilai domain tidak valid.
- **When** saya menyimpan.
- **Then** server memberikan kesalahan per bidang dan tidak membuat draft parsial.

**AC-F28-02-04: Konflik**

- **Given** draft berubah oleh pengguna lain.
- **When** saya menyimpan versi lama.
- **Then** server mengembalikan 409 dan meminta pemuatan ulang.

#### US-F28-03. Pratinjau dampak dan publikasi versi

As a Owner, I want meninjau dampak lalu menerbitkan versi baru secara atomik, so that konfigurasi aktif tidak ambigu dan histori pesanan terlindungi.

**Persyaratan terkait:** FR21, NFR02, NFR04, NFR05, NFR07.

**AC-F28-03-01: Normal**

- **Given** draft lengkap dan semua validasi sah.
- **When** saya membuka pratinjau.
- **Then** sistem menampilkan interval, transaksi atau reservasi terdampak, dan nilai sebelum serta sesudah.

**AC-F28-03-02: Normal**

- **Given** saya mengonfirmasi publikasi dengan alasan.
- **When** versi diterbitkan.
- **Then** penerbit dan waktu tercatat serta satu konfigurasi berlaku secara deterministik dalam intervalnya.

**AC-F28-03-03: Validasi**

- **Given** interval tarif atau kebijakan bertumpang tindih.
- **When** publikasi diminta.
- **Then** server menolak interval ambigu sebelum perubahan aktif.

**AC-F28-03-04: Snapshot**

- **Given** pesanan telah memakai versi lama.
- **When** master baru aktif.
- **Then** pesanan lama tetap memakai snapshot tarif, alamat, checklist, dan ketentuan yang telah diterima.

#### US-F28-04. Menghapus draft dan menonaktifkan master terpakai

As a Owner, I want menghapus draft bebas referensi atau menonaktifkan master yang terpakai, so that data baru terkendali tanpa kehilangan histori.

**Persyaratan terkait:** FR21, NFR02, NFR04, NFR05, NFR07.

**AC-F28-04-01: Normal**

- **Given** draft belum diterbitkan dan tidak memiliki referensi.
- **When** saya mengonfirmasi hapus.
- **Then** record dapat dihapus fisik dengan audit tindakan yang sah.

**AC-F28-04-02: Histori**

- **Given** master telah terpakai atau diterbitkan.
- **When** saya meminta DELETE.
- **Then** sistem menjalankan penonaktifan atau arsip dan mempertahankan referensi histori.

**AC-F28-04-03: Dampak**

- **Given** master memiliki referensi operasional aktif.
- **When** saya menonaktifkan.
- **Then** sistem menampilkan dampak serta meminta penanganan yang sesuai sebelum perubahan dapat diselesaikan.

**AC-F28-04-04: Konsistensi**

- **Given** master menjadi inactive.
- **When** pesanan lama dibuka.
- **Then** histori tetap dapat dibaca dan master tidak ditawarkan untuk transaksi baru.

#### US-F28-05. Impor dan ekspor data induk

As a Owner, I want memakai templat impor dengan pratinjau dan ekspor yang terkontrol, so that pembaruan massal dapat dilakukan tanpa melewati validasi.

**Persyaratan terkait:** FR21, NFR02, NFR04, NFR05, NFR07.

**AC-F28-05-01: Normal**

- **Given** file mengikuti templat resource.
- **When** saya mengunggah.
- **Then** sistem menampilkan baris valid, kesalahan bidang, perubahan yang diusulkan, dan checksum batch sebelum konfirmasi.

**AC-F28-05-02: Validasi**

- **Given** baris mengandung kode ganda atau referensi tidak sah.
- **When** pratinjau diproses.
- **Then** kesalahan ditampilkan dan batch belum dinyatakan sukses.

**AC-F28-05-03: Idempotensi**

- **Given** batch dengan checksum dan identifier sama telah diproses.
- **When** saya mengimpor ulang.
- **Then** sistem mengembalikan hasil sebelumnya tanpa duplikasi master.

**AC-F28-05-04: Otorisasi**

- **Given** ekspor atau impor diminta dengan field di luar permission.
- **When** server memproses.
- **Then** scope, redaksi, serta validator resource tetap berlaku dan import tidak dapat memberikan role bebas.

### F29. CRUD khusus setiap kelompok data induk

Merinci create, read, update, dan delete atau penonaktifan untuk setiap resource.

**Perjalanan:** J32 Pengelolaan data induk. **Halaman:** ADM-08, OWN-02, OWN-04. **Tahap:** R1.

**Persyaratan feature:** FR21, FR03, FR04, FR05, FR06, FR08, FR20. **Aturan bisnis:** BR03, BR09, BR24.

#### US-F29-01. Membuat cabang (MD01)

As a Owner, I want membuat draft cabang dengan data domain yang lengkap, so that cabang dapat diterbitkan setelah validasi.

**Persyaratan terkait:** FR21, FR03, FR05. **Data induk:** MD01.

**AC-F29-01-01: Normal**

- **Given** saya memiliki permission resource MD01 dan scope yang sah.
- **When** saya mengisi kode, nama, alamat, pin, zona waktu, kontak resmi, dan status lalu menyimpan.
- **Then** sistem membuat draft cabang dengan kode atau identitas unik dan mencatat pembuat.

**AC-F29-01-02: Validasi**

- **Given** kode cabang duplikat, pin tidak valid, atau zona waktu tidak sah.
- **When** draft cabang disimpan.
- **Then** server menolak bidang yang tidak sah dengan pesan spesifik dan tidak membuat data parsial.

**AC-F29-01-03: Otorisasi**

- **Given** pengguna tidak memiliki permission MD01 atau memakai cabang di luar cakupan.
- **When** pembuatan diminta.
- **Then** server menolak dan tidak membuat record melalui API, impor, atau UI.

#### US-F29-02. Membaca cabang (MD01)

As a Owner, I want mencari dan menelaah daftar serta detail cabang, so that nilai aktif dan histori cabang dapat diperiksa.

**Persyaratan terkait:** FR21, FR03, FR05. **Data induk:** MD01.

**AC-F29-02-01: Normal**

- **Given** record cabang tersedia dalam scope saya.
- **When** saya mencari dan memfilter status, cabang bila berlaku, serta masa berlaku.
- **Then** sistem menampilkan daftar terpaginasikan dan detail kode, nama, alamat, pin, zona waktu, kontak resmi, dan status.

**AC-F29-02-02: Histori**

- **Given** cabang pernah diperbarui atau digunakan.
- **When** saya membuka riwayat.
- **Then** versi, petugas, waktu, alasan, dan referensi terkait dapat ditelusuri.

**AC-F29-02-03: Otorisasi**

- **Given** record atau field berada di luar permission saya.
- **When** detail, pencarian, atau ekspor diminta.
- **Then** server membatasi hasil dan kolom sesuai policy MD01.

#### US-F29-03. Memperbarui dan menerbitkan cabang (MD01)

As a Owner, I want mengubah draft atau menerbitkan versi pengganti cabang, so that perubahan cabang berlaku terkendali.

**Persyaratan terkait:** FR21, FR03, FR05. **Data induk:** MD01.

**AC-F29-03-01: Normal**

- **Given** draft atau versi pengganti cabang valid dan expected_version sesuai.
- **When** saya meninjau dampak lalu menerbitkan dengan alasan.
- **Then** sistem menerbitkan identitas serta informasi cabang yang tervalidasi untuk penggunaan baru serta penerbit dan waktu tercatat.

**AC-F29-03-02: Konflik**

- **Given** record sudah berubah atau interval baru ambigu.
- **When** saya menyimpan atau menerbitkan versi lama.
- **Then** server menolak konflik tanpa menimpa versi aktif.

**AC-F29-03-03: Snapshot**

- **Given** transaksi atau rekaman historis sudah memakai cabang.
- **When** versi baru berlaku.
- **Then** snapshot dan referensi historis tidak berubah serta nilai versi sebelumnya tetap dapat dibaca.

#### US-F29-04. Menghapus draft atau menonaktifkan cabang (MD01)

As a Owner, I want menghapus draft bebas referensi atau menonaktifkan cabang terpakai, so that histori terpelihara saat cabang tidak digunakan lagi.

**Persyaratan terkait:** FR21, FR03, FR05. **Data induk:** MD01.

**AC-F29-04-01: Normal**

- **Given** draft cabang belum diterbitkan dan tidak direferensikan.
- **When** saya mengonfirmasi hapus.
- **Then** sistem dapat menghapus draft tersebut dengan audit tanpa memengaruhi data aktif.

**AC-F29-04-02: Histori**

- **Given** cabang sudah terpakai.
- **When** saya mengajukan DELETE dengan alasan.
- **Then** sistem mempertahankan record dan memakai inactive atau archived sesuai lifecycle resource.

**AC-F29-04-03: Dampak**

- **Given** cabang masih memiliki pesanan, custody, atau reservasi aktif.
- **When** saya mengajukan penonaktifan.
- **Then** sistem menampilkan referensi terdampak dan menahan perubahan yang melanggar kewajiban aktif sampai penanganannya tercatat.

#### US-F29-05. Membuat area cakupan (MD02)

As a Owner, I want membuat draft area cakupan dengan data domain yang lengkap, so that area cakupan dapat diterbitkan setelah validasi.

**Persyaratan terkait:** FR21, FR05. **Data induk:** MD02.

**AC-F29-05-01: Normal**

- **Given** saya memiliki permission resource MD02 dan scope yang sah.
- **When** saya mengisi cabang, polygon atau radius meter, prioritas, serta interval berlaku lalu menyimpan.
- **Then** sistem membuat draft area cakupan dengan kode atau identitas unik dan mencatat pembuat.

**AC-F29-05-02: Validasi**

- **Given** polygon tidak valid, radius tidak positif, atau referensi cabang tidak sah.
- **When** draft area cakupan disimpan.
- **Then** server menolak bidang yang tidak sah dengan pesan spesifik dan tidak membuat data parsial.

**AC-F29-05-03: Otorisasi**

- **Given** pengguna tidak memiliki permission MD02 atau memakai cabang di luar cakupan.
- **When** pembuatan diminta.
- **Then** server menolak dan tidak membuat record melalui API, impor, atau UI.

#### US-F29-06. Membaca area cakupan (MD02)

As a Owner, I want mencari dan menelaah daftar serta detail area cakupan, so that nilai aktif dan histori area cakupan dapat diperiksa.

**Persyaratan terkait:** FR21, FR05. **Data induk:** MD02.

**AC-F29-06-01: Normal**

- **Given** record area cakupan tersedia dalam scope saya.
- **When** saya mencari dan memfilter status, cabang bila berlaku, serta masa berlaku.
- **Then** sistem menampilkan daftar terpaginasikan dan detail cabang, polygon atau radius meter, prioritas, serta interval berlaku.

**AC-F29-06-02: Histori**

- **Given** area cakupan pernah diperbarui atau digunakan.
- **When** saya membuka riwayat.
- **Then** versi, petugas, waktu, alasan, dan referensi terkait dapat ditelusuri.

**AC-F29-06-03: Otorisasi**

- **Given** record atau field berada di luar permission saya.
- **When** detail, pencarian, atau ekspor diminta.
- **Then** server membatasi hasil dan kolom sesuai policy MD02.

#### US-F29-07. Memperbarui dan menerbitkan area cakupan (MD02)

As a Owner, I want mengubah draft atau menerbitkan versi pengganti area cakupan, so that perubahan area cakupan berlaku terkendali.

**Persyaratan terkait:** FR21, FR05. **Data induk:** MD02.

**AC-F29-07-01: Normal**

- **Given** draft atau versi pengganti area cakupan valid dan expected_version sesuai.
- **When** saya meninjau dampak lalu menerbitkan dengan alasan.
- **Then** cakupan backend memakai geometri WGS84, ST_Covers pada batas polygon, serta prioritas dan kode cabang yang deterministik serta penerbit dan waktu tercatat.

**AC-F29-07-02: Konflik**

- **Given** record sudah berubah atau interval baru ambigu.
- **When** saya menyimpan atau menerbitkan versi lama.
- **Then** server menolak konflik tanpa menimpa versi aktif.

**AC-F29-07-03: Snapshot**

- **Given** transaksi atau rekaman historis sudah memakai area cakupan.
- **When** versi baru berlaku.
- **Then** snapshot dan referensi historis tidak berubah serta nilai versi sebelumnya tetap dapat dibaca.

#### US-F29-08. Menghapus draft atau menonaktifkan area cakupan (MD02)

As a Owner, I want menghapus draft bebas referensi atau menonaktifkan area cakupan terpakai, so that histori terpelihara saat area cakupan tidak digunakan lagi.

**Persyaratan terkait:** FR21, FR05. **Data induk:** MD02.

**AC-F29-08-01: Normal**

- **Given** draft area cakupan belum diterbitkan dan tidak direferensikan.
- **When** saya mengonfirmasi hapus.
- **Then** sistem dapat menghapus draft tersebut dengan audit tanpa memengaruhi data aktif.

**AC-F29-08-02: Histori**

- **Given** area cakupan sudah terpakai.
- **When** saya mengajukan DELETE dengan alasan.
- **Then** sistem mempertahankan record dan memakai inactive atau archived sesuai lifecycle resource.

**AC-F29-08-03: Dampak**

- **Given** cakupan baru memengaruhi kelayakan alamat atau reservasi yang belum dilaksanakan.
- **When** saya mengajukan penonaktifan.
- **Then** sistem menampilkan referensi terdampak dan menahan perubahan yang melanggar kewajiban aktif sampai penanganannya tercatat.

#### US-F29-09. Membuat kalender operasional (MD03)

As a Branch Admin, I want membuat draft kalender operasional dengan data domain yang lengkap, so that kalender operasional dapat diterbitkan setelah validasi.

**Persyaratan terkait:** FR21, FR05, FR06. **Data induk:** MD03.

**AC-F29-09-01: Normal**

- **Given** saya memiliki permission resource MD03 dan scope yang sah.
- **When** saya mengisi cabang, hari atau tanggal, jam buka, dan penutupan lalu menyimpan.
- **Then** sistem membuat draft kalender operasional dengan kode atau identitas unik dan mencatat pembuat.

**AC-F29-09-02: Validasi**

- **Given** waktu akhir tidak sesudah awal atau penutupan bertentangan dengan reservasi tanpa penanganan.
- **When** draft kalender operasional disimpan.
- **Then** server menolak bidang yang tidak sah dengan pesan spesifik dan tidak membuat data parsial.

**AC-F29-09-03: Otorisasi**

- **Given** pengguna tidak memiliki permission MD03 atau memakai cabang di luar cakupan.
- **When** pembuatan diminta.
- **Then** server menolak dan tidak membuat record melalui API, impor, atau UI.

#### US-F29-10. Membaca kalender operasional (MD03)

As a Branch Admin, I want mencari dan menelaah daftar serta detail kalender operasional, so that nilai aktif dan histori kalender operasional dapat diperiksa.

**Persyaratan terkait:** FR21, FR05, FR06. **Data induk:** MD03.

**AC-F29-10-01: Normal**

- **Given** record kalender operasional tersedia dalam scope saya.
- **When** saya mencari dan memfilter status, cabang bila berlaku, serta masa berlaku.
- **Then** sistem menampilkan daftar terpaginasikan dan detail cabang, hari atau tanggal, jam buka, dan penutupan.

**AC-F29-10-02: Histori**

- **Given** kalender operasional pernah diperbarui atau digunakan.
- **When** saya membuka riwayat.
- **Then** versi, petugas, waktu, alasan, dan referensi terkait dapat ditelusuri.

**AC-F29-10-03: Otorisasi**

- **Given** record atau field berada di luar permission saya.
- **When** detail, pencarian, atau ekspor diminta.
- **Then** server membatasi hasil dan kolom sesuai policy MD03.

#### US-F29-11. Memperbarui dan menerbitkan kalender operasional (MD03)

As a Branch Admin, I want mengubah draft atau menerbitkan versi pengganti kalender operasional, so that perubahan kalender operasional berlaku terkendali.

**Persyaratan terkait:** FR21, FR05, FR06. **Data induk:** MD03.

**AC-F29-11-01: Normal**

- **Given** draft atau versi pengganti kalender operasional valid dan expected_version sesuai.
- **When** saya meninjau dampak lalu menerbitkan dengan alasan.
- **Then** kalender cabang mengendalikan pembentukan slot baru setelah reservasi terdampak ditangani serta penerbit dan waktu tercatat.

**AC-F29-11-02: Konflik**

- **Given** record sudah berubah atau interval baru ambigu.
- **When** saya menyimpan atau menerbitkan versi lama.
- **Then** server menolak konflik tanpa menimpa versi aktif.

**AC-F29-11-03: Snapshot**

- **Given** transaksi atau rekaman historis sudah memakai kalender operasional.
- **When** versi baru berlaku.
- **Then** snapshot dan referensi historis tidak berubah serta nilai versi sebelumnya tetap dapat dibaca.

#### US-F29-12. Menghapus draft atau menonaktifkan kalender operasional (MD03)

As a Branch Admin, I want menghapus draft bebas referensi atau menonaktifkan kalender operasional terpakai, so that histori terpelihara saat kalender operasional tidak digunakan lagi.

**Persyaratan terkait:** FR21, FR05, FR06. **Data induk:** MD03.

**AC-F29-12-01: Normal**

- **Given** draft kalender operasional belum diterbitkan dan tidak direferensikan.
- **When** saya mengonfirmasi hapus.
- **Then** sistem dapat menghapus draft tersebut dengan audit tanpa memengaruhi data aktif.

**AC-F29-12-02: Histori**

- **Given** kalender operasional sudah terpakai.
- **When** saya mengajukan DELETE dengan alasan.
- **Then** sistem mempertahankan record dan memakai inactive atau archived sesuai lifecycle resource.

**AC-F29-12-03: Dampak**

- **Given** tanggal yang ditutup masih memiliki reservasi aktif.
- **When** saya mengajukan penonaktifan.
- **Then** sistem menampilkan referensi terdampak dan menahan perubahan yang melanggar kewajiban aktif sampai penanganannya tercatat.

#### US-F29-13. Membuat kategori dan layanan (MD04)

As a Owner, I want membuat draft kategori dan layanan dengan data domain yang lengkap, so that kategori dan layanan dapat diterbitkan setelah validasi.

**Persyaratan terkait:** FR21, FR04. **Data induk:** MD04.

**AC-F29-13-01: Normal**

- **Given** saya memiliki permission resource MD04 dan scope yang sah.
- **When** saya mengisi kode kategori, kode layanan, nama, jenis satuan, dan status antar-jemput lalu menyimpan.
- **Then** sistem membuat draft kategori dan layanan dengan kode atau identitas unik dan mencatat pembuat.

**AC-F29-13-02: Validasi**

- **Given** kode duplikat atau pengubahan satuan mengubah makna layanan historis.
- **When** draft kategori dan layanan disimpan.
- **Then** server menolak bidang yang tidak sah dengan pesan spesifik dan tidak membuat data parsial.

**AC-F29-13-03: Otorisasi**

- **Given** pengguna tidak memiliki permission MD04 atau memakai cabang di luar cakupan.
- **When** pembuatan diminta.
- **Then** server menolak dan tidak membuat record melalui API, impor, atau UI.

#### US-F29-14. Membaca kategori dan layanan (MD04)

As a Owner, I want mencari dan menelaah daftar serta detail kategori dan layanan, so that nilai aktif dan histori kategori dan layanan dapat diperiksa.

**Persyaratan terkait:** FR21, FR04. **Data induk:** MD04.

**AC-F29-14-01: Normal**

- **Given** record kategori dan layanan tersedia dalam scope saya.
- **When** saya mencari dan memfilter status, cabang bila berlaku, serta masa berlaku.
- **Then** sistem menampilkan daftar terpaginasikan dan detail kode kategori, kode layanan, nama, jenis satuan, dan status antar-jemput.

**AC-F29-14-02: Histori**

- **Given** kategori dan layanan pernah diperbarui atau digunakan.
- **When** saya membuka riwayat.
- **Then** versi, petugas, waktu, alasan, dan referensi terkait dapat ditelusuri.

**AC-F29-14-03: Otorisasi**

- **Given** record atau field berada di luar permission saya.
- **When** detail, pencarian, atau ekspor diminta.
- **Then** server membatasi hasil dan kolom sesuai policy MD04.

#### US-F29-15. Memperbarui dan menerbitkan kategori dan layanan (MD04)

As a Owner, I want mengubah draft atau menerbitkan versi pengganti kategori dan layanan, so that perubahan kategori dan layanan berlaku terkendali.

**Persyaratan terkait:** FR21, FR04. **Data induk:** MD04.

**AC-F29-15-01: Normal**

- **Given** draft atau versi pengganti kategori dan layanan valid dan expected_version sesuai.
- **When** saya meninjau dampak lalu menerbitkan dengan alasan.
- **Then** katalog menggunakan layanan sah dan mesin mandiri tetap berupa informasi tanpa booking antar-jemput serta penerbit dan waktu tercatat.

**AC-F29-15-02: Konflik**

- **Given** record sudah berubah atau interval baru ambigu.
- **When** saya menyimpan atau menerbitkan versi lama.
- **Then** server menolak konflik tanpa menimpa versi aktif.

**AC-F29-15-03: Snapshot**

- **Given** transaksi atau rekaman historis sudah memakai kategori dan layanan.
- **When** versi baru berlaku.
- **Then** snapshot dan referensi historis tidak berubah serta nilai versi sebelumnya tetap dapat dibaca.

#### US-F29-16. Menghapus draft atau menonaktifkan kategori dan layanan (MD04)

As a Owner, I want menghapus draft bebas referensi atau menonaktifkan kategori dan layanan terpakai, so that histori terpelihara saat kategori dan layanan tidak digunakan lagi.

**Persyaratan terkait:** FR21, FR04. **Data induk:** MD04.

**AC-F29-16-01: Normal**

- **Given** draft kategori dan layanan belum diterbitkan dan tidak direferensikan.
- **When** saya mengonfirmasi hapus.
- **Then** sistem dapat menghapus draft tersebut dengan audit tanpa memengaruhi data aktif.

**AC-F29-16-02: Histori**

- **Given** kategori dan layanan sudah terpakai.
- **When** saya mengajukan DELETE dengan alasan.
- **Then** sistem mempertahankan record dan memakai inactive atau archived sesuai lifecycle resource.

**AC-F29-16-03: Dampak**

- **Given** layanan masih direferensikan line, harga, atau job aktif.
- **When** saya mengajukan penonaktifan.
- **Then** sistem menampilkan referensi terdampak dan menahan perubahan yang melanggar kewajiban aktif sampai penanganannya tercatat.

#### US-F29-17. Membuat kemampuan layanan cabang (MD05)

As a Owner, I want membuat draft kemampuan layanan cabang dengan data domain yang lengkap, so that kemampuan layanan cabang dapat diterbitkan setelah validasi.

**Persyaratan terkait:** FR21, FR04, FR05. **Data induk:** MD05.

**AC-F29-17-01: Normal**

- **Given** saya memiliki permission resource MD05 dan scope yang sah.
- **When** saya mengisi cabang, layanan, durasi, status, dan izin pickup lalu menyimpan.
- **Then** sistem membuat draft kemampuan layanan cabang dengan kode atau identitas unik dan mencatat pembuat.

**AC-F29-17-02: Validasi**

- **Given** cabang atau layanan tidak sah atau durasi tidak positif.
- **When** draft kemampuan layanan cabang disimpan.
- **Then** server menolak bidang yang tidak sah dengan pesan spesifik dan tidak membuat data parsial.

**AC-F29-17-03: Otorisasi**

- **Given** pengguna tidak memiliki permission MD05 atau memakai cabang di luar cakupan.
- **When** pembuatan diminta.
- **Then** server menolak dan tidak membuat record melalui API, impor, atau UI.

#### US-F29-18. Membaca kemampuan layanan cabang (MD05)

As a Owner, I want mencari dan menelaah daftar serta detail kemampuan layanan cabang, so that nilai aktif dan histori kemampuan layanan cabang dapat diperiksa.

**Persyaratan terkait:** FR21, FR04, FR05. **Data induk:** MD05.

**AC-F29-18-01: Normal**

- **Given** record kemampuan layanan cabang tersedia dalam scope saya.
- **When** saya mencari dan memfilter status, cabang bila berlaku, serta masa berlaku.
- **Then** sistem menampilkan daftar terpaginasikan dan detail cabang, layanan, durasi, status, dan izin pickup.

**AC-F29-18-02: Histori**

- **Given** kemampuan layanan cabang pernah diperbarui atau digunakan.
- **When** saya membuka riwayat.
- **Then** versi, petugas, waktu, alasan, dan referensi terkait dapat ditelusuri.

**AC-F29-18-03: Otorisasi**

- **Given** record atau field berada di luar permission saya.
- **When** detail, pencarian, atau ekspor diminta.
- **Then** server membatasi hasil dan kolom sesuai policy MD05.

#### US-F29-19. Memperbarui dan menerbitkan kemampuan layanan cabang (MD05)

As a Owner, I want mengubah draft atau menerbitkan versi pengganti kemampuan layanan cabang, so that perubahan kemampuan layanan cabang berlaku terkendali.

**Persyaratan terkait:** FR21, FR04, FR05. **Data induk:** MD05.

**AC-F29-19-01: Normal**

- **Given** draft atau versi pengganti kemampuan layanan cabang valid dan expected_version sesuai.
- **When** saya meninjau dampak lalu menerbitkan dengan alasan.
- **Then** wizard hanya menawarkan layanan aktif yang dapat dipenuhi cabang dengan durasi serta izin pickup yang berlaku serta penerbit dan waktu tercatat.

**AC-F29-19-02: Konflik**

- **Given** record sudah berubah atau interval baru ambigu.
- **When** saya menyimpan atau menerbitkan versi lama.
- **Then** server menolak konflik tanpa menimpa versi aktif.

**AC-F29-19-03: Snapshot**

- **Given** transaksi atau rekaman historis sudah memakai kemampuan layanan cabang.
- **When** versi baru berlaku.
- **Then** snapshot dan referensi historis tidak berubah serta nilai versi sebelumnya tetap dapat dibaca.

#### US-F29-20. Menghapus draft atau menonaktifkan kemampuan layanan cabang (MD05)

As a Owner, I want menghapus draft bebas referensi atau menonaktifkan kemampuan layanan cabang terpakai, so that histori terpelihara saat kemampuan layanan cabang tidak digunakan lagi.

**Persyaratan terkait:** FR21, FR04, FR05. **Data induk:** MD05.

**AC-F29-20-01: Normal**

- **Given** draft kemampuan layanan cabang belum diterbitkan dan tidak direferensikan.
- **When** saya mengonfirmasi hapus.
- **Then** sistem dapat menghapus draft tersebut dengan audit tanpa memengaruhi data aktif.

**AC-F29-20-02: Histori**

- **Given** kemampuan layanan cabang sudah terpakai.
- **When** saya mengajukan DELETE dengan alasan.
- **Then** sistem mempertahankan record dan memakai inactive atau archived sesuai lifecycle resource.

**AC-F29-20-03: Dampak**

- **Given** layanan cabang masih memiliki pesanan atau pekerjaan aktif.
- **When** saya mengajukan penonaktifan.
- **Then** sistem menampilkan referensi terdampak dan menahan perubahan yang melanggar kewajiban aktif sampai penanganannya tercatat.

#### US-F29-21. Membuat tarif cabang (MD06)

As a Owner, I want membuat draft tarif cabang dengan data domain yang lengkap, so that tarif cabang dapat diterbitkan setelah validasi.

**Persyaratan terkait:** FR21, FR04, FR10. **Data induk:** MD06.

**AC-F29-21-01: Normal**

- **Given** saya memiliki permission resource MD06 dan scope yang sah.
- **When** saya mengisi cabang, layanan, harga satuan, minimum, pembulatan, dan interval berlaku lalu menyimpan.
- **Then** sistem membuat draft tarif cabang dengan kode atau identitas unik dan mencatat pembuat.

**AC-F29-21-02: Validasi**

- **Given** nominal negatif, aturan pembulatan tidak sah, atau interval tarif bertumpang tindih.
- **When** draft tarif cabang disimpan.
- **Then** server menolak bidang yang tidak sah dengan pesan spesifik dan tidak membuat data parsial.

**AC-F29-21-03: Otorisasi**

- **Given** pengguna tidak memiliki permission MD06 atau memakai cabang di luar cakupan.
- **When** pembuatan diminta.
- **Then** server menolak dan tidak membuat record melalui API, impor, atau UI.

#### US-F29-22. Membaca tarif cabang (MD06)

As a Owner, I want mencari dan menelaah daftar serta detail tarif cabang, so that nilai aktif dan histori tarif cabang dapat diperiksa.

**Persyaratan terkait:** FR21, FR04, FR10. **Data induk:** MD06.

**AC-F29-22-01: Normal**

- **Given** record tarif cabang tersedia dalam scope saya.
- **When** saya mencari dan memfilter status, cabang bila berlaku, serta masa berlaku.
- **Then** sistem menampilkan daftar terpaginasikan dan detail cabang, layanan, harga satuan, minimum, pembulatan, dan interval berlaku.

**AC-F29-22-02: Histori**

- **Given** tarif cabang pernah diperbarui atau digunakan.
- **When** saya membuka riwayat.
- **Then** versi, petugas, waktu, alasan, dan referensi terkait dapat ditelusuri.

**AC-F29-22-03: Otorisasi**

- **Given** record atau field berada di luar permission saya.
- **When** detail, pencarian, atau ekspor diminta.
- **Then** server membatasi hasil dan kolom sesuai policy MD06.

#### US-F29-23. Memperbarui dan menerbitkan tarif cabang (MD06)

As a Owner, I want mengubah draft atau menerbitkan versi pengganti tarif cabang, so that perubahan tarif cabang berlaku terkendali.

**Persyaratan terkait:** FR21, FR04, FR10. **Data induk:** MD06.

**AC-F29-23-01: Normal**

- **Given** draft atau versi pengganti tarif cabang valid dan expected_version sesuai.
- **When** saya meninjau dampak lalu menerbitkan dengan alasan.
- **Then** tarif baru diterbitkan immutable dengan satu versi berlaku dan perhitungan uang presisi tetap serta penerbit dan waktu tercatat.

**AC-F29-23-02: Konflik**

- **Given** record sudah berubah atau interval baru ambigu.
- **When** saya menyimpan atau menerbitkan versi lama.
- **Then** server menolak konflik tanpa menimpa versi aktif.

**AC-F29-23-03: Snapshot**

- **Given** transaksi atau rekaman historis sudah memakai tarif cabang.
- **When** versi baru berlaku.
- **Then** snapshot dan referensi historis tidak berubah serta nilai versi sebelumnya tetap dapat dibaca.

#### US-F29-24. Menghapus draft atau menonaktifkan tarif cabang (MD06)

As a Owner, I want menghapus draft bebas referensi atau menonaktifkan tarif cabang terpakai, so that histori terpelihara saat tarif cabang tidak digunakan lagi.

**Persyaratan terkait:** FR21, FR04, FR10. **Data induk:** MD06.

**AC-F29-24-01: Normal**

- **Given** draft tarif cabang belum diterbitkan dan tidak direferensikan.
- **When** saya mengonfirmasi hapus.
- **Then** sistem dapat menghapus draft tersebut dengan audit tanpa memengaruhi data aktif.

**AC-F29-24-02: Histori**

- **Given** tarif cabang sudah terpakai.
- **When** saya mengajukan DELETE dengan alasan.
- **Then** sistem mempertahankan record dan memakai inactive atau archived sesuai lifecycle resource.

**AC-F29-24-03: Dampak**

- **Given** tarif masih menjadi dasar pesanan tersnapshot atau invoice yang belum selesai.
- **When** saya mengajukan penonaktifan.
- **Then** sistem menampilkan referensi terdampak dan menahan perubahan yang melanggar kewajiban aktif sampai penanganannya tercatat.

#### US-F29-25. Membuat aturan biaya (MD07)

As a Owner, I want membuat draft aturan biaya dengan data domain yang lengkap, so that aturan biaya dapat diterbitkan setelah validasi.

**Persyaratan terkait:** FR21, FR04, FR10. **Data induk:** MD07.

**AC-F29-25-01: Normal**

- **Given** saya memiliki permission resource MD07 dan scope yang sah.
- **When** saya mengisi jenis biaya jemput, antar, area, barang besar atau pembatalan, nilai, kondisi, dan masa berlaku lalu menyimpan.
- **Then** sistem membuat draft aturan biaya dengan kode atau identitas unik dan mencatat pembuat.

**AC-F29-25-02: Validasi**

- **Given** nilai negatif atau kondisi biaya tidak dapat dijelaskan kepada pelanggan.
- **When** draft aturan biaya disimpan.
- **Then** server menolak bidang yang tidak sah dengan pesan spesifik dan tidak membuat data parsial.

**AC-F29-25-03: Otorisasi**

- **Given** pengguna tidak memiliki permission MD07 atau memakai cabang di luar cakupan.
- **When** pembuatan diminta.
- **Then** server menolak dan tidak membuat record melalui API, impor, atau UI.

#### US-F29-26. Membaca aturan biaya (MD07)

As a Owner, I want mencari dan menelaah daftar serta detail aturan biaya, so that nilai aktif dan histori aturan biaya dapat diperiksa.

**Persyaratan terkait:** FR21, FR04, FR10. **Data induk:** MD07.

**AC-F29-26-01: Normal**

- **Given** record aturan biaya tersedia dalam scope saya.
- **When** saya mencari dan memfilter status, cabang bila berlaku, serta masa berlaku.
- **Then** sistem menampilkan daftar terpaginasikan dan detail jenis biaya jemput, antar, area, barang besar atau pembatalan, nilai, kondisi, dan masa berlaku.

**AC-F29-26-02: Histori**

- **Given** aturan biaya pernah diperbarui atau digunakan.
- **When** saya membuka riwayat.
- **Then** versi, petugas, waktu, alasan, dan referensi terkait dapat ditelusuri.

**AC-F29-26-03: Otorisasi**

- **Given** record atau field berada di luar permission saya.
- **When** detail, pencarian, atau ekspor diminta.
- **Then** server membatasi hasil dan kolom sesuai policy MD07.

#### US-F29-27. Memperbarui dan menerbitkan aturan biaya (MD07)

As a Owner, I want mengubah draft atau menerbitkan versi pengganti aturan biaya, so that perubahan aturan biaya berlaku terkendali.

**Persyaratan terkait:** FR21, FR04, FR10. **Data induk:** MD07.

**AC-F29-27-01: Normal**

- **Given** draft atau versi pengganti aturan biaya valid dan expected_version sesuai.
- **When** saya meninjau dampak lalu menerbitkan dengan alasan.
- **Then** biaya aktif dapat ditampilkan dalam ringkasan dan biaya di luar dasar yang diterima tetap memerlukan persetujuan versi serta penerbit dan waktu tercatat.

**AC-F29-27-02: Konflik**

- **Given** record sudah berubah atau interval baru ambigu.
- **When** saya menyimpan atau menerbitkan versi lama.
- **Then** server menolak konflik tanpa menimpa versi aktif.

**AC-F29-27-03: Snapshot**

- **Given** transaksi atau rekaman historis sudah memakai aturan biaya.
- **When** versi baru berlaku.
- **Then** snapshot dan referensi historis tidak berubah serta nilai versi sebelumnya tetap dapat dibaca.

#### US-F29-28. Menghapus draft atau menonaktifkan aturan biaya (MD07)

As a Owner, I want menghapus draft bebas referensi atau menonaktifkan aturan biaya terpakai, so that histori terpelihara saat aturan biaya tidak digunakan lagi.

**Persyaratan terkait:** FR21, FR04, FR10. **Data induk:** MD07.

**AC-F29-28-01: Normal**

- **Given** draft aturan biaya belum diterbitkan dan tidak direferensikan.
- **When** saya mengonfirmasi hapus.
- **Then** sistem dapat menghapus draft tersebut dengan audit tanpa memengaruhi data aktif.

**AC-F29-28-02: Histori**

- **Given** aturan biaya sudah terpakai.
- **When** saya mengajukan DELETE dengan alasan.
- **Then** sistem mempertahankan record dan memakai inactive atau archived sesuai lifecycle resource.

**AC-F29-28-03: Dampak**

- **Given** aturan biaya direferensikan consent atau kewajiban pesanan aktif.
- **When** saya mengajukan penonaktifan.
- **Then** sistem menampilkan referensi terdampak dan menahan perubahan yang melanggar kewajiban aktif sampai penanganannya tercatat.

#### US-F29-29. Membuat templat slot (MD08)

As a Branch Admin, I want membuat draft templat slot dengan data domain yang lengkap, so that templat slot dapat diterbitkan setelah validasi.

**Persyaratan terkait:** FR21, FR06. **Data induk:** MD08.

**AC-F29-29-01: Normal**

- **Given** saya memiliki permission resource MD08 dan scope yang sah.
- **When** saya mengisi cabang, jenis slot, jendela waktu, cutoff, batas titik, dan batas unit lalu menyimpan.
- **Then** sistem membuat draft templat slot dengan kode atau identitas unik dan mencatat pembuat.

**AC-F29-29-02: Validasi**

- **Given** jendela tidak valid, cutoff negatif, atau kapasitas baru lebih rendah dari reservasi aktif.
- **When** draft templat slot disimpan.
- **Then** server menolak bidang yang tidak sah dengan pesan spesifik dan tidak membuat data parsial.

**AC-F29-29-03: Otorisasi**

- **Given** pengguna tidak memiliki permission MD08 atau memakai cabang di luar cakupan.
- **When** pembuatan diminta.
- **Then** server menolak dan tidak membuat record melalui API, impor, atau UI.

#### US-F29-30. Membaca templat slot (MD08)

As a Branch Admin, I want mencari dan menelaah daftar serta detail templat slot, so that nilai aktif dan histori templat slot dapat diperiksa.

**Persyaratan terkait:** FR21, FR06. **Data induk:** MD08.

**AC-F29-30-01: Normal**

- **Given** record templat slot tersedia dalam scope saya.
- **When** saya mencari dan memfilter status, cabang bila berlaku, serta masa berlaku.
- **Then** sistem menampilkan daftar terpaginasikan dan detail cabang, jenis slot, jendela waktu, cutoff, batas titik, dan batas unit.

**AC-F29-30-02: Histori**

- **Given** templat slot pernah diperbarui atau digunakan.
- **When** saya membuka riwayat.
- **Then** versi, petugas, waktu, alasan, dan referensi terkait dapat ditelusuri.

**AC-F29-30-03: Otorisasi**

- **Given** record atau field berada di luar permission saya.
- **When** detail, pencarian, atau ekspor diminta.
- **Then** server membatasi hasil dan kolom sesuai policy MD08.

#### US-F29-31. Memperbarui dan menerbitkan templat slot (MD08)

As a Branch Admin, I want mengubah draft atau menerbitkan versi pengganti templat slot, so that perubahan templat slot berlaku terkendali.

**Persyaratan terkait:** FR21, FR06. **Data induk:** MD08.

**AC-F29-31-01: Normal**

- **Given** draft atau versi pengganti templat slot valid dan expected_version sesuai.
- **When** saya meninjau dampak lalu menerbitkan dengan alasan.
- **Then** slot baru memakai versi templat dan konfigurasi awal 10.00–12.00 serta 16.00–18.00 WIB dengan cutoff 90 menit tetap tercatat sebagai baseline serta penerbit dan waktu tercatat.

**AC-F29-31-02: Konflik**

- **Given** record sudah berubah atau interval baru ambigu.
- **When** saya menyimpan atau menerbitkan versi lama.
- **Then** server menolak konflik tanpa menimpa versi aktif.

**AC-F29-31-03: Snapshot**

- **Given** transaksi atau rekaman historis sudah memakai templat slot.
- **When** versi baru berlaku.
- **Then** snapshot dan referensi historis tidak berubah serta nilai versi sebelumnya tetap dapat dibaca.

#### US-F29-32. Menghapus draft atau menonaktifkan templat slot (MD08)

As a Branch Admin, I want menghapus draft bebas referensi atau menonaktifkan templat slot terpakai, so that histori terpelihara saat templat slot tidak digunakan lagi.

**Persyaratan terkait:** FR21, FR06. **Data induk:** MD08.

**AC-F29-32-01: Normal**

- **Given** draft templat slot belum diterbitkan dan tidak direferensikan.
- **When** saya mengonfirmasi hapus.
- **Then** sistem dapat menghapus draft tersebut dengan audit tanpa memengaruhi data aktif.

**AC-F29-32-02: Histori**

- **Given** templat slot sudah terpakai.
- **When** saya mengajukan DELETE dengan alasan.
- **Then** sistem mempertahankan record dan memakai inactive atau archived sesuai lifecycle resource.

**AC-F29-32-03: Dampak**

- **Given** slot turunan masih memiliki reservasi atau batch aktif.
- **When** saya mengajukan penonaktifan.
- **Then** sistem menampilkan referensi terdampak dan menahan perubahan yang melanggar kewajiban aktif sampai penanganannya tercatat.

#### US-F29-33. Membuat kendaraan (MD09)

As a Branch Admin, I want membuat draft kendaraan dengan data domain yang lengkap, so that kendaraan dapat diterbitkan setelah validasi.

**Persyaratan terkait:** FR21, FR08. **Data induk:** MD09.

**AC-F29-33-01: Normal**

- **Given** saya memiliki permission resource MD09 dan scope yang sah.
- **When** saya mengisi cabang, identitas kendaraan, kapasitas unit, jadwal ketersediaan, dan status lalu menyimpan.
- **Then** sistem membuat draft kendaraan dengan kode atau identitas unik dan mencatat pembuat.

**AC-F29-33-02: Validasi**

- **Given** kapasitas tidak positif atau kendaraan sedang tidak tersedia untuk jadwal yang dipilih.
- **When** draft kendaraan disimpan.
- **Then** server menolak bidang yang tidak sah dengan pesan spesifik dan tidak membuat data parsial.

**AC-F29-33-03: Otorisasi**

- **Given** pengguna tidak memiliki permission MD09 atau memakai cabang di luar cakupan.
- **When** pembuatan diminta.
- **Then** server menolak dan tidak membuat record melalui API, impor, atau UI.

#### US-F29-34. Membaca kendaraan (MD09)

As a Branch Admin, I want mencari dan menelaah daftar serta detail kendaraan, so that nilai aktif dan histori kendaraan dapat diperiksa.

**Persyaratan terkait:** FR21, FR08. **Data induk:** MD09.

**AC-F29-34-01: Normal**

- **Given** record kendaraan tersedia dalam scope saya.
- **When** saya mencari dan memfilter status, cabang bila berlaku, serta masa berlaku.
- **Then** sistem menampilkan daftar terpaginasikan dan detail cabang, identitas kendaraan, kapasitas unit, jadwal ketersediaan, dan status.

**AC-F29-34-02: Histori**

- **Given** kendaraan pernah diperbarui atau digunakan.
- **When** saya membuka riwayat.
- **Then** versi, petugas, waktu, alasan, dan referensi terkait dapat ditelusuri.

**AC-F29-34-03: Otorisasi**

- **Given** record atau field berada di luar permission saya.
- **When** detail, pencarian, atau ekspor diminta.
- **Then** server membatasi hasil dan kolom sesuai policy MD09.

#### US-F29-35. Memperbarui dan menerbitkan kendaraan (MD09)

As a Branch Admin, I want mengubah draft atau menerbitkan versi pengganti kendaraan, so that perubahan kendaraan berlaku terkendali.

**Persyaratan terkait:** FR21, FR08. **Data induk:** MD09.

**AC-F29-35-01: Normal**

- **Given** draft atau versi pengganti kendaraan valid dan expected_version sesuai.
- **When** saya meninjau dampak lalu menerbitkan dengan alasan.
- **Then** dispatch memakai kendaraan sah dan kapasitas kendaraan yang lebih rendah mengikat proyeksi muatan batch serta penerbit dan waktu tercatat.

**AC-F29-35-02: Konflik**

- **Given** record sudah berubah atau interval baru ambigu.
- **When** saya menyimpan atau menerbitkan versi lama.
- **Then** server menolak konflik tanpa menimpa versi aktif.

**AC-F29-35-03: Snapshot**

- **Given** transaksi atau rekaman historis sudah memakai kendaraan.
- **When** versi baru berlaku.
- **Then** snapshot dan referensi historis tidak berubah serta nilai versi sebelumnya tetap dapat dibaca.

#### US-F29-36. Menghapus draft atau menonaktifkan kendaraan (MD09)

As a Branch Admin, I want menghapus draft bebas referensi atau menonaktifkan kendaraan terpakai, so that histori terpelihara saat kendaraan tidak digunakan lagi.

**Persyaratan terkait:** FR21, FR08. **Data induk:** MD09.

**AC-F29-36-01: Normal**

- **Given** draft kendaraan belum diterbitkan dan tidak direferensikan.
- **When** saya mengonfirmasi hapus.
- **Then** sistem dapat menghapus draft tersebut dengan audit tanpa memengaruhi data aktif.

**AC-F29-36-02: Histori**

- **Given** kendaraan sudah terpakai.
- **When** saya mengajukan DELETE dengan alasan.
- **Then** sistem mempertahankan record dan memakai inactive atau archived sesuai lifecycle resource.

**AC-F29-36-03: Dampak**

- **Given** kendaraan ditugaskan pada batch aktif atau masih membawa barang.
- **When** saya mengajukan penonaktifan.
- **Then** sistem menampilkan referensi terdampak dan menahan perubahan yang melanggar kewajiban aktif sampai penanganannya tercatat.

#### US-F29-37. Membuat profil kurir (MD10)

As a Branch Admin, I want membuat draft profil kurir dengan data domain yang lengkap, so that profil kurir dapat diterbitkan setelah validasi.

**Persyaratan terkait:** FR21, FR02, FR08. **Data induk:** MD10.

**AC-F29-37-01: Normal**

- **Given** saya memiliki permission resource MD10 dan scope yang sah.
- **When** saya mengisi akun kurir, cabang, kendaraan, kalender kerja, kapasitas, dan status lalu menyimpan.
- **Then** sistem membuat draft profil kurir dengan kode atau identitas unik dan mencatat pembuat.

**AC-F29-37-02: Validasi**

- **Given** akun tidak memiliki role Courier aktif pada cabang atau kendaraan tidak sah.
- **When** draft profil kurir disimpan.
- **Then** server menolak bidang yang tidak sah dengan pesan spesifik dan tidak membuat data parsial.

**AC-F29-37-03: Otorisasi**

- **Given** pengguna tidak memiliki permission MD10 atau memakai cabang di luar cakupan.
- **When** pembuatan diminta.
- **Then** server menolak dan tidak membuat record melalui API, impor, atau UI.

#### US-F29-38. Membaca profil kurir (MD10)

As a Branch Admin, I want mencari dan menelaah daftar serta detail profil kurir, so that nilai aktif dan histori profil kurir dapat diperiksa.

**Persyaratan terkait:** FR21, FR02, FR08. **Data induk:** MD10.

**AC-F29-38-01: Normal**

- **Given** record profil kurir tersedia dalam scope saya.
- **When** saya mencari dan memfilter status, cabang bila berlaku, serta masa berlaku.
- **Then** sistem menampilkan daftar terpaginasikan dan detail akun kurir, cabang, kendaraan, kalender kerja, kapasitas, dan status.

**AC-F29-38-02: Histori**

- **Given** profil kurir pernah diperbarui atau digunakan.
- **When** saya membuka riwayat.
- **Then** versi, petugas, waktu, alasan, dan referensi terkait dapat ditelusuri.

**AC-F29-38-03: Otorisasi**

- **Given** record atau field berada di luar permission saya.
- **When** detail, pencarian, atau ekspor diminta.
- **Then** server membatasi hasil dan kolom sesuai policy MD10.

#### US-F29-39. Memperbarui dan menerbitkan profil kurir (MD10)

As a Branch Admin, I want mengubah draft atau menerbitkan versi pengganti profil kurir, so that perubahan profil kurir berlaku terkendali.

**Persyaratan terkait:** FR21, FR02, FR08. **Data induk:** MD10.

**AC-F29-39-01: Normal**

- **Given** draft atau versi pengganti profil kurir valid dan expected_version sesuai.
- **When** saya meninjau dampak lalu menerbitkan dengan alasan.
- **Then** dispatch menggunakan profil yang valid tanpa membuat permission baru dari penyuntingan profil serta penerbit dan waktu tercatat.

**AC-F29-39-02: Konflik**

- **Given** record sudah berubah atau interval baru ambigu.
- **When** saya menyimpan atau menerbitkan versi lama.
- **Then** server menolak konflik tanpa menimpa versi aktif.

**AC-F29-39-03: Snapshot**

- **Given** transaksi atau rekaman historis sudah memakai profil kurir.
- **When** versi baru berlaku.
- **Then** snapshot dan referensi historis tidak berubah serta nilai versi sebelumnya tetap dapat dibaca.

#### US-F29-40. Menghapus draft atau menonaktifkan profil kurir (MD10)

As a Branch Admin, I want menghapus draft bebas referensi atau menonaktifkan profil kurir terpakai, so that histori terpelihara saat profil kurir tidak digunakan lagi.

**Persyaratan terkait:** FR21, FR02, FR08. **Data induk:** MD10.

**AC-F29-40-01: Normal**

- **Given** draft profil kurir belum diterbitkan dan tidak direferensikan.
- **When** saya mengonfirmasi hapus.
- **Then** sistem dapat menghapus draft tersebut dengan audit tanpa memengaruhi data aktif.

**AC-F29-40-02: Histori**

- **Given** profil kurir sudah terpakai.
- **When** saya mengajukan DELETE dengan alasan.
- **Then** sistem mempertahankan record dan memakai inactive atau archived sesuai lifecycle resource.

**AC-F29-40-03: Dampak**

- **Given** kurir masih memiliki stop aktif atau custody barang.
- **When** saya mengajukan penonaktifan.
- **Then** sistem menampilkan referensi terdampak dan menahan perubahan yang melanggar kewajiban aktif sampai penanganannya tercatat.

#### US-F29-41. Membuat checklist intake dan QC (MD11)

As a Owner, I want membuat draft checklist intake dan QC dengan data domain yang lengkap, so that checklist intake dan QC dapat diterbitkan setelah validasi.

**Persyaratan terkait:** FR21, FR09, FR11. **Data induk:** MD11.

**AC-F29-41-01: Normal**

- **Given** saya memiliki permission resource MD11 dan scope yang sah.
- **When** saya mengisi layanan, tahap pemeriksaan, item wajib, persyaratan bukti, dan versi lalu menyimpan.
- **Then** sistem membuat draft checklist intake dan QC dengan kode atau identitas unik dan mencatat pembuat.

**AC-F29-41-02: Validasi**

- **Given** tahap tidak dikenal atau item wajib tidak memiliki instruksi yang dapat diperiksa.
- **When** draft checklist intake dan QC disimpan.
- **Then** server menolak bidang yang tidak sah dengan pesan spesifik dan tidak membuat data parsial.

**AC-F29-41-03: Otorisasi**

- **Given** pengguna tidak memiliki permission MD11 atau memakai cabang di luar cakupan.
- **When** pembuatan diminta.
- **Then** server menolak dan tidak membuat record melalui API, impor, atau UI.

#### US-F29-42. Membaca checklist intake dan QC (MD11)

As a Owner, I want mencari dan menelaah daftar serta detail checklist intake dan QC, so that nilai aktif dan histori checklist intake dan QC dapat diperiksa.

**Persyaratan terkait:** FR21, FR09, FR11. **Data induk:** MD11.

**AC-F29-42-01: Normal**

- **Given** record checklist intake dan QC tersedia dalam scope saya.
- **When** saya mencari dan memfilter status, cabang bila berlaku, serta masa berlaku.
- **Then** sistem menampilkan daftar terpaginasikan dan detail layanan, tahap pemeriksaan, item wajib, persyaratan bukti, dan versi.

**AC-F29-42-02: Histori**

- **Given** checklist intake dan QC pernah diperbarui atau digunakan.
- **When** saya membuka riwayat.
- **Then** versi, petugas, waktu, alasan, dan referensi terkait dapat ditelusuri.

**AC-F29-42-03: Otorisasi**

- **Given** record atau field berada di luar permission saya.
- **When** detail, pencarian, atau ekspor diminta.
- **Then** server membatasi hasil dan kolom sesuai policy MD11.

#### US-F29-43. Memperbarui dan menerbitkan checklist intake dan QC (MD11)

As a Owner, I want mengubah draft atau menerbitkan versi pengganti checklist intake dan QC, so that perubahan checklist intake dan QC berlaku terkendali.

**Persyaratan terkait:** FR21, FR09, FR11. **Data induk:** MD11.

**AC-F29-43-01: Normal**

- **Given** draft atau versi pengganti checklist intake dan QC valid dan expected_version sesuai.
- **When** saya meninjau dampak lalu menerbitkan dengan alasan.
- **Then** pemeriksaan baru memakai checklist versi aktif dan hasil menyimpan snapshot checklist tersebut serta penerbit dan waktu tercatat.

**AC-F29-43-02: Konflik**

- **Given** record sudah berubah atau interval baru ambigu.
- **When** saya menyimpan atau menerbitkan versi lama.
- **Then** server menolak konflik tanpa menimpa versi aktif.

**AC-F29-43-03: Snapshot**

- **Given** transaksi atau rekaman historis sudah memakai checklist intake dan QC.
- **When** versi baru berlaku.
- **Then** snapshot dan referensi historis tidak berubah serta nilai versi sebelumnya tetap dapat dibaca.

#### US-F29-44. Menghapus draft atau menonaktifkan checklist intake dan QC (MD11)

As a Owner, I want menghapus draft bebas referensi atau menonaktifkan checklist intake dan QC terpakai, so that histori terpelihara saat checklist intake dan QC tidak digunakan lagi.

**Persyaratan terkait:** FR21, FR09, FR11. **Data induk:** MD11.

**AC-F29-44-01: Normal**

- **Given** draft checklist intake dan QC belum diterbitkan dan tidak direferensikan.
- **When** saya mengonfirmasi hapus.
- **Then** sistem dapat menghapus draft tersebut dengan audit tanpa memengaruhi data aktif.

**AC-F29-44-02: Histori**

- **Given** checklist intake dan QC sudah terpakai.
- **When** saya mengajukan DELETE dengan alasan.
- **Then** sistem mempertahankan record dan memakai inactive atau archived sesuai lifecycle resource.

**AC-F29-44-03: Dampak**

- **Given** checklist menjadi acuan inspeksi atau QC pekerjaan yang sedang berjalan.
- **When** saya mengajukan penonaktifan.
- **Then** sistem menampilkan referensi terdampak dan menahan perubahan yang melanggar kewajiban aktif sampai penanganannya tercatat.

#### US-F29-45. Membuat reason code (MD12)

As a Owner, I want membuat draft reason code dengan data domain yang lengkap, so that reason code dapat diterbitkan setelah validasi.

**Persyaratan terkait:** FR21, FR09, FR11. **Data induk:** MD12.

**AC-F29-45-01: Normal**

- **Given** saya memiliki permission resource MD12 dan scope yang sah.
- **When** saya mengisi kode, tipe proses, alasan baku, persyaratan bukti, dan status lalu menyimpan.
- **Then** sistem membuat draft reason code dengan kode atau identitas unik dan mencatat pembuat.

**AC-F29-45-02: Validasi**

- **Given** kode duplikat atau reason code tidak sesuai tipe proses yang ditetapkan.
- **When** draft reason code disimpan.
- **Then** server menolak bidang yang tidak sah dengan pesan spesifik dan tidak membuat data parsial.

**AC-F29-45-03: Otorisasi**

- **Given** pengguna tidak memiliki permission MD12 atau memakai cabang di luar cakupan.
- **When** pembuatan diminta.
- **Then** server menolak dan tidak membuat record melalui API, impor, atau UI.

#### US-F29-46. Membaca reason code (MD12)

As a Owner, I want mencari dan menelaah daftar serta detail reason code, so that nilai aktif dan histori reason code dapat diperiksa.

**Persyaratan terkait:** FR21, FR09, FR11. **Data induk:** MD12.

**AC-F29-46-01: Normal**

- **Given** record reason code tersedia dalam scope saya.
- **When** saya mencari dan memfilter status, cabang bila berlaku, serta masa berlaku.
- **Then** sistem menampilkan daftar terpaginasikan dan detail kode, tipe proses, alasan baku, persyaratan bukti, dan status.

**AC-F29-46-02: Histori**

- **Given** reason code pernah diperbarui atau digunakan.
- **When** saya membuka riwayat.
- **Then** versi, petugas, waktu, alasan, dan referensi terkait dapat ditelusuri.

**AC-F29-46-03: Otorisasi**

- **Given** record atau field berada di luar permission saya.
- **When** detail, pencarian, atau ekspor diminta.
- **Then** server membatasi hasil dan kolom sesuai policy MD12.

#### US-F29-47. Memperbarui dan menerbitkan reason code (MD12)

As a Owner, I want mengubah draft atau menerbitkan versi pengganti reason code, so that perubahan reason code berlaku terkendali.

**Persyaratan terkait:** FR21, FR09, FR11. **Data induk:** MD12.

**AC-F29-47-01: Normal**

- **Given** draft atau versi pengganti reason code valid dan expected_version sesuai.
- **When** saya meninjau dampak lalu menerbitkan dengan alasan.
- **Then** form kendala dan transisi memakai reason code yang sah serta mengikat bukti wajib serta penerbit dan waktu tercatat.

**AC-F29-47-02: Konflik**

- **Given** record sudah berubah atau interval baru ambigu.
- **When** saya menyimpan atau menerbitkan versi lama.
- **Then** server menolak konflik tanpa menimpa versi aktif.

**AC-F29-47-03: Snapshot**

- **Given** transaksi atau rekaman historis sudah memakai reason code.
- **When** versi baru berlaku.
- **Then** snapshot dan referensi historis tidak berubah serta nilai versi sebelumnya tetap dapat dibaca.

#### US-F29-48. Menghapus draft atau menonaktifkan reason code (MD12)

As a Owner, I want menghapus draft bebas referensi atau menonaktifkan reason code terpakai, so that histori terpelihara saat reason code tidak digunakan lagi.

**Persyaratan terkait:** FR21, FR09, FR11. **Data induk:** MD12.

**AC-F29-48-01: Normal**

- **Given** draft reason code belum diterbitkan dan tidak direferensikan.
- **When** saya mengonfirmasi hapus.
- **Then** sistem dapat menghapus draft tersebut dengan audit tanpa memengaruhi data aktif.

**AC-F29-48-02: Histori**

- **Given** reason code sudah terpakai.
- **When** saya mengajukan DELETE dengan alasan.
- **Then** sistem mempertahankan record dan memakai inactive atau archived sesuai lifecycle resource.

**AC-F29-48-03: Dampak**

- **Given** reason code digunakan pada attempt, hold, koreksi, atau histori keputusan.
- **When** saya mengajukan penonaktifan.
- **Then** sistem menampilkan referensi terdampak dan menahan perubahan yang melanggar kewajiban aktif sampai penanganannya tercatat.

#### US-F29-49. Membuat kategori klaim dan tindakan (MD13)

As a Owner, I want membuat draft kategori klaim dan tindakan dengan data domain yang lengkap, so that kategori klaim dan tindakan dapat diterbitkan setelah validasi.

**Persyaratan terkait:** FR21, FR19. **Data induk:** MD13.

**AC-F29-49-01: Normal**

- **Given** saya memiliki permission resource MD13 dan scope yang sah.
- **When** saya mengisi kategori, persyaratan bukti, tindakan yang diperbolehkan, dan aturan workflow lalu menyimpan.
- **Then** sistem membuat draft kategori klaim dan tindakan dengan kode atau identitas unik dan mencatat pembuat.

**AC-F29-49-02: Validasi**

- **Given** tindakan finansial disetel melewati persetujuan Owner atau bukti wajib tidak konsisten.
- **When** draft kategori klaim dan tindakan disimpan.
- **Then** server menolak bidang yang tidak sah dengan pesan spesifik dan tidak membuat data parsial.

**AC-F29-49-03: Otorisasi**

- **Given** pengguna tidak memiliki permission MD13 atau memakai cabang di luar cakupan.
- **When** pembuatan diminta.
- **Then** server menolak dan tidak membuat record melalui API, impor, atau UI.

#### US-F29-50. Membaca kategori klaim dan tindakan (MD13)

As a Owner, I want mencari dan menelaah daftar serta detail kategori klaim dan tindakan, so that nilai aktif dan histori kategori klaim dan tindakan dapat diperiksa.

**Persyaratan terkait:** FR21, FR19. **Data induk:** MD13.

**AC-F29-50-01: Normal**

- **Given** record kategori klaim dan tindakan tersedia dalam scope saya.
- **When** saya mencari dan memfilter status, cabang bila berlaku, serta masa berlaku.
- **Then** sistem menampilkan daftar terpaginasikan dan detail kategori, persyaratan bukti, tindakan yang diperbolehkan, dan aturan workflow.

**AC-F29-50-02: Histori**

- **Given** kategori klaim dan tindakan pernah diperbarui atau digunakan.
- **When** saya membuka riwayat.
- **Then** versi, petugas, waktu, alasan, dan referensi terkait dapat ditelusuri.

**AC-F29-50-03: Otorisasi**

- **Given** record atau field berada di luar permission saya.
- **When** detail, pencarian, atau ekspor diminta.
- **Then** server membatasi hasil dan kolom sesuai policy MD13.

#### US-F29-51. Memperbarui dan menerbitkan kategori klaim dan tindakan (MD13)

As a Owner, I want mengubah draft atau menerbitkan versi pengganti kategori klaim dan tindakan, so that perubahan kategori klaim dan tindakan berlaku terkendali.

**Persyaratan terkait:** FR21, FR19. **Data induk:** MD13.

**AC-F29-51-01: Normal**

- **Given** draft atau versi pengganti kategori klaim dan tindakan valid dan expected_version sesuai.
- **When** saya meninjau dampak lalu menerbitkan dengan alasan.
- **Then** form klaim dan investigasi memakai kategori serta tindakan sah dengan approval Owner untuk seluruh refund dan kompensasi serta penerbit dan waktu tercatat.

**AC-F29-51-02: Konflik**

- **Given** record sudah berubah atau interval baru ambigu.
- **When** saya menyimpan atau menerbitkan versi lama.
- **Then** server menolak konflik tanpa menimpa versi aktif.

**AC-F29-51-03: Snapshot**

- **Given** transaksi atau rekaman historis sudah memakai kategori klaim dan tindakan.
- **When** versi baru berlaku.
- **Then** snapshot dan referensi historis tidak berubah serta nilai versi sebelumnya tetap dapat dibaca.

#### US-F29-52. Menghapus draft atau menonaktifkan kategori klaim dan tindakan (MD13)

As a Owner, I want menghapus draft bebas referensi atau menonaktifkan kategori klaim dan tindakan terpakai, so that histori terpelihara saat kategori klaim dan tindakan tidak digunakan lagi.

**Persyaratan terkait:** FR21, FR19. **Data induk:** MD13.

**AC-F29-52-01: Normal**

- **Given** draft kategori klaim dan tindakan belum diterbitkan dan tidak direferensikan.
- **When** saya mengonfirmasi hapus.
- **Then** sistem dapat menghapus draft tersebut dengan audit tanpa memengaruhi data aktif.

**AC-F29-52-02: Histori**

- **Given** kategori klaim dan tindakan sudah terpakai.
- **When** saya mengajukan DELETE dengan alasan.
- **Then** sistem mempertahankan record dan memakai inactive atau archived sesuai lifecycle resource.

**AC-F29-52-03: Dampak**

- **Given** kategori atau tindakan dipakai pada klaim yang belum selesai.
- **When** saya mengajukan penonaktifan.
- **Then** sistem menampilkan referensi terdampak dan menahan perubahan yang melanggar kewajiban aktif sampai penanganannya tercatat.

#### US-F29-53. Membuat kebijakan layanan (MD14)

As a Owner, I want membuat draft kebijakan layanan dengan data domain yang lengkap, so that kebijakan layanan dapat diterbitkan setelah validasi.

**Persyaratan terkait:** FR21, FR07, FR17, FR19. **Data induk:** MD14.

**AC-F29-53-01: Normal**

- **Given** saya memiliki permission resource MD14 dan scope yang sah.
- **When** saya mengisi versi, masa berlaku, ketentuan consent, pembayaran, klaim, dan custody lalu menyimpan.
- **Then** sistem membuat draft kebijakan layanan dengan kode atau identitas unik dan mencatat pembuat.

**AC-F29-53-02: Validasi**

- **Given** aturan ambigu, interval tumpang tindih, atau perubahan tidak memiliki alasan.
- **When** draft kebijakan layanan disimpan.
- **Then** server menolak bidang yang tidak sah dengan pesan spesifik dan tidak membuat data parsial.

**AC-F29-53-03: Otorisasi**

- **Given** pengguna tidak memiliki permission MD14 atau memakai cabang di luar cakupan.
- **When** pembuatan diminta.
- **Then** server menolak dan tidak membuat record melalui API, impor, atau UI.

#### US-F29-54. Membaca kebijakan layanan (MD14)

As a Owner, I want mencari dan menelaah daftar serta detail kebijakan layanan, so that nilai aktif dan histori kebijakan layanan dapat diperiksa.

**Persyaratan terkait:** FR21, FR07, FR17, FR19. **Data induk:** MD14.

**AC-F29-54-01: Normal**

- **Given** record kebijakan layanan tersedia dalam scope saya.
- **When** saya mencari dan memfilter status, cabang bila berlaku, serta masa berlaku.
- **Then** sistem menampilkan daftar terpaginasikan dan detail versi, masa berlaku, ketentuan consent, pembayaran, klaim, dan custody.

**AC-F29-54-02: Histori**

- **Given** kebijakan layanan pernah diperbarui atau digunakan.
- **When** saya membuka riwayat.
- **Then** versi, petugas, waktu, alasan, dan referensi terkait dapat ditelusuri.

**AC-F29-54-03: Otorisasi**

- **Given** record atau field berada di luar permission saya.
- **When** detail, pencarian, atau ekspor diminta.
- **Then** server membatasi hasil dan kolom sesuai policy MD14.

#### US-F29-55. Memperbarui dan menerbitkan kebijakan layanan (MD14)

As a Owner, I want mengubah draft atau menerbitkan versi pengganti kebijakan layanan, so that perubahan kebijakan layanan berlaku terkendali.

**Persyaratan terkait:** FR21, FR07, FR17, FR19. **Data induk:** MD14.

**AC-F29-55-01: Normal**

- **Given** draft atau versi pengganti kebijakan layanan valid dan expected_version sesuai.
- **When** saya meninjau dampak lalu menerbitkan dengan alasan.
- **Then** kebijakan aktif tersnapshot pada transaksi baru dan baseline pengingat 24/48 jam, batas delivery 72 jam, serta klaim 48 jam dapat dibaca serta penerbit dan waktu tercatat.

**AC-F29-55-02: Konflik**

- **Given** record sudah berubah atau interval baru ambigu.
- **When** saya menyimpan atau menerbitkan versi lama.
- **Then** server menolak konflik tanpa menimpa versi aktif.

**AC-F29-55-03: Snapshot**

- **Given** transaksi atau rekaman historis sudah memakai kebijakan layanan.
- **When** versi baru berlaku.
- **Then** snapshot dan referensi historis tidak berubah serta nilai versi sebelumnya tetap dapat dibaca.

#### US-F29-56. Menghapus draft atau menonaktifkan kebijakan layanan (MD14)

As a Owner, I want menghapus draft bebas referensi atau menonaktifkan kebijakan layanan terpakai, so that histori terpelihara saat kebijakan layanan tidak digunakan lagi.

**Persyaratan terkait:** FR21, FR07, FR17, FR19. **Data induk:** MD14.

**AC-F29-56-01: Normal**

- **Given** draft kebijakan layanan belum diterbitkan dan tidak direferensikan.
- **When** saya mengonfirmasi hapus.
- **Then** sistem dapat menghapus draft tersebut dengan audit tanpa memengaruhi data aktif.

**AC-F29-56-02: Histori**

- **Given** kebijakan layanan sudah terpakai.
- **When** saya mengajukan DELETE dengan alasan.
- **Then** sistem mempertahankan record dan memakai inactive atau archived sesuai lifecycle resource.

**AC-F29-56-03: Dampak**

- **Given** kebijakan menjadi dasar deadline atau kewajiban pesanan aktif.
- **When** saya mengajukan penonaktifan.
- **Then** sistem menampilkan referensi terdampak dan menahan perubahan yang melanggar kewajiban aktif sampai penanganannya tercatat.

#### US-F29-57. Membuat templat notifikasi (MD15)

As a Owner, I want membuat draft templat notifikasi dengan data domain yang lengkap, so that templat notifikasi dapat diterbitkan setelah validasi.

**Persyaratan terkait:** FR21, FR20. **Data induk:** MD15.

**AC-F29-57-01: Normal**

- **Given** saya memiliki permission resource MD15 dan scope yang sah.
- **When** saya mengisi kode event, kanal, bahasa, isi, variabel allowlist, dan versi lalu menyimpan.
- **Then** sistem membuat draft templat notifikasi dengan kode atau identitas unik dan mencatat pembuat.

**AC-F29-57-02: Validasi**

- **Given** variabel di luar allowlist, secret, atau ekspresi bebas dimasukkan.
- **When** draft templat notifikasi disimpan.
- **Then** server menolak bidang yang tidak sah dengan pesan spesifik dan tidak membuat data parsial.

**AC-F29-57-03: Otorisasi**

- **Given** pengguna tidak memiliki permission MD15 atau memakai cabang di luar cakupan.
- **When** pembuatan diminta.
- **Then** server menolak dan tidak membuat record melalui API, impor, atau UI.

#### US-F29-58. Membaca templat notifikasi (MD15)

As a Owner, I want mencari dan menelaah daftar serta detail templat notifikasi, so that nilai aktif dan histori templat notifikasi dapat diperiksa.

**Persyaratan terkait:** FR21, FR20. **Data induk:** MD15.

**AC-F29-58-01: Normal**

- **Given** record templat notifikasi tersedia dalam scope saya.
- **When** saya mencari dan memfilter status, cabang bila berlaku, serta masa berlaku.
- **Then** sistem menampilkan daftar terpaginasikan dan detail kode event, kanal, bahasa, isi, variabel allowlist, dan versi.

**AC-F29-58-02: Histori**

- **Given** templat notifikasi pernah diperbarui atau digunakan.
- **When** saya membuka riwayat.
- **Then** versi, petugas, waktu, alasan, dan referensi terkait dapat ditelusuri.

**AC-F29-58-03: Otorisasi**

- **Given** record atau field berada di luar permission saya.
- **When** detail, pencarian, atau ekspor diminta.
- **Then** server membatasi hasil dan kolom sesuai policy MD15.

#### US-F29-59. Memperbarui dan menerbitkan templat notifikasi (MD15)

As a Owner, I want mengubah draft atau menerbitkan versi pengganti templat notifikasi, so that perubahan templat notifikasi berlaku terkendali.

**Persyaratan terkait:** FR21, FR20. **Data induk:** MD15.

**AC-F29-59-01: Normal**

- **Given** draft atau versi pengganti templat notifikasi valid dan expected_version sesuai.
- **When** saya meninjau dampak lalu menerbitkan dengan alasan.
- **Then** worker menggunakan versi templat yang diterbitkan dan pesan lama mempertahankan versi serta isi historis serta penerbit dan waktu tercatat.

**AC-F29-59-02: Konflik**

- **Given** record sudah berubah atau interval baru ambigu.
- **When** saya menyimpan atau menerbitkan versi lama.
- **Then** server menolak konflik tanpa menimpa versi aktif.

**AC-F29-59-03: Snapshot**

- **Given** transaksi atau rekaman historis sudah memakai templat notifikasi.
- **When** versi baru berlaku.
- **Then** snapshot dan referensi historis tidak berubah serta nilai versi sebelumnya tetap dapat dibaca.

#### US-F29-60. Menghapus draft atau menonaktifkan templat notifikasi (MD15)

As a Owner, I want menghapus draft bebas referensi atau menonaktifkan templat notifikasi terpakai, so that histori terpelihara saat templat notifikasi tidak digunakan lagi.

**Persyaratan terkait:** FR21, FR20. **Data induk:** MD15.

**AC-F29-60-01: Normal**

- **Given** draft templat notifikasi belum diterbitkan dan tidak direferensikan.
- **When** saya mengonfirmasi hapus.
- **Then** sistem dapat menghapus draft tersebut dengan audit tanpa memengaruhi data aktif.

**AC-F29-60-02: Histori**

- **Given** templat notifikasi sudah terpakai.
- **When** saya mengajukan DELETE dengan alasan.
- **Then** sistem mempertahankan record dan memakai inactive atau archived sesuai lifecycle resource.

**AC-F29-60-03: Dampak**

- **Given** templat dipakai event penting atau pengiriman yang masih antre.
- **When** saya mengajukan penonaktifan.
- **Then** sistem menampilkan referensi terdampak dan menahan perubahan yang melanggar kewajiban aktif sampai penanganannya tercatat.

#### US-F29-61. Membuat mapping Smartlink (MD16)

As a Owner, I want membuat draft mapping Smartlink dengan data domain yang lengkap, so that mapping Smartlink dapat diterbitkan setelah validasi.

**Persyaratan terkait:** FR21, FR14. **Data induk:** MD16.

**AC-F29-61-01: Normal**

- **Given** saya memiliki permission resource MD16 dan scope yang sah.
- **When** saya mengisi cabang, kode outlet, kode layanan, dan pemetaan referensi pembayaran lalu menyimpan.
- **Then** sistem membuat draft mapping Smartlink dengan kode atau identitas unik dan mencatat pembuat.

**AC-F29-61-02: Validasi**

- **Given** mapping outlet atau layanan duplikat dan tidak cocok dengan sumber manual.
- **When** draft mapping Smartlink disimpan.
- **Then** server menolak bidang yang tidak sah dengan pesan spesifik dan tidak membuat data parsial.

**AC-F29-61-03: Otorisasi**

- **Given** pengguna tidak memiliki permission MD16 atau memakai cabang di luar cakupan.
- **When** pembuatan diminta.
- **Then** server menolak dan tidak membuat record melalui API, impor, atau UI.

#### US-F29-62. Membaca mapping Smartlink (MD16)

As a Owner, I want mencari dan menelaah daftar serta detail mapping Smartlink, so that nilai aktif dan histori mapping Smartlink dapat diperiksa.

**Persyaratan terkait:** FR21, FR14. **Data induk:** MD16.

**AC-F29-62-01: Normal**

- **Given** record mapping Smartlink tersedia dalam scope saya.
- **When** saya mencari dan memfilter status, cabang bila berlaku, serta masa berlaku.
- **Then** sistem menampilkan daftar terpaginasikan dan detail cabang, kode outlet, kode layanan, dan pemetaan referensi pembayaran.

**AC-F29-62-02: Histori**

- **Given** mapping Smartlink pernah diperbarui atau digunakan.
- **When** saya membuka riwayat.
- **Then** versi, petugas, waktu, alasan, dan referensi terkait dapat ditelusuri.

**AC-F29-62-03: Otorisasi**

- **Given** record atau field berada di luar permission saya.
- **When** detail, pencarian, atau ekspor diminta.
- **Then** server membatasi hasil dan kolom sesuai policy MD16.

#### US-F29-63. Memperbarui dan menerbitkan mapping Smartlink (MD16)

As a Owner, I want mengubah draft atau menerbitkan versi pengganti mapping Smartlink, so that perubahan mapping Smartlink berlaku terkendali.

**Persyaratan terkait:** FR21, FR14. **Data induk:** MD16.

**AC-F29-63-01: Normal**

- **Given** draft atau versi pengganti mapping Smartlink valid dan expected_version sesuai.
- **When** saya meninjau dampak lalu menerbitkan dengan alasan.
- **Then** mapping yang sudah diperiksa melalui contoh transaksi manual menjadi acuan entri POS tanpa endpoint Smartlink serta penerbit dan waktu tercatat.

**AC-F29-63-02: Konflik**

- **Given** record sudah berubah atau interval baru ambigu.
- **When** saya menyimpan atau menerbitkan versi lama.
- **Then** server menolak konflik tanpa menimpa versi aktif.

**AC-F29-63-03: Snapshot**

- **Given** transaksi atau rekaman historis sudah memakai mapping Smartlink.
- **When** versi baru berlaku.
- **Then** snapshot dan referensi historis tidak berubah serta nilai versi sebelumnya tetap dapat dibaca.

#### US-F29-64. Menghapus draft atau menonaktifkan mapping Smartlink (MD16)

As a Owner, I want menghapus draft bebas referensi atau menonaktifkan mapping Smartlink terpakai, so that histori terpelihara saat mapping Smartlink tidak digunakan lagi.

**Persyaratan terkait:** FR21, FR14. **Data induk:** MD16.

**AC-F29-64-01: Normal**

- **Given** draft mapping Smartlink belum diterbitkan dan tidak direferensikan.
- **When** saya mengonfirmasi hapus.
- **Then** sistem dapat menghapus draft tersebut dengan audit tanpa memengaruhi data aktif.

**AC-F29-64-02: Histori**

- **Given** mapping Smartlink sudah terpakai.
- **When** saya mengajukan DELETE dengan alasan.
- **Then** sistem mempertahankan record dan memakai inactive atau archived sesuai lifecycle resource.

**AC-F29-64-03: Dampak**

- **Given** mapping dipakai referensi POS dan kasus rekonsiliasi terbuka.
- **When** saya mengajukan penonaktifan.
- **Then** sistem menampilkan referensi terdampak dan menahan perubahan yang melanggar kewajiban aktif sampai penanganannya tercatat.

#### US-F29-65. Membuat kanal pembayaran outlet (MD17)

As a Owner, I want membuat draft kanal pembayaran outlet dengan data domain yang lengkap, so that kanal pembayaran outlet dapat diterbitkan setelah validasi.

**Persyaratan terkait:** FR21, FR13. **Data induk:** MD17.

**AC-F29-65-01: Normal**

- **Given** saya memiliki permission resource MD17 dan scope yang sah.
- **When** saya mengisi cabang, kanal, rekening atau identitas penerima terverifikasi, instruksi, dan status lalu menyimpan.
- **Then** sistem membuat draft kanal pembayaran outlet dengan kode atau identitas unik dan mencatat pembuat.

**AC-F29-65-02: Validasi**

- **Given** rekening belum diperiksa atau instruksi tidak lengkap.
- **When** draft kanal pembayaran outlet disimpan.
- **Then** server menolak bidang yang tidak sah dengan pesan spesifik dan tidak membuat data parsial.

**AC-F29-65-03: Otorisasi**

- **Given** pengguna tidak memiliki permission MD17 atau memakai cabang di luar cakupan.
- **When** pembuatan diminta.
- **Then** server menolak dan tidak membuat record melalui API, impor, atau UI.

#### US-F29-66. Membaca kanal pembayaran outlet (MD17)

As a Owner, I want mencari dan menelaah daftar serta detail kanal pembayaran outlet, so that nilai aktif dan histori kanal pembayaran outlet dapat diperiksa.

**Persyaratan terkait:** FR21, FR13. **Data induk:** MD17.

**AC-F29-66-01: Normal**

- **Given** record kanal pembayaran outlet tersedia dalam scope saya.
- **When** saya mencari dan memfilter status, cabang bila berlaku, serta masa berlaku.
- **Then** sistem menampilkan daftar terpaginasikan dan detail cabang, kanal, rekening atau identitas penerima terverifikasi, instruksi, dan status.

**AC-F29-66-02: Histori**

- **Given** kanal pembayaran outlet pernah diperbarui atau digunakan.
- **When** saya membuka riwayat.
- **Then** versi, petugas, waktu, alasan, dan referensi terkait dapat ditelusuri.

**AC-F29-66-03: Otorisasi**

- **Given** record atau field berada di luar permission saya.
- **When** detail, pencarian, atau ekspor diminta.
- **Then** server membatasi hasil dan kolom sesuai policy MD17.

#### US-F29-67. Memperbarui dan menerbitkan kanal pembayaran outlet (MD17)

As a Owner, I want mengubah draft atau menerbitkan versi pengganti kanal pembayaran outlet, so that perubahan kanal pembayaran outlet berlaku terkendali.

**Persyaratan terkait:** FR21, FR13. **Data induk:** MD17.

**AC-F29-67-01: Normal**

- **Given** draft atau versi pengganti kanal pembayaran outlet valid dan expected_version sesuai.
- **When** saya meninjau dampak lalu menerbitkan dengan alasan.
- **Then** pelanggan dan petugas memakai kanal outlet sah yang telah diperiksa tanpa membocorkan akses rekening serta penerbit dan waktu tercatat.

**AC-F29-67-02: Konflik**

- **Given** record sudah berubah atau interval baru ambigu.
- **When** saya menyimpan atau menerbitkan versi lama.
- **Then** server menolak konflik tanpa menimpa versi aktif.

**AC-F29-67-03: Snapshot**

- **Given** transaksi atau rekaman historis sudah memakai kanal pembayaran outlet.
- **When** versi baru berlaku.
- **Then** snapshot dan referensi historis tidak berubah serta nilai versi sebelumnya tetap dapat dibaca.

#### US-F29-68. Menghapus draft atau menonaktifkan kanal pembayaran outlet (MD17)

As a Owner, I want menghapus draft bebas referensi atau menonaktifkan kanal pembayaran outlet terpakai, so that histori terpelihara saat kanal pembayaran outlet tidak digunakan lagi.

**Persyaratan terkait:** FR21, FR13. **Data induk:** MD17.

**AC-F29-68-01: Normal**

- **Given** draft kanal pembayaran outlet belum diterbitkan dan tidak direferensikan.
- **When** saya mengonfirmasi hapus.
- **Then** sistem dapat menghapus draft tersebut dengan audit tanpa memengaruhi data aktif.

**AC-F29-68-02: Histori**

- **Given** kanal pembayaran outlet sudah terpakai.
- **When** saya mengajukan DELETE dengan alasan.
- **Then** sistem mempertahankan record dan memakai inactive atau archived sesuai lifecycle resource.

**AC-F29-68-03: Dampak**

- **Given** kanal masih direferensikan receipt pending atau pemeriksaan pembayaran aktif.
- **When** saya mengajukan penonaktifan.
- **Then** sistem menampilkan referensi terdampak dan menahan perubahan yang melanggar kewajiban aktif sampai penanganannya tercatat.

#### US-F29-69. Membuat profil merchant DOKU (MD18)

As a Owner, I want membuat draft profil merchant DOKU dengan data domain yang lengkap, so that profil merchant DOKU dapat diterbitkan setelah validasi.

**Persyaratan terkait:** FR21, FR12. **Data induk:** MD18.

**AC-F29-69-01: Normal**

- **Given** saya memiliki permission resource MD18 dan scope yang sah.
- **When** saya mengisi merchant_id, metode aktif, masa checkout, environment, dan referensi secret lalu menyimpan.
- **Then** sistem membuat draft profil merchant DOKU dengan kode atau identitas unik dan mencatat pembuat.

**AC-F29-69-02: Validasi**

- **Given** metode belum aktif pada merchant atau nilai secret dimasukkan sebagai isi master terbuka.
- **When** draft profil merchant DOKU disimpan.
- **Then** server menolak bidang yang tidak sah dengan pesan spesifik dan tidak membuat data parsial.

**AC-F29-69-03: Otorisasi**

- **Given** pengguna tidak memiliki permission MD18 atau memakai cabang di luar cakupan.
- **When** pembuatan diminta.
- **Then** server menolak dan tidak membuat record melalui API, impor, atau UI.

#### US-F29-70. Membaca profil merchant DOKU (MD18)

As a Owner, I want mencari dan menelaah daftar serta detail profil merchant DOKU, so that nilai aktif dan histori profil merchant DOKU dapat diperiksa.

**Persyaratan terkait:** FR21, FR12. **Data induk:** MD18.

**AC-F29-70-01: Normal**

- **Given** record profil merchant DOKU tersedia dalam scope saya.
- **When** saya mencari dan memfilter status, cabang bila berlaku, serta masa berlaku.
- **Then** sistem menampilkan daftar terpaginasikan dan detail merchant_id, metode aktif, masa checkout, environment, dan referensi secret.

**AC-F29-70-02: Histori**

- **Given** profil merchant DOKU pernah diperbarui atau digunakan.
- **When** saya membuka riwayat.
- **Then** versi, petugas, waktu, alasan, dan referensi terkait dapat ditelusuri.

**AC-F29-70-03: Otorisasi**

- **Given** record atau field berada di luar permission saya.
- **When** detail, pencarian, atau ekspor diminta.
- **Then** server membatasi hasil dan kolom sesuai policy MD18.

#### US-F29-71. Memperbarui dan menerbitkan profil merchant DOKU (MD18)

As a Owner, I want mengubah draft atau menerbitkan versi pengganti profil merchant DOKU, so that perubahan profil merchant DOKU berlaku terkendali.

**Persyaratan terkait:** FR21, FR12. **Data induk:** MD18.

**AC-F29-71-01: Normal**

- **Given** draft atau versi pengganti profil merchant DOKU valid dan expected_version sesuai.
- **When** saya meninjau dampak lalu menerbitkan dengan alasan.
- **Then** profil yang diverifikasi bersama System Operator memakai secret reference backend dan checkout awal 60 menit serta penerbit dan waktu tercatat.

**AC-F29-71-02: Konflik**

- **Given** record sudah berubah atau interval baru ambigu.
- **When** saya menyimpan atau menerbitkan versi lama.
- **Then** server menolak konflik tanpa menimpa versi aktif.

**AC-F29-71-03: Snapshot**

- **Given** transaksi atau rekaman historis sudah memakai profil merchant DOKU.
- **When** versi baru berlaku.
- **Then** snapshot dan referensi historis tidak berubah serta nilai versi sebelumnya tetap dapat dibaca.

#### US-F29-72. Menghapus draft atau menonaktifkan profil merchant DOKU (MD18)

As a Owner, I want menghapus draft bebas referensi atau menonaktifkan profil merchant DOKU terpakai, so that histori terpelihara saat profil merchant DOKU tidak digunakan lagi.

**Persyaratan terkait:** FR21, FR12. **Data induk:** MD18.

**AC-F29-72-01: Normal**

- **Given** draft profil merchant DOKU belum diterbitkan dan tidak direferensikan.
- **When** saya mengonfirmasi hapus.
- **Then** sistem dapat menghapus draft tersebut dengan audit tanpa memengaruhi data aktif.

**AC-F29-72-02: Histori**

- **Given** profil merchant DOKU sudah terpakai.
- **When** saya mengajukan DELETE dengan alasan.
- **Then** sistem mempertahankan record dan memakai inactive atau archived sesuai lifecycle resource.

**AC-F29-72-03: Dampak**

- **Given** profil digunakan attempt aktif, event review, atau settlement belum selesai.
- **When** saya mengajukan penonaktifan.
- **Then** sistem menampilkan referensi terdampak dan menahan perubahan yang melanggar kewajiban aktif sampai penanganannya tercatat.

#### US-F29-73. Membuat FAQ dan konten legal (MD19)

As a Owner, I want membuat draft FAQ dan konten legal dengan data domain yang lengkap, so that FAQ dan konten legal dapat diterbitkan setelah validasi.

**Persyaratan terkait:** FR21, FR04. **Data induk:** MD19.

**AC-F29-73-01: Normal**

- **Given** saya memiliki permission resource MD19 dan scope yang sah.
- **When** saya mengisi jenis konten, judul, isi, versi, tanggal berlaku, dan status lalu menyimpan.
- **Then** sistem membuat draft FAQ dan konten legal dengan kode atau identitas unik dan mencatat pembuat.

**AC-F29-73-02: Validasi**

- **Given** konten legal wajib kosong atau interval versi ambigu.
- **When** draft FAQ dan konten legal disimpan.
- **Then** server menolak bidang yang tidak sah dengan pesan spesifik dan tidak membuat data parsial.

**AC-F29-73-03: Otorisasi**

- **Given** pengguna tidak memiliki permission MD19 atau memakai cabang di luar cakupan.
- **When** pembuatan diminta.
- **Then** server menolak dan tidak membuat record melalui API, impor, atau UI.

#### US-F29-74. Membaca FAQ dan konten legal (MD19)

As a Owner, I want mencari dan menelaah daftar serta detail FAQ dan konten legal, so that nilai aktif dan histori FAQ dan konten legal dapat diperiksa.

**Persyaratan terkait:** FR21, FR04. **Data induk:** MD19.

**AC-F29-74-01: Normal**

- **Given** record FAQ dan konten legal tersedia dalam scope saya.
- **When** saya mencari dan memfilter status, cabang bila berlaku, serta masa berlaku.
- **Then** sistem menampilkan daftar terpaginasikan dan detail jenis konten, judul, isi, versi, tanggal berlaku, dan status.

**AC-F29-74-02: Histori**

- **Given** FAQ dan konten legal pernah diperbarui atau digunakan.
- **When** saya membuka riwayat.
- **Then** versi, petugas, waktu, alasan, dan referensi terkait dapat ditelusuri.

**AC-F29-74-03: Otorisasi**

- **Given** record atau field berada di luar permission saya.
- **When** detail, pencarian, atau ekspor diminta.
- **Then** server membatasi hasil dan kolom sesuai policy MD19.

#### US-F29-75. Memperbarui dan menerbitkan FAQ dan konten legal (MD19)

As a Owner, I want mengubah draft atau menerbitkan versi pengganti FAQ dan konten legal, so that perubahan FAQ dan konten legal berlaku terkendali.

**Persyaratan terkait:** FR21, FR04. **Data induk:** MD19.

**AC-F29-75-01: Normal**

- **Given** draft atau versi pengganti FAQ dan konten legal valid dan expected_version sesuai.
- **When** saya meninjau dampak lalu menerbitkan dengan alasan.
- **Then** halaman publik menampilkan konten aktif serta versi ketentuan yang dapat ditautkan dari consent pesanan serta penerbit dan waktu tercatat.

**AC-F29-75-02: Konflik**

- **Given** record sudah berubah atau interval baru ambigu.
- **When** saya menyimpan atau menerbitkan versi lama.
- **Then** server menolak konflik tanpa menimpa versi aktif.

**AC-F29-75-03: Snapshot**

- **Given** transaksi atau rekaman historis sudah memakai FAQ dan konten legal.
- **When** versi baru berlaku.
- **Then** snapshot dan referensi historis tidak berubah serta nilai versi sebelumnya tetap dapat dibaca.

#### US-F29-76. Menghapus draft atau menonaktifkan FAQ dan konten legal (MD19)

As a Owner, I want menghapus draft bebas referensi atau menonaktifkan FAQ dan konten legal terpakai, so that histori terpelihara saat FAQ dan konten legal tidak digunakan lagi.

**Persyaratan terkait:** FR21, FR04. **Data induk:** MD19.

**AC-F29-76-01: Normal**

- **Given** draft FAQ dan konten legal belum diterbitkan dan tidak direferensikan.
- **When** saya mengonfirmasi hapus.
- **Then** sistem dapat menghapus draft tersebut dengan audit tanpa memengaruhi data aktif.

**AC-F29-76-02: Histori**

- **Given** FAQ dan konten legal sudah terpakai.
- **When** saya mengajukan DELETE dengan alasan.
- **Then** sistem mempertahankan record dan memakai inactive atau archived sesuai lifecycle resource.

**AC-F29-76-03: Dampak**

- **Given** versi konten telah diterima pelanggan atau dipakai pesan serta panduan aktif.
- **When** saya mengajukan penonaktifan.
- **Then** sistem menampilkan referensi terdampak dan menahan perubahan yang melanggar kewajiban aktif sampai penanganannya tercatat.

#### US-F29-77. Membuat kebijakan retensi (MD20)

As a Owner, I want membuat draft kebijakan retensi dengan data domain yang lengkap, so that kebijakan retensi dapat diterbitkan setelah validasi.

**Persyaratan terkait:** FR21, NFR16. **Data induk:** MD20.

**AC-F29-77-01: Normal**

- **Given** saya memiliki permission resource MD20 dan scope yang sah.
- **When** saya mengisi kelas data, durasi, dasar penyimpanan, pengecualian legal hold, dan status lalu menyimpan.
- **Then** sistem membuat draft kebijakan retensi dengan kode atau identitas unik dan mencatat pembuat.

**AC-F29-77-02: Validasi**

- **Given** durasi produksi belum ditentukan atau legal hold dapat dilewati.
- **When** draft kebijakan retensi disimpan.
- **Then** server menolak bidang yang tidak sah dengan pesan spesifik dan tidak membuat data parsial.

**AC-F29-77-03: Otorisasi**

- **Given** pengguna tidak memiliki permission MD20 atau memakai cabang di luar cakupan.
- **When** pembuatan diminta.
- **Then** server menolak dan tidak membuat record melalui API, impor, atau UI.

#### US-F29-78. Membaca kebijakan retensi (MD20)

As a Owner, I want mencari dan menelaah daftar serta detail kebijakan retensi, so that nilai aktif dan histori kebijakan retensi dapat diperiksa.

**Persyaratan terkait:** FR21, NFR16. **Data induk:** MD20.

**AC-F29-78-01: Normal**

- **Given** record kebijakan retensi tersedia dalam scope saya.
- **When** saya mencari dan memfilter status, cabang bila berlaku, serta masa berlaku.
- **Then** sistem menampilkan daftar terpaginasikan dan detail kelas data, durasi, dasar penyimpanan, pengecualian legal hold, dan status.

**AC-F29-78-02: Histori**

- **Given** kebijakan retensi pernah diperbarui atau digunakan.
- **When** saya membuka riwayat.
- **Then** versi, petugas, waktu, alasan, dan referensi terkait dapat ditelusuri.

**AC-F29-78-03: Otorisasi**

- **Given** record atau field berada di luar permission saya.
- **When** detail, pencarian, atau ekspor diminta.
- **Then** server membatasi hasil dan kolom sesuai policy MD20.

#### US-F29-79. Memperbarui dan menerbitkan kebijakan retensi (MD20)

As a Owner, I want mengubah draft atau menerbitkan versi pengganti kebijakan retensi, so that perubahan kebijakan retensi berlaku terkendali.

**Persyaratan terkait:** FR21, NFR16. **Data induk:** MD20.

**AC-F29-79-01: Normal**

- **Given** draft atau versi pengganti kebijakan retensi valid dan expected_version sesuai.
- **When** saya meninjau dampak lalu menerbitkan dengan alasan.
- **Then** proses retensi memakai kebijakan per kelas yang disetujui dan produksi memerlukan parameter retensi terisi serta penerbit dan waktu tercatat.

**AC-F29-79-02: Konflik**

- **Given** record sudah berubah atau interval baru ambigu.
- **When** saya menyimpan atau menerbitkan versi lama.
- **Then** server menolak konflik tanpa menimpa versi aktif.

**AC-F29-79-03: Snapshot**

- **Given** transaksi atau rekaman historis sudah memakai kebijakan retensi.
- **When** versi baru berlaku.
- **Then** snapshot dan referensi historis tidak berubah serta nilai versi sebelumnya tetap dapat dibaca.

#### US-F29-80. Menghapus draft atau menonaktifkan kebijakan retensi (MD20)

As a Owner, I want menghapus draft bebas referensi atau menonaktifkan kebijakan retensi terpakai, so that histori terpelihara saat kebijakan retensi tidak digunakan lagi.

**Persyaratan terkait:** FR21, NFR16. **Data induk:** MD20.

**AC-F29-80-01: Normal**

- **Given** draft kebijakan retensi belum diterbitkan dan tidak direferensikan.
- **When** saya mengonfirmasi hapus.
- **Then** sistem dapat menghapus draft tersebut dengan audit tanpa memengaruhi data aktif.

**AC-F29-80-02: Histori**

- **Given** kebijakan retensi sudah terpakai.
- **When** saya mengajukan DELETE dengan alasan.
- **Then** sistem mempertahankan record dan memakai inactive atau archived sesuai lifecycle resource.

**AC-F29-80-03: Dampak**

- **Given** kelas data masih memiliki sengketa, legal hold, atau kewajiban penyimpanan aktif.
- **When** saya mengajukan penonaktifan.
- **Then** sistem menampilkan referensi terdampak dan menahan perubahan yang melanggar kewajiban aktif sampai penanganannya tercatat.

### F30. PWA, konektivitas, dan aksesibilitas

Menyediakan aplikasi yang dapat dipasang dengan perilaku offline dan cache yang aman.

**Perjalanan:** J33 Penggunaan perangkat. **Halaman:** CUS-01, CUS-02, CUR-01, ACC-01. **Tahap:** R2.

**Persyaratan feature:** FR24, NFR14, NFR18. **Aturan bisnis:** BR25.

#### US-F30-01. Pemasangan PWA

As a Pelanggan, I want memasang PWA pada perangkat yang mendukung, so that saya dapat membuka LaundryMoe melalui ikon aplikasi.

**Persyaratan terkait:** FR24, NFR14, NFR18.

**AC-F30-01-01: Normal**

- **Given** aplikasi HTTPS memiliki manifest, ikon, start_url, dan service worker yang sah.
- **When** browser mendukung pemasangan.
- **Then** PWA dapat dipasang dan dibuka pada URL awal yang benar.

**AC-F30-01-02: Kompatibilitas**

- **Given** browser tidak menyediakan prompt instalasi.
- **When** saya membuka aplikasi.
- **Then** fungsi web tetap tersedia dan panduan pemasangan mengikuti kemampuan browser tanpa tombol palsu.

**AC-F30-01-03: Normal**

- **Given** PWA dibuka dari ikon.
- **When** sesi masih sah.
- **Then** saya dapat menuju workspace sesuai akun dan permission server.

**AC-F30-01-04: Keamanan**

- **Given** sesi telah berakhir.
- **When** PWA dipasang lalu dibuka.
- **Then** halaman privat tetap meminta autentikasi dan pemasangan tidak melewati RBAC.

#### US-F30-02. Perilaku offline tanpa keberhasilan palsu

As a Pelanggan, I want mengetahui saat koneksi terputus, so that saya tidak menganggap transaksi yang belum tersimpan sebagai berhasil.

**Persyaratan terkait:** FR24, NFR14, NFR18.

**AC-F30-02-01: Pengecualian**

- **Given** jaringan terputus.
- **When** saya membuka aplikasi.
- **Then** sistem menampilkan fallback offline yang jelas dan informasi bahwa tindakan bisnis membutuhkan koneksi.

**AC-F30-02-02: Mutasi**

- **Given** saya menekan konfirmasi, Bayar, approval, atau submit bukti saat offline.
- **When** permintaan tidak dapat mencapai server.
- **Then** sistem tidak menampilkan nomor baru, status paid, atau keberhasilan yang belum committed.

**AC-F30-02-03: Pemulihan**

- **Given** koneksi pulih setelah respons mutasi tidak pasti.
- **When** saya melanjutkan.
- **Then** sistem memeriksa status atau memakai idempotency sebelum mengulang tindakan.

**AC-F30-02-04: Batas kemampuan**

- **Given** aplikasi offline.
- **When** antarmuka dijalankan.
- **Then** sistem tidak menjanjikan sinkronisasi mutasi otomatis atau GPS latar belakang pada rilis dasar.

#### US-F30-03. Cache publik dan larangan cache privat

As a Pelanggan, I want menggunakan aplikasi tanpa data akun tersimpan pada cache publik, so that privasi saya terjaga saat offline dan berganti akun.

**Persyaratan terkait:** FR24, NFR14, NFR18.

**AC-F30-03-01: Normal**

- **Given** aset publik memiliki nama ber-hash.
- **When** service worker mengambil aset.
- **Then** aset memakai cache-first dan katalog memakai network-first dengan penanda umur data bila fallback ditampilkan.

**AC-F30-03-02: Privasi**

- **Given** request memuat akun, pesanan, pembayaran, API privat, atau media.
- **When** service worker memproses.
- **Then** request memakai network-only serta no-store dan tidak disalin ke cache publik.

**AC-F30-03-03: Logout**

- **Given** saya keluar atau berpindah akun.
- **When** aplikasi dibuka offline.
- **Then** data privat akun lama tidak tampil dan draft lokal yang tidak boleh tersisa dibersihkan.

**AC-F30-03-04: Harga**

- **Given** katalog cache lebih lama dari server.
- **When** saya mengonfirmasi pesanan.
- **Then** server tetap memvalidasi harga aktif dan tidak mempercayai tarif cache.

#### US-F30-04. Pembaruan service worker dan formulir

As a Pelanggan, I want memperbarui PWA tanpa kehilangan isian yang belum dikirim, so that saya dapat melanjutkan formulir dengan aman.

**Persyaratan terkait:** FR24, NFR14, NFR18.

**AC-F30-04-01: Normal**

- **Given** versi service worker baru tersedia.
- **When** saya sedang mengisi formulir.
- **Then** sistem memberi pemberitahuan pembaruan dan tidak memuat ulang otomatis hingga isian ditangani.

**AC-F30-04-02: Normal**

- **Given** saya memilih memperbarui setelah formulir tersimpan atau saya setujui.
- **When** pembaruan dijalankan.
- **Then** aset baru aktif tanpa menampilkan versi privat lama.

**AC-F30-04-03: Keamanan**

- **Given** draft minimal disimpan untuk kelanjutan online.
- **When** penyimpanan diperiksa.
- **Then** secret dan token tidak disimpan di localStorage dan draft privat memakai server sesuai kebijakan.

**AC-F30-04-04: Validasi**

- **Given** versi aplikasi lama mengirim payload setelah rilis.
- **When** server menerima.
- **Then** kontrak dan validator tetap mencegah mutasi tidak sah serta memberi error yang dapat dipahami.

#### US-F30-05. Aksesibilitas dan tata bahasa antarmuka

As a Pelanggan, I want menggunakan formulir yang jelas pada ponsel serta alat bantu akses, so that saya dapat menyelesaikan pesanan tanpa bergantung pada warna atau gestur tertentu.

**Persyaratan terkait:** FR24, NFR14, NFR18.

**AC-F30-05-01: Normal**

- **Given** saya memakai keyboard atau pembaca layar.
- **When** saya mengisi formulir.
- **Then** label, fokus, nama tindakan, kesalahan bidang, dan urutan navigasi tersedia secara semantik.

**AC-F30-05-02: Tampilan**

- **Given** status sukses, pending, atau gagal ditampilkan.
- **When** saya membaca status.
- **Then** teks dan indikator yang dapat dibedakan disediakan serta warna bukan satu-satunya pembeda.

**AC-F30-05-03: Bahasa**

- **Given** harga dan waktu ditampilkan.
- **When** saya membaca ringkasan.
- **Then** antarmuka memakai Bahasa Indonesia baku, format rupiah, dan zona waktu cabang yang jelas.

**AC-F30-05-04: Kompatibilitas**

- **Given** layar ponsel kecil atau kamera tidak tersedia.
- **When** saya memakai aplikasi.
- **Then** konten tidak terpotong, tindakan penting dapat digunakan, dan tersedia fallback unggah atau bantuan.

### F31. Media privat dan bukti operasional

Memvalidasi upload, parent, penyimpanan R2, serta akses sementara.

**Perjalanan:** J34 Bukti digital. **Halaman:** CUS-02, CUS-06, CUS-07, CUR-02, OPS-01, OPS-03. **Tahap:** R1.

**Persyaratan feature:** FR09, FR19, NFR02, NFR03, NFR05. **Aturan bisnis:** BR06, BR25.

#### US-F31-01. Upload intent dan pemeriksaan file

As a Pelanggan, I want mengunggah foto untuk tujuan serta pesanan yang sah, so that bukti saya tersimpan dan dapat digunakan setelah diperiksa.

**Persyaratan terkait:** FR09, FR19, NFR02, NFR03, NFR05.

**AC-F31-01-01: Normal**

- **Given** saya berhak mengakses parent dan purpose media.
- **When** saya membuat upload intent.
- **Then** server membuat object key acak pada bucket privat dengan tipe, ukuran, dan checksum yang diperiksa.

**AC-F31-01-02: Validasi**

- **Given** foto lebih dari 10 MB, MIME di luar allowlist, atau isi tidak sesuai MIME.
- **When** upload diselesaikan.
- **Then** server menolak file dan media tidak menjadi available.

**AC-F31-01-03: Keamanan**

- **Given** gambar valid diterima.
- **When** pemrosesan dilakukan.
- **Then** gambar diproses ulang dan metadata EXIF yang tidak diperlukan dihapus.

**AC-F31-01-04: Otorisasi**

- **Given** parent atau purpose tidak sesuai hak pengguna.
- **When** upload intent diminta.
- **Then** server menolak meskipun nama file dan tipe terlihat valid.

#### US-F31-02. Status upload dan retry

As a Courier, I want mengetahui status bukti serta mengulang upload gagal, so that aksi operasional tidak diselesaikan dengan bukti yang belum tersedia.

**Persyaratan terkait:** FR09, FR19, NFR02, NFR03, NFR05.

**AC-F31-02-01: Normal**

- **Given** file telah diunggah dan checksum serta isi sah.
- **When** complete diproses.
- **Then** media menjadi available dengan metadata database yang sesuai objek R2.

**AC-F31-02-02: Pengecualian**

- **Given** upload terputus atau objek belum lengkap.
- **When** complete diminta.
- **Then** status tetap pending atau gagal dan tindakan yang memerlukan bukti belum dianggap selesai.

**AC-F31-02-03: Idempotensi**

- **Given** complete untuk media yang sama diulang.
- **When** server memproses.
- **Then** status serta tautan media tidak digandakan.

**AC-F31-02-04: Pemulihan**

- **Given** penyimpanan objek dan metadata tidak konsisten.
- **When** pemeriksaan berjalan.
- **Then** kasus dicatat dan file yatim atau metadata hilang ditangani tanpa menghapus bukti sah yang sedang digunakan.

#### US-F31-03. Akses baca bukti privat

As a Branch Admin, I want membuka bukti hanya setelah otorisasi parent, so that foto pelanggan terlindungi pada seluruh jalur akses.

**Persyaratan terkait:** FR09, FR19, NFR02, NFR03, NFR05.

**AC-F31-03-01: Normal**

- **Given** permission, scope, ownership atau assignment parent sah.
- **When** saya meminta bukti.
- **Then** backend menerbitkan URL baca bertanda tangan dengan masa berlaku maksimum lima menit.

**AC-F31-03-02: Keamanan**

- **Given** bucket atau object URL tanpa signature diminta.
- **When** akses dilakukan.
- **Then** objek tidak dapat dibaca secara publik.

**AC-F31-03-03: Pencabutan**

- **Given** akses pengguna dicabut.
- **When** URL baru diminta.
- **Then** server menolak penerbitan dan URL yang sudah diterbitkan tetap dibatasi masa berlaku maksimum yang ditetapkan.

**AC-F31-03-04: Privasi**

- **Given** media berjenis klaim atau pembayaran.
- **When** Courier meminta media itu.
- **Then** server menolak karena assignment stop tidak memberikan permission media tersebut.

#### US-F31-04. Retensi media dan legal hold

As a Owner, I want mengendalikan penghapusan media berdasarkan kelas serta sengketa, so that bukti yang masih diperlukan tidak hilang.

**Persyaratan terkait:** FR09, FR19, NFR02, NFR03, NFR05.

**AC-F31-04-01: Normal**

- **Given** kebijakan retensi kelas telah diterbitkan dan masa simpan berakhir.
- **When** job retensi memeriksa media.
- **Then** media hanya memenuhi syarat penghapusan jika tidak memiliki legal hold atau kewajiban aktif.

**AC-F31-04-02: Sengketa**

- **Given** media tertaut klaim terbuka atau legal hold.
- **When** job retensi berjalan.
- **Then** penghapusan ditahan dan alasan penahanan tercatat.

**AC-F31-04-03: Audit**

- **Given** penghapusan sah dilaksanakan.
- **When** rekaman ditinjau.
- **Then** kelas, dasar kebijakan, objek, petugas atau job, waktu, dan hasil tercatat tanpa menghapus histori tindakan.

**AC-F31-04-04: Backup**

- **Given** media produksi dibackup.
- **When** pemulihan diuji.
- **Then** objek bukti dan metadata parent dapat dipulihkan bersama menurut target RPO.

### F32. Keamanan aplikasi dan konsistensi transaksi

Menetapkan keamanan kontrak, integritas domain, outbox, dan retry.

**Perjalanan:** J35 Integritas sistem. **Halaman:** ACC-01, ADM-07, OWN-07. **Tahap:** R1.

**Persyaratan feature:** FR02, FR25, NFR01, NFR03, NFR05, NFR07, NFR17, NFR20. **Aturan bisnis:** BR20, BR25.

#### US-F32-01. Validasi server dan respons error baku

As a System Operator, I want mengoperasikan kontrak request yang tervalidasi, so that kesalahan dan manipulasi tidak merusak data domain.

**Persyaratan terkait:** FR02, FR25, NFR01, NFR03, NFR05, NFR07, NFR17, NFR20.

**AC-F32-01-01: Normal**

- **Given** request valid diproses.
- **When** respons JSON diberikan.
- **Then** UUID, timestamp ISO 8601, rupiah integer, serta pagination mengikuti kontrak api/v1.

**AC-F32-01-02: Validasi**

- **Given** client mengirim harga, cabang, permission, status, atau filter yang dimanipulasi.
- **When** request diproses.
- **Then** server menghitung dan memeriksa data otoritatif serta mengembalikan 422 atau penolakan yang sesuai.

**AC-F32-01-03: Error**

- **Given** terjadi sesi tidak sah, tindakan dilarang, objek tak terlihat, konflik, atau throttling.
- **When** respons dikirim.
- **Then** kode 401, 403, 404, 409, atau 429 sesuai kasus disertai kode error stabil dan request_id tanpa stack trace.

**AC-F32-01-04: Keamanan**

- **Given** input mengandung SQL atau markup berbahaya.
- **When** request diproses.
- **Then** query memakai parameter dan output di-escape sesuai konteks.

#### US-F32-02. HTTPS, CSRF, dan kebijakan browser

As a System Operator, I want menerapkan transport dan perlindungan browser yang benar, so that sesi serta mutasi terlindungi saat dioperasikan.

**Persyaratan terkait:** FR02, FR25, NFR01, NFR03, NFR05, NFR07, NFR17, NFR20.

**AC-F32-02-01: Normal**

- **Given** pengguna mengakses origin publik.
- **When** koneksi dibuat.
- **Then** HTTPS berlaku dengan konfigurasi TLS yang disahkan dan database tidak dapat diakses langsung dari internet.

**AC-F32-02-02: CSRF**

- **Given** mutasi browser memakai sesi tetapi token CSRF tidak sah.
- **When** request dikirim.
- **Then** server menolak mutasi tanpa mengubah data.

**AC-F32-02-03: Webhook**

- **Given** DOKU mengirim notifikasi server-ke-server.
- **When** handler memproses.
- **Then** endpoint memakai verifikasi signature dan tidak bergantung pada CSRF atau sesi pelanggan.

**AC-F32-02-04: Hardening**

- **Given** konfigurasi produksi ditinjau.
- **When** aplikasi dirilis.
- **Then** debug false, CSP yang sesuai, serta HSTS setelah HTTPS tervalidasi diterapkan tanpa membocorkan error internal.

#### US-F32-03. Idempotency dan expected version lintas mutasi

As a Branch Admin, I want memiliki hasil konsisten pada retry dan perubahan bersamaan, so that transaksi tidak menggandakan akibat klik ulang atau timeout.

**Persyaratan terkait:** FR02, FR25, NFR01, NFR03, NFR05, NFR07, NFR17, NFR20.

**AC-F32-03-01: Idempotensi**

- **Given** mutasi berpotensi diulang menerima key dan payload.
- **When** request pertama committed.
- **Then** retry key serta payload sama mengembalikan hasil tersimpan.

**AC-F32-03-02: Konflik**

- **Given** key sama dikirim dengan payload berbeda.
- **When** request diproses.
- **Then** server mengembalikan 409 dan tidak menjalankan mutasi baru.

**AC-F32-03-03: Versi**

- **Given** objek versi telah berubah.
- **When** mutasi mengirim expected_version lama.
- **Then** server mengembalikan 409 tanpa kehilangan perubahan yang sudah sah.

**AC-F32-03-04: Integritas**

- **Given** booking, receipt, job, invoice, atau reservation bersaing.
- **When** transaksi dijalankan.
- **Then** unique constraint dan lock menjadi pengaman terakhir atas duplikasi serta overbooking.

#### US-F32-04. Transaksi domain, audit, dan outbox

As a System Operator, I want mengoperasikan event yang tersimpan atomik bersama perubahan bisnis, so that notifikasi dan tindak lanjut tidak hilang setelah commit.

**Persyaratan terkait:** FR02, FR25, NFR01, NFR03, NFR05, NFR07, NFR17, NFR20.

**AC-F32-04-01: Normal**

- **Given** perubahan bisnis sah terjadi.
- **When** transaksi committed.
- **Then** data domain, audit sensitif, dan outbox tersimpan dalam transaksi yang sama.

**AC-F32-04-02: Rollback**

- **Given** penyimpanan salah satu rekaman penting gagal.
- **When** transaksi selesai.
- **Then** seluruh perubahan dibatalkan tanpa event palsu atau data parsial.

**AC-F32-04-03: Pengiriman**

- **Given** transaksi telah committed.
- **When** worker berjalan.
- **Then** pengiriman eksternal dilakukan setelah commit dan kegagalan pesan tidak membatalkan transaksi bisnis yang sah.

**AC-F32-04-04: Retry**

- **Given** konsumen menerima event ulang.
- **When** event diproses.
- **Then** hasil domain dan notifikasi dideduplikasi dengan identitas event yang persisten.

#### US-F32-05. Secret dan akses database terpisah

As a System Operator, I want memisahkan secret serta peran koneksi aplikasi, migration, dan backup, so that akses teknis terbatas pada kebutuhan yang disetujui.

**Persyaratan terkait:** FR02, FR25, NFR01, NFR03, NFR05, NFR07, NFR17, NFR20.

**AC-F32-05-01: Normal**

- **Given** credential produksi dikonfigurasi.
- **When** aplikasi dijalankan.
- **Then** secret dibaca dari penyimpanan yang dikendalikan dan register hanya memuat secret reference.

**AC-F32-05-02: Pemisahan**

- **Given** aplikasi, migration, dan backup memakai database.
- **When** koneksi diberikan.
- **Then** role database terpisah dengan privilege sesuai tugas digunakan.

**AC-F32-05-03: Keamanan**

- **Given** secret scan menemukan token pada perubahan kode.
- **When** CI berjalan.
- **Then** rilis ditahan sampai token ditangani dan perbaikan tercatat.

**AC-F32-05-04: Privasi**

- **Given** error atau log vendor ditulis.
- **When** rekaman dibaca.
- **Then** password, token, merchant secret, dan URL privat tidak tampil.

### F33. Pemantauan teknis dan pemeriksaan harian

Mendeteksi gangguan aplikasi, queue, scheduler, kapasitas, dan vendor.

**Perjalanan:** J36 Pemantauan layanan. **Halaman:** OWN-07, ADM-07, ADM-05. **Tahap:** R4.

**Persyaratan feature:** FR25, NFR06, NFR08, NFR09, NFR15, NFR19, NFR20. **Aturan bisnis:** Pengendalian teknis dan operasi dalam dokumen acuan.

#### US-F33-01. Probe aplikasi dan kinerja inti

As a System Operator, I want memantau availability, error, dan latensi layanan inti, so that gangguan pengguna dapat diketahui dan ditangani.

**Persyaratan terkait:** FR25, NFR06, NFR08, NFR09, NFR15, NFR19, NFR20.

**AC-F33-01-01: Normal**

- **Given** probe aplikasi dan database telah dikonfigurasi.
- **When** pemeriksaan berkala berjalan.
- **Then** hasil HTTP, konektivitas database, error rate, serta latensi tersimpan dengan waktu dan komponen.

**AC-F33-01-02: Kinerja**

- **Given** profil beban penerimaan telah ditetapkan dan dicatat.
- **When** uji aksi inti dijalankan.
- **Then** p95 server kurang dari dua detik dan latensi upload serta vendor diukur terpisah.

**AC-F33-01-03: Alert**

- **Given** probe atau ambang kinerja yang disetujui gagal.
- **When** pemantauan mengevaluasi.
- **Then** alert memuat pemilik, kanal, severity, dan tindakan serta dapat ditautkan ke insiden.

**AC-F33-01-04: Privasi**

- **Given** probe publik diminta.
- **When** hasil dikembalikan.
- **Then** respons tidak membuka secret, struktur data, atau informasi operasional sensitif.

#### US-F33-02. Queue, failed job, dan outbox

As a System Operator, I want memantau pekerjaan tertunda serta melakukan replay yang idempotent, so that event bisnis dan pesan tidak hilang saat worker bermasalah.

**Persyaratan terkait:** FR25, NFR06, NFR08, NFR09, NFR15, NFR19, NFR20.

**AC-F33-02-01: Batas waktu**

- **Given** queue penting tertunda lebih dari lima menit.
- **When** monitor berjalan.
- **Then** alert ditujukan kepada pemilik dan mencatat queue lag serta jumlah tugas.

**AC-F33-02-02: Pengecualian**

- **Given** job gagal setelah retry terbatas.
- **When** rekaman diperiksa.
- **Then** failed job tersedia dengan error yang telah disamarkan dan tindak lanjut tercatat.

**AC-F33-02-03: Normal**

- **Given** penyebab gagal diperbaiki.
- **When** saya menjalankan replay event yang sah.
- **Then** konsumen menduplikasi identitas event tanpa menghasilkan receipt, notifikasi, atau tindakan ganda.

**AC-F33-02-04: Outbox**

- **Given** event belum dipublikasikan tetapi transaksi bisnis committed.
- **When** worker pulih.
- **Then** outbox diproses dari rekaman persisten dan tidak bergantung pada memori proses lama.

#### US-F33-03. Scheduler dan deadline yang terlewat

As a System Operator, I want memantau heartbeat scheduler dan mengevaluasi ulang deadline setelah pemulihan, so that pengingat serta kebijakan pembayaran tidak terlewat diam-diam.

**Persyaratan terkait:** FR25, NFR06, NFR08, NFR09, NFR15, NFR19, NFR20.

**AC-F33-03-01: Normal**

- **Given** scheduler aktif.
- **When** setiap menit.
- **Then** scheduler menjalankan evaluasi dengan lock pencegah overlap serta menyimpan heartbeat.

**AC-F33-03-02: Batas waktu**

- **Given** heartbeat tertinggal lebih dari tiga menit.
- **When** monitor mengevaluasi.
- **Then** alert scheduler dibuat dengan pemilik dan waktu keterlambatan.

**AC-F33-03-03: Pemulihan**

- **Given** scheduler sempat tidak aktif.
- **When** proses dipulihkan.
- **Then** deadline yang sudah jatuh tempo dievaluasi ulang dengan lock dan kondisi saldo serta readiness terbaru.

**AC-F33-03-04: Idempotensi**

- **Given** dua instance menjalankan evaluasi yang sama.
- **When** job berjalan.
- **Then** lock serta kunci event mencegah pengingat atau kehilangan hak delivery ganda.

#### US-F33-04. Kapasitas dan kesehatan komponen

As a System Operator, I want memantau disk, database, storage, worker, sertifikat, dan koneksi, so that kapasitas dapat ditangani sebelum layanan berhenti.

**Persyaratan terkait:** FR25, NFR06, NFR08, NFR09, NFR15, NFR19, NFR20.

**AC-F33-04-01: Normal**

- **Given** ambang per komponen telah dicatat.
- **When** metrik dikumpulkan.
- **Then** disk, database, lock, koneksi, R2, worker, dan masa sertifikat dapat ditinjau.

**AC-F33-04-02: Alert**

- **Given** ambang yang disetujui tercapai.
- **When** monitor mengevaluasi.
- **Then** alert memuat komponen, nilai, pemilik, severity, dan tindakan tanpa ambang tersembunyi dalam kode.

**AC-F33-04-03: Vendor**

- **Given** DOKU atau tile peta tidak tersedia.
- **When** monitor dan aplikasi merespons.
- **Then** timeout serta fallback mengikuti fungsi masing-masing tanpa menganggap vendor sukses.

**AC-F33-04-04: Rekaman**

- **Given** pemeriksaan harian selesai.
- **When** petugas mencatat hasil.
- **Then** checklist memuat waktu, pemeriksa, hasil, temuan, dan referensi insiden atau tindakan.

#### US-F33-05. Pemantauan pembayaran dan akses sensitif

As a Owner, I want menelaah attempt review, rekonsiliasi, serta perubahan akses, so that gangguan dana dan akses memperoleh perhatian yang sesuai.

**Persyaratan terkait:** FR25, NFR06, NFR08, NFR09, NFR15, NFR19, NFR20.

**AC-F33-05-01: Normal**

- **Given** attempt tidak terpetakan, settlement berbeda, atau akses baru muncul.
- **When** pemeriksaan harian dibuka.
- **Then** sistem menyajikan antrean terpisah dengan pemilik serta bukti yang relevan.

**AC-F33-05-02: Pemisahan**

- **Given** System Operator membantu diagnosis webhook.
- **When** akses diberikan.
- **Then** hak teknis tidak otomatis mengizinkan verifikasi manual, reversal, atau approval refund.

**AC-F33-05-03: Normal**

- **Given** Owner memeriksa akun baru atau pencabutan.
- **When** hasil dicatat.
- **Then** temuan dan tindak lanjut tertaut pada audit akses.

**AC-F33-05-04: Integritas**

- **Given** alert pembayaran muncul.
- **When** petugas menangani.
- **Then** status paid tidak diubah massal tanpa receipt sah dan rekonsiliasi.

### F34. Backup, restore, dan kesiapan pemulihan

Membuktikan pemulihan database, media, dan konfigurasi secara terisolasi.

**Perjalanan:** J37 Pemulihan layanan. **Halaman:** OWN-07. **Tahap:** R4.

**Persyaratan feature:** FR25, NFR10, NFR11, NFR12. **Aturan bisnis:** Pengendalian teknis dan operasi dalam dokumen acuan.

#### US-F34-01. Backup database dan point-in-time recovery

As a System Operator, I want menjalankan backup penuh serta arsip WAL yang dipantau, so that database dapat dipulihkan ke titik yang memenuhi RPO.

**Persyaratan terkait:** FR25, NFR10, NFR11, NFR12.

**AC-F34-01-01: Normal**

- **Given** jadwal serta lokasi backup telah disahkan.
- **When** backup berjalan.
- **Then** backup penuh harian dan arsip WAL tersedia pada lokasi terpisah dalam bentuk terenkripsi.

**AC-F34-01-02: Kesehatan**

- **Given** backup atau segmen WAL hilang, tidak terbaca, atau terlalu tua.
- **When** monitor mengevaluasi.
- **Then** alert dibuat dan recovery point tidak dinyatakan sehat.

**AC-F34-01-03: RPO**

- **Given** target maksimum satu jam berlaku.
- **When** recovery point dihitung.
- **Then** rantai backup serta WAL yang terbukti dapat dipakai memiliki kehilangan data paling banyak satu jam.

**AC-F34-01-04: Keamanan**

- **Given** akun aplikasi mencoba menghapus backup.
- **When** akses dilakukan.
- **Then** role serta credential terpisah mencegah akses penghapusan yang tidak diberikan.

#### US-F34-02. Backup media dan konfigurasi

As a System Operator, I want mencadangkan bukti media serta konfigurasi recovery, so that pemulihan tidak kehilangan foto atau konfigurasi penting.

**Persyaratan terkait:** FR25, NFR10, NFR11, NFR12.

**AC-F34-02-01: Normal**

- **Given** media privat produksi tersimpan.
- **When** backup disinkronkan.
- **Then** objek bukti, metadata, konfigurasi nonsecret, dan secret reference recovery tersedia pada lokasi terpisah yang dikendalikan.

**AC-F34-02-02: RPO**

- **Given** database memenuhi RPO tetapi backup media tertinggal lebih dari satu jam.
- **When** kesiapan dinilai.
- **Then** sistem mencatat target pemulihan belum terpenuhi untuk keseluruhan layanan.

**AC-F34-02-03: Retensi**

- **Given** backup melewati masa simpan.
- **When** penghapusan direncanakan.
- **Then** kebijakan retensi backup serta kebutuhan legal hold diperiksa sebelum penghapusan.

**AC-F34-02-04: Kesehatan**

- **Given** sampel objek backup dibaca.
- **When** pemeriksaan dilakukan.
- **Then** checksum dan hubungan metadata objek dapat dibuktikan, bukan hanya jumlah file.

#### US-F34-03. Drill restore sebelum produksi dan triwulanan

As a System Operator, I want menguji restore secara berkala pada lingkungan terisolasi, so that RPO dan RTO didukung hasil pemulihan nyata.

**Persyaratan terkait:** FR25, NFR10, NFR11, NFR12.

**AC-F34-03-01: Normal**

- **Given** peluncuran belum dilakukan atau tiga bulan sejak drill berlalu.
- **When** drill dijalankan.
- **Then** database, media, konfigurasi, login, pesanan, invoice, receipt, outbox, dan assignment diperiksa.

**AC-F34-03-02: Target**

- **Given** restore diuji dengan skenario yang dicatat.
- **When** hasil diukur.
- **Then** RPO maksimum satu jam dan RTO maksimum empat jam dibuktikan dengan timestamp serta hasil pemeriksaan.

**AC-F34-03-03: Isolasi**

- **Given** lingkungan restore belum mendapat cutover sah.
- **When** aplikasi dijalankan.
- **Then** notifikasi dan pembayaran keluar dinonaktifkan agar event lama tidak menimbulkan efek eksternal.

**AC-F34-03-04: Penerimaan**

- **Given** backup belum pernah berhasil direstore.
- **When** gerbang produksi ditinjau.
- **Then** backup tersebut tidak memenuhi kriteria penerimaan pemulihan.

#### US-F34-04. Cutover dan verifikasi pemulihan

As a System Operator, I want melakukan cutover setelah persetujuan yang tercatat dan pemeriksaan integritas, so that layanan pulih tanpa kehilangan transaksi atau mengulang dana keluar.

**Persyaratan terkait:** FR25, NFR10, NFR11, NFR12.

**AC-F34-04-01: Normal**

- **Given** restore terisolasi lulus pemeriksaan dan cutover disahkan.
- **When** cutover dilakukan.
- **Then** konfigurasi produksi, endpoint, worker, dan akses dipulihkan menurut runbook serta waktu dicatat.

**AC-F34-04-02: Rekonsiliasi**

- **Given** terdapat event atau formulir selama gangguan.
- **When** layanan kembali aktif.
- **Then** order, receipt, custody, dan outbox direkonsiliasi sebelum operasi dinyatakan pulih penuh.

**AC-F34-04-03: Validasi**

- **Given** integritas invoice, media, atau custody belum sesuai.
- **When** cutover hendak dilakukan.
- **Then** promosi ditahan dan temuan tetap terbuka.

**AC-F34-04-04: Rekaman**

- **Given** pemulihan selesai.
- **When** laporan dibuat.
- **Then** penyebab, titik recovery, durasi, data terdampak, hasil verifikasi, dan tindakan korektif tersimpan.

### F35. Insiden, masalah, dan permintaan layanan

Menangani gangguan dan permintaan dengan pemilik serta bukti penyelesaian.

**Perjalanan:** J38 Pengelolaan layanan. **Halaman:** OWN-07, ADM-01, OWN-03. **Tahap:** R4.

**Persyaratan feature:** FR25, NFR15, NFR20. **Aturan bisnis:** Pengendalian teknis dan operasi dalam dokumen acuan.

#### US-F35-01. Mencatat dan mengakui insiden

As a System Operator, I want mengklasifikasikan insiden serta menunjuk penanggung jawab, so that gangguan ditangani menurut tingkat keparahan.

**Persyaratan terkait:** FR25, NFR15, NFR20.

**AC-F35-01-01: Normal**

- **Given** gangguan dilaporkan atau alert diterima.
- **When** saya membuka incident record.
- **Then** sistem menyimpan ID, waktu, dampak, cabang atau komponen, severity, pemilik, dan referensi request atau alert.

**AC-F35-01-02: Severity**

- **Given** kebocoran data, pembayaran salah, atau gangguan menyeluruh terjadi.
- **When** insiden diklasifikasikan.
- **Then** P1 digunakan sesuai definisi internal dan keamanan dana serta bukti menjadi prioritas.

**AC-F35-01-03: Batas waktu**

- **Given** insiden masuk pada jendela dukungan yang tercatat.
- **When** pengakuan dilakukan.
- **Then** target P1 15 menit, P2 satu jam, dan P3 satu hari kerja diukur serta pelanggaran target dicatat.

**AC-F35-01-04: Validasi**

- **Given** jendela dukungan atau pemilik alert belum ditetapkan.
- **When** kesiapan operasi diperiksa.
- **Then** parameter dukungan ditandai belum lengkap dan target tidak diklaim tercapai.

#### US-F35-02. Pemulihan, verifikasi, dan penutupan insiden

As a System Operator, I want mencatat diagnosis, tindakan pemulihan, dan verifikasi, so that insiden selesai setelah layanan serta data terbukti sesuai.

**Persyaratan terkait:** FR25, NFR15, NFR20.

**AC-F35-02-01: Normal**

- **Given** insiden ditugaskan.
- **When** saya mencatat diagnosis serta tindakan.
- **Then** timeline, bukti, hasil, dan komunikasi yang diperlukan tertaut ke incident ID.

**AC-F35-02-02: Validasi**

- **Given** probe membaik tetapi rekonsiliasi pembayaran atau custody belum selesai.
- **When** penutupan diminta.
- **Then** sistem menahan penutupan atau mencatat tindakan terbuka yang belum diselesaikan sesuai kriteria.

**AC-F35-02-03: Normal**

- **Given** fungsi terdampak dan integritas telah diperiksa.
- **When** insiden ditutup.
- **Then** waktu pemulihan, pemeriksa, bukti, dan tindak lanjut tersimpan.

**AC-F35-02-04: Integritas**

- **Given** penanganan darurat dilakukan.
- **When** tindakan dipilih.
- **Then** bukti tidak dihapus dan kontrol pembayaran tidak dilewati untuk mempercepat penutupan.

#### US-F35-03. Problem record dan tindakan korektif

As a System Operator, I want menelaah gangguan berulang serta mengevaluasi perbaikannya, so that penyebab dapat dikurangi melalui tindakan yang terukur.

**Persyaratan terkait:** FR25, NFR15, NFR20.

**AC-F35-03-01: Normal**

- **Given** insiden berulang atau akar penyebab perlu penelitian.
- **When** problem record dibuat.
- **Then** insiden terkait, hipotesis, bukti, pemilik, serta rencana tindakan tercatat.

**AC-F35-03-02: Normal**

- **Given** akar penyebab terbukti.
- **When** tindakan korektif ditetapkan.
- **Then** pemilik, target penyelesaian, perubahan terkait, dan ukuran efektivitas disimpan.

**AC-F35-03-03: Verifikasi**

- **Given** tindakan telah diterapkan.
- **When** evaluasi dilakukan.
- **Then** hasil serta insiden berulang dibandingkan dan problem tidak ditutup hanya karena perubahan sudah dideploy.

**AC-F35-03-04: Histori**

- **Given** penyebab atau solusi berubah.
- **When** rekaman diperbarui.
- **Then** hasil penelitian sebelumnya tetap dapat ditelusuri.

#### US-F35-04. Permintaan layanan yang terpisah dari insiden

As a Branch Admin, I want mencatat permintaan akses, pemulihan akun, perubahan jam, atau ekspor, so that permintaan mengikuti kewenangan fungsi yang benar.

**Persyaratan terkait:** FR25, NFR15, NFR20.

**AC-F35-04-01: Normal**

- **Given** permintaan layanan diterima.
- **When** saya mencatat jenis dan konteks.
- **Then** rekaman memiliki pemohon, pemilik, waktu, dan alur yang dibedakan dari gangguan sistem.

**AC-F35-04-02: Otorisasi**

- **Given** permintaan berupa role assignment atau refund.
- **When** proses diteruskan.
- **Then** permission serta approval domain tetap berlaku dan tiket tidak memberi kewenangan tambahan.

**AC-F35-04-03: Normal**

- **Given** permintaan telah dipenuhi.
- **When** hasil dicatat.
- **Then** bukti tindakan, pemberi keputusan, dan komunikasi pemohon tersimpan.

**AC-F35-04-04: Validasi**

- **Given** permintaan belum memenuhi identitas atau bukti wajib.
- **When** petugas memproses.
- **Then** status kebutuhan informasi terlihat dan tindakan sensitif belum dijalankan.

#### US-F35-05. Formulir darurat dan rekonsiliasi setelah pulih

As a Branch Admin, I want menginput rekaman darurat bernomor setelah aplikasi kembali tersedia, so that operasi selama gangguan tidak menggandakan pesanan atau dana.

**Persyaratan terkait:** FR25, NFR15, NFR20.

**AC-F35-05-01: Darurat**

- **Given** aplikasi tidak tersedia.
- **When** staf menggunakan formulir.
- **Then** setiap formulir memiliki nomor unik, waktu, petugas, cabang, pelanggan, barang, nominal, dan bukti.

**AC-F35-05-02: Pemulihan**

- **Given** aplikasi pulih.
- **When** saya menginput formulir.
- **Then** referensi formulir digunakan sebagai idempotency key dan data serta timestamp kejadian asli dipertahankan.

**AC-F35-05-03: Duplikasi**

- **Given** formulir sama telah diinput atau transaksi telah ada.
- **When** input ulang dilakukan.
- **Then** sistem mendeteksi order, receipt, dan handover terkait tanpa membuat transaksi kedua.

**AC-F35-05-04: Pemeriksaan**

- **Given** semua formulir telah diinput.
- **When** rekonsiliasi darurat ditutup.
- **Then** pemeriksaan duplikasi, saldo, custody, serta bukti selesai dan pemeriksa tercatat.

### F36. Perubahan, rilis, dan baseline konfigurasi

Mengendalikan rilis kompatibel, rollback, dan lingkungan yang terpisah.

**Perjalanan:** J39 Pengendalian perubahan. **Halaman:** OWN-07, OWN-04. **Tahap:** R1.

**Persyaratan feature:** FR25, NFR13, NFR17, NFR19. **Aturan bisnis:** Pengendalian teknis dan operasi dalam dokumen acuan.

#### US-F36-01. Register perubahan dan keputusan

As a System Operator, I want mencatat perubahan beserta dampak dan rencana pengujian, so that rilis memiliki dasar serta penanggung jawab yang jelas.

**Persyaratan terkait:** FR25, NFR13, NFR17, NFR19.

**AC-F36-01-01: Normal**

- **Given** perubahan kode, konfigurasi, vendor, atau schema diusulkan.
- **When** change record dibuat.
- **Then** tujuan, requirement terdampak, migration, akses, risiko, uji, jadwal, pemilik, dan rollback tercatat.

**AC-F36-01-02: Approval**

- **Given** perubahan memengaruhi kebijakan bisnis.
- **When** perubahan diproses.
- **Then** Owner mengesahkan aspek bisnis dan penanggung jawab teknis menelaah aspek teknis sesuai prosedur.

**AC-F36-01-03: Darurat**

- **Given** perubahan diperlukan untuk pemulihan.
- **When** tindakan dilakukan.
- **Then** perubahan darurat tetap dicatat dan ditelaah setelah pemulihan tanpa melewati kontrol dana atau bukti.

**AC-F36-01-04: Master**

- **Given** perubahan hanya berupa tarif atau kebijakan.
- **When** perubahan diterapkan.
- **Then** publikasi versi master digunakan dan tidak memerlukan pengubahan histori lewat kode.

#### US-F36-02. Baseline stack dan lingkungan

As a System Operator, I want mengunci versi serta memisahkan lingkungan kerja, so that rilis dapat direproduksi tanpa memakai kredensial produksi pada pengujian.

**Persyaratan terkait:** FR25, NFR13, NFR17, NFR19.

**AC-F36-02-01: Normal**

- **Given** baseline rilis dibuat.
- **When** konfigurasi dicatat.
- **Then** PHP 8.4, Laravel 13, PostgreSQL 17, PostGIS kompatibel, Livewire 4, lockfile, image, dan versi build yang dipakai terdokumentasi.

**AC-F36-02-02: Pemisahan**

- **Given** development, staging, dan production dijalankan.
- **When** resource dibuat.
- **Then** database, bucket, kunci aplikasi, domain, dan credential DOKU terpisah.

**AC-F36-02-03: Data**

- **Given** pengujian memerlukan data.
- **When** lingkungan disiapkan.
- **Then** development menggunakan data sintetis dan salinan produksi untuk staging wajib disamarkan serta disahkan sesuai kebutuhan.

**AC-F36-02-04: Rahasia**

- **Given** register konfigurasi diekspor.
- **When** data disajikan.
- **Then** commit, versi, hash, pemilik, dan secret reference tersedia tanpa nilai secret.

#### US-F36-03. Build, CI, dan pemeriksaan keamanan

As a System Operator, I want membuat artefak rilis dari dependency terkunci dan pemeriksaan otomatis, so that versi yang dipasang sesuai kode yang telah diuji.

**Persyaratan terkait:** FR25, NFR13, NFR17, NFR19.

**AC-F36-03-01: Normal**

- **Given** perubahan ditelaah.
- **When** CI berjalan.
- **Then** build memakai lockfile dan menjalankan pemeriksaan yang relevan termasuk integrasi PostgreSQL atau PostGIS serta browser sesuai scope.

**AC-F36-03-02: Keamanan**

- **Given** dependency atau secret scan menemukan temuan yang wajib ditangani.
- **When** pipeline memeriksa.
- **Then** promosi ditahan sampai tindakan perbaikan tercatat dan pemeriksaan terkait lulus.

**AC-F36-03-03: Artefak**

- **Given** build berhasil.
- **When** rilis disiapkan.
- **Then** artefak, commit, nomor rilis, hash, dan hasil pengujian tertaut pada release record.

**AC-F36-03-04: Versi major**

- **Given** pembaruan major diusulkan.
- **When** pipeline diproses.
- **Then** pengendalian perubahan serta regresi diperlukan dan pembaruan tidak dilakukan tanpa baseline baru.

#### US-F36-04. Deployment dan migration kompatibel

As a System Operator, I want menerapkan rilis melalui urutan dan guard yang ditetapkan, so that layanan tetap konsisten selama perubahan aplikasi.

**Persyaratan terkait:** FR25, NFR13, NFR17, NFR19.

**AC-F36-04-01: Normal**

- **Given** recovery point sehat dan artefak telah diuji.
- **When** deployment dilakukan.
- **Then** konfigurasi diterapkan, migration kompatibel dijalankan, artefak dipasang, cache diperbarui, dan worker direstart dengan drain.

**AC-F36-04-02: Schema**

- **Given** schema perlu berubah.
- **When** migration disusun.
- **Then** pola expand-contract menjaga kompatibilitas kode serta data selama transisi.

**AC-F36-04-03: Verifikasi**

- **Given** deployment selesai.
- **When** health check dan smoke test dijalankan.
- **Then** login, booking, payment status, queue, scheduler, serta akses media diperiksa sesuai scope rilis.

**AC-F36-04-04: Validasi**

- **Given** backup atau recovery point tidak sah.
- **When** promosi produksi diminta.
- **Then** deployment ditahan sampai prasyarat pemulihan terpenuhi.

#### US-F36-05. Rollback dan keputusan lanjut

As a System Operator, I want mengembalikan kode secara kompatibel ketika rilis gagal, so that pemulihan tidak merusak data yang telah committed.

**Persyaratan terkait:** FR25, NFR13, NFR17, NFR19.

**AC-F36-05-01: Normal**

- **Given** health check atau smoke test rilis gagal.
- **When** rencana rollback dijalankan.
- **Then** kode dikembalikan hanya pada schema yang kompatibel dan hasil dicatat.

**AC-F36-05-02: Schema**

- **Given** migration destruktif tidak dapat dibalik aman.
- **When** rollback diminta.
- **Then** sistem tidak membalik migration destruktif secara otomatis dan memakai prosedur pemulihan yang disahkan.

**AC-F36-05-03: Rekaman**

- **Given** keputusan lanjut atau rollback dibuat.
- **When** release record ditutup.
- **Then** versi, migration, konfigurasi, pelaksana, waktu, hasil pemeriksaan, dan keputusan tersedia.

**AC-F36-05-04: Peluncuran**

- **Given** pilot cabang mengalami kegagalan rilis.
- **When** perluasan direncanakan.
- **Then** promosi ke cabang berikutnya ditahan sampai temuan terselesaikan.

### F37. Parameter produksi, UAT, dan peluncuran cabang

Memastikan data aktual dan bukti penerimaan tersedia sebelum penggunaan produksi.

**Perjalanan:** J40 Penerimaan implementasi. **Halaman:** OWN-04, OWN-07, OWN-01. **Tahap:** R4.

**Persyaratan feature:** FR25, FR21, NFR10, NFR12, NFR18. **Aturan bisnis:** Pengendalian teknis dan operasi dalam dokumen acuan.

#### US-F37-01. Register parameter produksi

As a Owner, I want melengkapi serta mengesahkan PP01 sampai PP08, so that fungsi produksi berjalan dengan data usaha yang nyata.

**Persyaratan terkait:** FR25, FR21, NFR10, NFR12, NFR18.

**AC-F37-01-01: Normal**

- **Given** parameter produksi disiapkan.
- **When** saya membuka register.
- **Then** cabang, tarif, DOKU, Smartlink, armada, retensi, hosting, dan dukungan masing-masing memiliki pemilik, status, serta bukti.

**AC-F37-01-02: Validasi**

- **Given** parameter yang diwajibkan fungsi belum lengkap.
- **When** slot publik, checkout, pembayaran manual, atau produksi diaktifkan.
- **Then** fungsi terkait ditahan dengan daftar parameter yang belum terpenuhi.

**AC-F37-01-03: Data aktual**

- **Given** contoh tarif, alamat, rekening, atau durasi retensi ditemukan.
- **When** kesiapan ditinjau.
- **Then** contoh tidak dianggap data produksi tanpa pengisian serta pengesahan pemilik.

**AC-F37-01-04: Histori**

- **Given** parameter diubah setelah disahkan.
- **When** perubahan disimpan.
- **Then** versi, alasan, petugas, tanggal, dan dampak fungsi tercatat.

#### US-F37-02. UAT seluruh peran dan skenario pengecualian

As a Owner, I want memeriksa hasil penerimaan berdasarkan user story dan AC, so that aplikasi memenuhi perjalanan pengguna sebelum peluncuran.

**Persyaratan terkait:** FR25, FR21, NFR10, NFR12, NFR18.

**AC-F37-02-01: Normal**

- **Given** implementasi tersedia pada staging.
- **When** UAT dilaksanakan.
- **Then** pelanggan, Admin, Operator, Courier, Owner, dan System Operator memeriksa alur normal serta AC yang menjadi tanggung jawabnya.

**AC-F37-02-02: Pengecualian**

- **Given** skenario concurrency, pembayaran terlambat, GPS ditolak, QC gagal, atau restore dijalankan.
- **When** hasil dicatat.
- **Then** setiap AC memiliki bukti, hasil lulus atau gagal, temuan, dan penguji.

**AC-F37-02-03: Validasi**

- **Given** kontrol wajib gagal atau temuan kritis belum terselesaikan.
- **When** penerimaan diminta.
- **Then** gerbang peluncuran belum dipenuhi dan alasan tercatat.

**AC-F37-02-04: Rekaman**

- **Given** kriteria penerimaan terpenuhi.
- **When** hasil disahkan.
- **Then** berita acara menyebut baseline requirement, versi rilis, konfigurasi, bukti, dan penanggung jawab.

#### US-F37-03. Pilot satu cabang dan perluasan empat cabang

As a Owner, I want meluncurkan satu cabang terlebih dahulu lalu memperluas setelah penerimaan, so that operasi dapat diterapkan pada seluruh cabang dengan konfigurasi sah.

**Persyaratan terkait:** FR25, FR21, NFR10, NFR12, NFR18.

**AC-F37-03-01: Normal**

- **Given** R0 sampai R4 serta UAT cabang pilot terpenuhi.
- **When** pilot dimulai.
- **Then** satu cabang beroperasi dengan monitoring, maker-checker, dukungan, dan rekonsiliasi tanpa bypass kontrol.

**AC-F37-03-02: Perluasan**

- **Given** pilot diterima dan master serta akses cabang berikutnya valid.
- **When** cabang lain diaktifkan.
- **Then** cakupan, tarif, armada, kalender, pembayaran, dan permission diperiksa per cabang hingga empat cabang.

**AC-F37-03-03: Validasi**

- **Given** cabang baru belum memiliki parameter atau kontrol yang sah.
- **When** aktivasi diminta.
- **Then** sistem menahan fungsi terkait dan tidak menyalin data produksi cabang lain secara tidak tepat.

**AC-F37-03-04: Batas scope**

- **Given** penelaahan penggunaan Smartlink selanjutnya dilakukan.
- **When** hasil tersedia.
- **Then** perubahan POS diproses tersendiri dan baseline rilis tetap rekonsiliasi manual.

## 5. Ketertelusuran persyaratan dan cakupan

### 5.1 Persyaratan fungsional dan nonfungsional

| ID | Persyaratan acuan | User Story terkait |
|---|---|---|
| FR01 | Sistem harus menyediakan akun pelanggan, akun staf terkendali, pemulihan, MFA staf terkait, dan pengelolaan sesi | US-F02-01, US-F02-02, US-F02-03, US-F02-04, US-F02-05, US-F02-06, US-F02-07, US-F06-01, US-F06-02, US-F06-03, US-F06-04, US-F06-05, US-F06-06, US-F06-07, US-F06-08 |
| FR02 | Sistem harus menerapkan permission, cakupan cabang, kepemilikan objek, dan penugasan pada seluruh jalur akses | US-F06-01, US-F06-02, US-F06-03, US-F06-04, US-F06-05, US-F06-06, US-F06-07, US-F06-08, US-F07-01, US-F07-02, US-F07-03, US-F07-04, US-F29-37, US-F29-38, US-F29-39, US-F29-40, US-F32-01, US-F32-02, US-F32-03, US-F32-04, US-F32-05 |
| FR03 | Sistem harus mengelola profil, alamat, pin, patokan, kontak, serta snapshot alamat pesanan | US-F03-01, US-F03-02, US-F03-03, US-F03-04, US-F03-05, US-F03-06, US-F29-01, US-F29-02, US-F29-03, US-F29-04 |
| FR04 | Sistem harus menyajikan layanan dan tarif aktif per cabang dengan masa berlaku serta aturan minimum dan pembulatan | US-F01-01, US-F01-02, US-F01-03, US-F01-04, US-F01-05, US-F04-01, US-F04-02, US-F04-03, US-F04-04, US-F04-05, US-F04-06, US-F04-07, US-F04-08, US-F29-13, US-F29-14, US-F29-15, US-F29-16, US-F29-17, US-F29-18, US-F29-19, US-F29-20, US-F29-21, US-F29-22, US-F29-23, US-F29-24, US-F29-25, US-F29-26, US-F29-27, US-F29-28, US-F29-73, US-F29-74, US-F29-75, US-F29-76 |
| FR05 | Sistem harus menentukan cabang dari cakupan, kemampuan layanan, prioritas area, dan kalender aktif sebelum slot ditawarkan | US-F01-01, US-F01-02, US-F01-03, US-F01-04, US-F01-05, US-F03-01, US-F03-02, US-F03-03, US-F03-04, US-F03-05, US-F03-06, US-F29-01, US-F29-02, US-F29-03, US-F29-04, US-F29-05, US-F29-06, US-F29-07, US-F29-08, US-F29-09, US-F29-10, US-F29-11, US-F29-12, US-F29-17, US-F29-18, US-F29-19, US-F29-20 |
| FR06 | Sistem harus mereservasi, melepas, dan menjadwal ulang kapasitas secara atomik | US-F04-01, US-F04-02, US-F04-03, US-F04-04, US-F04-05, US-F04-06, US-F04-07, US-F04-08, US-F05-01, US-F05-02, US-F05-03, US-F05-04, US-F05-05, US-F05-06, US-F05-07, US-F08-01, US-F08-02, US-F08-03, US-F08-04, US-F29-09, US-F29-10, US-F29-11, US-F29-12, US-F29-29, US-F29-30, US-F29-31, US-F29-32 |
| FR07 | Sistem harus membuat satu pesanan induk beserta rincian layanan, persetujuan ketentuan, dan timeline | US-F04-01, US-F04-02, US-F04-03, US-F04-04, US-F04-05, US-F04-06, US-F04-07, US-F04-08, US-F05-01, US-F05-02, US-F05-03, US-F05-04, US-F05-05, US-F05-06, US-F05-07, US-F07-01, US-F07-02, US-F07-03, US-F07-04, US-F13-01, US-F13-02, US-F13-03, US-F13-04, US-F13-05, US-F29-53, US-F29-54, US-F29-55, US-F29-56 |
| FR08 | Sistem harus menyusun batch, urutan kunjungan, kapasitas muatan, dan penugasan kurir | US-F09-01, US-F09-02, US-F09-03, US-F09-04, US-F09-05, US-F10-01, US-F10-02, US-F10-03, US-F10-04, US-F29-33, US-F29-34, US-F29-35, US-F29-36, US-F29-37, US-F29-38, US-F29-39, US-F29-40 |
| FR09 | Sistem harus mencatat attempt, bukti pickup, selisih kantong, serta custody barang | US-F07-01, US-F07-02, US-F07-03, US-F07-04, US-F11-01, US-F11-02, US-F11-03, US-F11-04, US-F11-05, US-F11-06, US-F12-01, US-F12-02, US-F12-03, US-F12-04, US-F12-05, US-F29-41, US-F29-42, US-F29-43, US-F29-44, US-F29-45, US-F29-46, US-F29-47, US-F29-48, US-F31-01, US-F31-02, US-F31-03, US-F31-04 |
| FR10 | Sistem harus mencatat intake, kuantitas aktual, kondisi, versi harga, dan persetujuan yang terikat versi | US-F07-01, US-F07-02, US-F07-03, US-F07-04, US-F12-01, US-F12-02, US-F12-03, US-F12-04, US-F12-05, US-F13-01, US-F13-02, US-F13-03, US-F13-04, US-F13-05, US-F14-01, US-F14-02, US-F14-03, US-F14-04, US-F16-01, US-F16-02, US-F16-03, US-F16-04, US-F16-05, US-F29-21, US-F29-22, US-F29-23, US-F29-24, US-F29-25, US-F29-26, US-F29-27, US-F29-28 |
| FR11 | Sistem harus mengelola pekerjaan, QC, rework, kemasan, dan kesiapan seluruh rincian layanan | US-F14-01, US-F14-02, US-F14-03, US-F14-04, US-F15-01, US-F15-02, US-F15-03, US-F15-04, US-F15-05, US-F15-06, US-F29-41, US-F29-42, US-F29-43, US-F29-44, US-F29-45, US-F29-46, US-F29-47, US-F29-48 |
| FR12 | Sistem harus membuat DOKU Checkout dan memverifikasi notifikasi pembayaran pada server | US-F16-01, US-F16-02, US-F16-03, US-F16-04, US-F16-05, US-F17-01, US-F17-02, US-F17-03, US-F17-04, US-F17-05, US-F17-06, US-F18-01, US-F18-02, US-F18-03, US-F18-04, US-F29-69, US-F29-70, US-F29-71, US-F29-72 |
| FR13 | Sistem harus mencatat pembayaran outlet manual dengan petugas pencatat dan pemeriksa yang berbeda | US-F16-01, US-F16-02, US-F16-03, US-F16-04, US-F16-05, US-F19-01, US-F19-02, US-F19-03, US-F19-04, US-F20-01, US-F20-02, US-F20-03, US-F20-04, US-F20-05, US-F25-01, US-F25-02, US-F25-03, US-F25-04, US-F25-05, US-F29-65, US-F29-66, US-F29-67, US-F29-68 |
| FR14 | Sistem harus merekonsiliasi pesanan, invoice, receipt, dan referensi Smartlink secara manual | US-F20-01, US-F20-02, US-F20-03, US-F20-04, US-F20-05, US-F29-61, US-F29-62, US-F29-63, US-F29-64 |
| FR15 | Sistem harus memisahkan nominal pembayaran bruto, biaya vendor, nominal settlement bersih, dan selisih | US-F16-01, US-F16-02, US-F16-03, US-F16-04, US-F16-05, US-F21-01, US-F21-02, US-F21-03, US-F21-04 |
| FR16 | Sistem harus mengevaluasi lunas, kesiapan, hak delivery, kapasitas, dan bukti sebelum penyerahan | US-F05-01, US-F05-02, US-F05-03, US-F05-04, US-F05-05, US-F05-06, US-F05-07, US-F15-01, US-F15-02, US-F15-03, US-F15-04, US-F15-05, US-F15-06, US-F22-01, US-F22-02, US-F22-03, US-F22-04, US-F22-05, US-F23-01, US-F23-02, US-F23-03, US-F23-04, US-F23-05, US-F23-06 |
| FR17 | Sistem harus mengirim pengingat serta menerapkan batas waktu pembayaran dari snapshot kebijakan | US-F15-01, US-F15-02, US-F15-03, US-F15-04, US-F15-05, US-F15-06, US-F22-01, US-F22-02, US-F22-03, US-F22-04, US-F22-05, US-F29-53, US-F29-54, US-F29-55, US-F29-56 |
| FR18 | Sistem harus mengelola pembatalan setelah pickup melalui penyelesaian custody dan pengembalian | US-F05-01, US-F05-02, US-F05-03, US-F05-04, US-F05-05, US-F05-06, US-F05-07, US-F07-01, US-F07-02, US-F07-03, US-F07-04, US-F23-01, US-F23-02, US-F23-03, US-F23-04, US-F23-05, US-F23-06 |
| FR19 | Sistem harus menyediakan klaim, investigasi, keputusan, refund, kompensasi, dan bukti pelaksanaan | US-F24-01, US-F24-02, US-F24-03, US-F24-04, US-F24-05, US-F25-01, US-F25-02, US-F25-03, US-F25-04, US-F25-05, US-F29-49, US-F29-50, US-F29-51, US-F29-52, US-F29-53, US-F29-54, US-F29-55, US-F29-56, US-F31-01, US-F31-02, US-F31-03, US-F31-04 |
| FR20 | Sistem harus menyediakan inbox PWA, templat pesan, pencatatan pengiriman, dan tindak lanjut pesan gagal | US-F26-01, US-F26-02, US-F26-03, US-F26-04, US-F29-57, US-F29-58, US-F29-59, US-F29-60 |
| FR21 | Sistem harus menyediakan CRUD data induk, penerbitan versi, penonaktifan, dan pengendalian referensi | US-F01-01, US-F01-02, US-F01-03, US-F01-04, US-F01-05, US-F06-01, US-F06-02, US-F06-03, US-F06-04, US-F06-05, US-F06-06, US-F06-07, US-F06-08, US-F28-01, US-F28-02, US-F28-03, US-F28-04, US-F28-05, US-F29-01, US-F29-02, US-F29-03, US-F29-04, US-F29-05, US-F29-06, US-F29-07, US-F29-08, US-F29-09, US-F29-10, US-F29-11, US-F29-12, US-F29-13, US-F29-14, US-F29-15, US-F29-16, US-F29-17, US-F29-18, US-F29-19, US-F29-20, US-F29-21, US-F29-22, US-F29-23, US-F29-24, US-F29-25, US-F29-26, US-F29-27, US-F29-28, US-F29-29, US-F29-30, US-F29-31, US-F29-32, US-F29-33, US-F29-34, US-F29-35, US-F29-36, US-F29-37, US-F29-38, US-F29-39, US-F29-40, US-F29-41, US-F29-42, US-F29-43, US-F29-44, US-F29-45, US-F29-46, US-F29-47, US-F29-48, US-F29-49, US-F29-50, US-F29-51, US-F29-52, US-F29-53, US-F29-54, US-F29-55, US-F29-56, US-F29-57, US-F29-58, US-F29-59, US-F29-60, US-F29-61, US-F29-62, US-F29-63, US-F29-64, US-F29-65, US-F29-66, US-F29-67, US-F29-68, US-F29-69, US-F29-70, US-F29-71, US-F29-72, US-F29-73, US-F29-74, US-F29-75, US-F29-76, US-F29-77, US-F29-78, US-F29-79, US-F29-80, US-F37-01, US-F37-02, US-F37-03 |
| FR22 | Sistem harus menyediakan audit, laporan operasional, ekspor terotorisasi, dan indikator kinerja | US-F05-01, US-F05-02, US-F05-03, US-F05-04, US-F05-05, US-F05-06, US-F05-07, US-F07-01, US-F07-02, US-F07-03, US-F07-04, US-F20-01, US-F20-02, US-F20-03, US-F20-04, US-F20-05, US-F21-01, US-F21-02, US-F21-03, US-F21-04, US-F24-01, US-F24-02, US-F24-03, US-F24-04, US-F24-05, US-F27-01, US-F27-02, US-F27-03, US-F27-04, US-F27-05 |
| FR23 | Sistem harus membentuk Google Maps URL tujuan berikutnya dan segmen banyak tujuan tanpa mengubah urutan kunjungan | US-F10-01, US-F10-02, US-F10-03, US-F10-04 |
| FR24 | Sistem harus menyediakan PWA yang dapat dipasang, pemberitahuan offline, dan pengendalian cache privat | US-F30-01, US-F30-02, US-F30-03, US-F30-04, US-F30-05 |
| FR25 | Sistem harus menyediakan register insiden, rilis, konfigurasi produksi, pemulihan, serta rekaman pemeriksaan harian | US-F32-01, US-F32-02, US-F32-03, US-F32-04, US-F32-05, US-F33-01, US-F33-02, US-F33-03, US-F33-04, US-F33-05, US-F34-01, US-F34-02, US-F34-03, US-F34-04, US-F35-01, US-F35-02, US-F35-03, US-F35-04, US-F35-05, US-F36-01, US-F36-02, US-F36-03, US-F36-04, US-F36-05, US-F37-01, US-F37-02, US-F37-03 |
| NFR01 | Seluruh lalu lintas publik menggunakan HTTPS; database tidak dapat diakses langsung dari internet | US-F32-01, US-F32-02, US-F32-03, US-F32-04, US-F32-05 |
| NFR02 | Semua jalur data menerapkan RBAC, scope, ownership, assignment, dan penolakan bawaan | US-F06-01, US-F06-02, US-F06-03, US-F06-04, US-F06-05, US-F06-06, US-F06-07, US-F06-08, US-F27-01, US-F27-02, US-F27-03, US-F27-04, US-F27-05, US-F28-01, US-F28-02, US-F28-03, US-F28-04, US-F28-05, US-F31-01, US-F31-02, US-F31-03, US-F31-04 |
| NFR03 | Password, secret, token, dan URL bukti tidak tercetak pada log atau frontend | US-F02-01, US-F02-02, US-F02-03, US-F02-04, US-F02-05, US-F02-06, US-F02-07, US-F06-01, US-F06-02, US-F06-03, US-F06-04, US-F06-05, US-F06-06, US-F06-07, US-F06-08, US-F17-01, US-F17-02, US-F17-03, US-F17-04, US-F17-05, US-F17-06, US-F18-01, US-F18-02, US-F18-03, US-F18-04, US-F31-01, US-F31-02, US-F31-03, US-F31-04, US-F32-01, US-F32-02, US-F32-03, US-F32-04, US-F32-05 |
| NFR04 | Audit sensitif bersifat append-only, mencatat actor, scope, objek, waktu, alasan, dan request ID | US-F27-01, US-F27-02, US-F27-03, US-F27-04, US-F27-05, US-F28-01, US-F28-02, US-F28-03, US-F28-04, US-F28-05 |
| NFR05 | Input server, query parameter, filter, upload, CSRF, dan output escaping tervalidasi | US-F02-01, US-F02-02, US-F02-03, US-F02-04, US-F02-05, US-F02-06, US-F02-07, US-F18-01, US-F18-02, US-F18-03, US-F18-04, US-F28-01, US-F28-02, US-F28-03, US-F28-04, US-F28-05, US-F31-01, US-F31-02, US-F31-03, US-F31-04, US-F32-01, US-F32-02, US-F32-03, US-F32-04, US-F32-05 |
| NFR06 | Respons aksi inti p95 kurang dari dua detik pada beban penerimaan yang tercatat; upload dan latensi vendor diukur terpisah | US-F33-01, US-F33-02, US-F33-03, US-F33-04, US-F33-05 |
| NFR07 | Tidak terjadi overbooking, receipt ganda, atau kehilangan event pada uji concurrency dan retry | US-F08-01, US-F08-02, US-F08-03, US-F08-04, US-F09-01, US-F09-02, US-F09-03, US-F09-04, US-F09-05, US-F11-01, US-F11-02, US-F11-03, US-F11-04, US-F11-05, US-F11-06, US-F13-01, US-F13-02, US-F13-03, US-F13-04, US-F13-05, US-F16-01, US-F16-02, US-F16-03, US-F16-04, US-F16-05, US-F18-01, US-F18-02, US-F18-03, US-F18-04, US-F19-01, US-F19-02, US-F19-03, US-F19-04, US-F21-01, US-F21-02, US-F21-03, US-F21-04, US-F22-01, US-F22-02, US-F22-03, US-F22-04, US-F22-05, US-F25-01, US-F25-02, US-F25-03, US-F25-04, US-F25-05, US-F28-01, US-F28-02, US-F28-03, US-F28-04, US-F28-05, US-F32-01, US-F32-02, US-F32-03, US-F32-04, US-F32-05 |
| NFR08 | Queue penting yang tertunda lebih dari lima menit menghasilkan alert; failed job memiliki tindak lanjut | US-F26-01, US-F26-02, US-F26-03, US-F26-04, US-F33-01, US-F33-02, US-F33-03, US-F33-04, US-F33-05 |
| NFR09 | Scheduler dievaluasi setiap menit; heartbeat yang tertinggal lebih dari tiga menit menghasilkan alert | US-F33-01, US-F33-02, US-F33-03, US-F33-04, US-F33-05 |
| NFR10 | Target pemulihan produksi RPO maksimum satu jam dan RTO maksimum empat jam wajib dibuktikan melalui drill | US-F34-01, US-F34-02, US-F34-03, US-F34-04, US-F37-01, US-F37-02, US-F37-03 |
| NFR11 | Backup database, media, serta konfigurasi berada di lokasi terpisah dan terenkripsi | US-F34-01, US-F34-02, US-F34-03, US-F34-04 |
| NFR12 | Restore diuji sebelum produksi dan setiap tiga bulan; hasil dan durasi tercatat | US-F34-01, US-F34-02, US-F34-03, US-F34-04, US-F37-01, US-F37-02, US-F37-03 |
| NFR13 | Deployment memakai artefak versi, migration kompatibel, health check, smoke test, dan rencana rollback | US-F36-01, US-F36-02, US-F36-03, US-F36-04, US-F36-05 |
| NFR14 | Cache browser tidak membocorkan data privat saat offline, logout, atau pergantian akun | US-F06-01, US-F06-02, US-F06-03, US-F06-04, US-F06-05, US-F06-06, US-F06-07, US-F06-08, US-F30-01, US-F30-02, US-F30-03, US-F30-04, US-F30-05 |
| NFR15 | Log, metrik, alert, dan incident ID memungkinkan penelusuran tanpa menyalin data pribadi berlebihan | US-F27-01, US-F27-02, US-F27-03, US-F27-04, US-F27-05, US-F33-01, US-F33-02, US-F33-03, US-F33-04, US-F33-05, US-F35-01, US-F35-02, US-F35-03, US-F35-04, US-F35-05 |
| NFR16 | Retensi produksi wajib terkonfigurasi per kelas data; sengketa menahan penghapusan melalui legal hold | US-F29-77, US-F29-78, US-F29-79, US-F29-80 |
| NFR17 | Pembaruan dependency, pemeriksaan secret, dan perbaikan keamanan tercatat dalam proses perubahan | US-F32-01, US-F32-02, US-F32-03, US-F32-04, US-F32-05, US-F36-01, US-F36-02, US-F36-03, US-F36-04, US-F36-05 |
| NFR18 | Aplikasi dapat dioperasikan pada perangkat pelanggan dan kurir yang diuji, termasuk fallback kamera/GPS/peta | US-F03-01, US-F03-02, US-F03-03, US-F03-04, US-F03-05, US-F03-06, US-F10-01, US-F10-02, US-F10-03, US-F10-04, US-F11-01, US-F11-02, US-F11-03, US-F11-04, US-F11-05, US-F11-06, US-F30-01, US-F30-02, US-F30-03, US-F30-04, US-F30-05, US-F37-01, US-F37-02, US-F37-03 |
| NFR19 | Kapasitas database, disk, storage, worker, serta koneksi dipantau dengan ambang alert yang tercatat | US-F33-01, US-F33-02, US-F33-03, US-F33-04, US-F33-05, US-F36-01, US-F36-02, US-F36-03, US-F36-04, US-F36-05 |
| NFR20 | Gangguan vendor harus memiliki timeout, retry terbatas, deduplikasi, dan prosedur pemulihan | US-F17-01, US-F17-02, US-F17-03, US-F17-04, US-F17-05, US-F17-06, US-F18-01, US-F18-02, US-F18-03, US-F18-04, US-F26-01, US-F26-02, US-F26-03, US-F26-04, US-F32-01, US-F32-02, US-F32-03, US-F32-04, US-F32-05, US-F33-01, US-F33-02, US-F33-03, US-F33-04, US-F33-05, US-F35-01, US-F35-02, US-F35-03, US-F35-04, US-F35-05 |

### 5.2 Aturan bisnis

| ID | Ketentuan | Feature terkait |
|---|---|---|
| BR01 | Cabang ditentukan sebelum slot; satu pesanan memiliki satu cabang | F01, F03, F04, F05, F08 |
| BR02 | Cabang pesanan tidak berubah setelah pickup | F05, F07, F12 |
| BR03 | Cakupan, katalog, kalender, kapasitas, dan armada berlaku menurut cabang | F01, F03, F08, F09, F29 |
| BR04 | Konfigurasi awal pickup menggunakan jendela 10.00–12.00 dan 16.00–18.00 WIB, dengan cutoff 90 menit; perubahan berikutnya melalui versi konfigurasi | F04, F08 |
| BR05 | Kapasitas awal satu batch kurir adalah delapan titik dan dua belas unit kantong; barang besar dihitung dua unit; batas kendaraan yang lebih rendah tetap mengikat | F04, F08, F09 |
| BR06 | Pickup tanpa serah terima langsung memerlukan foto lokasi, petunjuk, dan jumlah kantong; label cetak pelanggan tidak diwajibkan | F04, F11, F31 |
| BR07 | Courier tidak membuka kantong; inspeksi dilakukan di cabang | F11, F12 |
| BR08 | Aktual kuantitas mengikuti tarif, minimum, dan pembulatan tersnapshot; perubahan layanan, tarif, atau biaya di luar dasar yang diterima memerlukan persetujuan versi | F04, F12, F13, F16 |
| BR09 | Tarif, alamat, ketentuan, dan aturan yang telah dipakai pesanan tidak berubah akibat penyuntingan master | F01, F03, F04, F05, F12, F13, F28, F29 |
| BR10 | Pekerjaan dapat dimulai sebelum lunas setelah harga sah dan persetujuan selesai | F13, F14 |
| BR11 | Delivery memerlukan seluruh rincian siap, saldo nol, hak delivery, slot, kapasitas, dan penugasan sah | F09, F15, F22, F23 |
| BR12 | Pengingat pembayaran pada 24/48 jam; 72 jam belum lunas pada preferensi delivery menghasilkan wajib ambil cabang | F22 |
| BR13 | Pengambilan cabang memerlukan saldo nol, barang lengkap, penerima, dan bukti | F22, F23 |
| BR14 | Satu pesanan dapat memiliki beberapa rincian layanan dan hanya satu invoice aktif | F04, F12, F13, F14, F15, F16 |
| BR15 | Penyerahan normal menunggu seluruh rincian; pengantaran sebagian tidak diaktifkan | F14, F15, F22, F23 |
| BR16 | Rework pertama dilakukan Operator; rework kedua memerlukan persetujuan Admin | F15 |
| BR17 | Klaim standar dapat diajukan sampai 48 jam setelah penyerahan; kasus di luar periode tetap dapat dicatat melalui bantuan sebagai eskalasi tanpa persetujuan otomatis | F24 |
| BR18 | Semua refund dan kompensasi finansial memerlukan persetujuan Owner serta bukti pelaksanaan | F16, F19, F20, F24, F25 |
| BR19 | Barang yang tidak diambil tetap berada dalam custody; biaya penyimpanan dan pemusnahan otomatis tidak diaktifkan pada rilis ini | F22, F23, F24 |
| BR20 | Lunas hanya berasal dari receipt DOKU terverifikasi atau receipt outlet yang diperiksa petugas berbeda | F16, F17, F18, F19, F20, F21, F22, F25, F32 |
| BR21 | Pembatalan setelah pickup baru menjadi terminal setelah kewajiban custody, pengembalian, dan tagihan yang sah diselesaikan | F05, F07, F23 |
| BR22 | Pembayaran DOKU dan pencatatan Smartlink tidak boleh membuat receipt kedua untuk dana yang sama | F16, F17, F18, F19, F20, F21, F25, F27 |
| BR23 | Urutan kunjungan dari PWA menjadi acuan kerja; membuka Google Maps tidak menandai kunjungan selesai | F09, F10 |
| BR24 | Master terpakai tidak boleh dihapus fisik; penonaktifan tidak mengubah histori | F27, F28, F29 |
| BR25 | Pencabutan akses berlaku pada sesi, API, ekspor, media, dan penugasan terkait | F02, F05, F06, F07, F09, F10, F11, F26, F27, F28, F30, F31, F32 |

### 5.3 Data induk

| Kelompok | User Story CRUD dan pengendalian |
|---|---|
| MD01 | US-F29-01, US-F29-02, US-F29-03, US-F29-04 |
| MD02 | US-F29-05, US-F29-06, US-F29-07, US-F29-08 |
| MD03 | US-F29-09, US-F29-10, US-F29-11, US-F29-12 |
| MD04 | US-F29-13, US-F29-14, US-F29-15, US-F29-16 |
| MD05 | US-F29-17, US-F29-18, US-F29-19, US-F29-20 |
| MD06 | US-F29-21, US-F29-22, US-F29-23, US-F29-24 |
| MD07 | US-F29-25, US-F29-26, US-F29-27, US-F29-28 |
| MD08 | US-F29-29, US-F29-30, US-F29-31, US-F29-32 |
| MD09 | US-F29-33, US-F29-34, US-F29-35, US-F29-36 |
| MD10 | US-F29-37, US-F29-38, US-F29-39, US-F29-40 |
| MD11 | US-F29-41, US-F29-42, US-F29-43, US-F29-44 |
| MD12 | US-F29-45, US-F29-46, US-F29-47, US-F29-48 |
| MD13 | US-F29-49, US-F29-50, US-F29-51, US-F29-52 |
| MD14 | US-F29-53, US-F29-54, US-F29-55, US-F29-56 |
| MD15 | US-F29-57, US-F29-58, US-F29-59, US-F29-60 |
| MD16 | US-F29-61, US-F29-62, US-F29-63, US-F29-64 |
| MD17 | US-F29-65, US-F29-66, US-F29-67, US-F29-68 |
| MD18 | US-F29-69, US-F29-70, US-F29-71, US-F29-72 |
| MD19 | US-F29-73, US-F29-74, US-F29-75, US-F29-76 |
| MD20 | US-F29-77, US-F29-78, US-F29-79, US-F29-80 |
| MD21 | US-F06-01, US-F06-02, US-F06-03, US-F06-04, US-F06-05, US-F06-06, US-F06-07, US-F06-08 |

Pola CRUD umum F28 berlaku bersama validasi khusus F29. MD21 dipenuhi melalui F06 agar pengelolaan akun dan assignment tidak menjadi CRUD bebas terhadap permission. Master terpakai dipertahankan sebagai inactive atau archived; draft yang belum diterbitkan dan tanpa referensi dapat dihapus fisik.

### 5.4 Halaman aplikasi

| Halaman | Feature yang merinci kebutuhan |
|---|---|
| PUB-01 | F01 |
| PUB-02 | F01 |
| PUB-03 | F01 |
| PUB-04 | F01 |
| PUB-05 | F01, F24 |
| PUB-06 | F01 |
| ACC-01 | F02, F06, F30, F32 |
| CUS-01 | F05, F26, F30 |
| CUS-02 | F03, F04, F05, F08, F30, F31 |
| CUS-03 | F05 |
| CUS-04 | F05, F15, F22, F23 |
| CUS-05 | F13 |
| CUS-06 | F16, F17, F19, F22, F31 |
| CUS-07 | F24, F31 |
| CUS-08 | F03 |
| CUS-09 | F02, F06 |
| CUS-10 | F26 |
| ADM-01 | F06, F07, F26, F27, F35 |
| ADM-02 | F07, F11, F12, F13, F14, F15, F20, F22, F23 |
| ADM-03 | F08 |
| ADM-04 | F09, F23 |
| ADM-05 | F19, F20, F21, F33 |
| ADM-06 | F24, F25 |
| ADM-07 | F16, F17, F18, F19, F21, F25, F32, F33 |
| ADM-08 | F28, F29 |
| OPS-01 | F12, F13, F31 |
| OPS-02 | F14 |
| OPS-03 | F15, F31 |
| CUR-01 | F06, F09, F10, F30 |
| CUR-02 | F10, F11, F23, F31 |
| OWN-01 | F07, F27, F37 |
| OWN-02 | F03, F26, F28, F29 |
| OWN-03 | F06, F35 |
| OWN-04 | F28, F29, F36, F37 |
| OWN-05 | F16, F25 |
| OWN-06 | F21, F27 |
| OWN-07 | F32, F33, F34, F35, F36, F37 |

## 6. Rekaman penerimaan

Status awal seluruh User Story dan AC adalah **Belum dikembangkan** dan **Belum diuji**. Jumlah AC adalah jumlah skenario persyaratan, bukan jumlah pengujian yang sudah dijalankan. Workbook menyediakan kolom status, penanggung jawab, hasil, bukti, dan temuan untuk diperbarui selama implementasi.

| Rekaman | Elemen wajib |
|---|---|
| Implementasi User Story | ID, status, penanggung jawab, issue atau PR, versi rilis, catatan perubahan |
| Pengujian AC | ID AC, hasil, penguji, tanggal, versi rilis, bukti, temuan |
| Temuan | ID temuan, ID AC, dampak, severity, pemilik, tindakan, verifikasi ulang |
| UAT | Cakupan peran dan perjalanan, baseline, hasil, temuan terbuka, keputusan, penanggung jawab |
| Peluncuran | Parameter produksi, rilis, backup/restore, dukungan, cabang, rekonsiliasi, dan berita acara |

User Story selesai setelah seluruh AC lulus, pengendalian lintas fungsi relevan terpenuhi, bukti tersimpan, dan temuan yang menghalangi penerimaan terselesaikan. Kelulusan kontrol keuangan, akses, custody, dan recovery tidak digantikan oleh keberhasilan tampilan antarmuka.
