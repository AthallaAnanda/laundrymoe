# Blueprint Implementasi PWA LaundryMoe

> Pembaruan alur harga dan pembayaran: [kontrak terbaru](api/PAYMENTS.md) menjadi acuan untuk harga final otomatis setelah penimbangan, pembayaran hanya DOKU, dan tenggat layanan antar 24 jam sejak seluruh cucian siap. Bagian persetujuan harga, pembayaran outlet, dan batas 72 jam di bawah merupakan rancangan sebelumnya.
## Scheduled Laundry Pickup & Fulfillment Service

**Versi:** 1.0  
**Tanggal:** 9 Oktober 2026  
**Pemilik produk:** LaundryMoe  
**Tujuan:** menjadi acuan desain, pembangunan, rollout, dan pemeliharaan layanan digital LaundryMoe sampai digunakan dalam operasional nyata.

Dokumen ini merupakan rancangan implementasi yang diusulkan. Ia belum menunjukkan bahwa aplikasi, akun vendor, integrasi, atau infrastruktur sudah dibuat. Kebijakan yang belum disahkan ditandai secara eksplisit agar pengembang tidak mengubah rekomendasi menjadi aturan bisnis tanpa keputusan pemilik.

## Ringkasan keputusan

LaundryMoe akan memiliki satu platform web dengan pengalaman pelanggan dan workspace staf sesuai peran. Pelanggan memesan pickup, menerima estimasi, melihat harga final setelah inspeksi, memantau pengerjaan, membayar melalui mekanisme yang berlaku, dan menerima laundry melalui delivery terjadwal atau pengambilan cabang. Branch Admin, Laundry Operator, Courier, dan Owner menggunakan sistem yang sama dengan hak akses berbeda.

Arah implementasi adalah **PHP Laravel, PostgreSQL, Blade, Livewire, Alpine.js, dan Tailwind CSS**, disusun sebagai modular monolith. PWA menambah kemampuan pemasangan, tampilan saat koneksi terputus, dan draft lokal secara selektif. Kapabilitas offline operasional dikembangkan bertahap dan tidak menjadi dasar konfirmasi pembayaran atau reservasi kapasitas.

**Smartlink belum menyediakan endpoint yang dapat digunakan.** Pada tahap awal, Smartlink tetap menjadi pencatat transaksi outlet dan pembayaran, sedangkan PWA mengelola order serta proses pemenuhannya. Branch Admin mencatat referensi dan melakukan rekonsiliasi manual. Keputusan mempertahankan Smartlink, mengintegrasikannya jika endpoint tersedia, atau membangun POS sendiri tetap terbuka.

Vendor awal yang diusulkan adalah Google Maps Platform untuk lokasi dan kebutuhan routing bertahap, WhatsApp Business Platform resmi untuk pesan otomatis jika sudah siap, dan Cloudflare R2 untuk foto privat. Midtrans menjadi kandidat pembayaran langsung pada fase berikutnya. Aktivasi gateway langsung tidak menjadi syarat peluncuran PWA dengan pembayaran manual yang terverifikasi.

## Daftar isi

1. [Landasan, klasifikasi keputusan, dan ruang lingkup](#1-landasan-klasifikasi-keputusan-dan-ruang-lingkup)
2. [Pengguna, akses, dan model operasional](#2-pengguna-akses-dan-model-operasional)
3. [Struktur halaman dan navigasi](#3-struktur-halaman-dan-navigasi)
4. [Spesifikasi halaman dan pengalaman pengguna](#4-spesifikasi-halaman-dan-pengalaman-pengguna)
5. [Katalog fitur dan acceptance criteria](#5-katalog-fitur-dan-acceptance-criteria)
6. [Alur end-to-end dan pengecualian](#6-alur-end-to-end-dan-pengecualian)
7. [Aturan bisnis dan status](#7-aturan-bisnis-dan-status)
8. [Arsitektur dan pembagian modul](#8-arsitektur-dan-pembagian-modul)
9. [Tech stack dan pilihan database](#9-tech-stack-dan-pilihan-database)
10. [Model data dan rancangan penyimpanan](#10-model-data-dan-rancangan-penyimpanan)
11. [Kontrak API, event, dan konsistensi](#11-kontrak-api-event-dan-konsistensi)
12. [Integrasi vendor dan rekonsiliasi Smartlink](#12-integrasi-vendor-dan-rekonsiliasi-smartlink)
13. [Perilaku PWA dan desain antarmuka](#13-perilaku-pwa-dan-desain-antarmuka)
14. [Keamanan, deployment, dan pemeliharaan](#14-keamanan-deployment-dan-pemeliharaan)
15. [Pengujian dan penerimaan operasional](#15-pengujian-dan-penerimaan-operasional)
16. [Roadmap, KPI, biaya, dan decision log](#16-roadmap-kpi-biaya-dan-decision-log)
17. [Panduan implementasi untuk agentic AI](#17-panduan-implementasi-untuk-agentic-ai)
18. [Paket diagram, prompt LLM, dan PlantUML](#18-paket-diagram-prompt-llm-dan-plantuml)
19. [Daftar referensi](#19-daftar-referensi)
20. [Glosarium](#20-glosarium)

## Daftar tabel

Tabel 1. Klasifikasi keputusan; Tabel 2. Peran dan cakupan; Tabel 3. Matriks akses; Tabel 4. Halaman publik dan pelanggan; Tabel 5. Halaman operasional; Tabel 6. Modul fitur; Tabel 7. Pengecualian; Tabel 8. Aturan bisnis; Tabel 9. Dimensi status; Tabel 10. Transisi kritis; Tabel 11. Modul arsitektur; Tabel 12. Tech stack; Tabel 13. Database; Tabel 14. Kamus data utama; Tabel 15. Relasi dan kardinalitas; Tabel 16. Endpoint pelanggan; Tabel 17. Endpoint staf; Tabel 18. Event domain; Tabel 19. Pembagian sumber data; Tabel 20. Vendor; Tabel 21. Matriks cache; Tabel 22. Sasaran operasional; Tabel 23. Skenario pengujian; Tabel 24. Roadmap; Tabel 25. KPI; Tabel 26. Komponen biaya; Tabel 27. Decision log; Tabel 28. Traceability; Tabel 29. Daftar diagram; Tabel 30. Referensi; Tabel 31. Glosarium.

## Daftar gambar

Gambar 1. C4 System Context; Gambar 2. C4 Container; Gambar 3. Batas modul; Gambar 4. BPMN Level 1 dan pendamping aktivitas; Gambar 5. BPMN Level 2 dan pendamping aktivitas; Gambar 6. Sequence reservasi order; Gambar 7. Sequence inspeksi dan persetujuan; Gambar 8. Sequence rekonsiliasi manual; Gambar 9. State lifecycle order; Gambar 10. State penyerahan dan kelayakan delivery; Gambar 11. ER konseptual; Gambar 12. Skema order dan harga; Gambar 13. Skema penjadwalan dan operasi; Gambar 14. Skema pembayaran, rekonsiliasi, dan klaim; Gambar 15. UML Deployment; Gambar 16. Sequence pembayaran gateway masa depan.

Gambar dalam versi ini disediakan sebagai spesifikasi, prompt visual, dan kode sumber diagram pada Bab 18. Visual belum digenerate. Nomor gambar mengacu pada diagram yang harus dirender, bukan tangkapan layar aplikasi yang sudah berjalan.

## 1. Landasan, klasifikasi keputusan, dan ruang lingkup

### 1.1 Dasar informasi

Rancangan berangkat dari dokumen usulan service dan konteks analisis lanjutan yang diberikan pengguna, serta keputusan percakapan tanggal 9 Oktober 2026. Dokumen sumber menjelaskan empat cabang di Surabaya dan sekitarnya, harga yang dapat berbeda per cabang, tiga role operasional cabang, armada internal, harga final setelah inspeksi, dan penggunaan Smartlink sementara.

BMC As-Is dan To-Be merupakan konteks model bisnis. Spesifikasi teknis ini terutama mengambil aturan rinci dari dokumen teks dan keputusan pengguna. Harga promo terdahulu tidak dijadikan tarif produksi tanpa master harga yang disahkan.

### 1.2 Klasifikasi keputusan

Tabel 1 membedakan fakta rancangan yang telah dipilih dari usulan teknis dan kebijakan yang masih terbuka.

**Tabel 1. Klasifikasi keputusan**

| Label | Makna | Contoh |
|---|---|---|
| Ditetapkan | Keputusan pengguna atau baseline proses yang telah dipilih | Smartlink direkonsiliasi manual; satu order satu cabang |
| Rekomendasi | Pilihan implementasi yang diusulkan dalam blueprint | Laravel dan PostgreSQL; modular monolith |
| Pilot | Nilai awal yang harus diuji dan dapat berubah | Cut-off 90 menit; delapan titik dan dua belas unit kantong |
| Terbuka | Memerlukan keputusan sebelum fungsi terkait diluncurkan | Tarif antar-jemput; ambang harga material; batas refund |

Dokumen sumber berbeda dalam menyebut batas klaim: ada bagian yang menetapkan 48 jam dan ada katalog yang menandainya sebagai rekomendasi. Blueprint menggunakan **48 jam sebagai usulan awal yang perlu pengesahan**, berlaku setelah penyerahan berhasil baik delivery maupun pengambilan cabang. Batas penyimpanan tujuh dan tiga puluh hari juga belum menjadi kebijakan aktif.

### 1.3 Ruang lingkup produk

Platform mencakup pelanggan, katalog, alamat, cakupan, order, kapasitas, pickup, inspeksi, produksi, QC, pembayaran terverifikasi, delivery, klaim, audit, dan laporan layanan. Layanan self-service tetap dapat dipublikasikan sebagai informasi cabang; pemesanan pickup tidak otomatis berarti memesan penggunaan mesin self-service. Katalog yang dapat dipesan melalui antar-jemput harus diaktifkan per cabang.

POS lengkap, pembukuan usaha, persediaan bahan, penggajian, dan pengadaan dapat dikembangkan kemudian jika dipilih. Sistem awal menyimpan data transaksi yang diperlukan untuk pemenuhan dan rekonsiliasi, tetapi pelaporan layanan tidak boleh disajikan sebagai laporan keuangan lengkap.

### 1.4 Prinsip produk

Pelanggan hanya mengisi informasi yang dapat diketahuinya sebelum pickup. Berat final ditentukan di cabang. Sistem menyediakan satu nomor order meskipun beberapa layanan dikerjakan terpisah. Staf melihat tindakan yang relevan dengan pekerjaan dan aksesnya. Perubahan sensitif harus dapat ditelusuri. PWA tetap dapat digunakan sebagai website tanpa pemasangan.

## 2. Pengguna, akses, dan model operasional

### 2.1 Pengguna

Tabel 2 menyatakan tanggung jawab, bukan jumlah orang yang harus direkrut. Seorang pegawai dapat memiliki beberapa role pada cabang tertentu.

**Tabel 2. Peran dan cakupan**

| Role | Tanggung jawab | Cakupan data |
|---|---|---|
| Customer | Memesan, menyetujui perubahan, melihat tagihan, membayar, menerima, mengajukan klaim | Akun dan order sendiri |
| Branch Admin | Administrasi order, kapasitas, dispatcher, komunikasi, transaksi, rekonsiliasi, klaim | Cabang yang ditugaskan |
| Laundry Operator | Intake, inspeksi, penetapan rincian berdasarkan katalog, pengerjaan, QC, pengemasan | Job dan order operasional cabang |
| Courier | Pickup, delivery, bukti, dan pelaporan kendala | Kunjungan yang ditugaskan |
| Owner | Konfigurasi, akses staf, kinerja lintas cabang, eskalasi | Seluruh cabang sesuai permission |

### 2.2 Matriks permission

Tabel 3 menjadi baseline otorisasi server. Menyembunyikan tombol hanya membantu UX dan tidak menggantikan pemeriksaan akses di backend.

**Tabel 3. Matriks akses**

| Tindakan | Customer | Courier | Operator | Branch Admin | Owner |
|---|---|---|---|---|---|
| Melihat order | Milik sendiri | Penugasan aktif | Cabang, data operasional | Cabang | Semua cabang |
| Membuat order digital | Ya | Tidak | Tidak | Atas nama pelanggan dengan persetujuan | Ya jika diberi permission |
| Mengubah alamat sebelum cutoff | Order sendiri, tervalidasi ulang | Tidak | Tidak | Ya, diaudit | Ya |
| Mengatur katalog, harga, cakupan | Tidak | Tidak | Tidak | Sesuai delegasi | Ya |
| Mengatur slot, batch, kurir | Tidak | Tidak | Tidak | Cabang | Semua |
| Mengambil dan menyerahkan barang | Menerima/menyerahkan | Penugasan | Penerimaan internal | Pengambilan cabang | Sesuai role operasional |
| Mencatat inspeksi | Tidak | Tidak | Cabang | Cabang | Sesuai permission |
| Mengubah harga di luar katalog | Tidak | Tidak | Tidak | Dengan alasan | Ya |
| Menyetujui perubahan harga material | Milik sendiri | Tidak | Tidak | Merekam persetujuan manual dengan bukti | Sama dengan admin |
| Memperbarui produksi/QC | Tidak | Tidak | Cabang | Cabang | Sesuai permission |
| Memverifikasi pembayaran | Tidak | Tidak | Tidak | Cabang | Ya |
| Menyetujui refund | Tidak | Tidak | Tidak | Dalam batas nominal | Di atas batas nominal |
| Mengajukan klaim | Milik sendiri | Catatan kendala | Catatan kendala | Tiket bantuan pelanggan | Eskalasi |
| Mengelola staf/akses | Tidak | Tidak | Tidak | Hanya jika didelegasikan | Ya |

Role aktif dan cabang aktif ditampilkan jelas pada workspace staf. Pergantian role tidak boleh menambah permission yang tidak dimiliki. Courier kehilangan akses penuh ke alamat dan foto penugasan lama setelah kebutuhan operasional berakhir, sesuai retensi yang disahkan. Owner tidak otomatis menjadi penanda terima barang tanpa permission dan bukti yang sesuai.

### 2.3 Identitas dan login

Rekomendasi pelanggan: nomor telepon sebagai identitas utama, nama, dan email opsional. OTP hanya diluncurkan setelah kanal resmi dan biaya siap. Jika pilot memerlukan alternatif, gunakan password dan proses pemulihan yang jelas, lalu tandai nomor belum terverifikasi; jangan meniru keberhasilan OTP. Login staf memakai akun yang dibuat Owner, password, dan MFA untuk Owner serta akun yang memverifikasi transaksi bila memungkinkan. Pengguna tidak dapat mendaftarkan dirinya sebagai staf.

Sesi menggunakan cookie secure dan HttpOnly pada origin yang sama. Nomor dinormalisasi ke format internasional, tetapi nomor tersebut tetap harus diverifikasi sebelum dianggap terkonfirmasi.

## 3. Struktur halaman dan navigasi

### 3.1 Sitemap pelanggan

Halaman publik menjelaskan layanan, kemudian mengarahkan pelanggan ke Pesan Jemput. Tabel 4 menggunakan path sebagai rancangan route, bukan URL yang sudah tersedia.

**Tabel 4. Halaman publik dan pelanggan**

| ID | Halaman / route | Isi utama | Tindakan |
|---|---|---|---|
| PUB-01 | Beranda `/` | Nilai layanan, cara kerja singkat, cakupan, CTA | Pesan Jemput; cek layanan |
| PUB-02 | Layanan `/layanan` | Kiloan/satuan yang aktif, dasar harga, waktu, batas layanan | Pilih lokasi untuk harga |
| PUB-03 | Cabang `/cabang` | Daftar cabang, jam, cakupan, kontak | Cek alamat; petunjuk cabang |
| PUB-04 | Cara kerja `/cara-kerja` | Estimasi, inspeksi, pembayaran, penyerahan | Mulai pesanan |
| PUB-05 | Bantuan `/bantuan` | FAQ dan kontak cabang | Hubungi bantuan |
| PUB-06 | Ketentuan `/ketentuan` dan `/privasi` | Aturan yang disahkan dan penggunaan data | Baca sebelum konfirmasi |
| ACC-01 | Masuk/daftar `/masuk` | Identitas dan autentikasi | Masuk; verifikasi; pemulihan |
| CUS-01 | Beranda akun `/app` | Order aktif, tindakan perlu perhatian | Pesan Jemput; buka order |
| CUS-02 | Wizard `/app/pesan` | Alamat, layanan, kantong, instruksi, slot, ringkasan | Simpan draft; konfirmasi |
| CUS-03 | Pesanan `/app/pesanan` | Aktif dan riwayat; filter sederhana | Buka detail; pesan ulang |
| CUS-04 | Detail `/app/pesanan/{id}` | Timeline, estimasi, harga final, tagihan, bukti | Setujui; bayar; ubah penyerahan; bantuan |
| CUS-05 | Perubahan `/app/pesanan/{id}/persetujuan` | Perbandingan versi dan dampak | Setujui; tolak; hubungi admin |
| CUS-06 | Tagihan `/app/pesanan/{id}/tagihan` | Rincian dan referensi POS, instruksi pembayaran | Ikuti metode pembayaran; kirim bukti jika relevan |
| CUS-07 | Klaim `/app/pesanan/{id}/klaim` | Kategori, item/line, deskripsi, foto | Ajukan; lihat balasan |
| CUS-08 | Alamat `/app/alamat` | Alamat tersimpan dan patokan | Tambah/edit; pilih utama |
| CUS-09 | Akun `/app/akun` | Profil, keamanan, preferensi, sesi | Ubah; keluar |
| CUS-10 | Notifikasi `/app/notifikasi` | Perubahan penting dan deep link | Buka tindakan terkait |

### 3.2 Sitemap staf

Workspace dapat dibangun sebagai beberapa tampilan dalam satu aplikasi. Detail order dibagi menjadi tab agar data tidak diduplikasi pada halaman terpisah.

**Tabel 5. Halaman operasional**

| ID | Workspace / halaman | Fokus |
|---|---|---|
| ADM-01 | `/staff/dashboard` | Ringkasan cabang dan tindakan tertunda |
| ADM-02 | `/staff/orders` dan `/{id}` | Pencarian, filter, detail, persetujuan, exception |
| ADM-03 | `/staff/slots` | Jadwal, cutoff, kapasitas, penutupan sementara |
| ADM-04 | `/staff/batches` dan `/{id}` | Kunjungan, urutan, kapasitas, kurir, penguncian |
| ADM-05 | `/staff/reconciliation` | Entri POS, referensi, pembayaran, selisih |
| ADM-06 | `/staff/claims` dan `/{id}` | Investigasi, keputusan, pelaksanaan, eskalasi |
| OPS-01 | `/ops/intake` dan `/{order}` | Penerimaan, berat, jumlah, kondisi, harga |
| OPS-02 | `/ops/jobs` dan `/{id}` | Antrean dan status per service line |
| OPS-03 | `/ops/qc` | Checklist, rework, pengemasan |
| CUR-01 | `/courier/today` | Batch aktif, kunjungan berikut, progres |
| CUR-02 | `/courier/stops/{id}` | Alamat, instruksi, navigasi, bukti, kendala |
| OWN-01 | `/owner/dashboard` | KPI lintas cabang |
| OWN-02 | `/owner/branches` | Cabang, cakupan, kalender, kemampuan layanan |
| OWN-03 | `/owner/catalog` | Layanan, tarif cabang, versi, masa berlaku |
| OWN-04 | `/owner/staff` | Akun, role, cabang, penonaktifan |
| OWN-05 | `/owner/policies` | Cutoff, kapasitas, batas klaim/refund, pesan |
| OWN-06 | `/owner/reports` dan `/owner/audit` | Ekspor operasional dan audit terbatas |

Navigasi pelanggan yang diusulkan: Beranda, Pesanan, Bantuan, Akun. Pesan Jemput menjadi CTA utama. Courier menggunakan navigasi Tugas dan Akun. Branch Admin, Operator, dan Owner memakai sidebar yang diturunkan dari permission. Halaman login dapat sama, lalu sistem memilih workspace yang sesuai.

## 4. Spesifikasi halaman dan pengalaman pengguna

### 4.1 Beranda, katalog, dan cabang

Beranda menampilkan manfaat antar-jemput, tombol Pesan Jemput, penjelasan tiga tahap, dan informasi bahwa harga awal adalah estimasi. Nama, logo, dan tagline digunakan secukupnya. Tarif cabang hanya ditampilkan setelah cabang diketahui; katalog umum menyatakan bahwa harga mengikuti cabang dan layanan.

Katalog menyimpan dasar tagihan: per kilogram, per item, atau paket. Tarif paket mesin self-service tidak boleh digunakan sebagai tarif antar-jemput tanpa keputusan. Ketersediaan layanan, estimasi selesai, minimum berat/biaya, biaya pickup dan delivery, serta biaya barang besar harus berasal dari konfigurasi yang disahkan. Jika alamat belum diketahui, pengguna dapat membaca layanan tanpa menerima estimasi final cabang.

### 4.2 Wizard Pesan Jemput

1. **Alamat:** pilih alamat atau tambah alamat, tetapkan pin, kontak penerima/penyerah, patokan, lalu cek cakupan.
2. **Layanan:** pilih layanan yang dapat dikerjakan cabang. Isi perkiraan berat atau item bila diketahui. Jumlah kantong dan barang besar digunakan untuk kapasitas. Perkiraan berat tidak diwajibkan jika pelanggan tidak tahu; tampilkan tarif satuan dan jelaskan keterbatasan estimasi.
3. **Instruksi:** pilih langsung, dititipkan, atau tanpa serah terima. Mode tanpa serah terima meminta foto lokasi, petunjuk, jumlah kantong, serta konfirmasi kemasan tertutup. Tidak meminta label cetak pelanggan.
4. **Slot:** tampilkan jendela pickup yang masih layak berdasarkan cabang, layanan, cutoff, kapasitas, dan tanggal.
5. **Ringkasan:** tampilkan alamat, cabang, layanan, perkiraan, biaya yang diketahui, kebijakan harga final, metode penyerahan yang diinginkan, dan ketentuan. Pelanggan dapat kembali mengedit sebelum konfirmasi.
6. **Konfirmasi:** backend memvalidasi ulang semua data. Order yang berhasil memiliki nomor dan slot terkonfirmasi. Jika kapasitas sudah habis, tampilkan alternatif dan pertahankan isian.

Masuk akun diminta sebelum konfirmasi final, bukan wajib sebelum membaca layanan. Draft lokal menyimpan sedikit data dan tidak dianggap reservasi. Angka estimasi yang ditampilkan mengikuti input pelanggan; hindari satu total palsu ketika berat belum diketahui. Promo atau langganan belum dimasukkan tanpa kebijakan bisnis tambahan.

### 4.3 Detail pesanan pelanggan

Komponen inti: nomor order, cabang, status ringkas, tindakan utama, slot pickup, ringkasan layanan, timeline, estimasi selesai, harga versi aktif, pembayaran, metode penyerahan, dan bantuan. Tindakan utama mengikuti keadaan: menunggu pickup, perlu persetujuan, menunggu verifikasi pembayaran, atau wajib ambil cabang.

Timeline pelanggan merangkum Pesanan diterima, Menuju pickup, Diambil, Tiba di cabang, Menunggu persetujuan bila relevan, Diproses, Selesai, Dijadwalkan kirim, Dalam pengantaran, dan Diserahkan. Detail tahapan mesin tetap internal. Status tertunda menyebut alasan dan langkah berikutnya. Live GPS bukan janji MVP; tracking awal berupa status dan estimasi yang diketahui.

Harga final menampilkan service line, berat/jumlah aktual, harga satuan snapshot, biaya tambahan, total, dan perubahan dari estimasi. Halaman persetujuan menyatakan versi yang disetujui, perubahan layanan/harga/waktu, serta konsekuensi penolakan. Penolakan setelah pickup membuka penanganan admin dan pengembalian barang; barang tidak boleh dianggap sudah kembali hanya karena order dibatalkan.

Tagihan menampilkan bahwa status manual dapat menunggu verifikasi. Bukti pembayaran pelanggan bukan konfirmasi lunas. Aplikasi tidak menyediakan tombol yang membuat pengguna sendiri menandai lunas. Instruksi dan tautan pembayaran manual diisi admin dari mekanisme yang benar-benar tersedia.

### 4.4 Branch Admin

Dashboard memprioritaskan slot hampir penuh, pickup gagal, inspeksi belum selesai, persetujuan tertunda, selesai belum lunas, rekonsiliasi berbeda, delivery gagal, dan klaim perlu keputusan. Daftar order memiliki pencarian nomor/nama, tanggal, status, layanan, batch, pembayaran, dan urgensi.

Detail order memiliki tab Ringkasan, Pickup, Inspeksi/Harga, Pengerjaan, Pembayaran/POS, Penyerahan, Klaim, dan Riwayat. Tab disaring permission. Pengubahan harga manual, perpindahan jadwal setelah rute terkunci, koreksi pembayaran, dan pembatalan meminta alasan. Tidak ada tombol ubah semua status bebas tanpa pemeriksaan transisi.

Halaman batch menampilkan jumlah titik, unit kantong, kapasitas, pickup/delivery, kurir, dan urutan. Batch campuran harus mempertimbangkan beban kendaraan sepanjang rute: delivery mengurangi muatan, pickup menambah muatan. Angka delapan titik dan dua belas unit adalah usulan pilot; sistem mendukung pengaturan per kurir/kendaraan dan pengecualian beralasan.

### 4.5 Laundry Operator

Intake dimulai dengan memilih order hasil pickup, mencocokkan jumlah kantong, dan mencatat ketidaksesuaian. Operator memasukkan berat kiloan, jumlah item satuan, layanan, kondisi khusus bila ditemukan, serta foto kondisi ketika wajib. Hasilnya membentuk line dan versi harga. Harga luar katalog meminta admin.

Antrean job menunjukkan label internal, layanan, catatan, deadline, dan tahap berikutnya. Identitas internal dapat menggunakan kode/label cabang setelah intake; larangan label cetak berlaku pada kewajiban pelanggan saat pickup. QC memakai checklist relevan seperti hasil sesuai layanan, kering sesuai kebutuhan, tidak tertukar, dan kemasan lengkap. Checklist berbeda menurut layanan; jangan menyatakan proses penyetrikaan untuk seluruh layanan.

### 4.6 Courier

Courier melihat kunjungan yang ditugaskan, tipe pickup/delivery, kontak, pin, patokan, foto lokasi, jumlah kantong, dan catatan. Tindakan utama: buka navigasi, hubungi pihak terkait, mulai kunjungan, catat berhasil atau gagal. Courier tidak melihat seluruh riwayat pelanggan, nominal refund, atau foto klaim yang tidak diperlukan.

Bukti pickup memuat foto, jumlah kantong, waktu, lokasi jika diizinkan, metode, pihak penyerah bila relevan, dan ketidaksesuaian. Bukti delivery memuat penerima, jumlah kemasan, foto bukti sesuai kebijakan, waktu, lokasi, serta catatan. GPS yang ditolak atau tidak akurat menghasilkan alasan dan review, bukan koordinat rekaan. Tidak melakukan background GPS kontinu dalam MVP.

### 4.7 Owner, bantuan, dan klaim

Owner melihat perbandingan cabang, backlog, keterlambatan, selesai belum lunas, dan kualitas rekonsiliasi. Konfigurasi memiliki effective date dan jejak perubahan agar tarif baru tidak menimpa order lama. Penonaktifan staf mencabut sesi dan penugasan yang perlu dialihkan.

Klaim pelanggan meminta kategori, line/item terkait bila dapat diidentifikasi, deskripsi, dan bukti sesuai kategori. Status tiket: Diajukan, Ditinjau, Perlu informasi, Disetujui/Ditolak, Dalam penyelesaian, Selesai. Refund selesai hanya setelah bukti pelaksanaan tersedia. Riwayat serah terima order tetap utuh meskipun klaim terbuka.

## 5. Katalog fitur dan acceptance criteria

### 5.1 Katalog implementasi

MVP di sini berarti versi terkecil yang layak digunakan secara nyata. Ia tetap mencakup keamanan, backup, audit, dan penanganan pengecualian yang diperlukan operasional.

**Tabel 6. Modul fitur**

| ID | Fitur | MVP operasional | Pengembangan berikutnya |
|---|---|---|---|
| F01 | Identitas dan akses | Akun, login, recovery, role/cabang, sesi | OTP resmi jika belum siap; MFA diperluas |
| F02 | Profil dan alamat | Kontak, pin, patokan, instruksi | Alamat berulang dan preferensi |
| F03 | Katalog dan harga | Tarif aktif per cabang, satuan, snapshot | Promo/langganan jika dipilih |
| F04 | Cakupan dan cabang | Seleksi cabang deterministik, pengecualian admin | PostGIS polygon dan evaluasi kapasitas lebih rinci |
| F05 | Slot dan kapasitas | Cutoff, kuota, reservasi atomik, reschedule | Perkiraan kapasitas produksi lebih rinci |
| F06 | Order | Parent order, line, timeline, persetujuan versi | Order berulang |
| F07 | Batch dan rute | Kelompok wilayah, urutan manual, kurir | Rute otomatis setelah data pilot |
| F08 | Pickup dan bukti | Langsung/titipan/unattended, bukti, gagal | Draft bukti offline tersinkronisasi |
| F09 | Intake dan harga final | Timbang/hitung, kondisi, versi harga | Integrasi perangkat jika dibutuhkan |
| F10 | Produksi dan QC | Job per line, log, rework, kemasan | Penjadwalan mesin dan persediaan |
| F11 | Pembayaran/POS | Referensi Smartlink, verifikasi, rekonsiliasi | Midtrans atau adapter POS yang dipilih |
| F12 | Penyerahan | Semua line siap, lunas, jadwal, bukti, ambil cabang | Split delivery berbiaya setelah kebijakan disahkan |
| F13 | Notifikasi | Inbox PWA dan proses kontak manual | WhatsApp otomatis/web push |
| F14 | Klaim | Tiket, bukti, keputusan, eskalasi, pelaksanaan | Otomasi refund yang didukung vendor |
| F15 | Konfigurasi dan audit | Harga, kapasitas, role, kebijakan, jejak sensitif | Analitik operasional lebih rinci |
| F16 | PWA dan operasional teknis | Installable, fallback offline, deploy, monitoring, restore | Offline kurir lebih luas bila terbukti perlu |

### 5.2 User story dan kriteria penerimaan inti

**US-01, Customer:** Sebagai pelanggan, saya ingin memastikan alamat dilayani agar saya dapat memilih jadwal yang benar. Given alamat di luar seluruh cakupan, when pemeriksaan alamat dilakukan, then server tidak membuat reservasi dan menawarkan bantuan atau lokasi alternatif. Given dua cabang layak, when pemilihan dilakukan, then aturan prioritas dan cabang terpilih terlihat serta tercatat.

**US-02, Customer:** Sebagai pelanggan, saya ingin mengonfirmasi pickup tanpa kehilangan data ketika slot penuh. Given satu kapasitas tersisa dan dua request bersamaan, when keduanya mengonfirmasi, then hanya satu reservasi berhasil. Given request yang sama dikirim ulang dengan idempotency key yang sama, when diproses, then hasil order yang sama dikembalikan tanpa order kedua.

**US-03, Courier:** Sebagai kurir, saya ingin mencatat bukti pickup agar perpindahan barang dapat ditelusuri. Given kunjungan ditugaskan kepada kurir lain, when saya mengirim bukti, then server menolak. Given pickup unattended dan foto wajib belum terunggah, when saya menyelesaikan pickup, then sistem menahan konfirmasi dan menjelaskan bukti yang kurang.

**US-04, Operator:** Sebagai operator, saya ingin mencatat hasil aktual agar tagihan sesuai layanan. Given line kiloan, when inspeksi disimpan, then berat valid dan tarif snapshot diperlukan. Given kondisi khusus ditemukan, when inspeksi diajukan, then foto dan catatan kondisi wajib. Given hasil inspeksi berubah material, when versi diterbitkan, then pengerjaan terkait tertahan sampai persetujuan sah.

**US-05, Customer:** Sebagai pelanggan, saya ingin menyetujui rincian yang tepat agar perubahan tidak diterapkan diam-diam. Given versi harga v2 sudah digantikan v3, when saya menyetujui v2, then server menolak sebagai konflik dan menampilkan v3. Given saya menolak setelah pickup, when keputusan diterima, then admin memperoleh tugas penyesuaian/pengembalian tanpa menghilangkan catatan penguasaan barang.

**US-06, Branch Admin:** Sebagai admin, saya ingin memverifikasi pembayaran berdasarkan transaksi outlet. Given bukti pelanggan ada tetapi transaksi belum terverifikasi, when bukti diunggah, then order tetap belum lunas. Given referensi POS sudah terpakai untuk order berbeda pada outlet yang sama, when disimpan, then sistem menolak duplikasi dan membuka pemeriksaan.

**US-07, Operator:** Sebagai operator, saya ingin memastikan seluruh line siap sebelum kemasan diserahkan. Given satu dari tiga line belum lolos QC, when order diajukan siap kirim, then tindakan ditolak. Given rework kedua, when dimulai, then diperlukan persetujuan Branch Admin dan estimasi diperbarui jika berubah.

**US-08, Branch Admin:** Sebagai admin, saya ingin sistem mencegah pengiriman order yang belum layak. Given semua line siap tetapi belum lunas, when dimasukkan batch delivery, then server menolak. Given pelunasan terverifikasi setelah batas 72 jam tanpa pelunasan sah sebelum batas, when status diperbarui, then hak delivery tidak otomatis pulih; pelanggan tetap mengambil di cabang atau memperoleh pengecualian beralasan sesuai kebijakan.

**US-09, Customer:** Sebagai pelanggan, saya ingin mengajukan masalah setelah menerima barang. Given order telah diserahkan dan masih dalam batas klaim yang disahkan, when klaim lengkap diajukan, then tiket dibuat tanpa menghapus status penyerahan. Given refund disetujui namun belum ditransfer, when tiket dilihat, then sistem tidak menampilkan refund selesai.

**US-10, Owner:** Sebagai pemilik, saya ingin membatasi akses antar cabang. Given admin cabang A memakai ID order cabang B, when membaca atau mengubah melalui URL/API, then server menolak dan tidak membocorkan data. Given tarif berubah, when order historis dibuka, then rincian harga snapshot dan versi persetujuannya tetap sama.

## 6. Alur end-to-end dan pengecualian

### 6.1 Alur normal

Customer menentukan alamat. Sistem memeriksa cakupan, kemampuan layanan, dan prioritas cabang sebelum menampilkan slot. Setelah pelanggan meninjau rincian, backend mengonfirmasi order dan reservasi dalam transaksi database. Branch Admin membentuk batch dan menugaskan kurir. Courier mengambil barang dan mencatat bukti. Operator menerima kantong, mencatat aktual, dan menetapkan versi harga final.

Jika ada perubahan material, pelanggan menyetujui versi yang diterbitkan. Jika sesuai dasar harga yang sebelumnya disepakati, dasar persetujuan awal direkam dan tidak diminta respons tambahan. Setelah itu, pengerjaan serta pencatatan transaksi/pemantauan pembayaran dapat berjalan paralel. QC dilakukan per job; kesiapan order menunggu seluruh line.

Setelah seluruh line lolos QC dan dikemas, waktu `ready_at` disimpan. Jika pelanggan memilih ambil cabang, serah terima memerlukan lunas dan bukti. Jika memilih delivery, order hanya dapat dijadwalkan setelah lunas dan masih berhak delivery. Saat serah terima berhasil, `handed_over_at` dicatat dan order selesai. Klaim dikelola sebagai lifecycle tiket terpisah.

### 6.2 Pembayaran tertunda

Pada order siap tetapi belum lunas, pelanggan melihat tindakan pembayaran. Pengingat 24 dan 48 jam dihitung dari `ready_at`. Pada 72 jam, order berpreferensi delivery yang belum lunas berubah menjadi wajib ambil cabang. Pelanggan yang sejak awal memilih ambil cabang tetap perlu melunasi, tetapi tidak dihitung mengalami kehilangan hak delivery. Deadline disimpan sebagai snapshot kebijakan order, bukan dihitung ulang menggunakan konfigurasi baru setiap kali halaman dibuka.

Rekomendasi penanganan verifikasi terlambat: catat `paid_at` yang terbukti di outlet serta `verified_at` di PWA. Jika pembayaran sebenarnya terjadi sebelum batas namun baru dicatat kemudian, admin dapat mengoreksi kelayakan dengan bukti dan audit. Bukti unggahan yang belum diperiksa tidak otomatis menunda deadline. Scheduler melakukan pemeriksaan ulang di bawah lock dan tidak mengubah order lunas menjadi wajib ambil.

### 6.3 Katalog pengecualian

Tabel 7 menetapkan pemulihan, bukan hanya pesan error. Setiap kendala memiliki pihak yang harus menindaklanjuti.

**Tabel 7. Pengecualian**

| ID | Kondisi | Respons sistem | Pemulihan / penanggung jawab |
|---|---|---|---|
| EX01 | Alamat di luar cakupan | Konfirmasi ditolak | Alternatif alamat / bantuan admin |
| EX02 | Slot habis saat konfirmasi | Konflik; draft dipertahankan | Pilih slot lain |
| EX03 | Kurir/pelanggan tidak menemukan barang | Stop gagal, alasan dan attempt | Admin reschedule; pelanggan memperbaiki instruksi |
| EX04 | GPS/kamera tidak tersedia | Jelaskan izin dan fallback | Catatan/bukti alternatif yang ditinjau admin |
| EX05 | Kantong berbeda saat intake | Intake ditandai discrepant | Admin memeriksa bukti sebelum penetapan |
| EX06 | Persetujuan tidak dijawab | Line/order yang terdampak tetap tertahan | Pengingat dan kontak admin; batas respons terbuka |
| EX07 | Perubahan ditolak setelah pickup | Disposition barang wajib diselesaikan | Ubah layanan atau return-to-customer beralasan |
| EX08 | Mesin bermasalah | Job ditahan; ETA direvisi | Antrean internal cabang; tidak otomatis pindah cabang |
| EX09 | QC gagal | Job masuk rework | Operator sekali; admin untuk kedua |
| EX10 | Belum lunas setelah siap | Delivery diblokir | Pengingat; 72 jam menjadi wajib ambil |
| EX11 | Data Smartlink berbeda | Rekonsiliasi discrepancy | Admin koreksi berdasarkan sumber; owner bila sensitif |
| EX12 | Delivery gagal | Attempt gagal; order belum selesai | Barang kembali cabang; jadwal baru dan biaya sesuai kebijakan |
| EX13 | Upload bukti gagal | Bukti pending; tidak klaim berhasil | Retry manual, online fallback, kontak admin |
| EX14 | Vendor pesan gagal | Notifikasi gagal tercatat | Inbox PWA tetap tersedia; admin dapat menghubungi |
| EX15 | Klaim kehilangan/kerusakan | Tiket dan bukti dipertahankan | Investigasi/eskalasi; tidak menjanjikan kompensasi otomatis |

## 7. Aturan bisnis dan status

### 7.1 Business rules

Tabel 8 menjadi acuan invariant, yaitu kondisi yang harus selalu benar. Nilai yang belum disahkan tidak ditanam permanen dalam kode.

**Tabel 8. Aturan bisnis**

| ID | Aturan | Klasifikasi |
|---|---|---|
| BR01 | Alamat menentukan cabang sebelum slot; satu order satu cabang | Ditetapkan |
| BR02 | Order tidak dipindahkan cabang setelah pickup | Ditetapkan |
| BR03 | Armada, kapasitas, katalog, slot, dan batch dikelola per cabang | Ditetapkan |
| BR04 | Cutoff awal 90 menit; batch 10.00–12.00 dan 16.00–18.00 | Pilot |
| BR05 | Delapan titik dan dua belas unit kantong per kurir; barang besar dua unit | Pilot |
| BR06 | Pickup unattended memakai foto, petunjuk, jumlah kantong tanpa label pelanggan | Ditetapkan |
| BR07 | Courier tidak membuka kantong; inspeksi dilakukan di cabang | Ditetapkan |
| BR08 | Harga estimasi bukan tagihan final; perubahan material perlu persetujuan | Ditetapkan; ambang Terbuka |
| BR09 | Harga memakai snapshot; perubahan katalog tidak mengubah order lama | Rekomendasi teknis |
| BR10 | Pengerjaan dapat dimulai sebelum lunas setelah pricing sah | Ditetapkan |
| BR11 | Delivery terjadwal memerlukan seluruh line siap, lunas, hak delivery, dan kapasitas | Ditetapkan + rekomendasi kontrol |
| BR12 | Pengingat 24/48 jam; 72 jam belum lunas menjadi wajib ambil | Ditetapkan |
| BR13 | Pengambilan cabang tetap memerlukan lunas sebelum penyerahan | Ditetapkan |
| BR14 | Satu order dapat memiliki beberapa service line; satu tagihan terperinci | Ditetapkan |
| BR15 | Delivery normal menunggu seluruh line; split delivery belum diaktifkan | Rekomendasi rollout |
| BR16 | Rework pertama operator; rework kedua disetujui admin | Ditetapkan |
| BR17 | Batas klaim awal 48 jam sejak penyerahan berhasil | Pilot; perlu pengesahan |
| BR18 | Refund dalam kewenangan admin; nominal tinggi oleh Owner | Ditetapkan; nominal Terbuka |
| BR19 | Batas penyimpanan dan barang tidak diambil harus disahkan sebelum otomatisasi | Terbuka |
| BR20 | Status lunas manual berdasarkan verifikasi transaksi, bukan unggahan pelanggan | Rekomendasi kontrol |
| BR21 | Pembatalan setelah pickup tidak menutup kewajiban mengembalikan barang | Rekomendasi kontrol |

### 7.2 Status yang dipisahkan

Tabel 9 menghindari satu enum yang menggabungkan semua aspek proses. Label pelanggan merupakan proyeksi dari kombinasi status internal.

**Tabel 9. Dimensi status**

| Dimensi | Nilai internal yang diusulkan |
|---|---|
| Lifecycle order | `draft`, `confirmed`, `in_fulfillment`, `completed`, `cancelled` |
| Pickup per stop | `scheduled`, `assigned`, `en_route`, `succeeded`, `failed`, `cancelled` |
| Pricing | `estimated`, `inspected`, `awaiting_approval`, `approved`, `revision_required` |
| Job per line | `queued`, `processing`, `qc_pending`, `rework`, `packed`, `on_hold`, `cancelled` |
| Pembayaran tagihan | `unpaid`, `pending_verification`, `partially_paid`, `paid` |
| Refund record | `requested`, `approved`, `processing`, `succeeded`, `failed`, `rejected` |
| Penyerahan | `not_ready`, `ready_unpaid`, `ready_for_delivery`, `ready_for_branch_pickup`, `scheduled`, `out_for_delivery`, `delivery_failed`, `self_pickup_required`, `handed_over`, `return_required`, `returned` |
| Rekonsiliasi | `awaiting_pos_entry`, `awaiting_reference`, `awaiting_payment_update`, `discrepancy`, `reconciled` |
| Klaim | `submitted`, `under_review`, `needs_information`, `approved`, `rejected`, `resolving`, `resolved` |

Pembayaran parsial dimodelkan untuk mencatat keadaan nyata jika terjadi, bukan menawarkan cicilan dalam MVP. Net paid dihitung dari receipt terverifikasi dikurangi reversal/refund berhasil yang dialokasikan pada tagihan. Jika koreksi tagihan menghasilkan saldo nol, kelayakan tetap mengecek versi harga aktif. Koreksi tidak menghapus receipt lama.

Koreksi kewajiban tagihan memakai `invoice_adjustments` (debit/credit) yang diaudit. Refund karena pengurangan layanan disertai credit adjustment yang sesuai, sehingga pelanggan tidak diminta membayar kembali jumlah yang sah dikembalikan. Kompensasi yang tidak mengubah harga dicatat sebagai payout terpisah dan tidak mengurangi receipt yang diterapkan pada invoice. `receipt_reversals` dipakai untuk membalik receipt salah/invalid; jangan menghitung nominal yang sama lagi sebagai refund. Saldo outstanding = maksimum nol dari kewajiban invoice setelah adjustment dikurangi pembayaran bersih yang diterapkan. Refund pascaserah terima tidak mengembalikan lifecycle completed menjadi in_fulfillment.

### 7.3 Transisi dan guard

Tabel 10 memperjelas siapa yang boleh menjalankan tindakan kritis dan kondisi yang diperiksa.

**Tabel 10. Transisi kritis**

| Tindakan | Aktor | Guard / syarat | Hasil |
|---|---|---|---|
| Konfirmasi order | Customer/admin | Cakupan, layanan, slot, cutoff, capacity, consent valid | Order dan reservation tercatat atomik |
| Selesaikan pickup | Courier ditugaskan | Stop aktif dan bukti wajib lengkap | Pickup succeeded; custody mulai |
| Terima intake | Operator/admin | Pickup sukses, cabang sama | Intake, line, kondisi tercatat |
| Mulai job | Operator/admin | Pricing sah; persetujuan material selesai | Processing; pembayaran tidak harus lunas |
| Selesaikan order siap | Sistem dari QC | Semua line aktif packed | `ready_at` dan deadline pertama tersimpan |
| Jadwalkan delivery | Admin | Lunas, hak delivery, semua packed, metode delivery, slot layak | Reservasi delivery dan stop dibuat |
| Tandai wajib ambil | Scheduler | Deadline terlewati, saldo belum nol, preferensi delivery | Self-pickup required; notifikasi |
| Serahkan cabang | Admin | Saldo nol; barang lengkap; penerima dan bukti | Handed over; order completed |
| Selesaikan delivery | Courier | Stop ditugaskan, saldo nol saat serah, bukti lengkap | Handed over; order completed |
| Batalkan setelah pickup | Admin | Return disposition dan tagihan pembatalan jelas | Return required; lifecycle ditutup setelah return |
| Tutup klaim | Admin/Owner | Keputusan dan tindakan benar-benar terlaksana | Ticket resolved; audit |

Pemilihan ambil cabang sejak awal menghasilkan `ready_for_branch_pickup` setelah lunas dan bukan kehilangan hak delivery. `self_pickup_required` berarti ada konsekuensi kebijakan pembayaran. Sistem mempertahankan perbedaan ini dalam laporan.

Jika receipt dibalik atau invoice bertambah sebelum penyerahan, kelayakan dievaluasi ulang. Delivery yang sudah dijadwalkan ditahan dan admin/kurir diberi tugas tindak lanjut jika saldo kembali outstanding. Pemeriksaan lunas dilakukan kembali sebelum keberangkatan dan serah terima, bukan hanya ketika stop dibuat. Untuk job/return yang tidak tergambar pada state diagram, aturan custody dan transisi Bab 6–7 tetap berlaku.

## 8. Arsitektur dan pembagian modul

### 8.1 Bentuk implementasi

Rekomendasi awal adalah satu codebase Laravel, satu deployment aplikasi web, proses worker terpisah dari proses web, dan PostgreSQL sebagai penyimpan transaksi. Antarmuka pelanggan serta staf menggunakan origin yang sama dengan route dan permission berbeda. Laravel menyajikan halaman Blade/Livewire; request khusus untuk upload, peta, dan draft sinkronisasi menggunakan endpoint JSON. Tidak semua interaksi Livewire harus dibungkus REST.

Modular monolith berarti pemisahan tanggung jawab dalam kode dan kontrak, bukan memecah setiap modul menjadi server. Pemisahan deployment dapat dilakukan kemudian bila beban dan organisasi tim membutuhkannya. C4 membedakan software system, aplikasi/data store sebagai container, dan komponen internal; istilah container pada C4 bukan berarti wajib Docker [S01].

### 8.2 Batas modul

Tabel 11 menentukan kepemilikan data dan antarmuka. Modul lain meminta tindakan melalui application service, bukan menulis tabel modul lain dari controller secara sembarang.

**Tabel 11. Modul arsitektur**

| Modul | Data/tanggung jawab | Kontrak utama |
|---|---|---|
| Identity | Users, role assignment, sesi, permission | Authorize action; resolve branch scope |
| Customer | Profil, alamat, preferensi | Get customer; snapshot address |
| Catalog | Layanan, tarif cabang, effective date | Get applicable rate; quote estimated line |
| Coverage | Cabang, area, kalender kemampuan | Find eligible branches |
| Scheduling | Slot, kapasitas, reservation | Reserve/release/reschedule capacity |
| Orders | Parent order, requested line, actual line, approval | Confirm order; issue/approve price version |
| Routing | Batch, stop, urutan, kurir, attempt | Assign/lock batch; execute stop |
| Operations | Intake, job, QC, package, rework | Receive; inspect; advance job |
| Billing | Invoice projection, receipt, refund, saldo | Verify receipt; calculate outstanding |
| POS Reconciliation | Referensi eksternal, kasus selisih | Record external reference; reconcile |
| Handover | Kelayakan delivery, custody, bukti, return | Evaluate eligibility; record handover |
| Claims | Tiket, bukti, keputusan, resolution | Submit/review/resolve claim |
| Notifications | Inbox, delivery attempt, template | Queue notice; record outcome |
| Reporting/Audit | Read model, KPI, audit event | Query metrics; record sensitive action |

### 8.3 Penyimpanan dan background work

Foto masuk object storage privat; database menyimpan metadata, pemilik, object key, jenis bukti, checksum, dan status upload. File pending yang tidak pernah direferensikan dibersihkan menurut retensi yang disahkan. Foto harus berhasil tersedia sebelum tindakan yang mensyaratkannya dikonfirmasi.

Queue memproses notifikasi, kompresi foto yang aman, dan ekspor. Scheduler menjalankan pengingat dan evaluasi deadline. Pada awal gunakan database queue; Redis ditambahkan jika metrik throughput, latensi, atau kebutuhan cache mendukungnya. Laravel mendukung backend queue berbasis database maupun Redis serta scheduling aplikasi [S02, S03].

Event penting disimpan ke outbox dalam transaksi yang sama dengan perubahan bisnis. Worker mengirimnya setelah commit, menggunakan deduplication key. Ini mencegah kasus order berhasil tersimpan tetapi event hilang karena proses terhenti sebelum enqueue. Worker dan scheduler bukan bagian yang selalu hidup di browser.

### 8.4 Alternatif setelah Smartlink

Modul POS Reconciliation memiliki adapter `ManualPosAdapter` awal. Implementasi `SmartlinkApiAdapter` hanya dibuat setelah kontrak nyata tersedia. Jika dipilih POS sendiri, adapter diarahkan ke modul POS yang dibangun dan diuji, lalu responsibility transaksi dimigrasikan secara bertahap. Jangan membuat endpoint fiktif atau mengotomasi antarmuka Smartlink sebagai baseline.

## 9. Tech stack dan pilihan database

### 9.1 Rekomendasi

Tabel 12 mengutamakan jumlah teknologi yang dapat dipelihara oleh tim kecil. Versi harus dipilih saat kickoff berdasarkan status dukungan dan kompatibilitas dependency, lalu dikunci melalui lockfile dan image/runtime yang ditetapkan.

**Tabel 12. Tech stack**

| Lapisan | Pilihan awal | Alasan dan batas |
|---|---|---|
| Backend | PHP + Laravel versi didukung | Routing, policies, validation, migration, jobs; contoh saat riset Laravel 13 mensyaratkan PHP ≥8.3 [S04] |
| Frontend utama | Blade + Livewire versi kompatibel | Cocok untuk formulir dan dashboard tanpa aplikasi SPA terpisah [S05] |
| Interaksi lokal | Alpine.js | State ringan seperti dialog dan langkah wizard |
| CSS | Tailwind CSS | Komponen konsisten; token warna/spacing dipusatkan |
| Database | PostgreSQL versi didukung | Transaksi, constraint, locking, query relasional |
| Spatial | PostGIS bila kebutuhan polygon/radius meningkat | Coverage dan spatial query, bukan mesin routing jalan [S06] |
| Queue/cache | Database queue awal; Redis bila perlu | Kurangi layanan yang belum dibutuhkan |
| PWA | Manifest + service worker + IndexedDB selektif | Cache aset; draft; transaksi tetap validasi server [S07] |
| Build aset | Vite dan Node versi didukung | Build-time; backend tetap PHP |
| Web runtime | Nginx + PHP-FPM | Pola deployment konvensional yang mudah diperiksa |
| Supervisi worker | systemd atau Supervisor | Restart dan pemantauan queue worker |
| Object storage | Cloudflare R2 / S3-compatible | Bukti privat; cek subset operasi API yang dipakai [S08] |
| Pengujian | PHPUnit atau Pest; browser E2E untuk alur inti | Satu pilihan runner PHP; uji integrasi database nyata |
| Source/CI | Git dan CI pada repository pilihan | Review, build, migration checks, rilis terukur |

Livewire membutuhkan koneksi untuk interaksi server. Offline kurir tidak otomatis muncul dari Livewire; bila masuk fase berikutnya, bangun JavaScript/IndexedDB untuk draft bukti dan endpoint sinkronisasi yang eksplisit. Jika kemudian sebagian besar workflow harus offline, evaluasi frontend terpisah hanya pada area itu. Tidak ada alasan bisnis saat ini untuk langsung menambah Next.js, microservices, atau Kubernetes.

### 9.2 PostgreSQL versus MariaDB

Tabel 13 adalah evaluasi untuk konteks LaundryMoe, bukan pernyataan bahwa salah satu database selalu lebih andal.

**Tabel 13. Database**

| Kriteria | MariaDB | PostgreSQL | Keputusan |
|---|---|---|---|
| Order/transaksi relasional | Memadai | Memadai | Keduanya dapat menangani baseline |
| Spatial | Geometry dan spatial index tersedia [S09] | Ekosistem PostGIS untuk containment/jarak/index [S06] | PostgreSQL lebih sesuai arah coverage |
| Familiaritas pengelola | Kuat jika tim menguasai MySQL/MariaDB | Memerlukan kompetensi PostgreSQL | Validasi kemampuan tim saat kickoff |
| Hosting | Bergantung provider dan bentuk hosting | Bergantung provider; VPS/managed tersedia | Jangan pilih hanya karena paket shared hosting |
| Rekomendasi blueprint | Alternatif jika kebutuhan tim dominan | Pilihan awal | Gunakan PostgreSQL |

Kapasitas slot dapat diamankan memakai transaksi dan row locking. PostgreSQL mendokumentasikan `SELECT ... FOR UPDATE` untuk mengendalikan akses bersamaan [S10]. Ini bukan fitur eksklusif yang menjadi satu-satunya alasan menolak MariaDB. Untuk PostgreSQL, backup/restore reguler dan uji pemulihan tetap diperlukan [S11].

## 10. Model data dan rancangan penyimpanan

### 10.1 Prinsip pemodelan

Gunakan ER konseptual untuk makna bisnis, lalu Crow’s Foot untuk skema tabel. Acuan konsep adalah Silberschatz, Korth, dan Sudarshan; gaya visual Chen dipilih secara eksplisit, bukan diklaim identik dengan seluruh edisi buku. ER konseptual menunjukkan entitas, atribut kunci, relationship, cardinality, dan participation. Physical/logical schema menambahkan PK/FK, tipe, nullable, dan index [S12, S13].

ID internal direkomendasikan ULID atau UUID, dipilih konsisten. Nomor order publik unik terpisah dari PK. Uang memakai integer rupiah atau `numeric` dengan presisi yang ditetapkan; rekomendasi awal integer rupiah, bukan float. Berat menggunakan `numeric(8,3)` dalam kg. Aturan pembulatan berat, tarif minimum, dan total harus disahkan sebelum pricing production.

Timestamp menggunakan `timestamptz`, disimpan konsisten dalam UTC dan ditampilkan Asia/Jakarta. Alamat, harga, aturan pembayaran, instruksi, dan cutoff yang dijanjikan disnapshot agar edit master tidak mengubah order berjalan. Snapshot JSON diperbolehkan untuk payload historis; data operasional yang perlu relasi/query tetap dinormalisasi.

### 10.2 Kamus data inti

Tabel 14 memuat atribut penting, bukan seluruh kolom teknis seperti timestamps. Tabel Laravel untuk session, password reset, queue, dan cache mengikuti konfigurasi framework.

**Tabel 14. Kamus data utama**

| Entitas/tabel | Atribut penting | Aturan penting |
|---|---|---|
| `users` | id, name, phone_normalized, email, password_hash, verified_at, active | Phone unik bila dipakai login; email opsional |
| `roles`, `role_assignments` | role_id, user_id, branch_id nullable, granted_by | Global Owner dibedakan dari role cabang; uniqueness scoped |
| `addresses` | user_id, label, address_text, pin_lat/lng, coordinate_source, landmark, contact | Edit alamat tidak mengubah snapshot order |
| `branches` | code, name, timezone, address, active | Code unik; jam dan katalog per cabang |
| `coverage_zones` | branch_id, zone_type, geometry/radius, priority, active | Data koordinat cabang/area dimiliki LaundryMoe |
| `services`, `branch_rates` | service_id, branch_id, unit, price, minimum, effective_from/to | Tidak ada versi tarif aktif yang ambigu |
| `slots` | branch_id, type, starts_at, ends_at, cutoff_at, max_stops, max_units, reserved_* | Lock saat reservation; volume awal masih estimasi |
| `slot_reservations` | slot_id, order_id, type, stops, units, status | Satu reservation aktif per order/type; release diaudit |
| `orders` | customer_id, branch_id, public_number, lifecycle, pricing_status, handover_status, return_method, ready_at, payment_due_at, handed_over_at, delivery_entitlement, version | Branch tetap setelah pickup; optimistic version untuk edit |
| `order_address_snapshots` | order_id, purpose, address_text, pin, contact, instructions, photo_id | Pickup/delivery snapshot terpisah bila alamat berbeda |
| `requested_lines` | order_id, service_id, estimate_qty nullable, estimated_amount nullable, notes | Pilihan awal; bukan aktual inspeksi |
| `service_lines` | order_id, service_id, actual_qty, unit, instructions, current_price_item_id | Dihasilkan intake; ≥1 saat pricing diterbitkan |
| `price_versions` | order_id, version_no, status, subtotal, fees, total, eta, reason, material_change | Append-only setelah diterbitkan; satu versi aktif sah |
| `price_items` | price_version_id, service_line_id nullable, description, qty, unit_price, amount, item_type | Snapshot line dan biaya; tidak tergantung master terbaru |
| `approvals` | order_id, price_version_id, decision, channel, evidence_id, actor_id, decided_at | Harus mengacu versi; persetujuan manual perlu bukti |
| `intakes`, `intake_conditions` | order_id, received_by, bag_count, discrepancy; line_id, notes, photo_id | Kondisi/photo wajib bila ada temuan |
| `laundry_jobs`, `qc_checks` | service_line_id, state, eta, rework_count; job_id, outcome, checklist, actor | Job dan QC histori, bukan menimpa hasil lama |
| `packages` | order_id, service_line_id nullable, package_code, units, packed_at | Kode internal unik; banyak package dapat satu order |
| `route_batches`, `route_stops` | branch_id, courier_id, window, state; batch_id, order_id, type, sequence, state | Stop satu order satu jenis kunjungan; uniqueness aktif |
| `stop_attempts` | stop_id, attempt_no, result, reason, occurred_at, actor_id | Gagal/sukses dicatat sebagai attempt terpisah |
| `handover_records` | order_id, stop_attempt_id nullable, type, actor_id, counterparty, bags, time, location | Tipe pickup/delivery/branch_pickup/return; bukan semua via stop |
| `media` | owner_id, branch_id nullable, object_key, mime, bytes, checksum, purpose, status | Private, otorisasi parent, batas upload |
| `handover_media`, `claim_media` | parent_id, media_id | Join eksplisit; jangan FK polimorfik tanpa kontrol |
| `invoices` | order_id, price_version_id, number, total, currency, status | Satu invoice aktif; revision membatalkan/supersede historis |
| `payment_receipts` | invoice_id, amount, paid_at, verified_at, source, reference, verified_by, state | Net paid hanya receipt verified; koreksi via reversal |
| `invoice_adjustments` | invoice_id, type=debit/credit, amount, reason, approved_by | Append-only; perubahan material tetap perlu consent yang sesuai |
| `receipt_reversals` | receipt_id, amount, reason, approved_by, created_at | Koreksi receipt tidak sah; tidak double-count dengan refund |
| `refunds` | receipt_id, claim_id nullable, amount, status, approver, proof_id | Maksimum eligible amount; approval beda pelaksanaan |
| `pos_references` | invoice_id, provider, outlet_code, transaction_id, amount, state | Unik provider+outlet+transaction_id; mapping revision jelas |
| `reconciliation_cases` | pos_reference_id, expected_total, observed_total, payment_match, state, resolved_by | Riwayat discrepancy dan tindakan |
| `claims`, `claim_actions` | order_id, line_id nullable, category, status, submitted_at; decision, resolution, actor, proof | Tidak mengubah handed_over_at |
| `policy_versions` | scope, values, effective_from, approved_by | Snapshot kebijakan order; draft/published |
| `notifications`, `notification_attempts` | recipient_id, event_key, channel, payload; provider_reference, state, attempt | Dedup berdasarkan event+recipient+channel |
| `order_events`, `audit_logs` | order_id, event, actor, occurred_at; before/after, reason, request_id | Timeline dan audit dipisah; akses audit dibatasi |
| `outbox_events`, `idempotency_keys` | event_type, aggregate_id, payload, published_at; actor_id, route, key, request_hash, result | Crash recovery; key sama payload beda ditolak |
| `provider_events`, `payment_attempts` | provider, event_key, received_at, state; invoice_id, provider_order_id, method, state | Fase gateway; receipt hasil settlement terverifikasi |

### 10.3 Relasi dan kardinalitas

Tabel 15 menjadi acuan yang lebih rinci daripada gambar. Draft tidak dipersist sebagai order aktif pada implementasi awal; jika kelak draft server disimpan, beberapa kardinalitas line/slot menjadi opsional sampai konfirmasi.

**Tabel 15. Relasi dan kardinalitas**

| Relasi | Kardinalitas dan partisipasi |
|---|---|
| Customer → Order | Customer 0..N order; setiap order tepat 1 customer |
| Branch → Order | Branch 0..N order; order confirmed tepat 1 branch |
| Order → Requested line | Order confirmed 1..N; requested line tepat 1 order |
| Order → Service line | Order 0..N sebelum intake; ≥1 saat harga diterbitkan; line tepat 1 order |
| Order → Price version | Order 0..N; versi tepat 1 order; version_no unik per order |
| Price version → Price item | Versi terbit 1..N item; item tepat 1 versi |
| Price version → Approval | Versi 0..N record keputusan; satu keputusan efektif menurut versi |
| Service line → Job | Line 0..N job historis; MVP satu job aktif; job tepat 1 line |
| Job → QC check | Job 0..N check historis; QC check tepat 1 job |
| Slot → Reservation | Slot 0..N reservation; reservation tepat 1 slot dan 1 order |
| Batch → Stop | Batch draft 0..N stop; batch dikunci ≥1; stop tepat 1 batch |
| Stop → Attempt | Stop 0..N attempt; attempt tepat 1 stop |
| Order → Handover | Order 0..N record; record tepat 1 order; dapat tanpa stop untuk ambil cabang |
| Order → Invoice | Order 0..N versi invoice; maksimum 1 aktif; invoice tepat 1 versi harga |
| Invoice → Receipt | Invoice 0..N receipt; receipt tepat 1 invoice |
| Invoice → POS reference | Invoice 0..N histori; baseline satu transaksi aktif per outlet/provider |
| POS reference → Reconciliation | Reference 0..N kasus; kasus tepat 1 reference |
| Receipt → Refund | Receipt 0..N refund; total berhasil dibatasi receipt yang eligible |
| Order → Claim | Order 0..N claim; claim tepat 1 order; line opsional namun harus dalam order yang sama |

### 10.4 Constraint dan index minimum

Constraint minimum: quantity aktif >0 dan nominal nonnegatif; unique public order number; unique scoped POS reference; unique price version number; FK valid; jadwal akhir setelah awal; `verified_at` dan `verified_by` wajib untuk receipt verified; idempotency scope unik. Gunakan partial unique index untuk invoice/job/reservation aktif bila desain status memerlukannya.

Index operasional: `orders(branch_id,lifecycle,created_at)`, `orders(customer_id,created_at)`, `orders(handover_status,payment_due_at)`, `slots(branch_id,starts_at,type)`, `route_stops(batch_id,sequence)`, `laundry_jobs(state,eta)`, `pos_references(provider,outlet_code,transaction_id)`, `claims(branch_id,status,submitted_at)` jika branch disimpan terkontrol, serta `outbox_events(published_at,created_at)`. Denormalisasi branch pada child harus dijaga agar sama dengan parent, melalui service dan constraint yang dipilih.

Data historis harga, persetujuan, receipt, refund, dan audit tidak dihapus lewat cascade tanpa kebijakan. Master layanan dapat dinonaktifkan. Akses pelanggan yang dihapus perlu proses retensi/anonymization tersendiri. Pilihan retensi belum ditetapkan sebagai durasi hukum dalam blueprint.

## 11. Kontrak API, event, dan konsistensi

### 11.1 Prinsip kontrak

Endpoint pada tabel berikut adalah **API LaundryMoe yang diusulkan**, bukan endpoint Smartlink. Prefix `/api/v1` digunakan untuk client JSON. Session cookie first-party disertai CSRF pada command browser; webhook vendor memakai validasi autentisitas sesuai provider, bukan session pelanggan. Response memakai `data`, `meta` jika diperlukan, dan error terstruktur dengan `code`, `message`, `fields`, serta `request_id`.

Pagination default diusulkan 20 dan maksimum 100, filter memakai allowlist. Status HTTP: 401 belum autentikasi, 403 akses tidak sah atau 404 untuk menyembunyikan keberadaan objek, 422 input invalid, 409 konflik versi/kapasitas/transisi, 429 rate limit, dan 503 ketergantungan sementara gagal. Pilih kebijakan 403/404 secara konsisten.

### 11.2 Endpoint pelanggan

Tabel 16 memuat payload penting dan pemeriksaan, sehingga agent pengembang dapat menurunkannya menjadi OpenAPI.

**Tabel 16. Endpoint pelanggan**

| Method dan path | Input penting | Output / kontrol |
|---|---|---|
| `GET /catalog` | branch_id opsional | Layanan dan dasar harga; tanpa cabang tidak menjanjikan tarif |
| `POST /coverage/check` | pin, address, selected_services | Cabang layak, alasan tidak layak; rate limited |
| `GET /slots` | branch_id, date, type | Slot tersedia dan cutoff; bukan reservasi |
| `POST /estimates` | branch_id, requested_lines, bag_units | Estimasi, basis tarif, expires_at; bukan invoice |
| `POST /orders` | alamat, layanan, slot, bag_count, instructions, method, policy_version, estimate_id opsional | Order+reservation atomik; `Idempotency-Key` |
| `GET /orders` | status, cursor/page | Hanya order pengguna |
| `GET /orders/{id}` | id | Proyeksi timeline, versi, saldo, tindakan tersedia |
| `POST /orders/{id}/reschedule` | slot_id, expected_version | Validasi cutoff; reservation lama dilepas dan baru dibuat atomik |
| `POST /orders/{id}/approval-decisions` | price_version_id, decision, expected_version | Versi obsolete ditolak; bukti consent tersimpan |
| `POST /orders/{id}/handover-preference` | method, expected_version | Hanya sebelum titik yang diizinkan; tidak memulihkan hak delivery otomatis |
| `GET /orders/{id}/invoice` | id | Versi invoice aktif dan informasi pembayaran |
| `POST /orders/{id}/payment-evidence` | media_ids, reference, amount opsional | Pending verification; tidak membuat receipt verified |
| `POST /orders/{id}/claims` | category, line_id opsional, description, media_ids | Validasi hak dan batas; tiket baru idempotent |
| `GET/POST/PATCH /addresses` | alamat dan kontak | Akses pemilik; versi order tidak ikut berubah |
| `POST /media/upload-intents` | purpose, mime, size, parent_type/id | Validasi parent; URL upload terbatas bila dipakai |
| `POST /media/{id}/complete` | checksum bila relevan | Backend memeriksa file sebelum status available |

### 11.3 Endpoint staf

Tabel 17 harus dilindungi policy server untuk role, cabang, ownership, assignment, dan transition.

**Tabel 17. Endpoint staf**

| Method dan path | Input / guard | Hasil |
|---|---|---|
| `POST /staff/batches` | branch, window, courier | Batch draft |
| `POST /staff/batches/{id}/stops` | order, type, sequence | Validasi eligibility dan capacity |
| `POST /staff/batches/{id}/lock` | expected_version | Kunjungan terkunci dan assignment |
| `POST /courier/stops/{id}/attempts` | result, handover, media, client_event_id | Bukti/exception; kurir ditugaskan |
| `POST /ops/orders/{id}/intake` | bags, actual_lines, condition/evidence | Intake dan line aktual |
| `POST /ops/orders/{id}/price-versions` | items, eta, material_change, reason | Versi baru; kontrol tarif dan approval |
| `POST /ops/jobs/{id}/transitions` | target, expected_version, reason | Validasi state dan aktor |
| `POST /ops/jobs/{id}/qc-checks` | outcome, checklist, reason | QC histori; rework guard |
| `POST /staff/invoices/{id}/pos-reference` | provider=smartlink, outlet, transaction, amount | Referensi unik dan reconciliation case |
| `POST /staff/invoices/{id}/verified-receipts` | amount, paid_at, reference, evidence, reason | Receipt verified; saldo dan audit atomik |
| `POST /staff/reconciliations/{id}/resolve` | observed data, resolution, reason | Reconciled hanya jika syarat terpenuhi |
| `POST /staff/orders/{id}/branch-handover` | receiver, packages, evidence | Check lunas; order selesai |
| `POST /staff/orders/{id}/cancellation-request` | reason, disposition | Jika custody aktif: return workflow |
| `POST /staff/claims/{id}/decisions` | decision, resolution, amount, reason | Threshold permission; belum refund succeeded |
| `POST /staff/refunds/{id}/execution-proof` | actual amount, reference, paid_at, media | Rekam pelaksanaan; kontrol sisa eligible |
| `POST /owner/policies/versions` | scope, values, effective_at | Draft lalu publish dengan otorisasi |

### 11.4 Contoh request dan error

Contoh berikut bersifat ilustrasi, memakai ID simbolis. Pengembang mengganti dengan format ULID/UUID yang dipilih.

```http
POST /api/v1/orders
Content-Type: application/json
Idempotency-Key: client-generated-unique-key
```

```json
{
  "branch_id": "BRANCH_A",
  "pickup_slot_id": "SLOT_1",
  "address_id": "ADDRESS_1",
  "requested_lines": [{"service_id": "SERVICE_KG", "estimated_qty": null}],
  "bag_count": 2,
  "pickup_method": "direct",
  "return_method": "delivery",
  "instructions": "Hubungi saat tiba",
  "accepted_policy_version": "POLICY_1"
}
```

Backend tidak mempercayai branch ID dari client sebagai hasil coverage yang pasti. Request diperiksa kembali terhadap alamat, layanan, slot dan akses. Kesalahan kapasitas dapat dikembalikan sebagai berikut.

```json
{
  "error": {
    "code": "SLOT_CAPACITY_EXCEEDED",
    "message": "Slot ini sudah penuh. Pilih jadwal lain.",
    "fields": {"pickup_slot_id": ["Kapasitas tidak tersedia"]},
    "request_id": "REQUEST_1"
  }
}
```

### 11.5 Event domain

Event berbeda dari label timeline. Payload menyimpan ID dan versi yang diperlukan; hindari menyalin seluruh alamat/foto ke setiap event.

**Tabel 18. Event domain**

| Event | Pemicu | Konsumen |
|---|---|---|
| `OrderConfirmed` | Order+reservation commit | Inbox, konfirmasi, dashboard |
| `PickupSucceeded` | Stop dan bukti sah | Intake queue, tracking |
| `PriceVersionIssued` | Hasil inspeksi diterbitkan | Approval/invoice projection |
| `PriceApproved` | Consent sah untuk versi aktif | Production eligibility; entri POS |
| `ReceiptVerified` | Pembayaran manual sah | Saldo; kelayakan penyerahan |
| `AllLinesPacked` | Semua line aktif selesai | `ready_at`, deadline, tracking |
| `PaymentReminderDue` | 24/48 jam dan belum lunas | Notifikasi dedup |
| `DeliveryEntitlementExpired` | 72 jam belum lunas | Self pickup required |
| `HandoverRecorded` | Bukti penyerahan sah | Order complete; jendela klaim |
| `ClaimSubmitted` | Tiket valid | Admin worklist |
| `RefundSucceeded` | Bukti pelaksanaan sah | Saldo, claim action, rekonsiliasi |

### 11.6 Reservasi dan race condition

Pola transaksi konfirmasi: authorize → validasi → periksa idempotency → lock slot dan record aggregate terkait dalam urutan konsisten → hitung kapasitas aktif → simpan order, snapshot, reservation, audit, outbox → commit. Notifikasi dikirim setelah commit melalui outbox.

Untuk request bersamaan dengan key sama, constraint unik idempotency dan penyimpanan response mengembalikan satu hasil. Key sama dengan payload berbeda menghasilkan 409. Reschedule mengunci slot lama dan baru secara terurut; kegagalan slot baru tidak membuang slot lama. Jangan memakai pengecekan kapasitas di browser sebagai kontrol utama.

Scheduler dan verifikasi pembayaran mengunci aggregate order yang sama sebelum mengubah hak delivery. `ready_at` hanya ditetapkan sekali pada kesiapan order awal; rework yang mengubah kesiapan memerlukan aturan pause/revisi deadline yang diputuskan, bukan mengulang timer diam-diam. Rekomendasi: jika barang kembali belum siap sebelum diserahkan, admin menunda deadline dengan alasan dan notifikasi serta snapshot baru yang diaudit.

## 12. Integrasi vendor dan rekonsiliasi Smartlink

### 12.1 Sumber data dan tanggung jawab

Tabel 19 menetapkan authority. PWA menyimpan hasil inspeksi dan harga yang disepakati untuk fulfillment, sedangkan transaksi outlet resmi tahap awal berada di Smartlink. Perbedaan antara keduanya harus diselesaikan sebelum klaim rekonsiliasi lengkap.

**Tabel 19. Pembagian sumber data**

| Domain | Sumber utama tahap awal | Catatan |
|---|---|---|
| Akun/alamat/order digital | PWA | Tidak otomatis mengubah customer Smartlink |
| Cabang/cakupan/slot/batch | PWA | Kode outlet dipetakan eksplisit |
| Rincian inspeksi dan harga yang disepakati | PWA | Snapshot dibandingkan dengan transaksi outlet |
| Transaksi final, nota, dan pencatatan pembayaran outlet | Smartlink | Entri dan verifikasi manual |
| Status pembayaran yang ditampilkan pelanggan | PWA sebagai proyeksi | Diperbarui admin dari transaksi terverifikasi |
| Produksi, pickup, delivery, bukti, klaim | PWA | Peristiwa fisik tercatat di platform |
| Laporan outlet yang sudah berjalan | Smartlink | Laporan PWA berfokus layanan |

### 12.2 SOP rekonsiliasi manual

1. Setelah pricing sah, PWA menampilkan worklist Menunggu Entri Smartlink.
2. Branch Admin membuat transaksi outlet menggunakan service line dan total yang sah.
3. Admin mencatat outlet code, ID transaksi, nomor nota jika berbeda, nominal, dan waktu entri. Satu referensi yang valid tidak dipakai untuk order lain.
4. Jika rincian atau total berbeda, sistem membuka discrepancy. Admin membandingkan salah entri, tarif, biaya tambahan, dan versi harga; tidak menimpa harga pelanggan tanpa approval yang diperlukan.
5. Admin memberi instruksi pembayaran yang tersedia. Jika pembayaran diterima, admin memeriksa pencatatan outlet dan sumber pembayaran lalu mencatat receipt terverifikasi.
6. PWA menyimpan `paid_at`, `verified_at`, verifier, referensi, nominal, metode, dan bukti seperlunya. Kelayakan delivery dihitung ulang.
7. Pada penutupan harian, admin memeriksa daftar selisih, receipt belum terverifikasi, referensi kosong, dan pembayaran/refund yang belum tercermin di outlet.
8. Owner meninjau koreksi sensitif dan kasus terbuka. Status reconciled mensyaratkan referensi, nominal, dan status bayar yang sesuai atau koreksi yang sah.

Tidak mengklaim sinkronisasi real-time dengan Smartlink. Selama verifikasi tertunda, pelanggan melihat penjelasan dan kontak. Data terstruktur impor hanya ditambahkan setelah format ekspor nyata diketahui, dengan preview serta validasi duplikasi.

### 12.3 Vendor awal

Tabel 20 memuat rekomendasi penggunaan, bukan akun yang sudah diaktifkan. Tarif dan kontrak vendor diperiksa kembali saat onboarding.

**Tabel 20. Vendor**

| Kebutuhan | Usulan | Kapan dipakai | Fallback dan batas |
|---|---|---|---|
| Peta/pin/pencarian | Google Maps Platform | Pilot lokasi | Form alamat/patokan; branch admin memeriksa; kuota API |
| Routing/ETA jalan | Google Routes API | Setelah dibutuhkan | Urutan manual dan navigasi per stop; jangan menjanjikan optimasi otomatis |
| Pembayaran langsung | Midtrans | Fase setelah mekanisme pembayaran dipilih | Pembayaran outlet terverifikasi; satu jalur aktif per tagihan |
| WhatsApp otomatis | Meta WhatsApp Business Platform / Cloud API | Setelah onboarding dan template siap | Inbox PWA dan kontak manual cabang |
| Foto privat | Cloudflare R2 | Sejak MVP bukti | Adapter S3-compatible; akses private dan signed URL |
| Email | Belum dikunci | Jika recovery/notifikasi email dipilih | Evaluasi deliverability, region, biaya, dan support |
| Hosting | VPS Linux + managed PostgreSQL jika biaya memungkinkan | Sejak staging | Jika satu VPS: backup off-host, resource isolation, dan restore test |
| Error tracking | Log terstruktur + alert operasional; vendor kemudian | Sejak MVP | Redaksi data sensitif dan rotasi log |

### 12.4 Google Maps

Gunakan pin dan alamat yang dikonfirmasi pelanggan, dengan `coordinate_source` untuk membedakan GPS, input manual, atau hasil vendor. Simpan metadata vendor yang diizinkan, misalnya place ID; jangan menganggap seluruh hasil Places/Geocoding bebas disimpan selamanya. Pembatasan cache, penggunaan konten, dan atribusi mengikuti ketentuan layanan [S14]. Penandaan sumber membantu menilai retensi dan penggunaan ulang.

Maps JavaScript, Places, Geocoding, dan Routes memiliki konsumsi/billing berbeda [S15]. Hitung estimasi dengan jumlah sesi alamat, request search, pemuatan peta, serta routing. Gunakan debounce, session token bila diperlukan API, field mask sesuai kebutuhan, quota, dan key restrictions. Budget alert memberi peringatan, bukan jaminan penghentian biaya; quota membatasi penggunaan sesuai konfigurasi API.

Uji alamat aktual di sekitar empat cabang, patokan kos/perumahan, jalan kecil, pin meleset, dan estimasi perjalanan kendaraan yang dipakai. Alokasi cabang mempertimbangkan cakupan, layanan, dan kapasitas, bukan selalu jarak garis lurus terdekat. PostGIS membantu coverage; Routes membantu perjalanan jalan; pembentukan rute batch tetap tanggung jawab aplikasi/admin.

### 12.5 Midtrans pada fase berikutnya

Integrasi direct payment diusulkan melalui hosted checkout agar PWA tidak membuat form pembayaran setiap metode. Utamakan QRIS dan metode lain yang benar-benar diaktifkan untuk akun merchant. Midtrans mendokumentasikan QRIS, webhook, dan pengecekan status untuk rekonsiliasi [S16, S17]. Biaya, settlement, refund, serta aktivasi metode masih perlu perbandingan merchant aktual.

Backend membuat payment attempt dengan provider order ID unik dan nominal invoice sah. Callback browser hanya mengarahkan pengguna kembali. Webhook diverifikasi menggunakan metode autentisitas provider, nominal, currency, ID, dan status; pemeriksaan server-to-server dilakukan bila diperlukan. Event diproses idempotent dan dapat datang berulang/terlambat. Pembayaran pending/expired tidak dianggap lunas. Status sukses dipetakan berdasarkan metode dan fraud status yang relevan, bukan semua `capture` diterima tanpa pemeriksaan.

Satu invoice hanya memiliki jalur pembayaran aktif yang terkendali. Jika berpindah dari manual ke gateway atau membuat attempt baru, attempt lama dibatalkan/dikedaluwarsakan sejauh provider mendukung dan status diperiksa. Dua pembayaran yang tetap berhasil dicatat keduanya lalu ditangani sebagai overpayment/refund, tidak dihilangkan dari histori.

### 12.6 WhatsApp dan notifikasi

Gunakan kanal resmi Meta atau BSP resmi bila bantuan onboarding lebih penting. Meta menyediakan Cloud API dan contoh integrasi [S18]. Nomor operasional, consent, template, serta aturan penggunaan diperiksa sebelum go-live. Pemakaian nomor yang sudah terhubung Smartlink perlu penilaian kompatibilitas onboarding; jangan mengasumsikan dapat dipakai dua sistem tanpa konfigurasi.

Pembagian awal: Smartlink dapat tetap mengirim nota transaksi yang memang tersedia; PWA mengirim informasi fulfillment seperti pickup, persetujuan, estimasi, selesai, dan penyerahan. Hindari pesan tagihan ganda. Jika otomatisasi belum siap, admin melihat tugas Hubungi pelanggan, mencatat pelaksanaan, dan pelanggan tetap memiliki inbox. Push browser bersifat tambahan, bukan satu-satunya penyampai instruksi kritis.

### 12.7 Object storage

R2 menyediakan API kompatibel S3, dengan beberapa perbedaan operasi yang perlu diperiksa [S08]. Bucket bukti private, object key tidak mengandung nomor telepon/nama. Signed URL berumur pendek diberikan setelah otorisasi parent. Validasi ukuran, MIME nyata, checksum bila relevan, dan status available; sanitasi metadata gambar yang tidak dibutuhkan. EXIF lokasi tidak dijadikan bukti GPS otomatis tanpa penjelasan sumber.

Kebijakan retensi harus mencakup bukti, klaim terbuka, dan backup. Replikasi/versi provider tidak menggantikan backup yang diuji. Kebutuhan lokasi penyimpanan data serta ketentuan privasi ditetapkan saat vendor dikunci.

## 13. Perilaku PWA dan desain antarmuka

### 13.1 Batas kemampuan PWA

PWA menggunakan HTTPS, manifest, ikon, service worker, dan fallback offline. Instalasi mengikuti dukungan browser; jangan mengharuskan semua pelanggan memasang aplikasi. Cache dan background capability berbeda menurut perangkat. Service worker mendukung strategi cache serta pekerjaan background tertentu, tetapi bukan proses backend yang terus berjalan [S07].

MVP menggunakan transaksi online dan draft lokal selektif. Tampilan order privat tidak dimasukkan ke cache bersama. Draft bukti kurir offline menjadi fase berikutnya yang diuji khusus, dengan status Belum tersinkron dan tombol kirim ulang. Kurir tidak boleh melihat Konfirmasi berhasil sebelum server mengakuinya.

### 13.2 Cache dan data privat

Tabel 21 menjelaskan pilihan aplikasi, bukan aturan universal seluruh PWA.

**Tabel 21. Matriks cache**

| Resource | Strategi | Catatan |
|---|---|---|
| CSS/JS/font lokal/ikon versi build | Cache first dengan versioning | Bersihkan cache build lama |
| Halaman offline generik | Precache | Tidak berisi data pelanggan |
| Konten publik nontransaksional | Network first atau stale-while-revalidate | Tampilkan tanggal bila bergantung informasi berubah |
| Tarif/cakupan untuk konfirmasi | Network only saat tindakan final | Cache tampilan opsional tidak menjadi authority |
| Slot dan reservasi | Network only | Selalu revalidasi backend |
| Login, halaman staf, response privat | Network only; no-store yang sesuai | Tidak dicache service worker generik |
| Pembayaran, persetujuan, refund | Network only | Tidak menggunakan queued offline confirmation |
| Foto dan alamat privat | Tidak dicache permanen MVP | Fase offline: perangkat/user scoped, retensi dan purge |
| Draft wizard | IndexedDB/local state minimal | Hapus saat logout/berhasil; jangan simpan token |
| Draft bukti kurir | IndexedDB fase lanjutan | client_event_id, waktu perangkat+server, retry dan conflict |

Kehilangan koneksi mempertahankan isian yang aman dan memberi pesan jelas. Logout membersihkan state lokal milik user, cache privat bila kelak ada, subscription push yang perlu dipisahkan, dan credential session. Service worker baru memberi pemberitahuan pembaruan; jangan reload paksa ketika form belum tersimpan.

### 13.3 UX dan visual

Gunakan Inter bila tersedia, warna dasar putih/hitam, merah sebagai aksen utama, dan tanpa biru sebagai warna brand. Warna semantik dapat memakai label serta ikon yang jelas; jika hijau/amber dipakai untuk status, batasi pada makna status. Ikon sederhana konsisten, tanpa dekorasi 3D yang mengganggu tugas operasional.

Pelanggan mendapatkan satu tindakan utama per keadaan. Form dipecah berdasarkan keputusan, bukan detail implementasi. Target aksesibilitas diusulkan WCAG 2.2 AA, perlu diuji sebelum klaim tercapai. Gunakan label terlihat, fokus keyboard, kontras, error dekat field, dan area tap memadai. Tarif dan waktu ditulis jelas dalam rupiah dan WIB.

Viewport yang wajib diuji mencakup ponsel kecil, Android kelas menengah, Safari iPhone, tablet outlet, dan desktop. Tidak menjanjikan continuous location/background sync pada seluruh platform. Gunakan progress upload dan konfirmasi attempt agar koneksi kurir yang buruk dapat dipulihkan.

## 14. Keamanan, deployment, dan pemeliharaan

### 14.1 Kontrol dasar

Server memeriksa autentikasi, role, branch scope, ownership, assignment, dan state pada setiap command. CSRF berlaku untuk request cookie browser. Password memakai fasilitas hashing framework; secret berada di environment/secret store dan tidak disertakan dalam frontend atau repository. Log meredaksi OTP, token, nomor lengkap jika tidak perlu, dan URL akses bukti.

Upload memakai allowlist format, batas ukuran, pemeriksaan MIME, nama object acak, serta endpoint otorisasi. Nominal harga tidak dipercaya dari client. Raw SQL harus parameterized; fitur pencarian memvalidasi filter dan sort. Tindakan refund, perubahan harga, dan koreksi pembayaran membutuhkan alasan dan audit before/after. MFA dan second review diperluas sesuai risiko akun.

Sasaran aksesibilitas, privasi, dan kebijakan konsumen memerlukan pemeriksaan tersendiri saat produksi. Blueprint tidak mengklaim kepatuhan hukum otomatis. Durasi retensi ditetapkan pemilik setelah mempertimbangkan kebutuhan sengketa dan ketentuan yang berlaku.

### 14.2 Topologi awal

Rekomendasi: server aplikasi Linux menjalankan Nginx/PHP-FPM, queue worker, dan scheduler; PostgreSQL managed bila anggaran memungkinkan; storage foto terpisah; backup di lokasi terpisah dari sumber. Jika menggunakan satu VPS aplikasi+database, catat sebagai topologi awal dengan satu titik kegagalan dan siapkan pemulihan yang nyata. Snapshot VPS saja tidak cukup untuk memastikan database konsisten.

Sizing awal hanya hipotesis: aplikasi 2 vCPU/4 GB RAM dapat menjadi titik uji, bukan jaminan kapasitas. Uji berdasarkan concurrent users, ukuran foto, jumlah job, dan latensi. Resize atau pisahkan worker/database berdasarkan metrik. Provider hosting dipilih setelah kebutuhan region, biaya total, backup, dukungan, dan kemampuan tim diketahui.

### 14.3 Lingkungan dan deployment

Development memakai data sintetis. Staging menyerupai production dengan sandbox vendor. Production memiliki credential dan bucket terpisah. CI menjalankan lint, unit/integration tests penting, build aset, dan pemeriksaan migration. Versi dependency dikunci dan update keamanan dijadwalkan.

Urutan rilis: backup/recovery point → build release → deploy artefak → migration backward-compatible → cache config/view sesuai framework → restart worker dengan drain yang tepat → health check → smoke test → pantau. Laravel menekankan pengelolaan konfigurasi dan proses jangka panjang dalam deployment [S19]. Gunakan pola expand-contract untuk perubahan schema yang besar.

Rollback aplikasi hanya aman jika schema kompatibel. Jangan otomatis membalik migration destruktif. Rilis yang mengubah tarif/kebijakan membutuhkan versioning data terpisah dari deploy kode. Health check membedakan aplikasi hidup, koneksi database, queue heartbeat, scheduler heartbeat, dan kegagalan integrasi.

### 14.4 Target dan pemulihan

Tabel 22 berisi target awal yang perlu disesuaikan anggaran dan diuji. Ia bukan SLA yang sudah dijanjikan kepada pelanggan.

**Tabel 22. Sasaran operasional**

| Aspek | Target usulan | Cara verifikasi |
|---|---|---|
| Response aksi inti | p95 <2 detik di sisi server tanpa upload/vendor lambat | Pengukuran staging/pilot |
| Inbox status baru | Tersedia setelah commit; pengiriman eksternal dipantau terpisah | Event timestamp dan queue lag |
| Queue | Alert bila pekerjaan penting tertunda >5 menit | Worker metrics/failed jobs |
| Scheduler | Evaluasi deadline setiap menit | Heartbeat dan overdue list |
| Backup | Backup reguler; PITR bila kebutuhan/layanan mendukung | Restore ke lingkungan terisolasi |
| RPO | Usulan ≤1 jam untuk produksi | Memerlukan backup/WAL sesuai target; backup harian tidak cukup |
| RTO | Usulan ≤4 jam | Drill pemulihan termasuk akses vendor dan DNS |
| Rekonsiliasi | Kasus terbuka diperiksa pada penutupan harian | Worklist dan sign-off |

Jika anggaran hanya memungkinkan backup harian, RPO harus ditulis sesuai kemampuan aktual, bukan tetap satu jam. Backup foto, database, dan konfigurasi dipetakan bersama. Minimal lakukan restore drill sebelum pilot dan berkala setelahnya. Retensi backup tidak ditetapkan tanpa keputusan pemilik.

Runbook insiden mencakup aplikasi tidak dapat diakses, worker berhenti, database penuh, upload gagal, pesan gagal, pembayaran tidak muncul, serta kesalahan penandaan lunas. Saat sistem down, staf menggunakan catatan darurat dengan ID sementara; setelah pulih, admin memasukkan ulang dengan dedup dan audit, bukan membuat transaksi ganda.

## 15. Pengujian dan penerimaan operasional

### 15.1 Fokus pengujian

Uji memakai PostgreSQL nyata untuk constraint, transaksi, dan concurrency. Unit test untuk kalkulasi serta guard; integration test untuk reservation, receipt, approval, deadline, dan access; E2E untuk pengguna/staf lintas peran. Sandbox vendor dipakai sebelum direct integration produksi.

**Tabel 23. Skenario pengujian**

| ID | Skenario | Hasil yang harus dibuktikan |
|---|---|---|
| T01 | Dua konfirmasi berebut satu kapasitas | Satu berhasil; tidak oversell |
| T02 | Request ganda setelah timeout | Satu order dan reservation |
| T03 | Customer/admin/courier mengakses objek pihak lain | Ditolak pada API, halaman, dan media |
| T04 | Harga master berubah setelah order | Snapshot lama tidak berubah |
| T05 | Approval versi obsolete | Ditolak; pengguna melihat versi aktif |
| T06 | Satu line belum packed | Order tidak layak penyerahan |
| T07 | Bukti pembayaran belum diperiksa | Tidak dianggap lunas |
| T08 | Verifikasi lunas bersamaan deadline | Hasil konsisten dan tidak ada expiry salah |
| T09 | Pembayaran terbukti sebelum cutoff tetapi dicatat terlambat | Koreksi diaudit; tidak otomatis dari bukti mentah |
| T10 | Pickup tanpa foto wajib/upload gagal | Tidak mengaku berhasil tersimpan |
| T11 | Pembatalan setelah pickup | Return dan custody selesai sebelum terminal |
| T12 | QC kedua/rework kedua | Permission sesuai; histori utuh |
| T13 | Delivery gagal | Tidak completed; barang ditelusuri kembali |
| T14 | Refund approved tetapi belum dieksekusi | Status tidak succeeded |
| T15 | Browser offline/login user berbeda | Data privat tidak bocor melalui cache/draft |
| T16 | Worker gagal setelah commit | Outbox diproses ulang tanpa pesan/order ganda |
| T17 | Restore database dan foto | Order serta bukti dapat diakses konsisten |
| T18 | Webhook ganda/invalid/out-of-order, fase gateway | Signature/status/nominal valid; tidak double receipt |

### 15.2 UAT dan go-live

Gunakan skenario nyata: kiloan saja, satuan saja, campuran, unattended pickup, perubahan harga, rework, lunas sebelum selesai, selesai belum lunas, wajib ambil, delivery gagal, dan klaim. Staf mencoba dengan perangkat yang benar-benar dipakai. UAT menghasilkan temuan, owner tiap temuan, keputusan perbaikan, dan sign-off operasional.

Sebelum pilot: master cabang/tarif/jadwal sah, akses staf siap, SOP manual Smartlink dipahami, bukti upload tersedia, backup dipulihkan, monitoring hidup, dan kebijakan pelanggan diterbitkan. Jangan menampilkan OTP otomatis, realtime GPS, refund otomatis, atau biaya pasti jika fiturnya belum aktif.

## 16. Roadmap, KPI, biaya, dan decision log

### 16.1 Tahapan implementasi

Roadmap pada Tabel 24 berorientasi hasil. Durasi sprint baru ditetapkan setelah jumlah pengembang, kapasitas, dan hasil discovery diketahui.

**Tabel 24. Roadmap**

| Tahap | Hasil | Gate penerimaan |
|---|---|---|
| R0, validasi operasional | Tarif/cakupan/jadwal/policy, SOP Smartlink, keputusan auth/vendor | Decision wajib untuk pilot ditutup |
| R1, fondasi | Identity, branch scope, master, DB, CI, staging, storage | Access test dan migration/restore dasar |
| R2, order dan pickup | Customer wizard, reservation, batch, courier evidence | Concurrency dan custody terbukti |
| R3, fulfillment lengkap | Intake, harga/approval, job/QC, receipt manual, delivery/ambil | Semua skenario end-to-end kritis lulus |
| R4, pilot produksi | Satu cabang dahulu, klaim, monitoring, support, rekonsiliasi harian | Stabilitas dan staf dapat bekerja tanpa bypass |
| R5, rollout empat cabang | Training, master per cabang, penyesuaian kapasitas | Tidak ada kebocoran scope dan KPI dapat dihitung |
| R6, integrasi lanjutan | WhatsApp otomatis, direct payment/offline/routing sesuai prioritas | Sandbox/UAT dan rekonsiliasi vendor lulus |
| R7, evaluasi POS | Pertahankan/integrasikan Smartlink atau bangun POS | Business case, migrasi, cutover, rollback jelas |

Tahap R7 tidak berarti POS sendiri wajib. Pemisahan responsibility sejak awal menjaga opsi tersebut. Live GPS, split delivery, langganan, dan auto-routing dinilai berdasarkan manfaat dan beban pemeliharaan.

### 16.2 KPI

Tabel 25 menyatakan definisi dan sumber data. Target angka baru dibuat setelah baseline pilot.

**Tabel 25. KPI**

| KPI | Definisi awal | Data |
|---|---|---|
| Booking conversion | Order confirmed / sesi booking yang memulai alamat | Event anonim/minimal dan order |
| Pickup on-time | Pickup sukses dalam window / pickup sukses | Slot dan handover timestamp |
| First-attempt success | Stop pickup berhasil pada attempt pertama / stop pickup yang dicoba | Stop attempts |
| Utilisasi batch | Kapasitas terpakai / tersedia, titik dan unit dilaporkan terpisah | Batch/stop/package |
| Intake lead time | Harga final terbit minus waktu diterima cabang | Intake/price version |
| Processing lead time | Ready_at minus mulai job pertama | Jobs/order |
| Rework rate | Job yang mengalami rework / job diproses | QC/job events |
| Completed unpaid rate | Order baru siap dengan saldo >0 / order baru siap | Ready_at dan saldo pada event |
| Forced self-pickup rate | Expiry hak delivery karena belum lunas / order berpreferensi delivery siap | Policy snapshot/handover events |
| Delivery on-time | Delivery sukses dalam window / delivery sukses | Stop dan handover |
| Claim rate | Order dengan claim / order handed_over dalam cohort | Claims/order |
| Discrepancy rate | Invoice dengan selisih / invoice yang diperiksa | Reconciliation |

Denominator, window, dan cohort ditetapkan konsisten. Jangan membandingkan cabang tanpa volume sampel dan perbedaan jenis layanan. Kinerja queue/pesan dipantau sebagai metrik teknis, terpisah dari KPI bisnis.

### 16.3 Biaya dan vendor selection

Tabel 26 menjadi template perhitungan. Blueprint tidak mencantumkan harga vendor yang belum dikutip untuk akun merchant atau volume aktual.

**Tabel 26. Komponen biaya**

| Komponen | Variabel yang dibutuhkan | Model perhitungan |
|---|---|---|
| Hosting/DB | Instance, backup, region, support | Biaya tetap bulanan + tambahan layanan |
| Object storage | Order × foto/order × ukuran rata-rata × retensi | GB tersimpan + operasi dan biaya transfer sesuai vendor |
| Maps | Map loads, sesi search, geocoding, routes/matrix | Volume per SKU × tarif berlaku setelah allowance |
| WhatsApp | Pesan per kategori/negara, provider, aturan harga aktif | Volume × tarif kategori + biaya BSP bila ada |
| Gateway | Metode, jumlah transaksi, nilai transaksi, pajak | Biaya per metode berdasarkan kontrak merchant |
| Support | Jam rekonsiliasi dan insiden | Jam staf/pengembang × biaya waktu |
| POS sendiri | Engineering, migrasi, maintenance, support | Total biaya kepemilikan dibanding manfaat |

R2, Maps, Meta, dan Midtrans dipilih setelah estimasi konsumsi, onboarding, dukungan, dan syarat layanan diperiksa. Pasang quota/alert serta pemilik tagihan setiap vendor.

### 16.4 Decision log

Tabel 27 menghindari pengembang mengarang kebijakan. Default rekomendasi dapat digunakan untuk membangun fitur konfigurasi di staging, tetapi nilai pelanggan tidak dipublikasikan sebelum disahkan.

**Tabel 27. Decision log**

| ID | Keputusan | Usulan awal | Pemilik / batas penyelesaian |
|---|---|---|---|
| D01 | Cabang dan cakupan aktual | Pin/area milik LaundryMoe; overlap priority | Owner sebelum booking pilot |
| D02 | Tarif online, minimum, pembulatan, fee | Master per cabang; snapshot | Owner sebelum pricing production |
| D03 | Cutoff dan kapasitas | 90 menit; 8 titik/12 unit sebagai pilot | Admin+Owner sebelum slot publik |
| D04 | Ambang perubahan material | Semua perubahan jenis layanan; ambang nominal/persen ditetapkan | Owner sebelum approval production |
| D05 | Login/recovery pelanggan | Phone identity; OTP resmi jika siap | Owner+developer sebelum release auth |
| D06 | Metode pembayaran/manual proof | Mekanisme outlet terverifikasi | Owner sebelum tagihan publik |
| D07 | Batas response approval/cancellation/return | Admin follow-up; tidak auto-dispose barang | Owner sebelum SOP exception |
| D08 | Batas klaim dan kompensasi | 48 jam usulan; kerusakan/kehilangan diinvestigasi | Owner sebelum syarat layanan |
| D09 | Refund threshold | Permission admin nominal terbatas | Owner sebelum refund production |
| D10 | Storage dan barang tidak diambil | Belum aktif untuk 7/30 hari | Owner sebelum otomasi penyimpanan |
| D11 | Retensi bukti/audit/backup | Sesuai kebutuhan operasional yang disahkan | Owner sebelum produksi |
| D12 | Deadline jika rework setelah ready | Revisi beralasan+notifikasi | Owner sebelum exception siap |
| D13 | Vendor Maps/WA/storage/hosting | Kandidat Bab 12; kuota dan akun | Owner+developer sebelum onboarding |
| D14 | RPO/RTO dan backup budget | 1 jam/4 jam sebagai target uji | Owner+operator sistem sebelum go-live |
| D15 | POS masa depan | Evaluasi setelah data pilot | Owner setelah biaya/manual workload diketahui |

## 17. Panduan implementasi untuk agentic AI

### 17.1 Cara memakai paket

Baca blueprint ini sebagai spesifikasi produk dan proses, lalu diagram untuk hubungan. Data dictionary, rules, dan kontrak tertulis mengungguli tata letak gambar jika terjadi perbedaan. Jangan menyimpulkan field/endpoint dari gambar saja. Semua diagram menggunakan ID entitas dan status yang konsisten dengan Bab 7–11.

### 17.2 Struktur repository yang diusulkan

Gunakan struktur Laravel konvensional dengan domain di `app/Domain/{Module}`, application action/service di dalam modul, policies per aggregate, DTO/request validation di boundary, dan adapter vendor pada `app/Infrastructure`. Hindari membuat framework modul baru tanpa alasan. View per workspace disimpan di `resources/views`, JS PWA di `resources/js/pwa`, migration di `database/migrations`, test domain/integrasi di `tests`, dan kontrak di `docs`.

### 17.3 Urutan dan batas pekerjaan agent

1. Periksa repository dan aturan lokal, lalu buat implementation plan dengan dependency.
2. Pilih versi didukung dan catat Architecture Decision Record. Kunci dependency.
3. Implementasikan identity, branch scope, master, serta migration inti sebelum antarmuka booking.
4. Bangun vertical slice booking→pickup→intake→pricing→production→payment manual→handover.
5. Tambahkan exception dan audit di tiap slice, bukan sesudah seluruh UI selesai.
6. Jalankan pengujian Bab 15, uji concurrency pada PostgreSQL, dan dokumentasikan hasil.
7. Siapkan staging, seed data sintetis, SOP admin, serta runbook sebelum pilot.
8. Tambahkan integrasi eksternal hanya saat kontrak dan credential nyata tersedia.

Seed/demo boleh menunjukkan tarif fiktif tetapi harus berlabel demo. Tidak membuat endpoint Smartlink, hasil OTP, status payment, atau posisi kurir palsu sebagai fitur produksi. Tidak meluncurkan aturan klaim/refund/fee yang masih terbuka tanpa konfigurasi sah. Jangan mengklaim deploy berhasil sebelum health/smoke check selesai.

### 17.4 Traceability

Tabel 28 menghubungkan rancangan dengan verifikasi. Agent dapat mengembangkan backlog dari baris ini tanpa mengubah aturan.

**Tabel 28. Traceability**

| Fitur | Halaman utama | Aturan | Endpoint | Uji |
|---|---|---|---|---|
| Booking | CUS-02, ADM-03 | BR01–05 | Orders, slots, coverage | T01–03 |
| Pickup | CUR-01/02, OPS-01 | BR06–07 | Stop attempts, intake | T03, T10 |
| Pricing/approval | CUS-05, OPS-01 | BR08–09 | Price versions, approval | T04–05 |
| Produksi/QC | OPS-02/03 | BR10, BR14–16 | Jobs, QC | T06, T12 |
| Pembayaran/POS | CUS-06, ADM-05 | BR11–13, BR20 | POS reference, receipt | T07–09 |
| Penyerahan | CUR-02, ADM-02 | BR11–13, BR21 | Stop attempt, branch handover | T11, T13 |
| Klaim/refund | CUS-07, ADM-06 | BR17–19 | Claims, refunds | T14 |
| PWA/ops | Semua | Cache dan scope | Media, authenticated commands | T15–17 |
| Gateway masa depan | CUS-06 | Jalur bayar dan authenticity | Payment attempts, webhook | T18 |






## 18. Paket diagram, prompt LLM, dan PlantUML

### 18.1 Standar dan cara membaca

Arsitektur menggunakan C4 Context/Container. Component, Sequence, Activity, State, dan Deployment menggunakan UML dengan label konteks yang jelas. ER konseptual memakai Chen secara eksplisit dengan prinsip model E-R Silberschatz, Korth, Sudarshan; skema implementasi memakai Information Engineering/Crow’s Foot. Chen bukan nama alternatif untuk Crow’s Foot. Visual BPMN mengacu OMG BPMN 2.0.2 [S20]; UML Activity pendampingnya tidak diklaim sebagai file BPMN native.

PlantUML menyediakan syntax Chen `@startchen` dan Information Engineering; gunakan renderer yang mendukung kedua jenis ini [S13]. File mandiri tidak bergantung `!includeurl`, sehingga kode arsitektur tidak mengambil library eksternal saat rendering. C4 direpresentasikan melalui stereotype dan batas sistem yang eksplisit, bukan melalui pustaka C4-PlantUML.

PlantUML dan tabel spesifikasi adalah acuan hubungan. Visual LLM untuk membantu pemahaman perlu dibandingkan kembali terhadap sumber tersebut, terutama cardinality, guard, dan arah panah. Semua diagram di bawah adalah subset bertujuan tertentu; field dan transisi yang tidak digambar tetap mengikuti spesifikasi. Skema entity membubuhkan FK ke tabel master yang mungkin berada di diagram lain; tidak ada klaim bahwa tiap panel berisi seluruh database.

**Tabel 29. Daftar diagram**

| Gambar | Nama | Standar | File |
|---|---|---|---|
| 1 | C4 System Context | C4 Context, dengan stereotype eksplisit | `01_context.puml` |
| 2 | C4 Container | C4 Container; deployment dijelaskan terpisah | `02_container.puml` |
| 3 | Batas modul | UML Component Diagram untuk modular monolith | `03_modules.puml` |
| 4 | BPMN Level 1 dan pendamping aktivitas | Visual BPMN 2.0.2; kode pendamping UML Activity | `04_activity_overview.puml` |
| 5 | BPMN Level 2 dan pendamping aktivitas | Visual BPMN 2.0.2; kode pendamping UML Activity | `05_activity_fulfillment.puml` |
| 6 | Sequence reservasi order | UML Sequence | `06_sequence_booking.puml` |
| 7 | Sequence inspeksi dan persetujuan | UML Sequence | `07_sequence_pricing.puml` |
| 8 | Sequence rekonsiliasi manual | UML Sequence | `08_sequence_manual_pos.puml` |
| 9 | State lifecycle order | UML State Machine | `09_state_order.puml` |
| 10 | State penyerahan dan hak delivery | UML State Machine | `10_state_handover.puml` |
| 11 | ER konseptual inti | Prinsip E-R Silberschatz/Korth/Sudarshan; visual Chen | `11_er_conceptual.puml` |
| 12 | Skema order dan harga | Information Engineering / Crow’s Foot | `12_schema_orders.puml` |
| 13 | Skema penjadwalan dan operasi | Information Engineering / Crow’s Foot | `13_schema_operations.puml` |
| 14 | Skema pembayaran, rekonsiliasi, dan klaim | Information Engineering / Crow’s Foot | `14_schema_billing_claims.puml` |
| 15 | UML Deployment | UML Deployment; topologi rekomendasi | `15_deployment.puml` |
| 16 | Sequence pembayaran gateway masa depan | UML Sequence; fase berikutnya | `16_sequence_future_payment.puml` |

### 18.2 Instruksi visual bersama

Aturan visual bersama: latar putih, teks hitam, aksen merah LaundryMoe bila membantu, tipografi sans-serif, label pendek dalam Bahasa Indonesia, tidak memakai logo vendor dekoratif, semua panah diberi makna, tidak ada garis melewati teks atau simbol. Gunakan kanvas landscape untuk sequence/arsitektur dan landscape multi-panel bila skema padat. Setiap gambar memiliki judul, nomor, legenda simbol, serta catatan batas scope. Prioritaskan keterbacaan di layar; pecah panel bila perlu. Tidak menambah entity/status/integrasi dari imajinasi. Jika renderer gagal, perbaiki layout/syntax tanpa mengubah makna hubungan. Jangan memperlakukan kode PlantUML activity sebagai BPMN native.

### 18.3 Gambar 1. C4 System Context

**Standar:** C4 Context, dengan stereotype eksplisit.

Fokusnya adalah hubungan manusia, platform, dan sistem eksternal. Garis manual melalui Branch Admin berbeda dari integrasi API. Smartlink tidak dihubungkan sebagai API aktif.

**Prompt LLM visual:**

```text
Buat C4 System Context Diagram untuk LaundryMoe. Software system utama: Platform PWA LaundryMoe. Person: Customer, Branch Admin, Laundry Operator, Courier, Owner. External software system: Smartlink (rekonsiliasi manual saat ini), Google Maps Platform, Meta WhatsApp (opsional), Midtrans (fase berikutnya). Branch Admin mengoperasikan PWA dan melakukan entri/verifikasi pada Smartlink; tidak ada koneksi API PWA-Smartlink. Customer memesan dan memantau; Operator memproses; Courier menjalankan kunjungan; Owner mengatur. Relasi Maps API berlaku untuk kebutuhan lokasi; WA opsional untuk pesan; Midtrans dashed future untuk pembayaran. Beri batas system, label arah hubungan, serta legenda aktif/manual/future. Ini adalah diagram konteks, bukan diagram server. Jangan menambah database atau detail teknologi internal.
```

**Kode PlantUML (01_context.puml):**

```plantuml
@startuml
!pragma layout smetana
title C4 Context - Platform PWA LaundryMoe
top to bottom direction
skinparam backgroundColor white
skinparam shadowing false
actor Customer as C
actor "Branch Admin" as A
actor "Laundry Operator" as O
actor Courier as K
actor Owner as W
rectangle "Platform PWA LaundryMoe\n[Software System]\nOrder dan fulfillment" as SYS
rectangle "Smartlink\n[External Software System]\nTransaksi outlet" as POS
rectangle "Google Maps Platform\n[External Software System]" as MAP
rectangle "Meta WhatsApp\n[External System, opsional]" as WA
rectangle "Midtrans\n[External System, fase berikutnya]" as PAY
C --> SYS : Memesan dan memantau
A --> SYS : Mengelola cabang dan rekonsiliasi
O --> SYS : Intake, job, QC
K --> SYS : Pickup, delivery, bukti
W --> SYS : Kebijakan dan kinerja
A --> POS : Entri dan verifikasi MANUAL
SYS --> MAP : API lokasi sesuai fase
SYS ..> WA : API pesan bila aktif
SYS ..> PAY : API pembayaran FUTURE
note bottom of POS
Tidak ada endpoint Smartlink yang digunakan.
Penghubung tahap awal adalah Branch Admin.
end note
@enduml
```

### 18.4 Gambar 2. C4 Container

**Standar:** C4 Container; deployment dijelaskan terpisah.

Web application Laravel dan worker memakai codebase yang sama. Container berarti aplikasi/data store. Fitur vendor yang belum diaktifkan ditandai opsional atau future.

**Prompt LLM visual:**

```text
Buat C4 Container Diagram dalam boundary Platform LaundryMoe. Container browser PWA adalah client; Laravel Web Application menyajikan Blade/Livewire dan JSON endpoints; PostgreSQL menyimpan domain, queue awal, outbox, audit; Worker dan Scheduler adalah proses aplikasi. Private object storage R2 menyimpan bukti. Browser->Laravel HTTPS/session; Laravel->PostgreSQL SQL; Worker->PostgreSQL membaca outbox/queue; Scheduler->PostgreSQL mengevaluasi deadline; Laravel/Worker->R2 operasi file privat. External Maps, Meta WhatsApp opsional, Midtrans future. Service worker berada di browser, bukan server. Tidak menggambar setiap modul sebagai microservice. Sertakan teknologi dan label koneksi. Smartlink tidak memiliki koneksi API aktif.
```

**Kode PlantUML (02_container.puml):**

```plantuml
@startuml
!pragma layout smetana
title C4 Container - Platform LaundryMoe
top to bottom direction
skinparam shadowing false
rectangle "Browser Customer / Staf\n[Client]\nPWA, Blade/Livewire, service worker" as UI
rectangle "Platform LaundryMoe" {
 rectangle "Laravel Web Application\n[Container: PHP]\nPolicies, domain actions, views, JSON" as WEB
 rectangle "Queue Worker\n[Process: Laravel CLI]\nOutbox dan notifikasi" as WORK
 rectangle "Scheduler\n[Process: Laravel CLI]\nDeadline dan pengingat" as SCH
 database "PostgreSQL\n[Data Store]\nDomain, queue, outbox, audit" as DB
}
cloud "Private Object Storage\n[Data Store: Cloudflare R2]" as R2
rectangle "Maps API\n[External System]" as MAP
rectangle "WhatsApp API\n[External, opsional]" as WA
rectangle "Midtrans API\n[External, future]" as PAY
UI --> WEB : HTTPS + cookie / CSRF
WEB --> DB : SQL transaction
WORK --> DB : Read outbox / jobs; record result
SCH --> DB : Lock dan evaluasi deadline
WEB --> R2 : Upload / signed access
WORK --> R2 : Pemrosesan file bila perlu
WEB --> MAP : Lokasi
WORK ..> WA : Pesan jika aktif
WEB ..> PAY : Payment API future
@enduml
```

### 18.5 Gambar 3. Batas modul

**Standar:** UML Component Diagram untuk modular monolith.

Komponen merupakan pembagian tanggung jawab kode. Hubungan menunjukkan pemakaian kontrak dan tidak menyatakan pemanggilan jaringan.

**Prompt LLM visual:**

```text
Buat UML Component Diagram untuk modular monolith Laravel LaundryMoe. Kelompokkan Identity/Customer, Catalog/Coverage/Scheduling, Orders, Operations, Routing/Handover, Billing/POS Reconciliation/Claims, dan Notifications/Audit. Controllers/Livewire memanggil application services melalui policies. Orders menggunakan Catalog, Coverage, Scheduling; Operations menggunakan Orders; Routing dan Handover memeriksa Orders, Scheduling, Billing; Claims menggunakan Orders dan Billing. Semua perubahan sensitif dicatat Audit, pesan dipublikasikan melalui outbox. POS Adapter tahap awal ManualPosAdapter; vendor adapter Maps, WA optional, Midtrans future. Maksimal lima komponen dalam satu baris dan label dependency yang bermakna. Jangan memberi stereotype microservice.
```

**Kode PlantUML (03_modules.puml):**

```plantuml
@startuml
!pragma layout smetana
title Batas Modul - Satu Codebase Laravel
top to bottom direction
skinparam componentStyle rectangle
component "HTTP / Livewire Boundary" as UI
component "Identity + Customer" as ID
component "Catalog + Coverage + Scheduling" as PLAN
component Orders as ORD
component "Operations: Intake / Job / QC" as OPS
component "Routing + Handover" as ROUTE
component "Billing + POS Reconciliation" as BILL
component Claims as CLAIM
component "Outbox + Notifications + Audit" as EVENT
component "Vendor Adapters\nManual POS / Maps / WA / Future Payment" as ADAPT
UI --> ID : authorize
UI --> ORD : command
ORD --> PLAN : quote dan reserve
OPS --> ORD : pricing dan line
ROUTE --> ORD : order dan custody
ROUTE --> PLAN : capacity
ROUTE --> BILL : check balance
CLAIM --> ORD : evidence dan handover
CLAIM --> BILL : refund action
BILL --> ADAPT : external reference
ORD --> EVENT : event + audit
OPS --> EVENT : event + audit
BILL --> EVENT : event + audit
EVENT --> ADAPT : optional delivery
@enduml
```

### 18.6 Gambar 4. BPMN Level 1 dan pendamping aktivitas

**Standar:** Visual BPMN 2.0.2; kode pendamping UML Activity.

Visual diminta sebagai BPMN standar. PlantUML ini merupakan activity diagram pendamping yang memetakan tahap utama, bukan file BPMN native. Customer pada visual BPMN berupa black-box pool.

**Prompt LLM visual:**

```text
Buat BPMN 2.0.2 Level 1 berjudul Scheduled Laundry Pickup & Fulfillment Service. Pool Customer black-box di atas tanpa task. Pool LaundryMoe berisi lane Branch Admin, Laundry Operator, Courier. Awal Message Start menerima order, lalu subprocess Alokasi cabang dan slot, Susun batch pickup, Pickup dan bukti, Intake dan harga final, gateway XOR Perubahan material?, subprocess Persetujuan customer bila Ya, lalu gateway parallel: Pencatatan transaksi dan pemantauan pembayaran pada Admin; Pengerjaan, QC, pengemasan pada Operator. Jangan memakai AND-join yang menunggu pembayaran tanpa batas; setelah pekerjaan siap, evaluasi saldo dan hak penyerahan melalui subprocess kelayakan. Lanjut pilihan delivery terjadwal atau ambil cabang, bukti penyerahan, end. Klaim merupakan proses pascaserah terima terpisah. Message flow Customer hanya dashed antar pool; sequence flow solid hanya di dalam pool. Legenda event, subprocess plus marker, XOR, AND, sequence, message, data association. Black-box pool tidak diberi task atau marker v buatan. Gunakan header hitam teks putih, lane label vertikal, task putih rounded, garis hitam, ruang lega, tanpa garis melalui label. Warna start hijau/end merah boleh sebagai gaya, tetapi outline BPMN tetap benar.
```

**Kode PlantUML (04_activity_overview.puml):**

```plantuml
@startuml
title Pendamping BPMN Level 1 - UML Activity
|Customer|
start
:Kirim order dan pilih slot;
|Branch Admin / Sistem|
:Validasi cabang dan reserve slot;
:Susun batch; tugaskan Courier;
|Courier|
:Pickup dan catat bukti;
|Laundry Operator|
:Intake dan harga final;
if (Perubahan material?) then (Ya)
 |Customer|
 :Putuskan versi perubahan;
 if (Disetujui?) then (Ya)
 else (Tidak)
  |Branch Admin|
  :Sesuaikan layanan atau selesaikan return;
  stop
 endif
endif
fork
 |Branch Admin|
 :Buat transaksi Smartlink;
 :Catat referensi; aktifkan monitoring asinkron;
fork again
 |Laundry Operator|
 :Pengerjaan, QC, dan pengemasan;
end fork
|Branch Admin / Sistem|
:Ketika semua line siap, evaluasi saldo dan hak delivery;
:Jadwalkan penyerahan setelah lunas;
|Courier / Branch Admin|
:Delivery atau ambil cabang; catat bukti;
stop
@enduml
```

### 18.7 Gambar 5. BPMN Level 2 dan pendamping aktivitas

**Standar:** Visual BPMN 2.0.2; kode pendamping UML Activity.

Diagram mengeksplisitkan pekerjaan tanpa pembayaran di awal dan keputusan penyerahan. Aktivitas verifikasi dapat terjadi sebelum atau sesudah ready; gateway kelayakan membaca saldo saat itu.

**Prompt LLM visual:**

```text
Buat BPMN 2.0.2 Level 2 untuk fulfillment LaundryMoe, dibagi menjadi panel A Booking/Pickup, B Intake/Processing, C Payment/Handover agar terbaca. Pool Customer black-box; pool LaundryMoe lane Branch Admin, Operator, Courier. Panel A: message start order, coverage+slot validation, XOR valid, reserve, batch, pickup, XOR sukses, intake. Panel B: actual service lines, publish price version, XOR material, request approval via message Customer, approve/revise/return exception. Pengerjaan boleh dimulai sebelum lunas setelah pricing sah. QC loop sekali oleh Operator, rework kedua perlu Admin. Semua line packed menghasilkan ready_at. Panel C: monitoring receipt manual berjalan independen; evaluasi method dan balance. Unpaid ready: timer pengingat 24/48 jam; pada 72 jam jika unpaid tandai self-pickup required. Delivery hanya jika lunas, semua line packed, delivery entitlement valid, slot layak; lalu batch dan proof. Branch pickup termasuk forced pickup perlu lunas dan proof. Delivery failed kembali cabang untuk tindak lanjut, bukan end sukses. Cancel setelah pickup harus return barang. Gambarkan timer sebagai event dan XOR dengan label kondisi; message flow hanya antar pool. Tampilkan klaim 48 jam sebagai usulan kebijakan dengan anotasi, bukan aturan yang sudah disahkan. Jangan membuat seluruh sistem berhenti menunggu join pembayaran. Label panel dan connector referensi jelas, legenda standar BPMN, hitam/putih aksen merah dan hijau pada event.
```

**Kode PlantUML (05_activity_fulfillment.puml):**

```plantuml
@startuml
title Pendamping BPMN Level 2 - Produksi dan Penyerahan
|Laundry Operator|
start
:Intake, actual lines, versi harga;
if (Perubahan material?) then (Ya)
 |Customer|
 :Setujui atau tolak versi aktif;
 if (Setuju?) then (Ya)
 else (Tidak)
  |Branch Admin|
  :Revisi layanan atau return-to-customer;
  stop
 endif
endif
|Laundry Operator|
:Process job per line;
:QC dan rework sesuai permission;
:Semua line packed; catat ready_at;
|Branch Admin / Sistem|
:Baca saldo receipt verified;
if (Lunas?) then (Belum)
 :Pengingat pada 24 dan 48 jam bila masih unpaid;
 :Evaluasi lagi sampai lunas atau deadline 72 jam;
 if (Masih unpaid pada deadline?) then (Ya)
  :Tandai self-pickup required;
  :Tunggu verifikasi lunas;
  :Serahkan di cabang dengan bukti;
  stop
 endif
endif
if (Delivery dipilih dan hak valid?) then (Ya)
 :Reserve delivery slot dan bentuk batch;
 |Courier|
 :Delivery attempt;
 if (Sukses dan bukti sah?) then (Ya)
  :Catat handover;
 else (Tidak)
  :Barang kembali cabang;
  |Branch Admin|
  :Tindak lanjut dan penjadwalan ulang;
  stop
 endif
else (Ambil cabang)
 |Branch Admin|
 :Verifikasi lunas dan penerima;
 :Catat branch handover;
endif
:Order completed;
stop
@enduml
```

### 18.8 Gambar 6. Sequence reservasi order

**Standar:** UML Sequence.

Slot terakhir dilindungi row lock dan unique idempotency scope. Event dan order commit bersama sebelum dikirim worker.

**Prompt LLM visual:**

```text
Buat UML Sequence Diagram reservasi order LaundryMoe. Participant Customer UI, Order Action, PostgreSQL, Outbox Worker. UI mengirim POST orders dengan idempotency key. Action authorize, validasi coverage/tarif/slot, begin transaction, claim idempotency key dan lock slot, cek cutoff/capacity. Alt tidak layak: rollback+409, UI pertahankan draft. Else: insert order/snapshot/reservation/audit/outbox/result, commit, 201. Worker kemudian claim outbox, membuat inbox/notifikasi dan record hasil dengan dedup. Note request key sama memberi hasil sama, payload berbeda 409. Tidak ada request ke Smartlink pada konfirmasi order.
```

**Kode PlantUML (06_sequence_booking.puml):**

```plantuml
@startuml
title Sequence - Konfirmasi Order dan Reservasi
actor Customer
participant "PWA UI" as UI
participant "Order Action" as APP
database PostgreSQL as DB
participant "Outbox Worker" as WORK
Customer -> UI : Konfirmasi
UI -> APP : POST orders + Idempotency-Key
APP -> APP : Authorize dan validate
APP -> DB : BEGIN; claim key; lock slot
APP -> DB : Check cutoff dan capacity
alt Tidak layak / capacity habis
 APP -> DB : ROLLBACK
 APP --> UI : 409 / 422
 UI --> Customer : Isian tetap; pilih alternatif
else Layak
 APP -> DB : INSERT order, snapshots, reservation
 APP -> DB : INSERT audit, outbox, idempotency result
 APP -> DB : COMMIT
 APP --> UI : 201 order + confirmed slot
 WORK -> DB : Claim committed outbox
 WORK -> WORK : Delivery dengan dedup key
 WORK -> DB : Record inbox / outcome
end
note over APP, DB
Key sama + payload sama: hasil order sama.
Key sama + payload berbeda: 409.
end note
@enduml
```

### 18.9 Gambar 7. Sequence inspeksi dan persetujuan

**Standar:** UML Sequence.

Persetujuan mengacu price_version_id. Revisi tidak menimpa persetujuan versi lama atau mengubah snapshot invoice diam-diam.

**Prompt LLM visual:**

```text
Buat UML Sequence Diagram Operator, Pricing Action, PostgreSQL, Customer PWA, Branch Admin. Operator mencatat actual lines, kondisi, dan eta. Action simpan price version. Alt perubahan material: status awaiting_approval, customer melihat before/after, customer mengirim decision dengan version_id, action lock order dan cek active version, jika obsolete 409, jika approve simpan consent dan aktifkan production eligibility; jika reject buat tugas revise/return Admin. Else tidak material: rekam basis consent pemesanan dan approved version. Pencatatan Smartlink dilakukan Admin setelah versi sah, secara manual. Pengerjaan dapat dimulai sebelum lunas. Diagram ini tidak menyamakan approval dengan pembayaran.
```

**Kode PlantUML (07_sequence_pricing.puml):**

```plantuml
@startuml
title Sequence - Harga Final dan Persetujuan
actor Operator as OP
participant "Pricing Action" as APP
database PostgreSQL as DB
participant "Customer PWA" as UI
actor "Branch Admin" as ADM
OP -> APP : Submit actual lines, conditions, ETA
APP -> DB : Lock order; create price version
alt Perubahan material
 APP -> DB : awaiting_approval + outbox
 APP --> UI : Tampilkan perubahan versi vN
 UI -> APP : Decision(price_version_id, expected_version)
 APP -> DB : Lock; check active version
 alt Versi obsolete
  APP --> UI : 409; muat versi terbaru
 else Approve
  APP -> DB : Consent + approved version + audit
  APP --> OP : Production eligible
 else Reject
  APP -> DB : revision_required
  APP --> ADM : Revisi layanan / selesaikan return
 end
else Sesuai dasar yang disepakati
 APP -> DB : Approved version; record booking consent basis
 APP --> OP : Production eligible
end
note over ADM, DB
Entri Smartlink manual setelah pricing sah.
Production tidak mensyaratkan lunas.
end note
@enduml
```

### 18.10 Gambar 8. Sequence rekonsiliasi manual

**Standar:** UML Sequence.

Panah ke Smartlink merupakan tindakan manusia. PWA hanya menyimpan referensi dan hasil verifikasi dari admin, bukan melakukan API call ke Smartlink.

**Prompt LLM visual:**

```text
Buat UML Sequence Diagram rekonsiliasi manual dengan participant Branch Admin, PWA, Smartlink UI, PostgreSQL. Admin membaca versi harga/invoice sah dari PWA, membuat transaksi secara manual di Smartlink, menyalin outlet+ID+nominal ke PWA. PWA memvalidasi uniqueness dan kesesuaian. Alt selisih buka discrepancy; admin periksa dan koreksi beralasan. Admin memeriksa pembayaran pada transaksi/sumber pembayaran, lalu mengirim verified receipt dengan paid_at, verifier, nominal, evidence. PWA menghitung saldo dan delivery eligibility serta mencatat audit. Jangan menggambar PWA memanggil endpoint Smartlink. Tampilkan paid_at berbeda verified_at dan bukti customer tidak otomatis lunas.
```

**Kode PlantUML (08_sequence_manual_pos.puml):**

```plantuml
@startuml
title Sequence - Rekonsiliasi Smartlink Manual
actor "Branch Admin" as ADM
participant PWA as APP
participant "Smartlink UI" as POS
database PostgreSQL as DB
ADM -> APP : Buka invoice versi sah
APP --> ADM : Rincian line dan total
ADM -> POS : MANUAL create transaction
POS --> ADM : Outlet, ID, nominal
ADM -> APP : Catat referensi transaksi
APP -> DB : Check unique reference dan amount
alt Selisih
 APP -> DB : Open discrepancy
 APP --> ADM : Periksa rincian / koreksi beralasan
else Sesuai
 APP -> DB : Await payment update / reconciliation
end
ADM -> POS : MANUAL verify payment
POS --> ADM : Data pembayaran aktual
ADM -> APP : Verified receipt + paid_at + evidence
APP -> DB : Lock invoice/order; receipt; saldo; audit
APP -> DB : Recalculate handover eligibility + outbox
APP --> ADM : Status terverifikasi
note over APP, POS
Tidak ada API call antara PWA dan Smartlink.
paid_at adalah waktu pembayaran; verified_at waktu verifikasi PWA.
end note
@enduml
```

### 18.11 Gambar 9. State lifecycle order

**Standar:** UML State Machine.

Lifecycle order tetap sederhana; pricing, job, pembayaran, dan klaim memiliki state sendiri. Completed berarti penyerahan berhasil, bukan hanya produksi selesai.

**Prompt LLM visual:**

```text
Buat UML State Machine lifecycle LaundryMoe dengan state draft (opsional jika server draft dipakai), confirmed, in_fulfillment, completed, cancelled. Initial ke confirmed saat POST order tervalidasi dan reservasi sah; confirmed ke in_fulfillment saat pickup succeeded; confirmed ke cancelled saat pembatalan sebelum pickup dengan capacity released. in_fulfillment ke completed hanya setelah handover succeeded dan lunas. in_fulfillment ke cancelled hanya setelah return selesai jika ada custody dan kewajiban tagihan pembatalan selesai. Klaim adalah lifecycle tiket terpisah yang dapat dibuka setelah completed, bukan state yang menghapus completed. Production/payment/pricing bukan digabung menjadi state di diagram ini. Gunakan event [guard] / action pada transisi, initial dan final node, serta note definisi completed.
```

**Kode PlantUML (09_state_order.puml):**

```plantuml
@startuml
title State - Lifecycle Order
state confirmed
state in_fulfillment
state completed
state cancelled
[*] --> confirmed : OrderConfirmed [slot valid] / reserve
confirmed --> in_fulfillment : PickupSucceeded [proof valid]
confirmed --> cancelled : CancelBeforePickup / release reservation
in_fulfillment --> completed : HandoverRecorded [paid and proof valid]
in_fulfillment --> cancelled : ReturnCompleted [custody cleared and obligations settled]
completed --> [*]
cancelled --> [*]
note right of completed
Klaim memakai state tiket terpisah.
completed tidak berarti sekadar laundry siap.
end note
note left of in_fulfillment
Pricing, payment, job, dan handover
adalah dimensi state yang terpisah.
end note
@enduml
```

### 18.12 Gambar 10. State penyerahan dan hak delivery

**Standar:** UML State Machine.

Batas waktu dimulai dari ready_at. Pilihan ambil cabang sejak awal dibedakan dari wajib ambil akibat belum lunas. Pembayaran setelah expiry tidak otomatis menghidupkan hak delivery.

**Prompt LLM visual:**

```text
Buat UML State Machine penyerahan order LaundryMoe. States not_ready, ready_unpaid, ready_for_delivery, ready_for_branch_pickup, scheduled, out_for_delivery, delivery_failed, self_pickup_required, handed_over, return_required, returned. not_ready ke ready_unpaid ketika AllLinesPacked dan unpaid, ke ready_for_delivery bila paid+delivery+entitlement, ke ready_for_branch_pickup bila paid+branch method. ready_unpaid self transition pada 24/48h untuk reminder jika unpaid; ke self_pickup_required pada 72h jika unpaid; ke ready_for_delivery jika paid before deadline + delivery; ke ready_for_branch_pickup jika paid+branch preference. self_pickup_required tetap state setelah paid; handed_over hanya paid dan proof branch. ready_for_delivery->scheduled setelah reserve capacity; scheduled->out_for_delivery; out_for_delivery->handed_over jika success+proof+paid; ->delivery_failed jika fail; delivery_failed->scheduled jika reschedule valid atau ->ready_for_branch_pickup bila method berubah sah. ready_for_branch_pickup->handed_over dengan paid/proof. ReturnRequired pada cancellation after pickup; Returned setelah bukti return. Jelaskan koreksi late verification hanya oleh Admin dengan bukti dan audit. Jangan panah paid after expiry otomatis ke delivery. Guard expiry 72 jam berlaku jika preferensi delivery dan unpaid. Pilihan ambil cabang sejak awal tidak dihitung sebagai forced self pickup. Diagram menunjukkan transisi utama; reversal pembayaran dan return dari state lain mengikuti aturan tertulis blueprint.
```

**Kode PlantUML (10_state_handover.puml):**

```plantuml
@startuml
title State - Penyerahan Order
state not_ready
state ready_unpaid
state ready_for_delivery
state ready_for_branch_pickup
state scheduled
state out_for_delivery
state delivery_failed
state self_pickup_required
state handed_over
state return_required
state returned
[*] --> not_ready
not_ready --> ready_unpaid : AllLinesPacked [unpaid]
not_ready --> ready_for_delivery : AllLinesPacked [paid and delivery and entitled]
not_ready --> ready_for_branch_pickup : AllLinesPacked [paid and branch pickup]
ready_unpaid --> ready_unpaid : 24h / 48h [unpaid] / reminder
ready_unpaid --> ready_for_delivery : ReceiptVerified [paid before deadline and delivery]
ready_unpaid --> ready_for_branch_pickup : ReceiptVerified [paid and branch pickup]
ready_unpaid --> self_pickup_required : Deadline72h [unpaid and delivery preference] / expire entitlement
ready_for_delivery --> scheduled : ReserveDelivery [capacity valid]
scheduled --> out_for_delivery : CourierDeparted
out_for_delivery --> handed_over : DeliverySucceeded [paid and proof valid]
out_for_delivery --> delivery_failed : DeliveryAttemptFailed
delivery_failed --> scheduled : Reschedule [eligible and capacity valid]
delivery_failed --> ready_for_branch_pickup : ChangeMethod [authorized]
ready_for_branch_pickup --> handed_over : BranchHandover [paid and proof valid]
self_pickup_required --> self_pickup_required : ReceiptVerified / update balance
self_pickup_required --> handed_over : BranchHandover [paid and proof valid]
not_ready --> return_required : CancellationAfterPickup [custody active]
return_required --> returned : ReturnRecorded [proof valid]
returned --> [*]
handed_over --> [*]
note right of self_pickup_required
paid setelah expiry tidak otomatis memulihkan delivery.
Koreksi pembayaran sebenarnya sebelum deadline
memerlukan bukti dan audit Admin.
end note
@enduml
```

### 18.13 Gambar 11. ER konseptual inti

**Standar:** Prinsip E-R Silberschatz/Korth/Sudarshan; visual Chen.

Entitas adalah objek bisnis dan belum seluruh tabel implementasi. Key digarisbawahi, relationship diamond, atribut oval; garis ganda menunjukkan total participation. Draft dan intake dijelaskan di catatan teks.

**Prompt LLM visual:**

```text
Buat ER konseptual LaundryMoe menggunakan Chen secara konsisten dengan prinsip E-R pada Database System Concepts oleh Silberschatz, Korth, Sudarshan. Rectangles: Customer (customer_id key, name), Branch (branch_id key, name), Order (order_id key, order_number), ServiceLine (line_id key, quantity), Service (service_id key, name), Invoice (invoice_id key, total), Receipt (receipt_id key, amount). Diamonds: Places Customer 1 : N Order (Order total, Customer partial); Owns Branch 1 : N Order (Order total); Contains Order 1 : N ServiceLine (line total; order partial sebelum intake); Uses Service 1 : N ServiceLine (line total); BilledAs Order 1 : N Invoice (invoice total; order partial sebelum harga); SettledBy Invoice 1 : N Receipt (receipt total; invoice partial unpaid). Atribut oval, key underlined, total participation double line, cardinality 1/N dengan legenda. Jangan menyebut ServiceLine weak karena punya key sendiri. Jangan menaruh FK sebagai relationship tambahan pada diagram konsep. Di samping gambar beri note: satu invoice aktif per order; banyak invoice untuk histori revision; minimal satu line saat pricing diterbitkan. PlantUML @startchen menjadi acuan hubungan; tabel kardinalitas blueprint adalah acuan min/max.
```

**Kode PlantUML (11_er_conceptual.puml):**

```plantuml
@startchen
entity Customer {
 customer_id <<key>>
 name
}
entity Branch {
 branch_id <<key>>
 name
}
entity Order {
 order_id <<key>>
 order_number
}
entity ServiceLine {
 line_id <<key>>
 quantity
}
entity Service {
 service_id <<key>>
 name
}
entity Invoice {
 invoice_id <<key>>
 total
}
entity Receipt {
 receipt_id <<key>>
 amount
}
relationship Places {
}
Places -1- Customer
Places =N= Order
relationship Owns {
}
Owns -1- Branch
Owns =N= Order
relationship Contains {
}
Contains -1- Order
Contains =N= ServiceLine
relationship Uses {
}
Uses -1- Service
Uses =N= ServiceLine
relationship BilledAs {
}
BilledAs -1- Order
BilledAs =N= Invoice
relationship SettledBy {
}
SettledBy -1- Invoice
SettledBy =N= Receipt
@endchen
```

### 18.14 Gambar 12. Skema order dan harga

**Standar:** Information Engineering / Crow’s Foot.

Skema inti memakai snapshot untuk alamat dan harga. Relasi opsional merepresentasikan order sebelum intake atau sebelum pricing; syarat minimum saat publish tetap di service layer.

**Prompt LLM visual:**

```text
Buat ERD logical/physical Crow's Foot order dan harga. Tabel users, branches, orders, order_address_snapshots, requested_lines, service_lines, price_versions, price_items, approvals. Isi PK/FK dan kolom inti sesuai kode. users/branches masing-masing 1 ke 0..N orders; orders 1 ke 1..N address snapshots dan requested_lines (confirmed order); orders 1 ke 0..N service_lines dan price_versions; price_versions 1 ke 1..N price_items (published); price_versions 1 ke 0..N approvals; service_lines 0..1 ke 0..N price_items (fee item tidak punya service line). Ketentuan cross-parent: price_item line harus dalam order yang sama; approval mengacu versi aktif; version_no unique per order. Pisahkan dari ER konseptual Chen. PK/FK, mandatory/optional, legenda crow's foot dan note invariant harus jelas.
```

**Kode PlantUML (12_schema_orders.puml):**

```plantuml
@startuml
!pragma layout smetana
title Skema Order dan Harga - Crow's Foot
hide circle
skinparam linetype ortho
entity users {
 * id : uuid <<PK>>
 --
 * name : text
 * phone_normalized : text <<UK>>
}
entity branches {
 * id : uuid <<PK>>
 --
 * code : text <<UK>>
}
entity orders {
 * id : uuid <<PK>>
 --
 * customer_id : uuid <<FK>>
 * branch_id : uuid <<FK>>
 * public_number : text <<UK>>
 * lifecycle : text
 * pricing_status : text
 * version : bigint
}
entity order_address_snapshots {
 * id : uuid <<PK>>
 --
 * order_id : uuid <<FK>>
 * purpose : text
 * address_text : text
 pin_lat : numeric
 pin_lng : numeric
}
entity requested_lines {
 * id : uuid <<PK>>
 --
 * order_id : uuid <<FK>>
 * service_id : uuid <<FK>>
 estimated_qty : numeric
}
entity service_lines {
 * id : uuid <<PK>>
 --
 * order_id : uuid <<FK>>
 * service_id : uuid <<FK>>
 * actual_qty : numeric
}
entity price_versions {
 * id : uuid <<PK>>
 --
 * order_id : uuid <<FK>>
 * version_no : integer
 * total : bigint
 * status : text
}
entity price_items {
 * id : uuid <<PK>>
 --
 * price_version_id : uuid <<FK>>
 service_line_id : uuid <<FK>>
 * qty : numeric
 * unit_price : bigint
 * amount : bigint
}
entity approvals {
 * id : uuid <<PK>>
 --
 * price_version_id : uuid <<FK>>
 * decision : text
 * channel : text
 * decided_at : timestamptz
}
users ||--o{ orders : customer
branches ||--o{ orders : owns
orders ||--|{ order_address_snapshots : snapshot
orders ||--|{ requested_lines : requests
orders ||--o{ service_lines : actual
orders ||--o{ price_versions : versions
price_versions ||--|{ price_items : published_items
price_versions ||--o{ approvals : decisions
service_lines |o--o{ price_items : optional_fee_link
note bottom of price_versions
UNIQUE(order_id, version_no).
Published version has >=1 item.
Draft staging before publish may have 0.
end note
@enduml
```

### 18.15 Gambar 13. Skema penjadwalan dan operasi

**Standar:** Information Engineering / Crow’s Foot.

Diagram ini mengeksplisitkan kunjungan yang dapat gagal lebih dari sekali, job per line, serta bukti pengambilan cabang yang tidak harus mempunyai stop kurir.

**Prompt LLM visual:**

```text
Buat Crow's Foot ERD scheduling/operations LaundryMoe dengan tables orders, slots, slot_reservations, route_batches, route_stops, stop_attempts, handover_records, service_lines, laundry_jobs, qc_checks. Slot 1 ke 0..N reservations; order 1 ke 0..N reservations, stops, handover_records, service_lines; batch 1 ke 0..N stops; stop 1 ke 0..N attempts; attempt 0..1 ke 0..N handover records sehingga handover cabang boleh tanpa attempt. Line 1 ke 0..N job histori; job 1 ke 0..N QC. Tampilkan PK/FK dan state. Note same branch, unique active reservation per order/type, packed semua line sebelum delivery, maksimal satu job aktif per line pada MVP, dan attempt bukan order baru.
```

**Kode PlantUML (13_schema_operations.puml):**

```plantuml
@startuml
!pragma layout smetana
title Skema Scheduling dan Operations - Crow's Foot
hide circle
skinparam linetype ortho
entity orders { 
 * id : uuid <<PK>>
 --
 * branch_id : uuid <<FK>>
 ready_at : timestamptz
}
entity slots {
 * id : uuid <<PK>>
 --
 * branch_id : uuid <<FK>>
 * type : text
 * cutoff_at : timestamptz
 * max_stops : integer
 * max_units : integer
}
entity slot_reservations {
 * id : uuid <<PK>>
 --
 * order_id : uuid <<FK>>
 * slot_id : uuid <<FK>>
 * type : text
 * units : integer
 * status : text
}
entity route_batches {
 * id : uuid <<PK>>
 --
 * branch_id : uuid <<FK>>
 courier_id : uuid <<FK>>
 * state : text
}
entity route_stops {
 * id : uuid <<PK>>
 --
 * batch_id : uuid <<FK>>
 * order_id : uuid <<FK>>
 * type : text
 * sequence : integer
 * state : text
}
entity stop_attempts {
 * id : uuid <<PK>>
 --
 * stop_id : uuid <<FK>>
 * attempt_no : integer
 * result : text
}
entity handover_records {
 * id : uuid <<PK>>
 --
 * order_id : uuid <<FK>>
 stop_attempt_id : uuid <<FK>>
 * type : text
 * occurred_at : timestamptz
}
entity service_lines {
 * id : uuid <<PK>>
 --
 * order_id : uuid <<FK>>
}
entity laundry_jobs {
 * id : uuid <<PK>>
 --
 * service_line_id : uuid <<FK>>
 * state : text
 * rework_count : integer
}
entity qc_checks {
 * id : uuid <<PK>>
 --
 * job_id : uuid <<FK>>
 * outcome : text
}
orders ||--o{ slot_reservations
slots ||--o{ slot_reservations
orders ||--o{ route_stops
route_batches ||--o{ route_stops
route_stops ||--o{ stop_attempts
stop_attempts |o--o{ handover_records
orders ||--o{ handover_records
orders ||--o{ service_lines
service_lines ||--o{ laundry_jobs
laundry_jobs ||--o{ qc_checks
@enduml
```

### 18.16 Gambar 14. Skema pembayaran, rekonsiliasi, dan klaim

**Standar:** Information Engineering / Crow’s Foot.

Receipt terverifikasi, refund, dan referensi POS merupakan record yang berbeda. Koreksi tidak menghapus transaksi lama. Keputusan klaim belum sama dengan pelaksanaan refund.

**Prompt LLM visual:**

```text
Buat Crow's Foot ERD billing dan claims dengan tables orders, price_versions, invoices, payment_receipts, refunds, pos_references, reconciliation_cases, claims, claim_actions. orders 1 ke 0..N invoice histori dan claims; price_version 1 ke 0..N invoices histori (maksimal satu aktif per order); invoice 1 ke 0..N receipts dan pos_references; pos_reference 1 ke 0..N reconciliation cases; receipt 1 ke 0..N refunds; claim 0..1 ke 0..N refunds, karena refund dapat terjadi tanpa claim; claim 1 ke 0..N claim_actions. Tampilkan paid_at dan verified_at terpisah, status refund, reference unique provider+outlet+transaction. Note invoice/price order consistency, receipt verified baru memengaruhi saldo, dan claim tidak menghapus bukti handover. Jangan menggambar payment gateway sebagai tabel customer. Tambahkan invoice_adjustments (invoice 1 ke 0..N adjustment) dan receipt_reversals (receipt 1 ke 0..N reversal). Credit adjustment mendampingi refund pengurangan harga; reversal mengoreksi receipt invalid, tidak double-count refund.
```

**Kode PlantUML (14_schema_billing_claims.puml):**

```plantuml
@startuml
!pragma layout smetana
title Skema Billing dan Claims - Crow's Foot
hide circle
skinparam linetype ortho
entity orders {
 * id : uuid <<PK>>
 --
 handed_over_at : timestamptz
}
entity price_versions {
 * id : uuid <<PK>>
 --
 * order_id : uuid <<FK>>
 * total : bigint
}
entity invoices {
 * id : uuid <<PK>>
 --
 * order_id : uuid <<FK>>
 * price_version_id : uuid <<FK>>
 * total : bigint
 * status : text
}
entity payment_receipts {
 * id : uuid <<PK>>
 --
 * invoice_id : uuid <<FK>>
 * amount : bigint
 * paid_at : timestamptz
 verified_at : timestamptz
 verified_by : uuid <<FK>>
 * state : text
}
entity invoice_adjustments {
 * id : uuid <<PK>>
 --
 * invoice_id : uuid <<FK>>
 * type : text
 * amount : bigint
}
entity receipt_reversals {
 * id : uuid <<PK>>
 --
 * receipt_id : uuid <<FK>>
 * amount : bigint
 * reason : text
}
entity refunds {
 * id : uuid <<PK>>
 --
 * receipt_id : uuid <<FK>>
 claim_id : uuid <<FK>>
 * amount : bigint
 * status : text
}
entity pos_references {
 * id : uuid <<PK>>
 --
 * invoice_id : uuid <<FK>>
 * provider : text
 * outlet_code : text
 * transaction_id : text
 * amount : bigint
}
entity reconciliation_cases {
 * id : uuid <<PK>>
 --
 * pos_reference_id : uuid <<FK>>
 * expected_total : bigint
 * observed_total : bigint
 * state : text
}
entity claims {
 * id : uuid <<PK>>
 --
 * order_id : uuid <<FK>>
 * category : text
 * status : text
}
entity claim_actions {
 * id : uuid <<PK>>
 --
 * claim_id : uuid <<FK>>
 * action_type : text
 * state : text
}
orders ||--o{ price_versions
orders ||--o{ invoices
price_versions ||--o{ invoices
invoices ||--o{ payment_receipts
invoices ||--o{ invoice_adjustments
payment_receipts ||--o{ receipt_reversals
invoices ||--o{ pos_references
pos_references ||--o{ reconciliation_cases
payment_receipts ||--o{ refunds
orders ||--o{ claims
claims |o--o{ refunds
claims ||--o{ claim_actions
note bottom of payment_receipts
Hanya verified receipt memengaruhi saldo.
UNIQUE(provider, outlet_code, transaction_id) pada POS reference.
Refund approved belum berarti berhasil dibayar.
Credit adjustment mendampingi refund pengurangan tagihan.
end note
@enduml
```

### 18.17 Gambar 15. UML Deployment

**Standar:** UML Deployment; topologi rekomendasi.

Satu application host dapat menjalankan web, worker, scheduler. Database terpisah/managed diusulkan bila biaya memungkinkan; one-VPS dibahas sebagai alternatif di blueprint.

**Prompt LLM visual:**

```text
Buat UML Deployment Diagram LaundryMoe. Device Customer dan Staf/Courier mengakses HTTPS melalui public ingress Nginx. Node Application Host Linux berisi PHP-FPM Laravel, Queue Worker, Scheduler. Node PostgreSQL Private/Managed menyimpan database, queue, outbox. External private object storage R2. Backup storage terpisah dari host/database. Optional provider Maps/WA dan future Midtrans, koneksi TLS. Database tidak terbuka ke internet publik; secret terpisah dan logs teredaksi. Bedakan node, artifact/execution environment, dan database. Catatan: topologi rekomendasi; alternatif satu VPS membutuhkan backup off-host dan restore drill. Browser service worker tidak digambar sebagai daemon server.
```

**Kode PlantUML (15_deployment.puml):**

```plantuml
@startuml
!pragma layout smetana
title Deployment - Rekomendasi Awal
top to bottom direction
node "Customer Device" as C {
 artifact "Browser PWA" as CPWA
}
node "Staff / Courier Device" as S {
 artifact "Browser Workspace" as SPWA
}
node "Application Host - Linux" as APP {
 node Nginx as WEB
 node "PHP-FPM Laravel" as PHP
 node "Queue Worker" as WORK
 node Scheduler as SCH
}
node "Private / Managed Database" as DATA {
 database PostgreSQL as DB
}
cloud "Private R2 Storage" as R2
cloud "Off-host Backup Storage" as BACK
cloud "Maps / Optional WA / Future Payment" as EXT
CPWA --> WEB : HTTPS
SPWA --> WEB : HTTPS
WEB --> PHP : FastCGI
PHP --> DB : Private SQL connection
WORK --> DB : Queue / outbox
SCH --> DB : Deadline checks
PHP --> R2 : TLS private object API
DB ..> BACK : Verified backup / WAL if enabled
R2 ..> BACK : Evidence backup policy
PHP --> EXT : TLS API sesuai fase
WORK ..> EXT : Notification provider if active
@enduml
```

### 18.18 Gambar 16. Sequence pembayaran gateway masa depan

**Standar:** UML Sequence; fase berikutnya.

Midtrans berada pada fase berikutnya. Callback browser tidak menentukan status lunas. Duplicate webhook menghasilkan satu outcome bisnis dan dapat tetap diterima dengan respons sukses.

**Prompt LLM visual:**

```text
Buat UML Sequence Diagram pembayaran Midtrans FUTURE. Participants Customer PWA, Billing Action, PostgreSQL, Midtrans, Webhook Handler. UI meminta checkout, Billing check invoice active dan jalur payment, create unique payment attempt, request hosted checkout token, UI membuka hosted page. Midtrans menerima pembayaran dan mengirim webhook. Handler verifikasi authenticity sesuai provider, order ID, amount, currency, status, dedup; Get Status server-to-server bila diperlukan. Jika invalid reject dan log redacted. Jika valid settlement insert provider event/verified receipt/audit/outbox dalam transaction, commit dan ACK. Duplicate/out-of-order tidak menambah receipt atau menurunkan paid menjadi pending. UI poll server setelah redirect; redirect bukan bukti lunas. Tampilkan alt pending vs successful status dan note manual Smartlink reconciliation masih perlu bila POS belum diganti.
```

**Kode PlantUML (16_sequence_future_payment.puml):**

```plantuml
@startuml
title Future - Pembayaran Langsung Midtrans
participant "Customer PWA" as UI
participant "Billing Action" as APP
database PostgreSQL as DB
participant Midtrans as PAY
participant "Webhook Handler" as HOOK
UI -> APP : Request checkout invoice
APP -> DB : Check active invoice / payment channel
APP -> DB : Create unique payment attempt
APP -> PAY : Create hosted checkout
PAY --> APP : Checkout token / URL
APP --> UI : Hosted checkout reference
UI -> PAY : Customer completes payment
PAY -> HOOK : Payment notification
HOOK -> HOOK : Verify authenticity, IDs, amount, currency
opt Status check required
 HOOK -> PAY : Get Status server-to-server
 PAY --> HOOK : Authoritative status
end
alt Invalid event
 HOOK --> PAY : Reject; log redacted
else Valid event
 HOOK -> DB : BEGIN; claim event; lock aggregate
 alt Successful mapped status
  HOOK -> DB : Verified receipt + audit + outbox
 else Pending / expired / failed
  HOOK -> DB : Update attempt only; no paid receipt
 end
 HOOK -> DB : COMMIT
 HOOK --> PAY : ACK
end
UI -> APP : Refresh invoice after redirect
APP -> DB : Read verified balance
APP --> UI : Paid / pending / failed
note over UI, DB
Redirect bukan bukti pembayaran.
Duplicate webhook tidak menghasilkan receipt kedua.
POS manual masih direkonsiliasi bila Smartlink dipakai.
end note
@enduml
```

## 19. Daftar referensi

Referensi teknis berikut diperiksa melalui penelusuran sumber resmi pada 9 Oktober 2026. Rekomendasi arsitektur, default operasional, endpoint LaundryMoe, dan rancangan tabel merupakan sintesis desain dalam blueprint, bukan klaim bahwa vendor mewajibkan bentuk implementasi tersebut. Tarif vendor dan versi dependency perlu diperiksa kembali ketika kontrak serta kickoff ditetapkan.

**Tabel 30. Referensi**

| ID | Sumber | Digunakan untuk |
|---|---|---|
| S01 | [C4 Model, Diagrams](https://c4model.com/diagrams) dan [Container](https://c4model.com/abstractions/container) | Tingkat arsitektur dan pengertian container |
| S02 | [Laravel, Queues](https://laravel.com/framework/docs/queues) | Queue worker dan pilihan backend |
| S03 | [Laravel, Task Scheduling](https://laravel.com/framework/docs/scheduling) | Pekerjaan terjadwal |
| S04 | [Laravel, Release Notes](https://laravel.com/framework/docs/releases) | Pemilihan versi didukung dan persyaratan PHP |
| S05 | [Livewire, Quickstart](https://livewire.laravel.com/docs/quickstart) | Antarmuka berbasis Laravel/Blade |
| S06 | [PostGIS, ST_Covers](https://postgis.net/docs/ST_Covers.html) dan [Spatial Queries](https://postgis.net/docs/manual-dev/en/using_postgis_query.html) | Coverage, jarak, dan penggunaan spatial index |
| S07 | [MDN, Caching](https://developer.mozilla.org/en-US/docs/Web/Progressive_web_apps/Guides/Caching) dan [Offline and background operation](https://developer.mozilla.org/en-US/docs/Web/Progressive_web_apps/Guides/Offline_and_background_operation) | PWA, service worker, dan batas cache/offline |
| S08 | [Cloudflare R2, S3 API](https://developers.cloudflare.com/r2/get-started/s3/) dan [Compatibility](https://developers.cloudflare.com/r2/api/s3/api/) | Object storage dan kompatibilitas API |
| S09 | [MariaDB, Geometry Types](https://mariadb.com/docs/server/reference/sql-structure/geometry/geometry-types) dan [Spatial Index](https://mariadb.com/docs/server/reference/sql-structure/geometry/spatial-index) | Dukungan spatial pada alternatif database |
| S10 | [PostgreSQL, Explicit Locking](https://www.postgresql.org/docs/current/explicit-locking.html) | Kontrol request bersamaan |
| S11 | [PostgreSQL, Backup and Restore](https://www.postgresql.org/docs/current/backup.html) | Kebutuhan backup dan pemulihan |
| S12 | [Silberschatz, Korth, Sudarshan, Database System Concepts](https://www.db-book.com/) | Acuan prinsip E-R; notasi visual dipilih eksplisit dalam blueprint |
| S13 | [PlantUML, Chen ER](https://plantuml.com/er-diagram) dan [Information Engineering](https://plantuml.com/ie-diagram) | Kode diagram konsep dan skema |
| S14 | [Google Maps, JavaScript Policies](https://developers.google.com/maps/documentation/javascript/policies) dan [Places Policies](https://developers.google.com/maps/documentation/places/web-service/policies) | Atribusi dan batas penggunaan/penyimpanan konten |
| S15 | [Google Maps Platform, Pricing](https://developers.google.com/maps/billing-and-pricing/pricing) | Kategori layanan untuk perhitungan biaya |
| S16 | [Midtrans, QRIS](https://docs.midtrans.com/reference/qris) | Kandidat metode pembayaran langsung |
| S17 | [Midtrans, HTTP Notifications / Webhooks](https://docs.midtrans.com/docs/https-notification-webhooks) | Notifikasi status dan verifikasi server |
| S18 | [Meta, WhatsApp Cloud API](https://developers.facebook.com/docs/whatsapp/cloud-api/overview) dan [Official examples](https://github.com/fbsamples/whatsapp-api-examples) | Kanal WhatsApp resmi |
| S19 | [Laravel, Deployment](https://laravel.com/framework/docs/deployment) | Operasi deployment framework |
| S20 | [OMG, BPMN 2.0.2](https://www.omg.org/spec/BPMN/2.0.2/) | Standar proses bisnis |

Sumber internal: `Dokumen_Pengumpulan_Tugas_1_Usulan_Objek_Analisis_Service(1).md`, `Dokumen_Konteks_Analisis_Lanjutan_Service(1).md`, dan keputusan pengguna dalam percakapan 9 Oktober 2026. Pernyataan belum tersedianya endpoint Smartlink yang dapat digunakan mengikuti keputusan pengguna; blueprint tidak mengklaim memiliki kontrak integrasi Smartlink.

## 20. Glosarium

Tabel 31 menjelaskan istilah teknis yang digunakan agar pembaca dapat menghubungkannya dengan tindakan nyata.

**Tabel 31. Glosarium**

| Istilah | Makna dalam dokumen |
|---|---|
| PWA | Website yang dapat menambah kemampuan seperti pemasangan dan fallback offline melalui fitur browser |
| Fulfillment | Rangkaian pemenuhan order sampai barang diserahkan kembali |
| Parent order / service line | Satu pesanan pelanggan dan rincian layanan di dalamnya |
| Batch / stop / attempt | Kelompok perjalanan; titik kunjungan; percobaan kunjungan |
| Cutoff | Batas waktu penerimaan order untuk suatu jendela perjalanan |
| Custody | Penguasaan fisik barang yang perlu ditelusuri sampai diserahkan/returned |
| Snapshot | Salinan nilai pada suatu waktu agar master terbaru tidak mengubah histori |
| Source of truth / authority | Sistem yang menjadi acuan utama pada suatu domain data |
| Reconciliation | Membandingkan dan menyelesaikan perbedaan pencatatan antarsistem |
| RBAC / branch scope | Permission berdasarkan peran dan pembatasan data menurut cabang |
| Guard / invariant | Syarat suatu transisi; kondisi yang harus tetap benar |
| Modular monolith | Satu aplikasi dengan batas modul bisnis yang jelas |
| C4 container | Aplikasi atau data store dalam model arsitektur; tidak selalu Docker |
| Adapter | Lapisan penerjemah antara kontrak internal dan sistem/vendor tertentu |
| Queue / worker / scheduler | Antrean pekerjaan; proses pelaksana; pemicu berdasarkan waktu |
| Outbox | Record event yang disimpan bersama transaksi untuk dikirim setelah commit |
| Idempotency | Pengiriman ulang request yang sama tidak menggandakan hasil bisnis |
| Webhook | Notifikasi HTTP dari vendor ke server aplikasi |
| Row lock | Penguncian record database untuk mengendalikan perubahan bersamaan |
| Optimistic version | Nomor versi record untuk mendeteksi edit menggunakan data lama |
| PostGIS | Extension PostgreSQL untuk data dan query geografis/spasial |
| Object storage / signed URL | Penyimpanan file berbasis object; tautan akses sementara yang dibatasi |
| Service worker / IndexedDB | Proses browser untuk kemampuan web tertentu; penyimpanan data lokal terstruktur |
| RPO / RTO | Batas kehilangan data berbasis waktu; target durasi pemulihan layanan |
| UAT / pilot / rollout | Penerimaan oleh pengguna; uji operasional terbatas; perluasan pemakaian |
| ADR / decision log | Catatan keputusan arsitektur; daftar keputusan bisnis/teknis |

**Catatan status dokumen:** blueprint lengkap untuk direncanakan dan diimplementasikan. Nilai pilot/terbuka harus disahkan pada gate yang dinyatakan. Aplikasi, akun vendor, dan integrasi belum dibuat melalui penyusunan dokumen ini.
