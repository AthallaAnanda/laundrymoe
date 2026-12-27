Tugas Kelompok Layanan Sistem dan Teknologi Informasi II3220

Kelompok 11 Kelas 2

# Analisis dan Desain Berorientasi Layanan LaundryMoe

Scheduled Laundry Pickup and Fulfillment Service

Disusun oleh

R. Athalla Ananda Putra  /  18224060

Francis Galton  /  18224078

Muhammad Zulfa Fauzan Nurhuda  /  18224064

Almer Zain Farisseno  /  18224070

Arkhandiya Ibrahim D.  /  18224052

Program Studi Sistem dan Teknologi Informasi  
Sekolah Teknik Elektro dan Informatika  
Institut Teknologi Bandung  
2026

## Daftar Isi

- [BAB I PENDAHULUAN](#bab-i-pendahuluan)
  - [1.1 Latar Belakang](#11-latar-belakang)
  - [1.2 Deskripsi Topik](#12-deskripsi-topik)
  - [1.3 Scope Bisnis](#13-scope-bisnis)
  - [1.4 Solusi Teknologi yang Diusulkan](#14-solusi-teknologi-yang-diusulkan)
  - [1.5 Kedudukan Rancangan dan Cakupan Implementasi](#15-kedudukan-rancangan-dan-cakupan-implementasi)
- [BAB II ANALISIS PROSES BISNIS](#bab-ii-analisis-proses-bisnis)
  - [2.1 Proses Bisnis Keseluruhan](#21-proses-bisnis-keseluruhan)
  - [2.2 Dekomposisi Proses Bisnis](#22-dekomposisi-proses-bisnis)
    - [2.2.1 Pemesanan dan Penjadwalan Pickup](#221-pemesanan-dan-penjadwalan-pickup)
    - [2.2.2 Penjemputan dan Finalisasi Inspeksi](#222-penjemputan-dan-finalisasi-inspeksi)
    - [2.2.3 Pembayaran dan Pemrosesan Laundry](#223-pembayaran-dan-pemrosesan-laundry)
    - [2.2.4 Pengantaran dan Serah Terima](#224-pengantaran-dan-serah-terima)
    - [2.2.5 Penanganan Klaim dan Refund](#225-penanganan-klaim-dan-refund)
- [BAB III IDENTIFIKASI DAN ENKAPSULASI LAYANAN](#bab-iii-identifikasi-dan-enkapsulasi-layanan)
  - [3.1 Enkapsulasi Proses Bisnis](#31-enkapsulasi-proses-bisnis)
  - [3.2 Mendefinisikan Kandidat Entity Service](#32-mendefinisikan-kandidat-entity-service)
  - [3.3 Mendefinisikan Kandidat Task Service](#33-mendefinisikan-kandidat-task-service)
  - [3.4 Mengidentifikasi Kandidat Utility Service](#34-mengidentifikasi-kandidat-utility-service)
  - [3.5 Mengidentifikasi Kandidat Micro Service](#35-mengidentifikasi-kandidat-micro-service)
- [BAB IV PEMODELAN ARSITEKTUR LAYANAN](#bab-iv-pemodelan-arsitektur-layanan)
  - [4.1 Desain Arsitektur Komposisi Layanan](#41-desain-arsitektur-komposisi-layanan)
    - [4.1.1 Arsitektur Proses Bisnis Pemesanan dan Penjadwalan Pickup](#411-arsitektur-proses-bisnis-pemesanan-dan-penjadwalan-pickup)
    - [4.1.2 Arsitektur Proses Bisnis Penjemputan dan Finalisasi Inspeksi](#412-arsitektur-proses-bisnis-penjemputan-dan-finalisasi-inspeksi)
    - [4.1.3 Arsitektur Proses Bisnis Pembayaran dan Pemrosesan Laundry](#413-arsitektur-proses-bisnis-pembayaran-dan-pemrosesan-laundry)
    - [4.1.4 Arsitektur Proses Bisnis Pengantaran dan Serah Terima](#414-arsitektur-proses-bisnis-pengantaran-dan-serah-terima)
    - [4.1.5 Arsitektur Proses Bisnis Penanganan Klaim dan Refund](#415-arsitektur-proses-bisnis-penanganan-klaim-dan-refund)
  - [4.2 Keterlacakan Rancangan terhadap Prototype](#42-keterlacakan-rancangan-terhadap-prototype)
- [BAB V KESIMPULAN DAN SARAN](#bab-v-kesimpulan-dan-saran)
  - [5.1 Kesimpulan](#51-kesimpulan)
  - [5.2 Saran](#52-saran)
- [DAFTAR PUSTAKA](#daftar-pustaka)

## Daftar Gambar

- Gambar 1. Proses Bisnis Keseluruhan
- Gambar 2. Diagram Pemesanan dan Penjadwalan Pickup
- Gambar 3. Diagram Penjemputan dan Finalisasi Inspeksi
- Gambar 4. Diagram Pembayaran dan Pemrosesan Laundry
- Gambar 5. Diagram Pengantaran dan Serah Terima
- Gambar 6. Diagram Penanganan Klaim dan Refund
- Gambar 7. Diagram Entity Service
- Gambar 8. Diagram Task Service
- Gambar 9. Diagram Utility Service
- Gambar 10. Diagram Micro Service
- Gambar 11. Arsitektur Pemesanan dan Penjadwalan Pickup
- Gambar 12. Arsitektur Penjemputan dan Finalisasi Inspeksi
- Gambar 13. Arsitektur Pembayaran dan Pemrosesan Laundry
- Gambar 14. Arsitektur Pengantaran dan Serah Terima
- Gambar 15. Arsitektur Penanganan Klaim dan Refund

## Daftar Tabel

- Tabel 1. Dekomposisi Proses Bisnis Pemesanan dan Penjadwalan Pickup
- Tabel 2. Granular Actions Pemesanan dan Penjadwalan Pickup
- Tabel 3. Dekomposisi Proses Bisnis Penjemputan dan Finalisasi Inspeksi
- Tabel 4. Granular Actions Penjemputan dan Finalisasi Inspeksi
- Tabel 5. Dekomposisi Proses Bisnis Pembayaran dan Pemrosesan Laundry
- Tabel 6. Granular Actions Pembayaran dan Pemrosesan Laundry
- Tabel 7. Dekomposisi Proses Bisnis Pengantaran dan Serah Terima
- Tabel 8. Granular Actions Pengantaran dan Serah Terima
- Tabel 9. Dekomposisi Proses Bisnis Penanganan Klaim dan Refund
- Tabel 10. Granular Actions Penanganan Klaim dan Refund
- Tabel 11. Capability
- Tabel 12. Keterlacakan Proses Bisnis terhadap Prototype

## BAB I PENDAHULUAN

### 1.1 Latar Belakang

LaundryMoe menyediakan jasa pencucian dan perawatan tekstil melalui cabang yang melayani laundry kiloan, laundry satuan, dan layanan di gerai. Pengembangan antar jemput terjadwal memperluas proses yang semula berpusat di cabang menjadi rangkaian pemenuhan yang melibatkan pelanggan, administrator, operator, dan kurir. Pesanan harus menghubungkan alamat, cabang, jadwal, barang fisik, hasil inspeksi, pembayaran, dan bukti penyerahan dalam satu riwayat yang dapat ditelusuri. [R1–R2]

Keterkaitan tersebut menimbulkan beberapa concern. Kapasitas slot dapat terlampaui, bukti pickup dapat tidak lengkap, harga aktual dapat berbeda dari estimasi, dan seluruh jenis layanan dalam satu pesanan dapat selesai pada waktu yang berbeda. Selain itu, status pembayaran melalui DOKU perlu dibedakan dari pencocokan referensi transaksi outlet pada Smartlink. Pemisahan tanggung jawab diperlukan agar koordinasi antarproses tetap konsisten. [R6–R7]

Pendekatan berorientasi layanan digunakan untuk menurunkan proses bisnis menjadi action, mengelompokkan kapabilitas yang dapat digunakan kembali, dan merancang komposisi layanan. Struktur analisis mengikuti tahapan pada proposal FinalEase, dengan konteks bisnis, aktor, serta aturan disesuaikan untuk LaundryMoe. Hasil rancangan berupa inventori kandidat layanan dan kontrak konseptual; manfaat operasionalnya perlu diuji melalui implementasi dan pilot. [R3]

### 1.2 Deskripsi Topik

Topik laporan ialah analisis dan desain Scheduled Laundry Pickup and Fulfillment Service. Layanan dimulai ketika pelanggan mengajukan pesanan, dilanjutkan alokasi cabang dan slot, penjemputan, inspeksi, finalisasi harga dan penerbitan invoice, pemrosesan, pengendalian kualitas, serta penyerahan kembali. Pembayaran berlangsung secara paralel dengan produksi setelah invoice diterbitkan. Klaim dan refund ditangani sebagai jalur penyelesaian apabila ditemukan ketidaksesuaian.

Aktor internal utama terdiri atas Branch Admin, Laundry Operator, Courier, dan Owner. Branch Admin mengelola administrasi, kapasitas, rute, rekonsiliasi Smartlink, dan investigasi keluhan. Operator menangani penerimaan, inspeksi, produksi, QC, dan pengemasan sesuai izin yang dimiliki. Kurir menjalankan pickup serta delivery pada rute yang ditugaskan. Owner menetapkan kebijakan serta menangani keputusan klaim dan pengesahan finansial sesuai kewenangannya. Customer menjadi aktor eksternal yang mengajukan pesanan, membayar, menerima hasil, dan menyampaikan keluhan. Pengelola Sistem mendukung pemantauan teknis, penanganan insiden, dan kesiapan sistem; peran tersebut tidak memperoleh kewenangan finansial secara otomatis. [R7–R9]

### 1.3 Scope Bisnis

Ruang lingkup mencakup proses LND-01 sampai LND-12 yang dikelompokkan menjadi lima proses utama: pemesanan dan penjadwalan pickup; penjemputan dan finalisasi inspeksi; pembayaran dan pemrosesan laundry; pengantaran dan serah terima; serta penanganan klaim dan refund. Pengelolaan SDM, penggajian, perpajakan, pengadaan mesin, serta ekspansi B2B berada di luar analisis. Pengelolaan akses dan dukungan teknis dibahas sejauh diperlukan untuk menunjang kelima proses tersebut.

Satu pesanan dimiliki satu cabang; identitas cabang tidak diubah setelah pesanan dikonfirmasi. Satu parent order dapat memiliki beberapa service line. Operator menetapkan kuantitas aktual melalui inspeksi, kemudian sistem menerbitkan invoice dan mengaktifkan antrean produksi tanpa menunggu persetujuan harga pelanggan maupun pembayaran lunas. Jenis layanan yang telah dipilih tidak diganti melalui finalisasi inspeksi pada alur dasar. Keberatan terhadap harga atau hasil pemeriksaan disampaikan melalui permintaan bantuan. [R6–R8]

Delivery gabungan mensyaratkan seluruh job lolos QC dan dikemas serta pembayaran lunas. Waktu kesiapan, yaitu readyAt, ditetapkan satu kali setelah seluruh layanan dikemas. Tenggat pelunasan untuk mempertahankan layanan antar ialah 24 jam sejak readyAt. Jika belum lunas ketika tenggat tercapai, layanan antar gugur dan pesanan memerlukan pengambilan di cabang. Pembayaran setelah tenggat tidak memulihkan layanan antar, tidak membatalkan invoice, dan tidak membatalkan pesanan. Pelunasan tetap wajib sebelum barang diserahkan. Pilihan pengambilan di cabang sejak awal tidak memiliki tenggat hak delivery. [R6]

Waktu pembayaran sah menjadi dasar penilaian ketepatan pelunasan. Apabila hasil verifikasi baru diterima setelah tenggat, tetapi paidAt menunjukkan pembayaran terjadi paling lambat pada deliveryPaymentDeadline, kelayakan antar dapat dikoreksi. Koreksi tersebut berbeda dari pembayaran yang benar-benar dilakukan setelah tenggat. Checkout berstatus pending tidak dianggap sebagai pelunasan. [R6, R8]

Cut-off 90 menit, kapasitas awal delapan titik dan dua belas unit, serta batas klaim 48 jam merupakan baseline demonstrasi yang memerlukan validasi sebelum pilot. Rancangan menempatkan kebijakan pada konfigurasi berversi, sedangkan prototype masih menggunakan gabungan nilai pada state dan konstanta kode. Batas kewenangan nominal refund belum ditetapkan; baseline prototype meneruskan keputusan akhir klaim dan pengesahan refund kepada Owner atau pengguna yang memiliki izin terkait. Ketentuan penyimpanan, denda, subsidi delivery, dan pengantaran sebagian tidak dianggap sebagai kebijakan operasional yang telah disahkan. [R7–R8]

### 1.4 Solusi Teknologi yang Diusulkan

Solusi utama berupa aplikasi web progresif untuk pemesanan, pengelolaan jadwal, tracking, pencatatan pekerjaan, dan bukti serah terima. Antarmuka operasional menggunakan pengendalian akses berdasarkan permission, role, dan branch scope. Role cabang merupakan template penugasan; satu pengguna dapat memiliki beberapa role sesuai cabang yang diizinkan. Sistem menyimpan parent order dan service line agar berbagai jenis layanan dapat dikelola dalam satu nomor pesanan.

Fungsi sistem dikelompokkan menjadi entity service, task service, utility service, dan kandidat micro service. Katalog layanan, data pesanan, kapasitas, rute, pekerjaan, tagihan, serta klaim memiliki pemilik data yang jelas. Fungsi perhitungan harga, validasi rute, dan evaluasi handover dipisahkan dari orkestrasi proses agar dapat digunakan kembali. Rute disusun dan ditinjau oleh Branch Admin; optimasi urutan kunjungan otomatis tidak menjadi syarat alur dasar. Implementasi layanan dapat menggunakan modular monolith; pemisahan logis tidak mengharuskan deployment terdistribusi.

Rancangan pembayaran menggunakan DOKU sebagai penyedia pembayaran. Backend menghitung invoice, membentuk checkout, memverifikasi hasil pembayaran, dan menyediakan status bagi PWA. Smartlink tetap diperlakukan sebagai sistem eksternal untuk transaksi outlet yang referensi dan nominalnya dicocokkan secara manual oleh Branch Admin. Hasil pencocokan tidak mengubah status lunas pada PWA. Tidak diasumsikan adanya API atau webhook Smartlink. Penyedia pembayaran, komunikasi, dan peta diakses melalui adapter dengan batas tanggung jawab yang jelas. [R6–R7]

### 1.5 Kedudukan Rancangan dan Cakupan Implementasi

Revisi laporan ini menggunakan aturan bisnis PWA yang terdokumentasi pada 20 Oktober 2026. Dokumen konteks awal menjadi dasar pemilihan topik, sedangkan kontrak harga dan pembayaran terbaru menjadi acuan ketika terdapat perbedaan mengenai persetujuan harga, pembayaran outlet, serta tenggat layanan antar. Dengan demikian, finalisasi inspeksi tanpa approval harga, pembayaran melalui DOKU, dan tenggat 24 jam menjadi ketentuan pada analisis ini. [R1–R2, R6–R9]

Inventori layanan dan komposisi pada laporan merupakan rancangan logis yang diturunkan dari proses bisnis. Prototype React dan TypeScript telah merepresentasikan sebagian aturan tersebut, tetapi belum merupakan backend layanan operasional. Data pesanan, bukti, notifikasi, dan audit masih disimpan pada browser. Pembayaran DOKU tersedia sebagai simulasi lokal dan kontrak API; backend, webhook, transaksi nyata, serta scheduler belum terhubung. Reservasi atomik lintas pengguna, penyimpanan bukti privat, dan otorisasi server masih merupakan kebutuhan implementasi. [R6–R8]

Diagram proses menggambarkan aturan bisnis dan rancangan layanan dengan penanda pada kemampuan yang belum tersedia. Pengembalian tanpa pengerjaan, perubahan jenis layanan setelah inspeksi, dan penyelesaian klaim non-refund tidak disajikan sebagai alur aktif yang telah lengkap. Setiap prompt merupakan spesifikasi pembuatan gambar, bukan pengganti diagram final. Gambar perlu dirender dan diperiksa sebelum laporan dikumpulkan. Keterlacakan terhadap prototype dirangkum pada Bagian 4.2.

## BAB II ANALISIS PROSES BISNIS

### 2.1 Proses Bisnis Keseluruhan

Alur keseluruhan menghubungkan lima proses utama melalui order_id. Setelah pesanan dan rute terkonfirmasi, kurir mengambil cucian dan menyerahkannya ke cabang. Operator melakukan inspeksi setelah penerimaan fisik tercatat dan selisih kantong diselesaikan. Finalisasi inspeksi menghasilkan harga final, invoice, dan antrean produksi tanpa menunggu keputusan harga pelanggan. Pembayaran dan produksi kemudian berjalan secara paralel. Kesiapan seluruh pekerjaan serta pembayaran menjadi masukan keputusan penyerahan. Klaim cucian diajukan setelah handover, sedangkan masalah transaksi sebelum penyerahan disampaikan melalui permintaan bantuan.

**Gambar 1. Proses Bisnis Keseluruhan**

**PROMPT P01**

```text
Buat satu diagram BPMN Level 1 berjudul "Scheduled Laundry Pickup and Fulfillment Service". Gunakan latar putih, garis hitam, header gelap dengan teks putih, dan aksen merah marun secukupnya. Font sans serif konsisten, teks horizontal, spasi lega, dan panah ortogonal. Hindari gradien, ilustrasi dekoratif, logo rekaan, serta garis yang menembus node atau label. Sesuaikan kanvas agar seluruh tulisan terbaca pada cetak A4 landscape. Keluarkan satu diagram SVG editable; bila SVG tidak didukung, gunakan PNG minimal 4000 piksel pada sisi panjang.

Gunakan BPMN 2.0 collaboration. Customer adalah black-box pool di atas. Provider LaundryMoe memiliki lane Branch Admin, Laundry Operator, dan Courier sesuai aktivitas yang muncul. Aplikasi direpresentasikan sebagai service task pada lane pelaksana, bukan sebagai aktor manusia. Sequence flow hanya di dalam pool; message flow putus-putus hanya antar-pool. Bedakan manual task, user task, service task, gateway, timer, data object, dan data store. Gateway harus memiliki label kondisi dan percabangan yang lengkap. Start event hijau; end event merah. Sertakan legenda singkat. Tambahkan Owner sebagai lane untuk keputusan klaim dan pengesahan refund. DOKU menjadi black-box pool untuk rancangan pembayaran; Smartlink menjadi black-box pool dengan interaksi manual Branch Admin untuk pencocokan referensi dan nominal.

Tampilkan empat collapsed subprocess pada alur utama: P1 Pemesanan dan Penjadwalan Pickup (LND-01–03); P2 Penjemputan dan Finalisasi Inspeksi (LND-04–06); P3 Pembayaran dan Pemrosesan Laundry (LND-07–09); P4 Pengantaran dan Serah Terima (LND-10–11). Kelompok kelima, P5 Penanganan Klaim dan Refund (LND-12), merupakan jalur kondisional setelah serah terima. Masalah transaksi sebelum penyerahan diarahkan ke permintaan bantuan dan pemeriksaan petugas. Awali dengan message start "Pesanan diterima" dan akhiri alur normal dengan "Cucian diterima pelanggan".

Pada P2 tampilkan penerimaan fisik, pemeriksaan selisih kantong, inspeksi, dan finalisasi. Selisih terbuka menahan finalisasi sampai keputusan petugas berwenang. Inspeksi valid → terbitkan invoice dan aktifkan antrean produksi tanpa approval harga Customer. Pada P3 pembayaran berjalan paralel dengan produksi; pencocokan Smartlink tidak melunasi invoice. Pada P4, kelayakan delivery memerlukan seluruh job lolos QC dan dikemas serta pembayaran lunas. Jika belum lunas saat 24 jam sejak readyAt tercapai, layanan antar gugur dan pesanan memerlukan pengambilan cabang. Pembayaran terlambat tetap diperbolehkan untuk pengambilan cabang, tetapi tidak memulihkan delivery. Jangan menggambar seluruh pekerjaan otomatis.

Tampilkan data object Order, Service Line, Route Batch, Intake Record, Invoice, Checkout, Smartlink Reconciliation, Payment Snapshot, Laundry Job, Handover Record, dan Claim Ticket dekat proses pembuat atau penggunanya. Gunakan message flow untuk notifikasi, pembayaran, dan konfirmasi Customer; data association untuk dokumen. Tambahkan anotasi "Integrasi DOKU dan timer server merupakan rancangan; prototype menggunakan simulasi lokal". Jangan menampilkan pengembalian akibat penolakan harga sebagai alur aktif. Cantumkan legenda dan label kondisi tanpa menambah nilai tarif atau batas refund rekaan.

```

### 2.2 Dekomposisi Proses Bisnis

Dekomposisi menyatakan concern, solusi, dan kapabilitas setiap proses. Granular action mencakup langkah bisnis yang dapat dikenali, termasuk tindakan fisik serta keputusan manusia. Filtered granular action mempertahankan kapabilitas sistem dengan input, output, dan tanggung jawab yang jelas. Perjalanan, pengambilan barang, pencucian, serta pemeriksaan fisik tetap berada pada proses bisnis; yang menjadi kapabilitas sistem ialah pencatatan, perhitungan, validasi, dan koordinasinya.

Klasifikasi agnostic menyatakan logika yang dapat digunakan kembali tanpa mengetahui urutan task pemanggil. Non agnostic menyatakan logika yang terikat pada alur atau kebijakan proses tertentu. Keduanya berbeda dari tingkat otomasi. Sebagai contoh, recordHandover dapat dipakai untuk pickup dan delivery, sedangkan determineHandover mengoordinasikan tindak lanjut spesifik pesanan LaundryMoe. ID F01–F57 digunakan secara konsisten pada tabel, inventori, dan prompt sebagai kode action laporan ini, bukan sebagai kode feature pada dokumen user story. Nomor action yang dipertahankan dari versi awal mengikuti definisi pada revisi ini; F23–F26 telah disesuaikan dari persetujuan harga menjadi finalisasi inspeksi, penerbitan invoice, dan aktivasi produksi. [R3–R4, R9]

#### 2.2.1 Pemesanan dan Penjadwalan Pickup

Proses ini mencatat permintaan pelanggan, menentukan cabang sesuai alamat, mereservasi slot, dan menyusun batch kunjungan. Cabang ditetapkan sebelum pilihan slot ditampilkan. Cut-off membatasi waktu pemesanan, sedangkan Branch Admin memilih pesanan, menyusun urutan kunjungan, dan menugaskan kurir sesuai kapasitas. Cut-off tidak diperlakukan sebagai pemicu pembentukan rute otomatis.

Pemicu: Permintaan pemesanan pelanggan diterima. Keluaran: Pesanan terjadwal, kapasitas tereservasi, dan batch pickup siap dijalankan.

LND-01 — Concern: Permintaan dan instruksi pelanggan tidak lengkap atau tersebar. Solution: Formulir pesanan terstruktur mengambil profil, alamat, layanan, dan instruksi pickup.

LND-02 — Concern: Pelanggan dapat memilih slot yang tidak sesuai area atau kapasitas. Solution: Validasi alamat, pilih cabang yang melayani, lalu reservasi slot secara atomik.

LND-03 — Concern: Kunjungan terpencar dan kapasitas kurir tidak terkontrol. Solution: Sediakan penyusunan batch oleh admin, validasi urutan dan kapasitas yang diajukan, lalu kunci penugasan setelah peninjauan.

**Gambar 2. Diagram Pemesanan dan Penjadwalan Pickup**

**PROMPT P02**

```text
Buat satu BPMN Level 2 berjudul "Pemesanan dan Penjadwalan Pickup" yang mencakup LND-01, LND-02, dan LND-03. Gunakan latar putih, garis hitam, header gelap dengan teks putih, dan aksen merah marun secukupnya. Font sans serif konsisten, teks horizontal, spasi lega, dan panah ortogonal. Hindari gradien, ilustrasi dekoratif, logo rekaan, serta garis yang menembus node atau label. Sesuaikan kanvas agar seluruh tulisan terbaca pada cetak A4 landscape. Keluarkan satu diagram SVG editable; bila SVG tidak didukung, gunakan PNG minimal 4000 piksel pada sisi panjang.

Gunakan BPMN 2.0 collaboration. Customer adalah black-box pool di atas. Provider LaundryMoe memiliki lane Branch Admin, Laundry Operator, dan Courier sesuai aktivitas yang muncul. Aplikasi direpresentasikan sebagai service task pada lane pelaksana, bukan sebagai aktor manusia. Sequence flow hanya di dalam pool; message flow putus-putus hanya antar-pool. Bedakan manual task, user task, service task, gateway, timer, data object, dan data store. Gateway harus memiliki label kondisi dan percabangan yang lengkap. Start event hijau; end event merah. Sertakan legenda singkat. Lane internal cukup Branch Admin dan Courier untuk penugasan. Tambahkan Map Provider sebagai black-box pool bila normalisasi alamat digambarkan melalui penyedia eksternal.

Alur: message start permintaan pesanan → ambil profil dan alamat (F01), katalog dan tarif (F02) → simpan draf (F03) → validasi permintaan (F04). Data tidak lengkap → minta perbaikan Customer; lengkap → normalisasi alamat (F06), ambil coverage cabang (F05), dan tentukan cabang sebelum menampilkan slot (F07). Di luar area → tawarkan alternatif atau tolak; slot penuh → tawarkan jadwal lain. Customer memilih slot → reserveOrReleaseSlot (F08) secara atomik → konfirmasi booking (F09) dan setOrderSchedule (F10).

Setelah booking, Branch Admin mengambil pesanan terjadwal (F11), memilih kunjungan dan urutannya melalui user task, lalu memanggil validateRoute (F12) untuk memeriksa cabang, slot, kapasitas titik dan muatan, serta konflik penugasan. Hasil tidak layak → revisi pilihan atau jadwal; hasil layak → saveRouteBatch (F13), assignCourier (F14), dan kunci setelah peninjauan. Periksa kembali sebelum keberangkatan. Jangan menggambar optimasi rute otomatis atau timer cut-off yang otomatis membentuk batch. Jika penyimpanan jadwal gagal setelah reservasi, lepaskan reservasi F08. End event "Batch pickup siap dijalankan". Tambahkan data Order, Coverage, Slot Reservation, Route Validation Result, dan Route Batch. Beri anotasi reservasi atomik lintas pengguna sebagai kebutuhan backend; prototype baru memvalidasi kapasitas lokal. Kapasitas serta cut-off mengikuti kebijakan; jangan mengarang angka tetap.

```

Dekomposisi berikut memisahkan operasi yang dapat digunakan kembali dari koordinasi proses yang bergantung pada tujuan pemenuhan pesanan.

**Tabel 1. Dekomposisi Proses Bisnis Pemesanan dan Penjadwalan Pickup**

| Proses Bisnis | Dekomposisi | Klasifikasi Konteks | Kapabilitas |
| --- | --- | --- | --- |
| LND-01<br>Penerimaan pesanan | F01<br>getCustomer | Agnostic | Mengambil profil dan alamat pelanggan. Pemilik: E01. |
| LND-01<br>Penerimaan pesanan | F02<br>getServiceCatalog | Agnostic | Mengambil katalog layanan dan tarif cabang. Pemilik: E02. |
| LND-01<br>Penerimaan pesanan | F03<br>saveOrderDraft | Agnostic | Menyimpan draf pesanan. Pemilik: E03. |
| LND-01<br>Penerimaan pesanan | F04<br>validatePickupRequest | Non agnostic | Memvalidasi kelengkapan pengajuan pickup. Pemilik: T01. |
| LND-02<br>Alokasi cabang dan slot | F05<br>getBranchCoverage | Agnostic | Mengambil cakupan dan kemampuan cabang. Pemilik: E04. |
| LND-02<br>Alokasi cabang dan slot | F06<br>normalizeAddress | Agnostic | Menormalisasi alamat dan koordinat. Pemilik: U05. |
| LND-02<br>Alokasi cabang dan slot | F07<br>getAvailableSlots | Agnostic | Mengambil slot dan kapasitas tersedia. Pemilik: E04. |
| LND-02<br>Alokasi cabang dan slot | F08<br>reserveOrReleaseSlot | Agnostic | Mereservasi atau melepas kapasitas slot. Pemilik: E04. |
| LND-02<br>Alokasi cabang dan slot | F09<br>confirmBooking | Non agnostic | Mengoordinasikan konfirmasi pemesanan. Pemilik: T01. |
| LND-02<br>Alokasi cabang dan slot | F10<br>setOrderSchedule | Agnostic | Mencatat cabang dan jadwal pada pesanan. Pemilik: E03. |
| LND-03<br>Konsolidasi rute | F11<br>getScheduledOrders | Agnostic | Mengambil pesanan yang telah terjadwal. Pemilik: E03. |
| LND-03<br>Konsolidasi rute | F12<br>validateRoute | Agnostic | Memeriksa kelayakan susunan kunjungan, kapasitas, dan penugasan yang diajukan. Pemilik: M02. |
| LND-03<br>Konsolidasi rute | F13<br>saveRouteBatch | Agnostic | Menyimpan dan mengunci batch rute. Pemilik: E05. |
| LND-03<br>Konsolidasi rute | F14<br>assignCourier | Agnostic | Mencatat penugasan kurir. Pemilik: E05. |

Penyaringan berikut mempertahankan kapabilitas digital dan mengeluarkan tindakan fisik dari kandidat operasi perangkat lunak. Keputusan manusia tetap menghasilkan input yang dicatat oleh sistem.

**Tabel 2. Granular Actions Pemesanan dan Penjadwalan Pickup**

| Proses | Granular Action | Filtered Granular Action |
| --- | --- | --- |
| LND-01<br>Penerimaan pesanan | Pelanggan memilih layanan, mengisi alamat dan instruksi, lalu mengirim permintaan. Sistem mengambil data dan menyimpan draf. | F01 getCustomer<br>F02 getServiceCatalog<br>F03 saveOrderDraft<br>F04 validatePickupRequest<br>Alasan: Pilihan manusia menjadi input. Validasi pengajuan tetap dipertahankan sebagai aturan task. |
| LND-02<br>Alokasi cabang dan slot | Sistem menormalisasi alamat, memeriksa cabang dan slot. Pelanggan memilih slot. Sistem mereservasi dan mengonfirmasi. | F05 getBranchCoverage<br>F06 normalizeAddress<br>F07 getAvailableSlots<br>F08 reserveOrReleaseSlot<br>F09 confirmBooking<br>F10 setOrderSchedule<br>Alasan: Keputusan pelanggan tidak diotomatisasi; reservasi dan penyimpanan hasilnya menjadi kapabilitas sistem. |
| LND-03<br>Konsolidasi rute | Admin memilih pesanan pada slot yang sesuai, menyusun urutan, meninjau kapasitas, lalu menugaskan kurir dan mengunci batch. | F11 getScheduledOrders<br>F12 validateRoute<br>F13 saveRouteBatch<br>F14 assignCourier<br>Alasan: Penyusunan rute tetap menjadi keputusan admin; validasi kelayakan dan pencatatan keputusan menjadi kapabilitas sistem. |

#### 2.2.2 Penjemputan dan Finalisasi Inspeksi

Proses ini menghubungkan perpindahan cucian secara fisik dengan data pesanan. Bukti pickup dan penerimaan cabang menjadi dasar pencatatan penguasaan barang. Operator menimbang atau menghitung kuantitas aktual pada jenis layanan yang telah dipilih, mencatat kondisi, dan melengkapi bukti inspeksi. Finalisasi yang valid menerbitkan invoice serta mengaktifkan antrean produksi tanpa meminta persetujuan harga pelanggan.

Pemicu: Kurir menerima manifest pickup dan menjalankan kunjungan. Keluaran: Penerimaan cabang, hasil inspeksi, harga final, invoice, dan antrean pekerjaan tersedia; finalisasi tetap tertahan apabila terdapat selisih kantong atau data inspeksi yang belum valid.

LND-04 — Concern: Barang sulit ditemukan dan peralihan penguasaan tidak terdokumentasi. Solution: Sediakan manifest dan instruksi; catat bukti, waktu, jumlah kantong, pihak penyerah, dan perpindahan custody. Snapshot koordinat kejadian menjadi kebutuhan penguatan bukti, terpisah dari posisi kurir untuk tracking.

LND-05 — Concern: Berat aktual, kondisi, dan jumlah item dapat berbeda dari estimasi. Solution: Catat hasil inspeksi, perbarui kuantitas service line yang telah dipilih, lalu hitung dan simpan harga final beserta referensi versinya.

LND-06 — Concern: Data inspeksi yang belum lengkap atau selisih kantong yang belum diselesaikan dapat menghasilkan tagihan dan antrean produksi yang tidak sah. Solution: Validasi hasil pemeriksaan dan penyelesaian selisih, kemudian koordinasikan finalisasi, penerbitan invoice, serta aktivasi produksi sebagai satu hasil bisnis yang konsisten.

**Gambar 3. Diagram Penjemputan dan Finalisasi Inspeksi**

**PROMPT P03**

```text
Buat satu BPMN Level 2 berjudul "Penjemputan dan Finalisasi Inspeksi" untuk LND-04, LND-05, dan LND-06. Gunakan latar putih, garis hitam, header gelap dengan teks putih, dan aksen merah marun secukupnya. Font sans serif konsisten, teks horizontal, spasi lega, dan panah ortogonal. Hindari gradien, ilustrasi dekoratif, logo rekaan, serta garis yang menembus node atau label. Sesuaikan kanvas agar seluruh tulisan terbaca pada cetak A4 landscape. Keluarkan satu diagram SVG editable; bila SVG tidak didukung, gunakan PNG minimal 4000 piksel pada sisi panjang.

Gunakan BPMN 2.0 collaboration. Customer adalah black-box pool di atas. Provider LaundryMoe memiliki lane Branch Admin, Laundry Operator, dan Courier sesuai aktivitas yang muncul. Aplikasi direpresentasikan sebagai service task pada lane pelaksana, bukan sebagai aktor manusia. Sequence flow hanya di dalam pool; message flow putus-putus hanya antar-pool. Bedakan manual task, user task, service task, gateway, timer, data object, dan data store. Gateway harus memiliki label kondisi dan percabangan yang lengkap. Start event hijau; end event merah. Sertakan legenda singkat. Lane internal Branch Admin, Courier, dan Laundry Operator. Customer menerima informasi invoice melalui message flow, bukan permintaan approval harga.

Kurir mengambil manifest (F15), menuju lokasi secara manual, mencocokkan instruksi, dan mengambil kantong tertutup. Gateway metode pickup: langsung, dititipkan, atau tanpa serah terima. Metode terakhir memerlukan foto lokasi, petunjuk, dan jumlah kantong pelanggan. Kurir tidak membuka pakaian. Simpan bukti melalui F16 dan catat waktu, jumlah kantong, pihak penyerah, serta hasil handover melalui F17. Gagal menemukan barang → F18 mencatat alasan dan mengarahkan tindak lanjut atau penjadwalan ulang. Jangan menganggap kunjungan gagal sebagai penerimaan barang.

Berhasil → kurir menyerahkan kantong ke cabang → catat penerimaan fisik dan intake melalui F19. Bandingkan jumlah kantong; jika berbeda, Branch Admin atau petugas berizin menyelesaikan selisih sebelum finalisasi. Operator menimbang kiloan atau menghitung item satuan dan memeriksa kondisi secara manual → setServiceLines F20 untuk kuantitas aktual pada layanan yang telah dipilih. Ambil tarif F02, calculatePrice F21, dan savePriceSnapshot F22. Kondisi dan bukti inspeksi wajib dilengkapi. T03 menjalankan validateInspection F23; data belum valid → lengkapi atau selesaikan selisih, bukan meminta approval harga Customer.

Data valid → finalizeIntake F24 mengoordinasikan penyimpanan hasil final, issueInvoice F25 pada E07, dan activateLaundryProcessing F26 melalui T05. Pembentukan job F31 bersifat idempoten sehingga aktivasi ulang tidak membuat pekerjaan ganda. Beri anotasi bahwa konsistensi lintas penyimpanan merupakan kebutuhan backend. Kirim informasi invoice melalui U02. End event "Invoice terbit dan pekerjaan masuk antrean" tidak menunggu pelunasan. Tampilkan Order, Handover Record, Intake Record, Service Line, Price Snapshot, Invoice, dan Laundry Job. Jangan menggambar gateway persetujuan perubahan harga, revisi jenis layanan, atau pengembalian akibat penolakan harga sebagai alur aktif. Beri catatan bahwa pengembalian tanpa pengerjaan masih memerlukan rancangan lanjutan.

```

Dekomposisi berikut memisahkan operasi yang dapat digunakan kembali dari koordinasi proses yang bergantung pada tujuan pemenuhan pesanan.

**Tabel 3. Dekomposisi Proses Bisnis Penjemputan dan Finalisasi Inspeksi**

| Proses Bisnis | Dekomposisi | Klasifikasi Konteks | Kapabilitas |
| --- | --- | --- | --- |
| LND-04<br>Pelaksanaan pickup | F15<br>getRouteManifest | Agnostic | Mengambil manifest rute. Pemilik: E05. |
| LND-04<br>Pelaksanaan pickup | F16<br>storeEvidence | Agnostic | Menyimpan berkas bukti serah terima. Pemilik: U03. |
| LND-04<br>Pelaksanaan pickup | F17<br>recordHandover | Agnostic | Mencatat hasil dan bukti handover. Pemilik: E05. |
| LND-04<br>Pelaksanaan pickup | F18<br>handlePickupOutcome | Non agnostic | Menangani hasil dan pengecualian pickup. Pemilik: T02. |
| LND-05<br>Intake dan inspeksi | F19<br>recordIntake | Agnostic | Mencatat hasil intake dan inspeksi. Pemilik: E06. |
| LND-05<br>Intake dan inspeksi | F20<br>setServiceLines | Agnostic | Mencatat layanan terpilih dan kuantitas aktualnya tanpa mengganti jenis layanan pada alur dasar. Pemilik: E03. |
| LND-05<br>Intake dan inspeksi | F02<br>getServiceCatalog | Agnostic | Mengambil katalog layanan dan tarif cabang. Pemilik: E02. |
| LND-05<br>Intake dan inspeksi | F21<br>calculatePrice | Agnostic | Menghitung harga berdasarkan tarif dan kuantitas. Pemilik: M01. |
| LND-05<br>Intake dan inspeksi | F22<br>savePriceSnapshot | Agnostic | Menyimpan rincian dan versi harga. Pemilik: E03. |
| LND-06<br>Finalisasi inspeksi dan invoice | F23<br>validateInspection | Non agnostic | Memvalidasi kelengkapan inspeksi dan penyelesaian selisih sebelum finalisasi. Pemilik: T03. |
| LND-06<br>Finalisasi inspeksi dan invoice | F24<br>finalizeIntake | Non agnostic | Mengoordinasikan hasil inspeksi final, harga, dan penerbitan invoice. Pemilik: T03. |
| LND-06<br>Finalisasi inspeksi dan invoice | F25<br>issueInvoice | Agnostic | Menerbitkan invoice dari rincian harga final yang sah. Pemilik: E07. |
| LND-06<br>Finalisasi inspeksi dan invoice | F26<br>activateLaundryProcessing | Non agnostic | Mengaktifkan antrean produksi setelah finalisasi tanpa menunggu pelunasan. Pemilik: T03. |

Penyaringan berikut mempertahankan kapabilitas digital dan mengeluarkan tindakan fisik dari kandidat operasi perangkat lunak. Keputusan manusia tetap menghasilkan input yang dicatat oleh sistem.

**Tabel 4. Granular Actions Penjemputan dan Finalisasi Inspeksi**

| Proses | Granular Action | Filtered Granular Action |
| --- | --- | --- |
| LND-04<br>Pelaksanaan pickup | Kurir menuju lokasi, menemukan dan mengambil cucian, mengambil foto, mencatat kantong, dan melaporkan hasil. | F15 getRouteManifest<br>F16 storeEvidence<br>F17 recordHandover<br>F18 handlePickupOutcome<br>Alasan: Perjalanan dan pengambilan fisik dikeluarkan; unggahan bukti dan penanganan hasil dipertahankan. |
| LND-05<br>Intake dan inspeksi | Operator menerima kantong, menimbang atau menghitung item, memeriksa kondisi, mencatat hasil, dan menetapkan rincian harga. | F19 recordIntake<br>F20 setServiceLines<br>F02 getServiceCatalog<br>F21 calculatePrice<br>F22 savePriceSnapshot<br>Alasan: Penimbangan dan inspeksi fisik menghasilkan input. Katalog F02 digunakan kembali tanpa kandidat baru. |
| LND-06<br>Finalisasi inspeksi dan invoice | Operator meninjau hasil pemeriksaan dan memfinalisasi inspeksi setelah selisih diselesaikan. Sistem menerbitkan invoice dan mengaktifkan antrean produksi. | F23 validateInspection<br>F24 finalizeIntake<br>F25 issueInvoice<br>F26 activateLaundryProcessing<br>Alasan: Pemeriksaan fisik dan peninjauan petugas tetap dilakukan manusia. Validasi, penerbitan tagihan, dan koordinasi aktivasi menjadi kapabilitas sistem. |

#### 2.2.3 Pembayaran dan Pemrosesan Laundry

Proses ini menjalankan pembayaran dan pemrosesan cucian setelah inspeksi difinalisasi serta invoice diterbitkan. Pembayaran dipantau secara paralel dengan produksi. Pelanggan membayar melalui DOKU, sedangkan backend dirancang untuk memverifikasi hasil sebelum mencatat pelunasan. Branch Admin mencocokkan referensi dan nominal Smartlink secara terpisah. Operator melaporkan progres setiap service line, memeriksa kualitas, mengendalikan rework, dan mencatat pengemasan akhir. [R6–R8]

Riwayat pembayaran lama yang telah lunas dipertahankan dengan sumber legacy dan tidak dinyatakan sebagai transaksi DOKU. Bukti manual lama yang belum terverifikasi diarsipkan tanpa melunasi invoice. Pembedaan sumber legacy, demo, dan doku menjaga keterlacakan migrasi serta mencegah simulasi dianggap sebagai penerimaan dana nyata. [R6, R8]

Pemicu: Invoice final diterbitkan dan antrean produksi diaktifkan. Keluaran: Status pembayaran terverifikasi serta kesiapan seluruh laundry job tersedia secara independen; hasil rekonsiliasi Smartlink tercatat tanpa mengubah pelunasan.

LND-07 — Concern: Checkout tertunda, respons pembayaran yang tidak sesuai, atau pencocokan Smartlink dapat disalahartikan sebagai pelunasan. Solution: Bentuk checkout untuk invoice yang sah, verifikasi hasil DOKU pada backend, dan simpan snapshot pembayaran. Catat hasil pencocokan Smartlink pada record terpisah yang tidak melunasi invoice.

LND-08 — Concern: Beberapa jenis layanan dalam satu pesanan memiliki proses dan durasi berbeda. Solution: Bentuk satu job per service line secara idempoten dan koordinasikan progres setelah finalisasi inspeksi tanpa menunggu pelunasan.

LND-09 — Concern: Hasil yang belum sesuai dapat lolos atau mengalami rework tanpa kendali. Solution: Catat hasil QC; izinkan rework pertama sesuai izin Operator dan wajibkan izin persetujuan tambahan untuk rework kedua serta berikutnya. Tetapkan kesiapan setelah seluruh job lolos QC dan dikemas.

**Gambar 4. Diagram Pembayaran dan Pemrosesan Laundry**

**PROMPT P04**

```text
Buat satu BPMN Level 2 berjudul "Pembayaran dan Pemrosesan Laundry" untuk LND-07, LND-08, dan LND-09. Gunakan latar putih, garis hitam, header gelap dengan teks putih, dan aksen merah marun secukupnya. Font sans serif konsisten, teks horizontal, spasi lega, dan panah ortogonal. Hindari gradien, ilustrasi dekoratif, logo rekaan, serta garis yang menembus node atau label. Sesuaikan kanvas agar seluruh tulisan terbaca pada cetak A4 landscape. Keluarkan satu diagram SVG editable; bila SVG tidak didukung, gunakan PNG minimal 4000 piksel pada sisi panjang.

Gunakan BPMN 2.0 collaboration. Customer adalah black-box pool di atas. Provider LaundryMoe memiliki lane Branch Admin dan Laundry Operator. Aplikasi direpresentasikan sebagai service task pada lane pelaksana, bukan sebagai aktor manusia. Sequence flow hanya di dalam pool; message flow putus-putus hanya antar-pool. Bedakan manual task, user task, service task, gateway, timer, data object, dan data store. Gateway harus memiliki label kondisi dan percabangan yang lengkap. Start event hijau; end event merah. Sertakan legenda singkat. Tambahkan DOKU dan Smartlink POS sebagai black-box pool. Integrasi DOKU merupakan rancangan backend; prototype memakai simulasi lokal. Smartlink hanya berinteraksi secara manual dengan Branch Admin.

Pemicu ialah invoice final dan aktivasi antrean produksi. Tampilkan dua alur konkuren. Alur pembayaran: T04 menjalankan reconcilePayment F29 → baca invoice melalui F52 → createCheckout F55 pada U06 → simpan snapshot checkout melalui recordPaymentSnapshot F28 → Customer membayar pada DOKU → backend memverifikasi notifikasi atau hasil pemeriksaan status melalui verifyPaymentResult F56 → simpan snapshot terverifikasi melalui F28. Hasil pending tetap belum lunas; gagal atau kedaluwarsa memungkinkan checkout pengganti untuk invoice yang sama. Hasil sukses harus cocok dengan invoice, nominal, dan referensi. Sukses tidak boleh diturunkan oleh hasil pending atau gagal yang diterima kemudian. Jangan menampilkan redirect browser sebagai bukti pembayaran.

Tampilkan cabang pencocokan manual yang independen: Branch Admin membaca transaksi pada Smartlink → linkSmartlinkReference F27 → recordSmartlinkReconciliation F57 mencatat nominal sumber, snapshot invoice, pelaksana, dan hasil cocok atau selisih. Referensi ganda pada cabang yang sama ditolak. Selisih diarahkan ke pemeriksaan petugas. Beri anotasi "Rekonsiliasi Smartlink tidak mengubah status pembayaran" serta "Riwayat legacy, simulasi demo, dan hasil doku dibedakan menurut sumbernya". Jangan menggambar migrasi bukti manual yang belum terverifikasi sebagai pembayaran berhasil.

Alur produksi: baca service line dan status finalisasi melalui F53 → coordinateLaundryJobs F33 memastikan createLaundryJobs F31 telah membentuk satu job per line, tanpa duplikasi dari aktivasi sebelumnya. Sortir, cuci, keringkan, dan setrika sesuai layanan merupakan manual task; progres digital memakai status Antrean, Dikerjakan, QC, Perlu Diperbaiki, dan Dikemas melalui F32. Lakukan QC manual dan recordQualityResult F34. QC gagal → recordRework F35 serta applyReworkPolicy F36; rework kedua dan berikutnya memerlukan izin persetujuan tambahan. Ulangi QC setelah rework. Jangan menggambar penanganan hold mesin sebagai fitur aktif yang telah lengkap.

Jangan memasang AND join pelunasan sebagai syarat memulai produksi atau mencatat kesiapan. Setelah seluruh line lolos QC dan dikemas, catat jumlah paket dan lokasi simpan serta milestone F40; tetapkan readyAt dan deliveryPaymentDeadline = readyAt + 24 jam satu kali. Keluarkan "AllJobsPacked" kepada proses handover, terpisah dari "PaymentVerified". getLaundryJobs F54 menyediakan kesiapan agregat dan getPaymentStatus F52 menyediakan invoice serta snapshot pembayaran dan rekonsiliasi. Data: Invoice, Checkout, Payment Snapshot, Smartlink Reconciliation, Service Line, Laundry Job, Quality Result, dan Rework Record. Beri anotasi bahwa webhook, penyimpanan atomik, dan timer server belum terhubung pada prototype.

```

Dekomposisi berikut memisahkan operasi yang dapat digunakan kembali dari koordinasi proses yang bergantung pada tujuan pemenuhan pesanan.

**Tabel 5. Dekomposisi Proses Bisnis Pembayaran dan Pemrosesan Laundry**

| Proses Bisnis | Dekomposisi | Klasifikasi Konteks | Kapabilitas |
| --- | --- | --- | --- |
| LND-07<br>Transaksi dan pembayaran | F27<br>linkSmartlinkReference | Agnostic | Mencatat referensi transaksi Smartlink. Pemilik: E07. |
| LND-07<br>Transaksi dan pembayaran | F28<br>recordPaymentSnapshot | Agnostic | Menyimpan checkout dan status pembayaran dari hasil penyedia yang telah divalidasi. Pemilik: E07. |
| LND-07<br>Transaksi dan pembayaran | F29<br>reconcilePayment | Non agnostic | Mengoordinasikan checkout, pembaruan pembayaran, dan penanganan ketidaksesuaian transaksi. Pemilik: T04. |
| LND-07<br>Transaksi dan pembayaran | F52<br>getPaymentStatus | Agnostic | Mengambil invoice, status checkout, pembayaran, dan hasil rekonsiliasi. Pemilik: E07. |
| LND-07<br>Transaksi dan pembayaran | F55<br>createCheckout | Agnostic | Membentuk atau melanjutkan sesi pembayaran melalui adapter DOKU. Pemilik: U06. |
| LND-07<br>Transaksi dan pembayaran | F56<br>verifyPaymentResult | Agnostic | Memverifikasi keaslian dan kesesuaian hasil pembayaran penyedia pada backend. Pemilik: U06. |
| LND-07<br>Transaksi dan pembayaran | F57<br>recordSmartlinkReconciliation | Agnostic | Mencatat nominal sumber, referensi invoice, pelaksana, dan hasil pencocokan tanpa melunasi tagihan. Pemilik: E07. |
| LND-08<br>Pemrosesan job | F31<br>createLaundryJobs | Agnostic | Membuat laundry job per service line. Pemilik: E06. |
| LND-08<br>Pemrosesan job | F32<br>recordJobProgress | Agnostic | Mencatat progres laundry job. Pemilik: E06. |
| LND-08<br>Pemrosesan job | F33<br>coordinateLaundryJobs | Non agnostic | Mengoordinasikan pelaksanaan seluruh laundry job. Pemilik: T05. |
| LND-09<br>QC dan rework | F34<br>recordQualityResult | Agnostic | Mencatat hasil pemeriksaan kualitas. Pemilik: E06. |
| LND-09<br>QC dan rework | F35<br>recordRework | Agnostic | Mencatat siklus dan hasil rework. Pemilik: E06. |
| LND-09<br>QC dan rework | F36<br>applyReworkPolicy | Non agnostic | Menerapkan kebijakan persetujuan rework. Pemilik: T05. |

Penyaringan berikut mempertahankan kapabilitas digital dan mengeluarkan tindakan fisik dari kandidat operasi perangkat lunak. Keputusan manusia tetap menghasilkan input yang dicatat oleh sistem.

**Tabel 6. Granular Actions Pembayaran dan Pemrosesan Laundry**

| Proses | Granular Action | Filtered Granular Action |
| --- | --- | --- |
| LND-07<br>Transaksi dan pembayaran | Pelanggan membayar melalui DOKU. Backend memverifikasi hasil dan menyimpan status pembayaran. Admin secara terpisah mencocokkan referensi dan nominal Smartlink dengan invoice. | F27 linkSmartlinkReference<br>F28 recordPaymentSnapshot<br>F29 reconcilePayment<br>F52 getPaymentStatus<br>F55 createCheckout<br>F56 verifyPaymentResult<br>F57 recordSmartlinkReconciliation<br>Alasan: Pembayaran pelanggan dan pemeriksaan manual petugas menjadi input. Adapter, verifikasi backend, pencatatan snapshot, dan koordinasi tetap menjadi kapabilitas sistem. |
| LND-08<br>Pemrosesan job | Operator menyortir, mencuci, mengeringkan, menyetrika sesuai layanan, dan melaporkan progres setiap pekerjaan. | F31 createLaundryJobs<br>F32 recordJobProgress<br>F33 coordinateLaundryJobs<br>Alasan: Pekerjaan fisik dikeluarkan dari kandidat perangkat lunak. Job dan progres menjadi representasi digital. |
| LND-09<br>QC dan rework | Operator menilai kebersihan dan kerapian, mengemas barang, melakukan rework, serta meminta otorisasi jika berulang. | F34 recordQualityResult<br>F35 recordRework<br>F36 applyReworkPolicy<br>Alasan: QC dan rework fisik tetap manual. Sistem menyimpan hasil dan menegakkan kebijakan kewenangan. |

#### 2.2.4 Pengantaran dan Serah Terima

Proses ini menentukan kelayakan penyerahan, menjadwalkan delivery, dan merekam bukti penerimaan. Pengiriman gabungan dilakukan setelah seluruh service line lolos QC dan dikemas serta pembayaran lunas. Pelanggan yang memilih delivery perlu melunasi paling lambat 24 jam sejak readyAt untuk mempertahankan layanan antar. Jika belum lunas ketika tenggat tercapai, pesanan memerlukan pengambilan mandiri di cabang; invoice tetap dapat dibayar. [R6]

Pemicu: Seluruh job dikemas, status pembayaran berubah, atau tenggat pelunasan tercapai. Keluaran: Cucian diserahkan dengan bukti, atau tindak lanjut kegagalan dan kewajiban self-pickup tercatat. Evaluasi waktu pada prototype berlangsung saat aplikasi digunakan, sedangkan evaluasi dan notifikasi saat browser tertutup memerlukan scheduler backend.

LND-10 — Concern: Delivery berisiko dijadwalkan saat belum lunas atau sebagian job belum selesai. Solution: Evaluasi kesiapan seluruh job, pembayaran, dan tenggat; tentukan delivery atau self-pickup.

LND-11 — Concern: Penerima, pelunasan, dan bukti penyerahan dapat tidak terverifikasi. Solution: Periksa kelayakan sebelum penyerahan; rekam penerima, bukti, dan hasil kunjungan.

**Gambar 5. Diagram Pengantaran dan Serah Terima**

**PROMPT P05**

```text
Buat satu BPMN Level 2 berjudul "Pengantaran dan Serah Terima" untuk LND-10 dan LND-11. Gunakan latar putih, garis hitam, header gelap dengan teks putih, dan aksen merah marun secukupnya. Font sans serif konsisten, teks horizontal, spasi lega, dan panah ortogonal. Hindari gradien, ilustrasi dekoratif, logo rekaan, serta garis yang menembus node atau label. Sesuaikan kanvas agar seluruh tulisan terbaca pada cetak A4 landscape. Keluarkan satu diagram SVG editable; bila SVG tidak didukung, gunakan PNG minimal 4000 piksel pada sisi panjang.

Gunakan BPMN 2.0 collaboration. Customer adalah black-box pool di atas. Provider LaundryMoe memiliki lane Branch Admin, Laundry Operator, dan Courier sesuai aktivitas yang muncul. Aplikasi direpresentasikan sebagai service task pada lane pelaksana, bukan sebagai aktor manusia. Sequence flow hanya di dalam pool; message flow putus-putus hanya antar-pool. Bedakan manual task, user task, service task, gateway, timer, data object, dan data store. Gateway harus memiliki label kondisi dan percabangan yang lengkap. Start event hijau; end event merah. Sertakan legenda singkat. Gunakan lane Branch Admin, Laundry Operator untuk pelepasan paket sesuai izin, dan Courier. Penyerahan self-pickup dilakukan petugas cabang yang memiliki izin handover.branch, bukan kurir hanya berdasarkan penugasan rute.

Pemicu: seluruh job dikemas, pembayaran baru terverifikasi, atau tenggat tercapai. Ambil order F53, pekerjaan dan QC F54, serta invoice dan pembayaran F52. evaluateHandover F37 menghasilkan keputusan, alasan, dan can_release; determineHandover F38 mengatur tindak lanjut. Job belum siap → tahan. Semua job siap dan lunas serta delivery masih berlaku → scheduleDelivery F39: reservasi slot E04, admin menyusun rute, M02 memvalidasi melalui F12, lalu simpan batch dan tugaskan kurir E05. Periksa kembali kelayakan saat penjadwalan, penguncian batch, pelepasan paket, keberangkatan, dan penyerahan.

Semua job siap tetapi belum lunas → catat milestone Siap dan Belum Lunas melalui F40, simpan di cabang, dan informasikan tenggat. Timer pada deliveryPaymentDeadline = readyAt + 24 jam → jika tetap belum lunas, layanan antar gugur dan hasil evaluasi menjadi SELF_PICKUP_REQUIRED. Jangan menggambar pengingat tetap pada 24 dan 48 jam atau tenggat 72 jam. Jika pembayaran sah terjadi paling lambat pada tenggat, delivery tetap dapat dijadwalkan meskipun hasil verifikasi diterima kemudian; nilai paidAt, bukan waktu penerimaan callback. Pembayaran setelah tenggat tidak memulihkan delivery. Pilihan ambil di cabang sejak awal tidak memiliki countdown hak delivery. Beri anotasi bahwa timer dan notifikasi durable memerlukan backend.

Delivery: petugas cabang melepas paket dengan jumlah sesuai kepada kurir pada batch terkunci → kurir berangkat dan membuka manifest F15 → perjalanan dan penyerahan fisik → simpan bukti F16 dan recordHandover F17 → closeHandover F41 → recordOrderMilestone F40 menjadi Diserahkan. Penerima tidak tersedia → catat kunjungan gagal; custody tetap pada kurir sampai petugas cabang menerima kembali paket. Pengantaran ulang hanya dapat dijadwalkan setelah penerimaan kembali. Self-pickup memerlukan pelunasan, custody cabang, jumlah paket sesuai, nama penerima, dan bukti penyerahan. Jangan menampilkan RETURN_UNPROCESSED sebagai alur aktif; beri catatan bahwa pengembalian tanpa pengerjaan merupakan kebutuhan lanjutan dengan kebijakan tersendiri. Data: Order, Payment Snapshot, Job Readiness, Route Batch, Package Custody, dan Handover Record.

```

Dekomposisi berikut memisahkan operasi yang dapat digunakan kembali dari koordinasi proses yang bergantung pada tujuan pemenuhan pesanan.

**Tabel 7. Dekomposisi Proses Bisnis Pengantaran dan Serah Terima**

| Proses Bisnis | Dekomposisi | Klasifikasi Konteks | Kapabilitas |
| --- | --- | --- | --- |
| LND-10<br>Penentuan metode serah terima | F37<br>evaluateHandover | Agnostic | Menghitung kelayakan metode serah terima. Pemilik: M03. |
| LND-10<br>Penentuan metode serah terima | F38<br>determineHandover | Non agnostic | Menentukan tindak lanjut serah terima pesanan. Pemilik: T06. |
| LND-10<br>Penentuan metode serah terima | F39<br>scheduleDelivery | Non agnostic | Mengoordinasikan reservasi slot dan rute delivery. Pemilik: T06. |
| LND-10<br>Penentuan metode serah terima | F40<br>recordOrderMilestone | Agnostic | Mencatat milestone pesanan yang sah. Pemilik: E03. |
| LND-10<br>Penentuan metode serah terima | F52<br>getPaymentStatus | Agnostic | Mengambil invoice, status checkout, pembayaran, dan hasil rekonsiliasi. Pemilik: E07. |
| LND-10<br>Penentuan metode serah terima | F53<br>getOrder | Agnostic | Mengambil pesanan beserta service line, status finalisasi, dan milestone. Pemilik: E03. |
| LND-10<br>Penentuan metode serah terima | F54<br>getLaundryJobs | Agnostic | Mengambil laundry job dan hasil kualitas. Pemilik: E06. |
| LND-11<br>Delivery atau pengambilan cabang | F15<br>getRouteManifest | Agnostic | Mengambil manifest rute. Pemilik: E05. |
| LND-11<br>Delivery atau pengambilan cabang | F16<br>storeEvidence | Agnostic | Menyimpan berkas bukti serah terima. Pemilik: U03. |
| LND-11<br>Delivery atau pengambilan cabang | F17<br>recordHandover | Agnostic | Mencatat hasil dan bukti handover. Pemilik: E05. |
| LND-11<br>Delivery atau pengambilan cabang | F37<br>evaluateHandover | Agnostic | Menghitung kelayakan metode serah terima. Pemilik: M03. |
| LND-11<br>Delivery atau pengambilan cabang | F40<br>recordOrderMilestone | Agnostic | Mencatat milestone pesanan yang sah. Pemilik: E03. |
| LND-11<br>Delivery atau pengambilan cabang | F41<br>closeHandover | Non agnostic | Mengoordinasikan penutupan serah terima. Pemilik: T06. |

Penyaringan berikut mempertahankan kapabilitas digital dan mengeluarkan tindakan fisik dari kandidat operasi perangkat lunak. Keputusan manusia tetap menghasilkan input yang dicatat oleh sistem.

**Tabel 8. Granular Actions Pengantaran dan Serah Terima**

| Proses | Granular Action | Filtered Granular Action |
| --- | --- | --- |
| LND-10<br>Penentuan metode serah terima | Admin memeriksa semua job dan pelunasan, memilih metode serah terima, mengingatkan pembayaran, serta menyusun delivery. | F37 evaluateHandover<br>F38 determineHandover<br>F39 scheduleDelivery<br>F40 recordOrderMilestone<br>F52 getPaymentStatus<br>F53 getOrder<br>F54 getLaundryJobs<br>Alasan: Evaluasi kelayakan terpisah dari tindakan proses. Kapabilitas data dan reservasi dipakai kembali. |
| LND-11<br>Delivery atau pengambilan cabang | Kurir mengantar atau admin menyerahkan di cabang. Penerima diverifikasi, bukti dicatat, dan pesanan diselesaikan. | F15 getRouteManifest<br>F16 storeEvidence<br>F17 recordHandover<br>F37 evaluateHandover<br>F40 recordOrderMilestone<br>F41 closeHandover<br>Alasan: Pengantaran dan penyerahan fisik dikeluarkan. Kelayakan diperiksa ulang sebelum handover ditutup. |

#### 2.2.5 Penanganan Klaim dan Refund

Proses ini menerima klaim setelah penyerahan, memeriksa bukti dan tenggat, mengoordinasikan investigasi, serta mencatat keputusan dan pelaksanaan refund. Branch Admin menginvestigasi dan mengeskalasi kasus. Pada baseline prototype, keputusan akhir memerlukan eskalasi dan izin keputusan klaim; template Owner menyediakan izin tersebut. Persetujuan klaim, pengesahan nominal refund, dan pencatatan pelaksanaan merupakan tindakan yang berbeda. Pengguna yang memiliki beberapa izin dapat menjalankan tindakan terkait sesuai aturan transisi, tetapi tetap harus meninggalkan jejak yang dapat ditelusuri.

Pemicu: Pelanggan mengajukan klaim atas pesanan yang telah diserahkan. Keluaran: Keputusan dan realisasi refund terdokumentasi, atau penolakan dicatat dan disampaikan. Masalah transaksi sebelum penyerahan menggunakan permintaan bantuan, bukan klaim cucian yang telah selesai. Penutupan umum setelah rewash, koreksi, atau kompensasi non-refund merupakan rancangan lanjutan; status approved tanpa refund belum memiliki alur penyelesaian lengkap pada prototype. [R7–R8]

LND-12 — Concern: Klaim sulit ditelusuri serta keputusan dan refund dapat tidak konsisten. Solution: Gabungkan bukti; periksa tenggat dan kewenangan; jalankan penyelesaian sampai terverifikasi.

**Gambar 6. Diagram Penanganan Klaim dan Refund**

**PROMPT P06**

```text
Buat satu BPMN Level 2 berjudul "Penanganan Klaim dan Refund" untuk LND-12. Gunakan latar putih, garis hitam, header gelap dengan teks putih, dan aksen merah marun secukupnya. Font sans serif konsisten, teks horizontal, spasi lega, dan panah ortogonal. Hindari gradien, ilustrasi dekoratif, logo rekaan, serta garis yang menembus node atau label. Sesuaikan kanvas agar seluruh tulisan terbaca pada cetak A4 landscape. Keluarkan satu diagram SVG editable; bila SVG tidak didukung, gunakan PNG minimal 4000 piksel pada sisi panjang.

Gunakan BPMN 2.0 collaboration. Customer adalah black-box pool di atas. Provider LaundryMoe memiliki lane Branch Admin dan Owner. Aplikasi direpresentasikan sebagai service task pada lane pelaksana, bukan sebagai aktor manusia. Sequence flow hanya di dalam pool; message flow putus-putus hanya antar-pool. Bedakan manual task, user task, service task, gateway, timer, data object, dan data store. Gateway harus memiliki label kondisi dan percabangan yang lengkap. Start event hijau; end event merah. Sertakan legenda singkat. Lane Laundry Operator hanya ditambahkan untuk jalur rewash yang diberi anotasi "Rancangan lanjutan". Jangan menggambar perpindahan dana otomatis atau menetapkan Smartlink sebagai kanal wajib refund.

Message start klaim setelah penyerahan → createClaim F42 → getClaim F43 → periksa kelengkapan dan tenggat. Informasi belum cukup → minta pelengkap Customer dan tunggu balasan; setelah dilengkapi → lanjutkan investigasi. Klaim setelah baseline 48 jam ditandai sebagai eskalasi, bukan ditolak otomatis. Batas tersebut masih memerlukan pengesahan sebelum pilot. getEvidence F50 dan data Order E03, Route/Handover E05, Operations E06, serta Billing and Payment E07 dipakai dalam investigasi manusia. Keluhan sebelum penyerahan diarahkan ke permintaan bantuan.

Branch Admin mencatat investigasi dan eskalasi; keputusan akhir pada baseline memerlukan eskalasi serta izin claims.decide yang tersedia pada template Owner. recordClaimDecision F44 menyimpan keputusan dan aktornya. Ditolak → sampaikan alasan dan closeClaim F46. Disetujui dengan refund → usulkan nominal yang tidak melebihi pembayaran → petugas dengan izin refunds.approve mengesahkan nominal → pelaksanaan melalui kanal yang disahkan → recordRefundResult F30 setelah bukti dan nominal yang disetujui tersedia. resolveClaim F45 mengoordinasikan proses dan dapat memanggil T04 untuk pencatatan hasil refund. Beri anotasi bahwa prototype hanya mencatat simulasi pelaksanaan; integrasi refund gateway belum tersedia.

Keputusan disetujui tidak langsung menutup tiket. Nominal belum disahkan, pelaksanaan tertunda, atau refund gagal → tetap terbuka dan catat tindak lanjut. Setelah bukti refund tercatat → closeClaim F46 sebagai penutupan hasil. Pisahkan jalur approved tanpa refund sebagai "Menunggu penyelesaian non-refund"; jangan menggambarkannya otomatis selesai. Rewash melalui T05, koreksi, dan penutupan non-refund ditampilkan sebagai subprocess rancangan lanjutan, bukan kemampuan aktif. Tampilkan Claim Ticket, Evidence Reference, Claim Decision, Refund Approval, Resolution Record, dan Refund Record. Gunakan notifikasi Customer dan audit pada keputusan sensitif. Jangan mengarang nominal kompensasi atau batas delegasi cabang.

```

Dekomposisi berikut memisahkan operasi yang dapat digunakan kembali dari koordinasi proses yang bergantung pada tujuan pemenuhan pesanan.

**Tabel 9. Dekomposisi Proses Bisnis Penanganan Klaim dan Refund**

| Proses Bisnis | Dekomposisi | Klasifikasi Konteks | Kapabilitas |
| --- | --- | --- | --- |
| LND-12<br>Klaim dan refund | F42<br>createClaim | Agnostic | Mencatat pengajuan klaim. Pemilik: E08. |
| LND-12<br>Klaim dan refund | F43<br>getClaim | Agnostic | Mengambil tiket dan riwayat klaim. Pemilik: E08. |
| LND-12<br>Klaim dan refund | F44<br>recordClaimDecision | Agnostic | Mencatat keputusan dan otorisasi klaim. Pemilik: E08. |
| LND-12<br>Klaim dan refund | F45<br>resolveClaim | Non agnostic | Mengoordinasikan investigasi dan penyelesaian klaim. Pemilik: T07. |
| LND-12<br>Klaim dan refund | F46<br>closeClaim | Agnostic | Menutup tiket setelah penolakan atau pelaksanaan refund tercatat; penutupan non-refund memerlukan pengembangan lanjutan. Pemilik: E08. |
| LND-12<br>Klaim dan refund | F30<br>recordRefundResult | Agnostic | Mencatat hasil refund yang telah dilaksanakan. Pemilik: E07. |
| LND-12<br>Klaim dan refund | F50<br>getEvidence | Agnostic | Mengambil bukti dengan akses terbatas. Pemilik: U03. |

Penyaringan berikut mempertahankan kapabilitas digital dan mengeluarkan tindakan fisik dari kandidat operasi perangkat lunak. Keputusan manusia tetap menghasilkan input yang dicatat oleh sistem.

**Tabel 10. Granular Actions Penanganan Klaim dan Refund**

| Proses | Granular Action | Filtered Granular Action |
| --- | --- | --- |
| LND-12<br>Klaim dan refund | Pelanggan menjelaskan keluhan setelah penyerahan. Admin menginvestigasi dan mengeskalasi. Petugas berwenang memutuskan klaim, mengesahkan nominal, serta mencatat bukti pelaksanaan refund atau penolakan. | F42 createClaim<br>F43 getClaim<br>F44 recordClaimDecision<br>F45 resolveClaim<br>F46 closeClaim<br>F30 recordRefundResult<br>F50 getEvidence<br>Alasan: Penilaian bukti dan pelaksanaan tetap melibatkan manusia. Sistem menangani tiket, aturan tenggat, kewenangan, pencatatan hasil, dan tindak lanjut. |

## BAB III IDENTIFIKASI DAN ENKAPSULASI LAYANAN

### 3.1 Enkapsulasi Proses Bisnis

Kapabilitas hasil dekomposisi dihimpun dalam satu inventori untuk menghindari duplikasi. Tabel Capability mengikuti pengelompokan lima proses utama. Satu action dapat digunakan pada beberapa proses, tetapi kepemilikannya tetap berada pada satu layanan. Inventori mencakup 57 action unik, terdiri atas 43 action agnostic dan 14 action non agnostic. F55–F57 melengkapi rancangan checkout, verifikasi hasil pembayaran, dan pencocokan Smartlink yang terpisah dari status lunas.

Kapabilitas lintas proses meliputi F47 authenticateAndAuthorize pada U01, F48 sendMessage pada U02, F49 appendAudit pada U04, F50 getEvidence pada U03, dan F51 coordinateFulfillment pada T00. F52 getPaymentStatus, F53 getOrder, dan F54 getLaundryJobs memasok data bagi task yang membutuhkan. Action lintas proses melengkapi kapabilitas pada tabel tanpa menjadi salinan layanan baru.

**Tabel 11. Capability**

| Pemesanan dan Penjadwalan Pickup | Penjemputan dan Finalisasi Inspeksi | Pembayaran dan Pemrosesan Laundry | Pengantaran dan Serah Terima | Penanganan Klaim dan Refund |
| --- | --- | --- | --- | --- |
| F01 getCustomer | F15 getRouteManifest | F27 linkSmartlinkReference | F37 evaluateHandover | F42 createClaim |
| F02 getServiceCatalog | F16 storeEvidence | F28 recordPaymentSnapshot | F38 determineHandover | F43 getClaim |
| F03 saveOrderDraft | F17 recordHandover | F29 reconcilePayment | F39 scheduleDelivery | F44 recordClaimDecision |
| F04 validatePickupRequest | F18 handlePickupOutcome | F52 getPaymentStatus | F40 recordOrderMilestone | F45 resolveClaim |
| F05 getBranchCoverage | F19 recordIntake | F31 createLaundryJobs | F52 getPaymentStatus | F46 closeClaim |
| F06 normalizeAddress | F20 setServiceLines | F32 recordJobProgress | F53 getOrder | F30 recordRefundResult |
| F07 getAvailableSlots | F02 getServiceCatalog | F33 coordinateLaundryJobs | F54 getLaundryJobs | F50 getEvidence |
| F08 reserveOrReleaseSlot | F21 calculatePrice | F34 recordQualityResult | F15 getRouteManifest | — |
| F09 confirmBooking | F22 savePriceSnapshot | F35 recordRework | F16 storeEvidence | — |
| F10 setOrderSchedule | F23 validateInspection | F36 applyReworkPolicy | F17 recordHandover | — |
| F11 getScheduledOrders | F24 finalizeIntake | F55 createCheckout | F41 closeHandover | — |
| F12 validateRoute | F25 issueInvoice | F56 verifyPaymentResult | — | — |
| F13 saveRouteBatch | F26 activateLaundryProcessing | F57 recordSmartlinkReconciliation | — | — |
| F14 assignCourier | — | — | — | — |

Enkapsulasi menetapkan data milik layanan, operasi publik, serta detail yang disembunyikan. Pemanggil menggunakan kontrak, sedangkan layanan pemilik menegakkan aturan integritasnya. order_id menjadi penghubung pesanan, line, job, route batch, invoice, pembayaran, dan klaim. Berkas bukti disimpan pada U03; E05, E06, atau E08 menyimpan referensi bukti beserta makna bisnisnya. Kepemilikan tersebut merupakan batas logis rancangan, bukan pernyataan bahwa prototype sudah memiliki penyimpanan dan kontrak backend yang terpisah. [R4–R5, R7]

### 3.2 Mendefinisikan Kandidat Entity Service

Entity service menyediakan kapabilitas bisnis yang berpusat pada entitas atau agregat, dengan aturan integritas yang dapat digunakan beberapa task. Delapan kandidat berikut mempunyai batas data masing-masing. Detail format penyimpanan dan akses basis data disembunyikan dari pemanggil. [R4]

E01 memiliki profil, kontak, dan alamat pelanggan; kredensial dan kewenangan akses berada pada U01.

E02 memiliki definisi layanan, tarif berversi, dan ketersediaan per cabang; hasil inspeksi serta price snapshot order berada pada E03 dan E06.

E03 memiliki parent order, service line, price snapshot, dan milestone. Perubahan status harus mengikuti transisi sah; cabang tidak diubah setelah konfirmasi. Price snapshot menyatakan rincian estimasi atau hasil inspeksi, sedangkan invoice final dimiliki E07. Tidak terdapat ApprovalRecord pelanggan sebagai prasyarat produksi pada baseline ini.

E04 memiliki coverage cabang, slot, dan reservasi kapasitas. Reservasi atau pelepasan kapasitas dirancang agar diproses secara atomik untuk mencegah kelebihan pemesanan. Prototype baru memeriksa pemakaian slot pada penyimpanan lokal; konsistensi lintas pengguna memerlukan implementasi backend.

E05 memiliki route batch, manifest, penugasan, handover record, dan riwayat custody. F15 mengembalikan manifest beserta referensi dan hasil handover terkait. Urutan rute ditetapkan admin dan kelayakannya diperiksa M02; berkas bukti berada pada U03. Pickup yang berhasil belum berarti barang telah diterima cabang, dan delivery yang gagal belum berarti paket telah kembali ke cabang.

E06 memiliki intake, laundry job, hasil QC, catatan rework, jumlah paket akhir, dan lokasi penyimpanan. Bukti inspeksi mempunyai referensi tersendiri agar tidak tertimpa identitas penyerah atau penerima. Job dibentuk secara idempoten per service line; kesiapan agregat memerlukan seluruh job lolos QC dan dikemas. Keputusan pelunasan dan klaim berada pada layanan terkait.

E07 memiliki invoice, checkout snapshot, payment snapshot, referensi dan hasil rekonsiliasi Smartlink, serta hasil refund. Invoice diterbitkan dari harga final yang sah. Status lunas berasal dari hasil pembayaran DOKU yang diverifikasi pada backend; pada prototype, hasil tersebut masih disimulasikan dengan sumber demo. Hasil cocok atau selisih Smartlink disimpan terpisah dan tidak mengubah status pembayaran. Persetujuan nominal refund berada pada keputusan klaim E08, sedangkan hasil pelaksanaannya dicatat E07.

E08 memiliki tiket, keputusan, pengesahan nominal refund, dan hasil penyelesaian klaim. Keputusan approved belum menutup tiket. Penolakan yang telah dicatat dan disampaikan atau refund dengan bukti pelaksanaan dapat menutup kasus pada baseline. Penutupan setelah tindakan non-refund tetap menjadi kebutuhan lanjutan yang perlu direalisasikan sebelum alur tersebut dianggap lengkap.

**Gambar 7. Diagram Entity Service**

**PROMPT P07**

```text
Buat satu diagram katalog berjudul "Kandidat Entity Service LaundryMoe". Gunakan latar putih, garis hitam, header gelap dengan teks putih, dan aksen merah marun secukupnya. Font sans serif konsisten, teks horizontal, spasi lega, dan panah ortogonal. Hindari gradien, ilustrasi dekoratif, logo rekaan, serta garis yang menembus node atau label. Sesuaikan kanvas agar seluruh tulisan terbaca pada cetak A4 landscape. Keluarkan satu diagram SVG editable; bila SVG tidak didukung, gunakan PNG minimal 4000 piksel pada sisi panjang.

Tampilkan delapan kartu layanan dalam grid empat kolom dan dua baris. Setiap kartu memiliki ID, nama, simbol layanan sederhana pada header, dan daftar operasi. Gunakan seluruh daftar berikut tanpa menambah atau mengubah kepemilikan operasi:

E01 Customer Account Service — operasi: F01 getCustomer.
E02 Service Catalog Service — operasi: F02 getServiceCatalog.
E03 Order Management Service — operasi: F03 saveOrderDraft, F10 setOrderSchedule, F11 getScheduledOrders, F20 setServiceLines, F22 savePriceSnapshot, F40 recordOrderMilestone, F53 getOrder.
E04 Branch and Capacity Service — operasi: F05 getBranchCoverage, F07 getAvailableSlots, F08 reserveOrReleaseSlot.
E05 Route and Handover Service — operasi: F13 saveRouteBatch, F14 assignCourier, F15 getRouteManifest, F17 recordHandover.
E06 Laundry Operations Service — operasi: F19 recordIntake, F31 createLaundryJobs, F32 recordJobProgress, F34 recordQualityResult, F35 recordRework, F54 getLaundryJobs.
E07 Billing and Payment Service — operasi: F25 issueInvoice, F27 linkSmartlinkReference, F28 recordPaymentSnapshot, F30 recordRefundResult, F52 getPaymentStatus, F57 recordSmartlinkReconciliation.
E08 Claim Management Service — operasi: F42 createClaim, F43 getClaim, F44 recordClaimDecision, F46 closeClaim.

Di bawah kartu, tulis objek milik layanan: E01 Customer dan Address; E02 ServiceDefinition dan TariffVersion; E03 Order, ServiceLine, PriceSnapshot, Milestone; E04 Branch, Coverage, Slot, CapacityReservation; E05 RouteBatch, CourierAssignment, HandoverRecord, CustodyRecord; E06 IntakeRecord, LaundryJob, QualityResult, ReworkRecord, PackagingRecord; E07 Invoice, CheckoutSnapshot, PaymentSnapshot, SmartlinkReconciliation, RefundRecord; E08 ClaimTicket, ClaimDecision, RefundApproval, ResolutionRecord. Ini katalog kepemilikan, bukan ERD; tidak perlu menggambar relasi database. Tambahkan catatan "Invoice dan status pembayaran dimiliki E07; pencocokan Smartlink tidak melunasi invoice" serta "Batas layanan merupakan rancangan logis, bukan deployment aktif". Referensi bukti inspeksi dipisahkan dari identitas penerima. Besarkan kartu E03, E06, dan E07 agar seluruh teks muat.

```

### 3.3 Mendefinisikan Kandidat Task Service

Task service mengorkestrasi kapabilitas untuk mencapai hasil proses tertentu. Layanan ini menampung urutan langkah, percabangan, timer, keputusan berwenang, dan pemulihan kegagalan. Delapan kandidat task bersifat non agnostic. T00 bertindak sebagai parent orchestrator, sedangkan T01–T07 menangani bagian pemenuhan atau penyelesaian pesanan. Persetujuan klaim, pengesahan refund, dan izin rework tetap dibedakan dari approval harga pelanggan yang tidak digunakan pada baseline.

T00 Laundry Fulfillment Orchestrator mengelola koordinasi lifecycle pesanan dan proses turunannya. Operasi: F51 coordinateFulfillment.

T01 Order Booking Task Service mengelola validasi pengajuan, alokasi cabang, dan konfirmasi slot. Operasi: F04 validatePickupRequest, F09 confirmBooking.

T02 Pickup Fulfillment Task Service mengelola pembentukan batch, penugasan, dan tindak lanjut pickup. Operasi: F18 handlePickupOutcome.

T03 Intake Finalization Task Service mengelola validasi hasil inspeksi, penyelesaian prasyarat selisih, harga final, penerbitan invoice, dan aktivasi antrean produksi. Operasi: F23 validateInspection, F24 finalizeIntake, F26 activateLaundryProcessing.

T04 Payment Coordination Task Service mengelola checkout, pembaruan status pembayaran terverifikasi, penanganan respons yang tidak sesuai, serta koordinasi pencocokan Smartlink dan pencatatan refund. Operasi: F29 reconcilePayment. Nama operasi menyatakan koordinasi konsistensi pembayaran; hasil pencocokan Smartlink tetap dicatat melalui F57 tanpa melunasi invoice.

T05 Laundry Processing Task Service mengelola pengolahan job, pemeriksaan kualitas, dan rework. Operasi: F33 coordinateLaundryJobs, F36 applyReworkPolicy.

T06 Handover Task Service mengelola pemilihan metode, penjadwalan, dan penutupan handover. Operasi: F38 determineHandover, F39 scheduleDelivery, F41 closeHandover.

T07 Claim Resolution Task Service mengelola investigasi, eskalasi, keputusan, pengesahan nominal, dan tindak lanjut refund. Orkestrasi rewash serta penyelesaian non-refund merupakan perluasan rancangan. Operasi: F45 resolveClaim.

T03 memanggil E07 untuk menerbitkan invoice, lalu mengaktifkan T05 agar job terbentuk tanpa duplikasi. T04 dan T05 dapat berjalan paralel setelah finalisasi tersebut. T06 mengevaluasi pembayaran dan kesiapan pengemasan untuk handover. T07 memanggil T04 untuk pencatatan hasil refund; pemanggilan T05 untuk rewash diberi status rancangan lanjutan. State task dirancang menyimpan kemajuan dan timer, sedangkan data bisnis tetap dimiliki entity service. Pada prototype, banyak koordinasi tersebut masih terpusat pada modul state lokal.

**Gambar 8. Diagram Task Service**

**PROMPT P08**

```text
Buat satu diagram katalog dan hierarki berjudul "Kandidat Task Service LaundryMoe". Gunakan latar putih, garis hitam, header gelap dengan teks putih, dan aksen merah marun secukupnya. Font sans serif konsisten, teks horizontal, spasi lega, dan panah ortogonal. Hindari gradien, ilustrasi dekoratif, logo rekaan, serta garis yang menembus node atau label. Sesuaikan kanvas agar seluruh tulisan terbaca pada cetak A4 landscape. Keluarkan satu diagram SVG editable; bila SVG tidak didukung, gunakan PNG minimal 4000 piksel pada sisi panjang.

Tempatkan kartu T00 di bagian atas sebagai parent orchestrator. Di bawahnya tampilkan T01, T02, T03, T04, T05, T06, dan T07 dalam dua baris dengan maksimal empat kartu per baris. Isi setiap kartu dengan ID, nama, dan operasi publik berikut:

T00 Laundry Fulfillment Orchestrator — operasi: F51 coordinateFulfillment.
T01 Order Booking Task Service — operasi: F04 validatePickupRequest, F09 confirmBooking.
T02 Pickup Fulfillment Task Service — operasi: F18 handlePickupOutcome.
T03 Intake Finalization Task Service — operasi: F23 validateInspection, F24 finalizeIntake, F26 activateLaundryProcessing.
T04 Payment Coordination Task Service — operasi: F29 reconcilePayment.
T05 Laundry Processing Task Service — operasi: F33 coordinateLaundryJobs, F36 applyReworkPolicy.
T06 Handover Task Service — operasi: F38 determineHandover, F39 scheduleDelivery, F41 closeHandover.
T07 Claim Resolution Task Service — operasi: F45 resolveClaim.

Hubungkan T00 ke T01–T07 dengan garis hierarki berlabel koordinasi. T03 memiliki panah ke T05 berlabel aktivasi setelah invoice terbit. Beri anotasi "T04 pembayaran paralel dengan T05 produksi; tanpa approval harga pelanggan". T07 memiliki panah kondisional menuju T04 untuk pencatatan refund. Pemanggilan T07 menuju T05 untuk rewash memakai garis berbeda dengan label "Rancangan lanjutan". Bedakan hierarki, pemanggilan aktif dalam baseline, dan perluasan pada legenda. Jangan menggambar T01–T07 sebagai satu urutan linear wajib. Tambahkan catatan semua task bersifat non agnostic, tidak mengambil alih data entity, dan belum menjadi orchestrator backend terpisah pada prototype.

```

### 3.4 Mengidentifikasi Kandidat Utility Service

Utility service menyediakan dukungan teknis lintas proses. Enam kandidat digunakan oleh task sesuai kebutuhan tanpa menentukan kebijakan pemenuhan. Pemilihan waktu pengiriman pesan, keputusan klaim, pengesahan refund, dan aktivasi produksi tetap dimiliki task. Adapter pembayaran menerjemahkan kontrak penyedia dan memverifikasi hasil teknis, sedangkan status bisnis invoice tetap dimiliki E07. [R4, R6]

U01 Identity and Access Service menyediakan autentikasi, role, kepemilikan pelanggan, dan branch scope. Operasi: F47 authenticateAndAuthorize.

U02 Notification Service menyediakan pengiriman pesan dan status pengiriman lintas proses. Operasi: F48 sendMessage.

U03 Evidence Storage Service menyediakan penyimpanan dan pengambilan berkas bukti. Operasi: F16 storeEvidence, F50 getEvidence.

U04 Audit Service menyediakan catatan perubahan yang dapat ditelusuri. Operasi: F49 appendAudit.

U05 Geospatial Adapter Service menyediakan normalisasi alamat, koordinat, dan akses penyedia peta. Operasi: F06 normalizeAddress.

U06 Payment Gateway Adapter Service menyediakan pembentukan checkout serta verifikasi hasil pembayaran DOKU pada backend. Operasi: F55 createCheckout, F56 verifyPaymentResult. Adapter menyembunyikan format permintaan, pemeriksaan signature notifikasi, serta pembacaan status penyedia. U06 tidak menetapkan kebijakan pengantaran, tidak menerbitkan invoice, dan tidak menyediakan akses browser ke merchant secret.

U01 memeriksa kepemilikan pesanan pelanggan, permission, role, serta branch scope. U02 menyembunyikan adapter kanal, status pengiriman, dan retry. U03 menyimpan berkas serta pembatasan akses. U04 merekam aktor, waktu, alasan, serta perubahan sensitif. U05 menormalisasi alamat dan mengisolasi format penyedia peta; keputusan apakah alamat dilayani tetap berada pada domain cabang dan task pemesanan. U06 mengembalikan hasil penyedia yang telah diverifikasi untuk digunakan T04 dan disimpan melalui E07.

Pada prototype, U01 direpresentasikan oleh autentikasi dan RBAC lokal, U02 oleh notifikasi dalam browser, U03 oleh foto lokal atau referensi, dan U04 oleh jejak aktivitas lokal. Peta menggunakan OpenFreeMap dengan pemilihan pin, sedangkan navigasi kurir memakai tautan Google Maps. U06 baru memiliki simulasi DOKU dan kontrak client; verifikasi notifikasi sebenarnya harus dijalankan pada backend. Deskripsi layanan tersebut tidak menyatakan integrasi produksi telah tersedia. [R6–R8]

**Gambar 9. Diagram Utility Service**

**PROMPT P09**

```text
Buat satu diagram katalog berjudul "Kandidat Utility Service LaundryMoe". Gunakan latar putih, garis hitam, header gelap dengan teks putih, dan aksen merah marun secukupnya. Font sans serif konsisten, teks horizontal, spasi lega, dan panah ortogonal. Hindari gradien, ilustrasi dekoratif, logo rekaan, serta garis yang menembus node atau label. Sesuaikan kanvas agar seluruh tulisan terbaca pada cetak A4 landscape. Keluarkan satu diagram SVG editable; bila SVG tidak didukung, gunakan PNG minimal 4000 piksel pada sisi panjang.

Tampilkan enam kartu dalam grid tiga kolom dan dua baris. Semua kartu menyatakan fungsi teknis agnostik. Cantumkan ID, nama, dan seluruh operasi berikut:

U01 Identity and Access Service — operasi: F47 authenticateAndAuthorize.
U02 Notification Service — operasi: F48 sendMessage.
U03 Evidence Storage Service — operasi: F16 storeEvidence, F50 getEvidence.
U04 Audit Service — operasi: F49 appendAudit.
U05 Geospatial Adapter Service — operasi: F06 normalizeAddress.

U06 Payment Gateway Adapter Service — operasi: F55 createCheckout, F56 verifyPaymentResult.

Tambahkan batas tanggung jawab singkat: U01 identitas, permission, role, dan branch scope; U02 adapter pesan dan status pengiriman; U03 berkas bukti serta akses terbatas; U04 audit perubahan; U05 adapter dan normalisasi peta; U06 checkout dan verifikasi hasil DOKU pada backend. U06 tidak memiliki invoice, kebijakan handover, atau kewenangan melunasi dari redirect browser. DOKU dapat ditampilkan di luar bingkai dan dihubungkan ke U06. Tidak ada API Smartlink. Beri anotasi "Integrasi backend, media privat, dan scheduler belum tersedia; prototype memakai penyimpanan serta simulasi lokal". Diagram ini katalog, bukan urutan proses atau daftar deployment aktif.

```

### 3.5 Mengidentifikasi Kandidat Micro Service

Tiga kapabilitas bisnis sempit ditetapkan sebagai kandidat micro service: M01 Pricing Service, M02 Route Validation Service, dan M03 Handover Eligibility Service. Ketiganya menerima input melalui kontrak dan menghasilkan keputusan atau perhitungan tanpa mengubah data entity secara langsung.

M01 menerima tarif, kuantitas aktual, biaya, potongan, serta versi aturan, kemudian mengembalikan rincian harga. M02 menerima susunan kunjungan yang diajukan admin, kapasitas titik dan muatan, slot, serta penugasan, kemudian mengembalikan kelayakan dan alasan penolakan. M02 tidak mengoptimalkan urutan secara otomatis. M03 menerima kesiapan pengemasan, pembayaran terverifikasi, readyAt, deliveryPaymentDeadline, paidAt, metode penyerahan, custody, serta versi kebijakan, kemudian mengembalikan kelayakan dan alasan. Penguncian rute, penyimpanan harga, dan penjadwalan tetap dilakukan task melalui entity pemiliknya.

Entity, utility, dan task menyatakan model tanggung jawab logis; microservice menyatakan pendekatan implementasi dengan deployment mandiri. Kedua dimensi dapat beririsan. M01–M03 merupakan kandidat pemisahan yang ditampilkan untuk analisis ini, bukan klaim bahwa ketiganya telah menjadi sistem terdistribusi. Pada tahap awal, seluruh kandidat dapat diimplementasikan sebagai modul. [R4–R5]

M03 membedakan delivery hasil laundry dan self-pickup pada alur dasar. Pengambilan cabang sejak awal atau gugurnya layanan antar tidak membolehkan pelepasan barang sebelum pelunasan. Pembayaran tepat waktu yang baru terverifikasi setelah tenggat dapat mengoreksi kelayakan antar; pembayaran setelah tenggat tidak memulihkannya. Evaluasi custody membedakan barang yang siap dilepas di cabang dan barang yang telah dibawa kurir. Pengembalian tanpa pengerjaan belum menjadi mode aktif pada prototype dan memerlukan kontrak kebijakan pembatalan tersendiri apabila dikembangkan.

**Gambar 10. Diagram Micro Service**

**PROMPT P10**

```text
Buat satu diagram kapabilitas berjudul "Kandidat Micro Service LaundryMoe". Gunakan latar putih, garis hitam, header gelap dengan teks putih, dan aksen merah marun secukupnya. Font sans serif konsisten, teks horizontal, spasi lega, dan panah ortogonal. Hindari gradien, ilustrasi dekoratif, logo rekaan, serta garis yang menembus node atau label. Sesuaikan kanvas agar seluruh tulisan terbaca pada cetak A4 landscape. Keluarkan satu diagram SVG editable; bila SVG tidak didukung, gunakan PNG minimal 4000 piksel pada sisi panjang.

Tampilkan tiga kartu mandiri M01 Pricing Service, M02 Route Validation Service, dan M03 Handover Eligibility Service. Setiap kartu memuat operasi, input, output, dan batas tanggung jawab. Jangan menggambar database bersama atau deployment yang seolah sudah berjalan.

M01 Pricing Service — operasi: F21 calculatePrice.
M02 Route Validation Service — operasi: F12 validateRoute.
M03 Handover Eligibility Service — operasi: F37 evaluateHandover.

M01: input service line, berat atau item, tarif, biaya, potongan, tariff_version, rule_version; output rincian harga dan versi aturan; tidak menulis order atau menerbitkan invoice. M02: input proposed_stops, branch_id, slot, max_stops, max_units, courier_assignment, active_batches; output is_feasible dan reason_codes; tidak mengoptimalkan urutan, mengunci batch, atau menugaskan kurir. M03: input job readiness, pembayaran terverifikasi, ready_at, delivery_payment_deadline, paid_at, evaluated_at, handover_mode, custody, policy_version; output WAIT_FOR_JOBS, WAIT_FOR_PAYMENT, DELIVERY_ELIGIBLE, SELF_PICKUP_REQUIRED, atau BRANCH_PICKUP_ELIGIBLE beserta reason_codes dan can_release. M03 tidak mengubah order, pembayaran, atau job. Kode keluaran tersebut merupakan kontrak konseptual, bukan enum yang diklaim sudah tersedia pada kode prototype.

Tambahkan catatan "Kandidat deployment mandiri; implementasi awal dapat berupa modul" dan "Microservice adalah dimensi implementasi yang dapat beririsan dengan model entity, utility, dan task". Pada M03 tulis tenggat 24 jam sejak readyAt. SELF_PICKUP_REQUIRED dapat memiliki can_release=false jika belum lunas atau custody belum sesuai. Pembayaran sah paling lambat pada tenggat mempertahankan delivery meskipun verifikasi diterima kemudian; pembayaran terlambat tidak memulihkannya. Jangan menampilkan RETURN_UNPROCESSED sebagai mode aktif. Label dan kode harus sama persis dengan daftar di atas.

```

## BAB IV PEMODELAN ARSITEKTUR LAYANAN

### 4.1 Desain Arsitektur Komposisi Layanan

Komposisi menggunakan orkestrasi. T00 mengoordinasikan lifecycle order dan mengaktifkan task yang relevan. Task memanggil entity service, kapabilitas M01–M03, serta utility service melalui kontrak. Bagian ini mempertahankan urutan lima proses utama agar hubungan antara proses, inventori, dan diagram dapat ditelusuri.

Diagram komposisi menggunakan empat kelompok penyajian sebagaimana referensi: Task Service Layer, Micro Service Candidate Layer, Entity Service Layer, dan Utility Service Layer. Kelompok micro service menunjukkan kapabilitas M01–M03 bila digunakan; penempatannya tidak menyatakan bahwa klasifikasi deployment terpisah dari seluruh model layanan lain. Provider eksternal ditampilkan di luar batas LaundryMoe.

Kontrak rancangan operasi perubahan membawa order_id, branch_id, actor_id, correlation_id, serta kunci idempotensi pada operasi yang dapat diulang. Reservasi, finalisasi inspeksi, checkout, pencatatan handover, pembentukan job, dan hasil refund perlu dikendalikan agar permintaan ulang tidak menghasilkan transaksi ganda. Jika langkah konfirmasi gagal setelah reservasi berhasil, task melepaskan reservasi melalui E04. Data bisnis, keputusan sensitif, audit, dan pesan keluar perlu disimpan secara konsisten pada backend. Prototype baru menyediakan guard dan pengendalian pengulangan pada sebagian perintah lokal; jaminan tersebut belum setara dengan transaksi database dan idempotensi server.

#### 4.1.1 Arsitektur Proses Bisnis Pemesanan dan Penjadwalan Pickup

T01 mengambil profil E01, katalog E02, coverage dan kapasitas E04, serta normalisasi alamat U05. Draf disimpan melalui E03; jadwal dikonfirmasi setelah reservasi berhasil. T02 mengambil pesanan terjadwal E03 berdasarkan pilihan Branch Admin. Admin menyusun kunjungan, M02 memvalidasi kelayakannya, lalu T02 menyimpan batch dan penugasan melalui E05. Cut-off membatasi booking dan tidak membentuk batch secara otomatis. U02 mengirim konfirmasi serta informasi penugasan. Slot penuh menghasilkan alternatif, sedangkan kegagalan penyimpanan setelah reservasi memicu pelepasan kapasitas.

Task menyimpan keadaan proses dan keputusan, sedangkan entity tetap menjadi pemilik data. Akses pelanggan dibatasi pada pesanan sendiri dan akses staf dibatasi oleh role serta cabang. Kegagalan teknis tidak diterjemahkan sebagai keberhasilan tindakan bisnis.

**Gambar 11. Arsitektur Pemesanan dan Penjadwalan Pickup**

**PROMPT P11**

```text
Buat satu diagram komposisi layanan berjudul "Arsitektur Pemesanan dan Penjadwalan Pickup". Gunakan latar putih, garis hitam, header gelap dengan teks putih, dan aksen merah marun secukupnya. Font sans serif konsisten, teks horizontal, spasi lega, dan panah ortogonal. Hindari gradien, ilustrasi dekoratif, logo rekaan, serta garis yang menembus node atau label. Sesuaikan kanvas agar seluruh tulisan terbaca pada cetak A4 landscape. Keluarkan satu diagram SVG editable; bila SVG tidak didukung, gunakan PNG minimal 4000 piksel pada sisi panjang.

Gunakan empat band horizontal berurutan dari atas: Task Service Layer; Micro Service Candidate Layer; Entity Service Layer; Utility Service Layer. T00 berada di atas task pelaksana dalam band pertama. Maksimal lima node sejajar; pecah band menjadi dua baris jika diperlukan. Provider eksternal berada di luar bingkai LaundryMoe. Ini diagram arsitektur, bukan BPMN; jangan gunakan start event, gateway, atau lane aktor. Gunakan panah solid untuk pemanggilan dan panah putus-putus untuk dukungan atau interaksi manual; jelaskan legenda.

Node dan operasi yang boleh ditampilkan adalah sebagai berikut. Pada node yang memiliki banyak operasi, tampilkan operasi yang relevan pada komposisi ini saja; ID dan pemilik tetap mengikuti inventori:
T00 Laundry Fulfillment Orchestrator — operasi: F51 coordinateFulfillment.
T01 Order Booking Task Service — operasi: F04 validatePickupRequest, F09 confirmBooking.
T02 Pickup Fulfillment Task Service — operasi: F18 handlePickupOutcome.
M02 Route Validation Service — operasi: F12 validateRoute.
E01 Customer Account Service — operasi: F01 getCustomer.
E02 Service Catalog Service — operasi: F02 getServiceCatalog.
E03 Order Management Service — operasi: F03 saveOrderDraft, F10 setOrderSchedule, F11 getScheduledOrders, F20 setServiceLines, F22 savePriceSnapshot, F40 recordOrderMilestone, F53 getOrder.
E04 Branch and Capacity Service — operasi: F05 getBranchCoverage, F07 getAvailableSlots, F08 reserveOrReleaseSlot.
E05 Route and Handover Service — operasi: F13 saveRouteBatch, F14 assignCourier, F15 getRouteManifest, F17 recordHandover.
U01 Identity and Access Service — operasi: F47 authenticateAndAuthorize.
U02 Notification Service — operasi: F48 sendMessage.
U04 Audit Service — operasi: F49 appendAudit.
U05 Geospatial Adapter Service — operasi: F06 normalizeAddress.

Hubungan wajib: T00 → T01 dan T02. T01 → E01/F01, E02/F02, E03/F03 F10, E04/F05 F07 F08, U05/F06. T02 → E03/F11, M02/F12, E05/F13 F14. T01 dan T02 menggunakan U01/F47, U02/F48, U04/F49.

Kandidat M hanya menghitung dan mengembalikan hasil ke task; tidak mengakses database entity langsung. Berikan label kondisi pada pemanggilan kondisional. U01, U02, dan U04 dapat dihubungkan melalui konektor dukungan bersama agar garis tidak bertumpuk. Jangan menggambar akses langsung ke tabel layanan lain. Tambahkan catatan "Admin menyusun urutan; M02 memvalidasi kapasitas dan konflik penugasan" serta "Reservasi atomik merupakan kebutuhan backend; prototype memvalidasi state lokal". Jangan menggambar optimasi rute atau pembentukan batch otomatis pada cut-off. U02 menyampaikan konfirmasi dan penugasan; kegagalan penyimpanan setelah reservasi memicu pelepasan melalui E04/F08.

```

#### 4.1.2 Arsitektur Proses Bisnis Penjemputan dan Finalisasi Inspeksi

T02 membaca manifest E05 dan mencatat hasil pickup dengan referensi bukti U03. Penerimaan di cabang mencatat perpindahan custody serta intake E06. T03 memvalidasi hasil pemeriksaan dan penyelesaian selisih, kemudian memperbarui kuantitas aktual service line E03. Tarif E02 menjadi input M01; hasil harga disimpan pada E03. T03 menerbitkan invoice melalui E07 dan mengaktifkan T05 untuk membentuk job E06 secara idempoten. U02 menyampaikan invoice tanpa meminta approval harga pelanggan. Bukti inspeksi disimpan dengan referensi tersendiri pada E06 agar tidak tertimpa nama penerima ketika handover berikutnya dicatat.

Task menyimpan keadaan proses dan keputusan, sedangkan entity tetap menjadi pemilik data. Akses pelanggan dibatasi pada pesanan sendiri dan akses staf dibatasi oleh role serta cabang. Kegagalan teknis tidak diterjemahkan sebagai keberhasilan tindakan bisnis.

**Gambar 12. Arsitektur Penjemputan dan Finalisasi Inspeksi**

**PROMPT P12**

```text
Buat satu diagram komposisi layanan berjudul "Arsitektur Penjemputan dan Finalisasi Inspeksi". Gunakan latar putih, garis hitam, header gelap dengan teks putih, dan aksen merah marun secukupnya. Font sans serif konsisten, teks horizontal, spasi lega, dan panah ortogonal. Hindari gradien, ilustrasi dekoratif, logo rekaan, serta garis yang menembus node atau label. Sesuaikan kanvas agar seluruh tulisan terbaca pada cetak A4 landscape. Keluarkan satu diagram SVG editable; bila SVG tidak didukung, gunakan PNG minimal 4000 piksel pada sisi panjang.

Gunakan empat band horizontal berurutan dari atas: Task Service Layer; Micro Service Candidate Layer; Entity Service Layer; Utility Service Layer. T00 berada di atas task pelaksana dalam band pertama. Maksimal lima node sejajar; pecah band menjadi dua baris jika diperlukan. Provider eksternal berada di luar bingkai LaundryMoe. Ini diagram arsitektur, bukan BPMN; jangan gunakan start event, gateway, atau lane aktor. Gunakan panah solid untuk pemanggilan dan panah putus-putus untuk dukungan atau interaksi manual; jelaskan legenda.

Node dan operasi yang boleh ditampilkan adalah sebagai berikut. Pada node yang memiliki banyak operasi, tampilkan operasi yang relevan pada komposisi ini saja; ID dan pemilik tetap mengikuti inventori:
T00 Laundry Fulfillment Orchestrator — operasi: F51 coordinateFulfillment.
T02 Pickup Fulfillment Task Service — operasi: F18 handlePickupOutcome.
T03 Intake Finalization Task Service — operasi: F23 validateInspection, F24 finalizeIntake, F26 activateLaundryProcessing.
T05 Laundry Processing Task Service — operasi: F33 coordinateLaundryJobs, F36 applyReworkPolicy.
M01 Pricing Service — operasi: F21 calculatePrice.
E02 Service Catalog Service — operasi: F02 getServiceCatalog.
E03 Order Management Service — operasi: F03 saveOrderDraft, F10 setOrderSchedule, F11 getScheduledOrders, F20 setServiceLines, F22 savePriceSnapshot, F40 recordOrderMilestone, F53 getOrder.
E05 Route and Handover Service — operasi: F13 saveRouteBatch, F14 assignCourier, F15 getRouteManifest, F17 recordHandover.
E06 Laundry Operations Service — operasi: F19 recordIntake, F31 createLaundryJobs, F32 recordJobProgress, F34 recordQualityResult, F35 recordRework, F54 getLaundryJobs.
E07 Billing and Payment Service — operasi: F25 issueInvoice, F27 linkSmartlinkReference, F28 recordPaymentSnapshot, F30 recordRefundResult, F52 getPaymentStatus, F57 recordSmartlinkReconciliation.
U01 Identity and Access Service — operasi: F47 authenticateAndAuthorize.
U02 Notification Service — operasi: F48 sendMessage.
U04 Audit Service — operasi: F49 appendAudit.
U03 Evidence Storage Service — operasi: F16 storeEvidence, F50 getEvidence.

Hubungan wajib: T00 → T02 dan T03. T02 → E05/F15 F17 serta U03/F16. T03 → E05/F15 F17 untuk data dan perpindahan custody, E06/F19, E03/F20 F22, E02/F02, M01/F21, serta E07/F25. T03 menjalankan F23 F24 F26 dan memanggil T05/F33 setelah invoice terbit; T05 → E06/F31 secara idempoten. T02 dan T03 memakai U01/F47, U02/F48, U04/F49; bukti inspeksi menggunakan U03/F16 dengan referensi tersendiri pada E06. Tampilkan hanya operasi relevan pada setiap node agar teks tetap terbaca.

Kandidat M hanya menghitung dan mengembalikan hasil ke task; tidak mengakses database entity langsung. Berikan label kondisi pada pemanggilan kondisional. U01, U02, dan U04 dapat dihubungkan melalui konektor dukungan bersama agar garis tidak bertumpuk. Jangan menggambar akses langsung ke tabel layanan lain. Tambahkan catatan "Selisih kantong terbuka menahan finalisasi" dan "Invoice serta antrean produksi terbit tanpa approval harga atau pelunasan". Penerbitan invoice dan aktivasi job harus konsisten pada rancangan backend; jangan menggambar mekanisme transaksi server seolah sudah aktif. Jenis layanan tetap, kuantitas aktual diperbarui. Pengembalian tanpa pengerjaan tidak diperluas sebagai alur aktif.

```

#### 4.1.3 Arsitektur Proses Bisnis Pembayaran dan Pemrosesan Laundry

T04 membaca status finalisasi E03 dan invoice E07, kemudian meminta checkout melalui U06. Snapshot checkout dan hasil pembayaran yang telah diverifikasi disimpan melalui E07. Branch Admin secara terpisah memasukkan referensi serta nominal Smartlink untuk pencocokan; hasilnya tidak mengubah status lunas. T05 membaca service line E03, memastikan job E06 tersedia secara idempoten, serta mengendalikan progres, QC, dan rework. PaymentVerified dan AllJobsPacked merupakan keluaran konseptual yang independen untuk evaluasi T06, bukan event backend yang diklaim telah berjalan. Status lunas bukan syarat dimulainya T05. Kandidat M01–M03 tidak dipanggil pada komposisi inti ini karena harga telah ditetapkan pada proses sebelumnya.

Task menyimpan keadaan proses dan keputusan, sedangkan entity tetap menjadi pemilik data. Akses pelanggan dibatasi pada pesanan sendiri dan akses staf dibatasi oleh role serta cabang. Kegagalan teknis tidak diterjemahkan sebagai keberhasilan tindakan bisnis.

**Gambar 13. Arsitektur Pembayaran dan Pemrosesan Laundry**

**PROMPT P13**

```text
Buat satu diagram komposisi layanan berjudul "Arsitektur Pembayaran dan Pemrosesan Laundry". Gunakan latar putih, garis hitam, header gelap dengan teks putih, dan aksen merah marun secukupnya. Font sans serif konsisten, teks horizontal, spasi lega, dan panah ortogonal. Hindari gradien, ilustrasi dekoratif, logo rekaan, serta garis yang menembus node atau label. Sesuaikan kanvas agar seluruh tulisan terbaca pada cetak A4 landscape. Keluarkan satu diagram SVG editable; bila SVG tidak didukung, gunakan PNG minimal 4000 piksel pada sisi panjang.

Gunakan empat band horizontal berurutan dari atas: Task Service Layer; Micro Service Candidate Layer; Entity Service Layer; Utility Service Layer. T00 berada di atas task pelaksana dalam band pertama. Maksimal lima node sejajar; pecah band menjadi dua baris jika diperlukan. Provider eksternal berada di luar bingkai LaundryMoe. Ini diagram arsitektur, bukan BPMN; jangan gunakan start event, gateway, atau lane aktor. Gunakan panah solid untuk pemanggilan dan panah putus-putus untuk dukungan atau interaksi manual; jelaskan legenda.

Node dan operasi yang boleh ditampilkan adalah sebagai berikut. Pada node yang memiliki banyak operasi, tampilkan operasi yang relevan pada komposisi ini saja; ID dan pemilik tetap mengikuti inventori:
T00 Laundry Fulfillment Orchestrator — operasi: F51 coordinateFulfillment.
T04 Payment Coordination Task Service — operasi: F29 reconcilePayment.
T05 Laundry Processing Task Service — operasi: F33 coordinateLaundryJobs, F36 applyReworkPolicy.
E03 Order Management Service — operasi: F03 saveOrderDraft, F10 setOrderSchedule, F11 getScheduledOrders, F20 setServiceLines, F22 savePriceSnapshot, F40 recordOrderMilestone, F53 getOrder.
E06 Laundry Operations Service — operasi: F19 recordIntake, F31 createLaundryJobs, F32 recordJobProgress, F34 recordQualityResult, F35 recordRework, F54 getLaundryJobs.
E07 Billing and Payment Service — operasi: F25 issueInvoice, F27 linkSmartlinkReference, F28 recordPaymentSnapshot, F30 recordRefundResult, F52 getPaymentStatus, F57 recordSmartlinkReconciliation.
U01 Identity and Access Service — operasi: F47 authenticateAndAuthorize.
U02 Notification Service — operasi: F48 sendMessage.
U04 Audit Service — operasi: F49 appendAudit.

U06 Payment Gateway Adapter Service — operasi: F55 createCheckout, F56 verifyPaymentResult.

Hubungan wajib: T00 → T04 dan T05 dengan anotasi paralel. T04 → E03/F53, E07/F27 F28 F52 F57, serta U06/F55 F56; F29 adalah orkestrasi milik T04. U06 berinteraksi dengan DOKU pada batas backend dan mengembalikan hasil terverifikasi kepada T04; E07 menyimpan snapshot. Branch Admin berinteraksi manual dengan Smartlink dan memasukkan referensi serta nominal melalui T04. Tidak ada panah API Smartlink atau panah yang menyatakan hasil cocok otomatis melunasi invoice. T05 → E03/F53 F40 serta E06/F31 F32 F34 F35 F54; F31 tidak menggandakan job yang sudah terbentuk saat aktivasi. F33 F36 adalah orkestrasi milik T05. Keduanya → U01/F47, U02/F48, U04/F49.

Pada Micro Service Candidate Layer tulis tidak ada kapabilitas M yang dipanggil pada komposisi inti ini. Berikan label kondisi pada pemanggilan kondisional. U01, U02, dan U04 dapat dihubungkan melalui konektor dukungan bersama agar garis tidak bertumpuk. Jangan menggambar akses langsung ke tabel layanan lain. Tambahkan anotasi "DOKU masih simulasi dan kontrak client pada prototype; webhook serta verifikasi nyata merupakan rancangan backend". Setelah seluruh job lolos QC dan dikemas, T05 mencatat readyAt serta tenggat 24 jam melalui E03/F40. PaymentVerified dan AllJobsPacked menjadi masukan T06 yang independen; jangan menempatkan pelunasan sebagai prasyarat produksi atau kesiapan. Pending bukan lunas, hasil sukses tidak diturunkan, dan invoice tidak diedit melalui pembaruan biasa.

```

#### 4.1.4 Arsitektur Proses Bisnis Pengantaran dan Serah Terima

T06 membaca order E03, kesiapan pengemasan E06, serta invoice dan status pembayaran E07. M03 mengevaluasi kelayakan berdasarkan tenggat 24 jam sejak readyAt serta waktu pembayaran sah. Jika layak delivery, T06 mereservasi slot E04, memvalidasi rute yang disusun admin melalui M02, serta menyimpan batch dan penugasan E05. Pelepasan paket, keberangkatan, penyerahan, dan penerimaan kembali setelah kunjungan gagal dicatat melalui E05. Bukti U03 ditautkan pada handover sebelum milestone E03 ditutup. Jika pembayaran dilakukan setelah tenggat, layanan antar tidak dipulihkan; jika pembayaran sebenarnya tepat waktu tetapi verifikasinya terlambat, kelayakan dapat dikoreksi.

Task menyimpan keadaan proses dan keputusan, sedangkan entity tetap menjadi pemilik data. Akses pelanggan dibatasi pada pesanan sendiri dan akses staf dibatasi oleh role serta cabang. Kegagalan teknis tidak diterjemahkan sebagai keberhasilan tindakan bisnis.

**Gambar 14. Arsitektur Pengantaran dan Serah Terima**

**PROMPT P14**

```text
Buat satu diagram komposisi layanan berjudul "Arsitektur Pengantaran dan Serah Terima". Gunakan latar putih, garis hitam, header gelap dengan teks putih, dan aksen merah marun secukupnya. Font sans serif konsisten, teks horizontal, spasi lega, dan panah ortogonal. Hindari gradien, ilustrasi dekoratif, logo rekaan, serta garis yang menembus node atau label. Sesuaikan kanvas agar seluruh tulisan terbaca pada cetak A4 landscape. Keluarkan satu diagram SVG editable; bila SVG tidak didukung, gunakan PNG minimal 4000 piksel pada sisi panjang.

Gunakan empat band horizontal berurutan dari atas: Task Service Layer; Micro Service Candidate Layer; Entity Service Layer; Utility Service Layer. T00 berada di atas task pelaksana dalam band pertama. Maksimal lima node sejajar; pecah band menjadi dua baris jika diperlukan. Provider eksternal berada di luar bingkai LaundryMoe. Ini diagram arsitektur, bukan BPMN; jangan gunakan start event, gateway, atau lane aktor. Gunakan panah solid untuk pemanggilan dan panah putus-putus untuk dukungan atau interaksi manual; jelaskan legenda.

Node dan operasi yang boleh ditampilkan adalah sebagai berikut. Pada node yang memiliki banyak operasi, tampilkan operasi yang relevan pada komposisi ini saja; ID dan pemilik tetap mengikuti inventori:
T00 Laundry Fulfillment Orchestrator — operasi: F51 coordinateFulfillment.
T06 Handover Task Service — operasi: F38 determineHandover, F39 scheduleDelivery, F41 closeHandover.
M02 Route Validation Service — operasi: F12 validateRoute.
M03 Handover Eligibility Service — operasi: F37 evaluateHandover.
E03 Order Management Service — operasi: F03 saveOrderDraft, F10 setOrderSchedule, F11 getScheduledOrders, F20 setServiceLines, F22 savePriceSnapshot, F40 recordOrderMilestone, F53 getOrder.
E04 Branch and Capacity Service — operasi: F05 getBranchCoverage, F07 getAvailableSlots, F08 reserveOrReleaseSlot.
E05 Route and Handover Service — operasi: F13 saveRouteBatch, F14 assignCourier, F15 getRouteManifest, F17 recordHandover.
E06 Laundry Operations Service — operasi: F19 recordIntake, F31 createLaundryJobs, F32 recordJobProgress, F34 recordQualityResult, F35 recordRework, F54 getLaundryJobs.
E07 Billing and Payment Service — operasi: F25 issueInvoice, F27 linkSmartlinkReference, F28 recordPaymentSnapshot, F30 recordRefundResult, F52 getPaymentStatus, F57 recordSmartlinkReconciliation.
U01 Identity and Access Service — operasi: F47 authenticateAndAuthorize.
U02 Notification Service — operasi: F48 sendMessage.
U04 Audit Service — operasi: F49 appendAudit.
U03 Evidence Storage Service — operasi: F16 storeEvidence, F50 getEvidence.

Hubungan wajib: T00 → T06. T06 → E03/F53 F40, E06/F54, E07/F52, M03/F37. Jika delivery layak: T06 → E04/F07 F08, M02/F12 untuk validasi rute admin, E05/F13 F14 F15 F17. Bukti → U03/F16. F38 F39 F41 dimiliki T06. T06 memakai U01/F47, U02/F48, U04/F49. Keputusan M03 tidak langsung menulis data entity. Penyerahan cabang juga memakai E05/F17 dan U03/F16 tanpa memerlukan rute kurir.

Kandidat M hanya menghitung dan mengembalikan hasil ke task; tidak mengakses database entity langsung. Berikan label kondisi pada pemanggilan kondisional. U01, U02, dan U04 dapat dihubungkan melalui konektor dukungan bersama agar garis tidak bertumpuk. Jangan menggambar akses langsung ke tabel layanan lain. Tambahkan catatan "Seluruh job harus lolos QC dan dikemas; semua penyerahan tetap wajib lunas" dan "Tenggat hak delivery ialah readyAt + 24 jam". Jelaskan perbedaan pembayaran terlambat dengan hasil verifikasi yang terlambat. Paket gagal antar tetap dalam custody kurir sampai penerimaan kembali di cabang, lalu dapat dijadwalkan ulang. Timer server dan notifikasi saat browser tertutup merupakan kebutuhan backend. Pengembalian tanpa pengerjaan tidak ditampilkan sebagai mode aktif.

```

#### 4.1.5 Arsitektur Proses Bisnis Penanganan Klaim dan Refund

T07 mencatat serta membaca klaim E08, mengambil order E03, bukti handover E05, catatan operasional E06, invoice dan pembayaran E07, serta berkas U03. Branch Admin mencatat investigasi dan eskalasi; pengguna dengan izin keputusan menetapkan hasil klaim. Persetujuan nominal refund disimpan pada E08 sebelum pelaksanaan dicatat melalui T04 dan E07. Kanal pelaksanaan harus disahkan dan tidak diasumsikan menggunakan Smartlink atau API refund DOKU yang sudah tersedia. Prototype hanya menyimpan bukti pelaksanaan simulasi. Penutupan E08 mengikuti penolakan atau refund tercatat, sedangkan rewash dan penutupan non-refund tetap diberi status rancangan lanjutan.

Task menyimpan keadaan proses dan keputusan, sedangkan entity tetap menjadi pemilik data. Akses pelanggan dibatasi pada pesanan sendiri dan akses staf dibatasi oleh role serta cabang. Kegagalan teknis tidak diterjemahkan sebagai keberhasilan tindakan bisnis.

**Gambar 15. Arsitektur Penanganan Klaim dan Refund**

**PROMPT P15**

```text
Buat satu diagram komposisi layanan berjudul "Arsitektur Penanganan Klaim dan Refund". Gunakan latar putih, garis hitam, header gelap dengan teks putih, dan aksen merah marun secukupnya. Font sans serif konsisten, teks horizontal, spasi lega, dan panah ortogonal. Hindari gradien, ilustrasi dekoratif, logo rekaan, serta garis yang menembus node atau label. Sesuaikan kanvas agar seluruh tulisan terbaca pada cetak A4 landscape. Keluarkan satu diagram SVG editable; bila SVG tidak didukung, gunakan PNG minimal 4000 piksel pada sisi panjang.

Gunakan empat band horizontal berurutan dari atas: Task Service Layer; Micro Service Candidate Layer; Entity Service Layer; Utility Service Layer. T00 berada di atas task pelaksana dalam band pertama. Maksimal lima node sejajar; pecah band menjadi dua baris jika diperlukan. Provider eksternal berada di luar bingkai LaundryMoe. Ini diagram arsitektur, bukan BPMN; jangan gunakan start event, gateway, atau lane aktor. Gunakan panah solid untuk pemanggilan dan panah putus-putus untuk dukungan atau interaksi manual; jelaskan legenda.

Node dan operasi yang boleh ditampilkan adalah sebagai berikut. Pada node yang memiliki banyak operasi, tampilkan operasi yang relevan pada komposisi ini saja; ID dan pemilik tetap mengikuti inventori:
T00 Laundry Fulfillment Orchestrator — operasi: F51 coordinateFulfillment.
T07 Claim Resolution Task Service — operasi: F45 resolveClaim.
T04 Payment Coordination Task Service — operasi: F29 reconcilePayment.
T05 Laundry Processing Task Service — operasi: F33 coordinateLaundryJobs, F36 applyReworkPolicy.
E03 Order Management Service — operasi: F03 saveOrderDraft, F10 setOrderSchedule, F11 getScheduledOrders, F20 setServiceLines, F22 savePriceSnapshot, F40 recordOrderMilestone, F53 getOrder.
E05 Route and Handover Service — operasi: F13 saveRouteBatch, F14 assignCourier, F15 getRouteManifest, F17 recordHandover.
E06 Laundry Operations Service — operasi: F19 recordIntake, F31 createLaundryJobs, F32 recordJobProgress, F34 recordQualityResult, F35 recordRework, F54 getLaundryJobs.
E07 Billing and Payment Service — operasi: F25 issueInvoice, F27 linkSmartlinkReference, F28 recordPaymentSnapshot, F30 recordRefundResult, F52 getPaymentStatus, F57 recordSmartlinkReconciliation.
E08 Claim Management Service — operasi: F42 createClaim, F43 getClaim, F44 recordClaimDecision, F46 closeClaim.
U01 Identity and Access Service — operasi: F47 authenticateAndAuthorize.
U02 Notification Service — operasi: F48 sendMessage.
U04 Audit Service — operasi: F49 appendAudit.
U03 Evidence Storage Service — operasi: F16 storeEvidence, F50 getEvidence.

Hubungan wajib: T00 → T07. T07 → E08/F42 F43 F44 F46, E03/F53, E05/F15 sebagai sumber riwayat handover, E06/F54, E07/F52, U03/F50. F45 adalah orkestrasi T07. T07 → T04 untuk koordinasi pencatatan refund; T04 → E07/F30 setelah nominal disahkan pada E08 dan bukti tersedia. Pemanggilan kondisional T07 → T05 untuk rewash memakai garis berbeda dengan label "Rancangan lanjutan". T07 memakai U01/F47, U02/F48, U04/F49. Tidak ada perpindahan dana otomatis oleh E08 atau API refund yang diklaim telah aktif.

Pada Micro Service Candidate Layer tulis tidak ada kapabilitas M yang dipanggil pada komposisi inti ini. Berikan label kondisi pada pemanggilan kondisional. U01, U02, dan U04 dapat dihubungkan melalui konektor dukungan bersama agar garis tidak bertumpuk. Jangan menggambar akses langsung ke tabel layanan lain. Tambahkan catatan "Baseline keputusan akhir memerlukan eskalasi dan permission; batas delegasi nominal cabang belum ditetapkan". Pisahkan keputusan klaim, persetujuan nominal, dan bukti pelaksanaan refund. Nominal tidak melebihi pembayaran. Approved bukan penutupan; klaim tanpa refund menunggu mekanisme penyelesaian lanjutan. Kanal refund tidak ditetapkan sebagai Smartlink. Penolakan atau refund tercatat menutup kasus pada baseline.

```

### 4.2 Keterlacakan Rancangan terhadap Prototype

Keterlacakan berikut membedakan kesesuaian aturan bisnis dari kelengkapan implementasi. Status tersedia pada prototype berarti perilaku telah direpresentasikan pada kode dan state browser, bukan bahwa layanan backend telah diterapkan. Pembagian entity, task, utility, dan micro service pada laporan menjadi acuan pemisahan logis pada pengembangan selanjutnya. [R6–R8]

**Tabel 12. Keterlacakan Proses Bisnis terhadap Prototype**

| Proses | Kapabilitas Terkait | Representasi pada Prototype | Kebutuhan Lanjutan |
| --- | --- | --- | --- |
| LND-01<br>Penerimaan pesanan | F01–F04 | Profil, alamat, pilihan layanan, instruksi, draf, dan konfirmasi tersedia. | Penyimpanan serta validasi permintaan pada backend. |
| LND-02<br>Alokasi cabang dan slot | F05–F10 | Cabang ditentukan dari cakupan alamat sebelum slot; kapasitas dan cut-off diperiksa secara lokal. | Reservasi atomik, validasi cakupan server, dan pemulihan kegagalan konfirmasi. |
| LND-03<br>Konsolidasi rute | F11–F14 | Admin menyusun urutan, menugaskan kurir, mengunci batch, dan memvalidasi kapasitas. | Validasi konflik serta snapshot rute pada backend; optimasi otomatis tidak menjadi syarat baseline. |
| LND-04<br>Pelaksanaan pickup | F15–F18 | Manifest, bukti, penyerah, jumlah kantong, custody, kegagalan, dan penjadwalan ulang tersedia. | Penyimpanan bukti privat, snapshot koordinat kejadian, serta pencatatan perpindahan secara atomik. |
| LND-05<br>Intake dan inspeksi | F19–F22, F02 | Penerimaan fisik, selisih kantong, kuantitas aktual, kondisi, dan harga final tersedia pada layanan terpilih. | Histori inspeksi dan harga yang terstruktur; referensi bukti inspeksi dipisahkan dari nama penyerah atau penerima. |
| LND-06<br>Finalisasi inspeksi dan invoice | F23–F26 | Finalisasi langsung menghasilkan invoice demo serta antrean produksi tanpa approval harga atau pelunasan. | Finalisasi, invoice, audit, dan aktivasi job yang konsisten pada backend. |
| LND-07<br>Transaksi dan pembayaran | F27–F29, F52, F55–F57 | Simulasi checkout DOKU, client API, snapshot pembayaran lokal, dan pencocokan Smartlink terpisah tersedia. | Backend checkout, verifikasi webhook, penerimaan dana, dan rekonsiliasi penyedia. |
| LND-08<br>Pemrosesan job | F31–F33 | Job per layanan dan status produksi ringkas tersedia; produksi tidak menunggu pelunasan. | Penyimpanan progres server serta penanganan hold mesin dan estimasi yang lebih rinci jika disahkan. |
| LND-09<br>QC dan rework | F34–F36 | QC sebelum pengemasan, alasan rework, izin rework berulang, jumlah paket, dan lokasi simpan tersedia. | Checklist resmi, histori percobaan terstruktur, serta pengendalian koreksi kesiapan. |
| LND-10<br>Penentuan metode serah terima | F37–F40, F52–F54 | Tenggat 24 jam, guard delivery, dan pengambilan cabang setelah hak antar gugur tersedia. | Evaluasi waktu, notifikasi, dan koreksi hasil pembayaran pada scheduler/backend. |
| LND-11<br>Delivery atau pengambilan cabang | F15–F17, F37, F40–F41 | Pelepasan paket, bukti, jumlah, penerima, pengambilan cabang, serta penerimaan kembali gagal antar tersedia. | Custody atomik dan verifikasi penerima sesuai kebijakan; pengembalian tanpa pengerjaan belum lengkap. |
| LND-12<br>Klaim dan refund | F42–F46, F30, F50 | Klaim setelah penyerahan, investigasi, eskalasi, keputusan, pengesahan nominal, dan bukti refund demo tersedia. | Penutupan klaim non-refund, orkestrasi rewash, kanal pelaksanaan refund, serta batas delegasi resmi. |

Pengendalian akses pada U01, notifikasi pada U02, penyimpanan bukti pada U03, audit pada U04, dan verifikasi pembayaran pada U06 memerlukan penguatan server. Editor data induk masih merupakan sandbox dan belum mengubah katalog booking atau kebijakan aktif. Oleh karena itu, keberadaan antarmuka pengaturan tidak dianggap sebagai bukti bahwa seluruh parameter rancangan telah digunakan oleh proses operasional.

## BAB V KESIMPULAN DAN SARAN

### 5.1 Kesimpulan

Analisis Scheduled Laundry Pickup and Fulfillment Service menghasilkan lima kelompok proses utama yang mempertahankan 12 proses rinci LND-01 sampai LND-12. Concern dan solusi diturunkan menjadi 57 filtered granular action. Sebanyak 43 action bersifat agnostic karena dapat digunakan kembali lintas task dalam domainnya, sedangkan 14 action bersifat non agnostic karena mengendalikan alur pemenuhan tertentu.

Enkapsulasi menghasilkan 25 kandidat layanan logis yang terdiri atas delapan entity service, delapan task service, enam utility service, dan tiga kandidat micro service. Setiap action mempunyai satu pemilik. Model memisahkan penyimpanan data bisnis, perhitungan, dukungan teknis, dan orkestrasi sehingga perubahan suatu kapabilitas dapat ditelusuri dampaknya terhadap proses dan layanan lain. Pembagian tersebut tidak menyatakan bahwa seluruh kandidat telah memiliki deployment atau backend tersendiri.

Komposisi mengikuti aturan bisnis PWA terkini: cabang ditetapkan sebelum slot, finalisasi inspeksi langsung menghasilkan invoice dan antrean produksi tanpa approval harga, pembayaran berlangsung melalui alur DOKU secara paralel dengan produksi, dan pencocokan Smartlink tidak melunasi tagihan. Delivery memerlukan seluruh job lolos QC dan dikemas serta pelunasan yang mempertahankan hak antar dalam tenggat 24 jam sejak readyAt. Penyerahan di cabang tetap memerlukan pelunasan. Pembayaran tepat waktu yang baru terverifikasi kemudian dibedakan dari pembayaran setelah tenggat.

Prototype telah merepresentasikan alur dasar dan sejumlah pengecualian melalui state lokal, tetapi integrasi pembayaran nyata, reservasi atomik, scheduler, penyimpanan bukti privat, serta penutupan klaim non-refund belum lengkap. Pengembalian tanpa pengerjaan dan rewash setelah klaim ditempatkan sebagai kebutuhan lanjutan. Efisiensi dan keandalan operasional merupakan sasaran yang perlu dibuktikan melalui implementasi serta pilot, bukan hasil pengukuran yang telah dicapai.

### 5.2 Saran

Pengembangan dimulai dari validasi aturan dan kontrak bersama Owner serta staf cabang. Cut-off, kapasitas, batas klaim, kewenangan refund, dan kanal pelaksanaan perlu disahkan atau diuji sebelum pilot. Tenggat delivery 24 jam dan finalisasi tanpa approval harga perlu dicatat dalam kebijakan berversi yang konsisten dengan kontrak pembayaran. Referensi bukti inspeksi perlu dipisahkan dari identitas penyerah atau penerima, sedangkan klaim non-refund memerlukan transisi penyelesaian yang jelas.

Skenario uji mencakup benturan reservasi, selisih kantong, perubahan kuantitas aktual, finalisasi berulang, pembayaran paralel produksi, beberapa service line yang selesai berbeda waktu, checkout gagal atau kedaluwarsa, serta ketidaksesuaian invoice dan hasil pembayaran. Uji tenggat perlu membedakan pembayaran tepat waktu, pembayaran setelah tenggat, dan hasil verifikasi yang diterima terlambat. Pencocokan Smartlink harus terbukti tidak mengubah status lunas. Refund yang belum disahkan atau belum memiliki bukti pelaksanaan tidak boleh dianggap selesai.

Implementasi backend dapat menggunakan modular monolith dengan batas modul yang mengikuti inventori layanan. Pemisahan deployment dievaluasi berdasarkan beban, pola perubahan, dan kebutuhan isolasi, terutama untuk Pricing, Route Validation, dan Handover Eligibility. Integrasi DOKU perlu mengikuti kontrak checkout, verifikasi notifikasi, dan idempotensi. Integrasi teknis Smartlink hanya dirancang setelah kemampuan serta kontraknya dikonfirmasi; pencocokan manual tetap dipisahkan dari penerimaan pembayaran.

Pada pilot, ukur ketepatan pickup dan delivery, keberhasilan kunjungan pertama, waktu intake, tingkat rework, pesanan selesai yang belum lunas, klaim, serta ketidaksesuaian rekonsiliasi. Hasil pengukuran digunakan untuk menyesuaikan kebijakan tanpa mengubah kepemilikan kapabilitas. Diagram yang dihasilkan dari prompt perlu diverifikasi terhadap kode, relasi, aturan bisnis, dan legenda sebelum dimasukkan sebagai gambar final.

## DAFTAR PUSTAKA

[R1] Dokumen_Konteks_Analisis_Lanjutan_Service(1).md. Dokumen konteks analisis lanjutan service. Bagian 3.9–3.26 mengenai LaundryMoe. Materi proyek, 2026.

[R2] Tugas 1_ Penentuan Topik(1).md dan BMC To-Be.png. Dokumen penentuan topik serta Business Model Canvas LaundryMoe. Kelompok 11 Kelas 2, 2026.

[R3] Kelompok 1. Kelompok1_FinalEase_Proposal(1).pdf. Pengembangan Layanan Sistem Terintegrasi untuk Manajemen Kerja Praktik dan Tugas Akhir Mahasiswa Berbasis Web. Institut Teknologi Bandung, 2025. Digunakan sebagai referensi struktur laporan dan pola tabel serta diagram.

[R4] Erl, Thomas. SOA Principles of Service Design. Bab 15 Supporting Practices, khususnya Service Profiles dan tabel 15.1 Service Classification Terms. https://res.infoq.com/articles/SOA-Practices-Thomas-Erl/en/resources/ERL_SOAPrinciples_Chp15.pdf. Diakses 20 Oktober 2026.

[R5] Microsoft. Microservices Architecture Style. Azure Architecture Center. https://learn.microsoft.com/en-us/azure/architecture/guide/architecture-styles/microservices. Diakses 20 Oktober 2026.

[R6] Tim Pengembang LaundryMoe. Harga Final, Invoice, dan Pembayaran DOKU. Dokumen kontrak pembayaran beserta OpenAPI dan fixture, `docs/api/PAYMENTS.md`, `docs/api/payments.openapi.json`, dan `docs/api/payment-fixtures.json`. Materi proyek, ditinjau 20 Oktober 2026.

[R7] Tim Pengembang LaundryMoe. LaundryMoe Prototype PWA dan Cakupan Prototype LaundryMoe. `README.md` dan `docs/Prototype_Coverage.md`. Dokumentasi cakupan serta batas implementasi, ditinjau 20 Oktober 2026.

[R8] Tim Pengembang LaundryMoe. Kode Sumber Prototype PWA LaundryMoe. Modul `src/prototype.ts`, `src/orderBilling.ts`, `src/paymentPolicy.ts`, `src/workflow.ts`, `src/data.ts`, `src/payments/`, `src/access/`, dan workspace operasional. Materi implementasi, ditinjau 20 Oktober 2026.

[R9] Tim Pengembang LaundryMoe. Spesifikasi User Story dan Kriteria Penerimaan PWA LaundryMoe serta Blueprint Implementasi PWA LaundryMoe. `docs/LaundryMoe_User_Story_dan_Acceptance_Criteria.md` dan `docs/LaundryMoe_PWA_Blueprint_Implementasi.md`. Digunakan dengan memperhatikan pemberitahuan perubahan aturan harga, pembayaran, dan tenggat pada awal dokumen. Materi proyek, ditinjau 20 Oktober 2026.
