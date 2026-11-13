# SWASH: PERANCANGAN LAYANAN PESAN ANTAR LAUNDRY BERBASIS SOAML DAN PROTOTYPE

**Deliverables 2 — Layanan Sistem dan Teknologi Informasi**

Dokumen ini melanjutkan [Swash Deliverables 1](Swash_Deliverables1.md) dan menggunakan susunan pembahasan [FinalEase Deliverables 2](FinalEase_Deliverables2.md). Uraian prototype, kontrak API, dan infrastruktur merupakan **rancangan yang diusulkan**. Kode frontend LaundryMoe digunakan sebagai referensi interaksi; keberadaan suatu rancangan tidak menyatakan bahwa backend Swash, integrasi vendor, atau deployment telah tersedia.

# DAFTAR ISI

- [BAB I — Pendahuluan](#bab-i--pendahuluan)
  - [1.1 Latar Belakang](#11-latar-belakang)
  - [1.2 Deskripsi Topik](#12-deskripsi-topik)
  - [1.3 Scope Bisnis](#13-scope-bisnis)
  - [1.4 Solusi Teknologi yang Diusulkan](#14-solusi-teknologi-yang-diusulkan)
- [BAB II — SoaML](#bab-ii--soaml)
  - [2.1 SoaML](#21-soaml)
  - [2.2 Service Interface dan Sequence Diagram](#22-service-interface-dan-sequence-diagram)
  - [2.3 Service Participant](#23-service-participant)
  - [2.4 Service Contract](#24-service-contract)
  - [2.5 Service Architecture](#25-service-architecture)
- [BAB III — Prototype](#bab-iii--prototype)
  - [3.1 Functional dan Non-Functional Requirements](#31-functional-dan-non-functional-requirements)
  - [3.2 Front-End](#32-front-end)
  - [3.3 Back-End](#33-back-end)
  - [3.4 Hosting dan Deployment](#34-hosting-dan-deployment)
  - [3.5 Link Penting](#35-link-penting)
- [BAB IV — Kesimpulan](#bab-iv--kesimpulan)
- [Daftar Pustaka](#daftar-pustaka)

# DAFTAR GAMBAR

Gambar 1–7. Model interaksi pemesanan, penjemputan, inspeksi, pembayaran, produksi, pengantaran, dan klaim.

Gambar 8. Arsitektur layanan Swash. Sumber gambar tersedia sebagai [dokumen draw.io](Swash_Deliverables2.drawio); setiap halaman memuat judul dan legenda modelnya. Nomor halaman laporan disesuaikan setelah dokumen ditata untuk publikasi.

Gambar 9. Arsitektur sistem Swash — disiapkan menggunakan spesifikasi dan prompt pada Bagian 3.3.1. Tangkapan layar referensi antarmuka disajikan pada Tabel 17.

# DAFTAR TABEL

Tabel 1. Pemetaan layanan dan peran SoaML; Tabel 2. Partisipan layanan; Tabel 3. Ketentuan kontrak; Tabel 4–14. Functional requirements; Tabel 15. Contoh acceptance criteria; Tabel 16. Non-functional requirements; Tabel 17. Tangkapan layar referensi frontend; Tabel 18. Arsitektur backend; Tabel 19. Spesifikasi API; Tabel 20. Infrastruktur demo; Tabel 21. Infrastruktur MVP; Tabel 22. Tata kelola dan tanggung jawab; Tabel 23. Risiko dan pengendalian; Tabel 24. Strategi backup dan pemulihan; Tabel 25. Pemantauan dan penanganan; Tabel 26. Link penting.

# BAB I — PENDAHULUAN

## 1.1 Latar Belakang

Pengelolaan pencucian dan perawatan pakaian merupakan bagian dari kebutuhan rutin masyarakat. Pelanggan dengan keterbatasan waktu memerlukan cara memperoleh layanan tanpa harus menyesuaikan perjalanan ke gerai dengan waktu operasional penyedia. Layanan penjemputan dan pengantaran yang terjadwal dapat membantu pelanggan menggunakan jasa pencucian dari lokasi yang mereka pilih.

Dalam pelaksanaannya, layanan antar jemput melibatkan koordinasi antara pelanggan, administrator, operator, dan kurir. Apabila informasi pesanan, jadwal, hasil inspeksi, pembayaran, dan bukti penyerahan tersebar pada media yang berbeda, setiap pihak dapat mengalami kesulitan memperoleh informasi terbaru. Perbedaan catatan jumlah barang, ketidakjelasan penanggung jawab, dan keterlambatan penanganan kendala berpotensi menghambat penyelesaian pesanan.

Untuk menanggapi kebutuhan tersebut, Swash diusulkan sebagai layanan pencucian dan perawatan tekstil berbasis web yang mengintegrasikan pemesanan, penjemputan, pengerjaan, pembayaran, dan pengantaran. Pelanggan dapat memantau perkembangan pesanan melalui satu aplikasi, sedangkan petugas memperoleh sarana koordinasi sesuai tanggung jawabnya. Bukti digital dan riwayat perubahan digunakan untuk mendukung keterlacakan proses pelayanan.

Pada Deliverable 1, kebutuhan bisnis telah didekomposisi menjadi lima kelompok proses, 57 operasi terfilter, dan 26 kandidat layanan logis. Deliverable 2 melanjutkan hasil tersebut melalui pemodelan antarmuka, partisipan, kontrak, serta arsitektur layanan menggunakan SoaML. Hasil pemodelan kemudian diterjemahkan menjadi kebutuhan dan rancangan prototype yang dapat digunakan sebagai dasar implementasi dan pengujian.

## 1.2 Deskripsi Topik

Topik ini membahas perancangan Swash sebagai *Scheduled Laundry Pickup and Fulfillment Service* melalui *Progressive Web App* (PWA). Sistem dirancang untuk menghubungkan pelanggan dengan petugas internal dalam satu rangkaian layanan yang mencakup pemesanan, penjemputan, inspeksi, pencucian, pembayaran, pengantaran, dan penanganan klaim.

Pelanggan memilih layanan dan mengisi alamat, kemudian sistem menetapkan cabang yang dapat melayani sebelum menampilkan pilihan jadwal. Setelah kurir mengambil dan menyerahkan cucian ke fasilitas internal, operator mencatat kuantitas aktual serta kondisi barang. Finalisasi inspeksi menghasilkan harga akhir, tagihan, dan antrean pengerjaan. Pembayaran dapat berlangsung selama pencucian, sedangkan pengantaran awal dilakukan setelah seluruh pekerjaan siap dan pembayaran terverifikasi.

Pihak yang terlibat meliputi Customer, Branch Admin, Laundry Operator, Courier, dan Owner atau pengguna yang memperoleh kewenangan terkait. Pengelola sistem menyediakan dukungan teknis sesuai izin yang diberikan. Pembagian tersebut digunakan untuk menentukan layanan yang disediakan, informasi yang dipertukarkan, dan kontrak yang mengatur interaksinya.

## 1.3 Scope Bisnis

Ruang lingkup bisnis Swash terdiri atas lima kelompok proses: pemesanan dan penjadwalan penjemputan; penjemputan dan finalisasi inspeksi; pembayaran dan pemrosesan cucian; pengantaran dan serah terima; serta garansi kualitas dan penyelesaian klaim. Seluruh serah terima pelanggan menggunakan layanan antar jemput, sedangkan cabang berfungsi sebagai fasilitas pemrosesan internal.

Setiap pesanan menjadi tanggung jawab satu cabang yang ditentukan sebelum jadwal dipilih. Harga akhir ditetapkan dari inspeksi aktual pada layanan yang telah dipilih. Tagihan dan pengerjaan diaktifkan tanpa menunggu persetujuan ulang atas harga, dan pengerjaan tidak menunggu pelunasan. Pengantaran awal hanya dijadwalkan setelah seluruh pekerjaan lulus pemeriksaan kualitas, dikemas, dan pembayaran terverifikasi.

Garansi kualitas diajukan paling lambat 24 jam sejak penerimaan barang dan diselesaikan melalui cuci ulang beserta penjemputan dan pengantaran kembali tanpa biaya apabila disetujui. Klaim kerusakan atau kehilangan diajukan paling lambat 48 jam dengan bukti yang dipersyaratkan. Petugas melakukan investigasi, sedangkan keputusan dan pengesahan finansial diberikan oleh pihak yang memiliki kewenangan. Penggajian, pengadaan mesin, dan pembukuan usaha lengkap berada di luar cakupan.

## 1.4 Solusi Teknologi yang Diusulkan

Sebagai tanggapan terhadap kebutuhan pelayanan yang terintegrasi, solusi yang diusulkan terdiri atas beberapa komponen berikut.

1. **PWA pelanggan dan ruang kerja operasional.** Pelanggan mengakses katalog, pemesanan, status, tagihan, dan bantuan. Administrator, operator, kurir, serta pemilik menggunakan ruang kerja sesuai permission dan cakupan yang diberikan.
2. **Arsitektur berorientasi layanan.** Kapabilitas Deliverable 1 dikelompokkan sebagai entity, task, utility, dan kandidat microservice. SoaML digunakan untuk memperjelas antarmuka, peran, kontrak, dan interaksi antarlayanan. Implementasi awal diusulkan sebagai *modular monolith*.
3. **Pembayaran dan bukti digital.** Payment Service memfasilitasi inisiasi dan verifikasi pembayaran. Bukti penjemputan, inspeksi, pengantaran, dan klaim disimpan dengan akses terbatas serta dihubungkan dengan objek bisnis terkait.
4. **Pengendalian akses dan notifikasi.** Server memeriksa identitas, permission, kepemilikan, dan cakupan cabang. Notifikasi dalam aplikasi serta email transaksional mendukung penyampaian perubahan yang relevan, sedangkan audit mencatat tindakan penting.

# BAB II — SOAML

## 2.1 SoaML

*Service-Oriented Architecture Modeling Language* (SoaML) merupakan bahasa pemodelan untuk mendeskripsikan partisipan, antarmuka, kontrak, dan hubungan layanan dalam pendekatan berorientasi layanan [1]. Melalui pemodelan ini, kebutuhan suatu pihak dapat dihubungkan dengan layanan yang menyediakan kemampuan serta ketentuan interaksinya. *Sequence diagram* digunakan sebagai pendamping untuk menggambarkan urutan pesan dan percabangan suatu skenario.

Pada Swash, tujuh layanan koordinasi T01–T07 dipilih berdasarkan tujuan bisnis dan tanggung jawab yang telah ditetapkan dalam Deliverable 1. Peran peminta dan penyedia ditentukan berdasarkan hasil yang diminta, sedangkan operasi diturunkan dari inventori kapabilitas. T00 mengoordinasikan siklus pesanan; E01–E08, U01–U06, dan M01–M04 mendukung proses sesuai batas kepemilikannya.

Model pada [Swash_Deliverables2.drawio](Swash_Deliverables2.drawio) disediakan sebagai sumber XML yang dapat diedit. Setiap halaman proses menggabungkan sketsa interface, participant, contract, dan urutan pesan untuk memudahkan pemeriksaan. Urutan pesan disajikan sebagai langkah berurutan, **belum berupa diagram sequence UML dengan lifeline**; sketsa interface, participant, dan contract juga perlu dilengkapi dengan notasi port dan kolaborasi SoaML sebelum digunakan sebagai diagram formal. Tanda panah dalam uraian menyatakan pesan atau respons logis, bukan kewajiban komunikasi jaringan terpisah.

## 2.2 Service Interface dan Sequence Diagram

Interface layanan menggambarkan kemampuan yang dapat digunakan peminta dan informasi yang dipertukarkan. Respons dapat dikembalikan langsung atau disampaikan kemudian melalui notifikasi; notifikasi bukan bukti bahwa pekerjaan fisik telah selesai. Operasi yang tercantum merujuk Deliverable 1 dan tidak seluruhnya diekspos sebagai endpoint publik.

**Tabel 1. Pemetaan layanan dan peran SoaML**

| Layanan / pemilik | Peran peminta | Peran penyedia | Operasi dan hasil utama |
| --- | --- | --- | --- |
| Pemesanan / T01 | Booking Requester | Booking Provider | F04 `validatePickupRequest`, F09 `confirmBooking`; konfirmasi cabang dan slot. |
| Penjemputan / T02 | Pickup Coordinator dan Executor | Pickup Provider | F18 `handlePickupOutcome`; hasil kunjungan dan tindak lanjut. |
| Inspeksi / T03 | Intake Requester | Intake Provider | F23 `validateInspection`, F24 `finalizeIntake`, F26 `activateLaundryProcessing`; invoice dan antrean. |
| Pembayaran / T04 | Payment Requester | Payment Coordinator | F29 `reconcilePayment`; status hasil pembayaran terverifikasi. |
| Pengerjaan / T05 | Processing Requester | Processing Provider | F33 `coordinateLaundryJobs`, F36 `applyReworkPolicy`; pekerjaan dan kesiapan. |
| Pengantaran / T06 | Delivery Coordinator dan Executor | Handover Provider | F38 `determineHandover`, F39 `scheduleDelivery`, F41 `closeHandover`; hasil penyerahan. |
| Klaim / T07 | Claim Submitter dan Reviewer | Claim Resolution Provider | F45 `resolveClaim`; keputusan dan penyelesaian yang terlaksana. |

### 2.2.1 Service Interface dan Sequence — Pemesanan Penjemputan

Dalam konteks *Order Booking*, Booking Requester mengirimkan alamat, layanan, dan pilihan jadwal kepada Booking Provider. Penyedia memvalidasi pengajuan, menentukan cabang berdasarkan cakupan, dan mengonfirmasi pemesanan setelah reservasi kapasitas berhasil. Data pelanggan dan katalog diperoleh melalui E01–E02, pesanan disimpan melalui E03, kapasitas melalui E04, dan normalisasi alamat melalui U05.

Pada urutan interaksi, pelanggan mengisi alamat dan layanan, sistem menetapkan cabang, lalu menampilkan slot. Setelah pelanggan memilih slot, T01 meminta E04 mereservasi kapasitas dan mencatat jadwal pada E03. Apabila alamat tidak dilayani atau slot penuh, sistem mengembalikan alasan dan pilihan yang sesuai. Jika pencatatan gagal setelah reservasi, kapasitas dilepas kembali. **Gambar 1** terdapat pada halaman *Pemesanan* dalam file draw.io.

### 2.2.2 Service Interface dan Sequence — Pelaksanaan Penjemputan

Pickup Coordinator menyiapkan penugasan, sedangkan Pickup Executor menerima manifest dan melaporkan hasil kunjungan. T02 menggunakan data rute dan serah terima E05 serta bukti U03. Administrator memilih pesanan, menyusun urutan, dan menugaskan kurir; M02 memeriksa kelayakan rute sebelum penguncian.

Kurir melakukan penjemputan secara fisik, kemudian sistem mencatat jumlah kantong, penyerah, waktu, dan referensi bukti. T02 menentukan tindak lanjut melalui F18. Kunjungan gagal dicatat sebagai kegagalan dan tidak dianggap sebagai pengambilan barang. Penerimaan di fasilitas internal merupakan kejadian terpisah. **Gambar 2**, halaman *Penjemputan*.

### 2.2.3 Service Interface dan Sequence — Finalisasi Inspeksi

Intake Requester mengirimkan permintaan finalisasi terhadap hasil pemeriksaan yang telah dicatat operator. Intake Provider memeriksa kelengkapan dan penyelesaian selisih, lalu mengoordinasikan harga akhir, tagihan, dan aktivasi pengerjaan. T03 menggunakan E06 untuk hasil inspeksi, E02 dan M01 untuk tarif serta perhitungan, E03 untuk rekaman harga, E07 untuk invoice, dan T05 untuk pengerjaan.

Apabila inspeksi valid, T03 memfinalisasi hasil, meminta E07 menerbitkan tagihan, dan mengaktifkan T05. Pengulangan yang sama tidak boleh menggandakan invoice atau pekerjaan. Jika data belum lengkap atau selisih belum diselesaikan, finalisasi ditahan. **Gambar 3**, halaman *Inspeksi*.

### 2.2.4 Service Interface dan Sequence — Koordinasi Pembayaran

Payment Requester memulai pembayaran atas invoice yang sah melalui Payment Coordinator. T04 meminta U06 menginisiasi atau melanjutkan pembayaran dan memverifikasi hasilnya sebelum meminta E07 mencatat status. Hasil yang tidak sesuai ditahan untuk pemeriksaan; pending tidak melunasi invoice.

Urutannya dimulai dari pembacaan invoice, inisiasi sesi, pelaksanaan pembayaran oleh pelanggan, dan penerimaan hasil. T04 mengoordinasikan verifikasi keaslian serta kecocokan transaksi. Pembaruan berulang diproses secara idempoten, dan status berhasil tidak diturunkan oleh pembaruan tertunda. Redirect pelanggan hanya membuka kembali aplikasi. **Gambar 4**, halaman *Pembayaran*.

### 2.2.5 Service Interface dan Sequence — Pemrosesan Cucian

Processing Provider mengoordinasikan pekerjaan berdasarkan rincian layanan yang telah difinalisasi. T05 meminta E06 membentuk pekerjaan secara idempoten dan mencatat progres, hasil QC, pengerjaan ulang, serta pengemasan. Operator memberikan hasil pemeriksaan fisik melalui ruang kerja yang sesuai dengan izinnya.

Setiap pekerjaan bergerak dari antrean menuju pengerjaan, QC, dan pengemasan. Pengerjaan ulang pertama mengikuti kewenangan operator, sedangkan pengerjaan ulang kedua dan berikutnya memerlukan persetujuan tambahan. Kesiapan dicatat setelah semua pekerjaan lulus QC dan dikemas. Pembayaran dan pengerjaan berlangsung paralel. **Gambar 5**, halaman *Produksi*.

### 2.2.6 Service Interface dan Sequence — Pengantaran dan Serah Terima

Handover Provider menggunakan data pesanan E03, pekerjaan E06, pembayaran E07, dan evaluasi M03 untuk menentukan tindak lanjut pengantaran. Administrator mengatur jadwal dan rute; kurir melaksanakan penugasan. Untuk pengantaran awal, seluruh pekerjaan harus siap dan invoice lunas terverifikasi. Pengantaran hasil cuci ulang mengacu pada keputusan garansi dan pekerjaan terkait tanpa tagihan baru.

Setelah kelayakan terpenuhi, slot direservasi, rute disusun, dan paket diserahkan kepada kurir dengan catatan penguasaan. Kurir mencatat penerima, jumlah, dan bukti. `deliveredAt` pada pesanan awal merupakan waktu penerimaan aktual. Apabila kunjungan gagal, barang tetap dalam penguasaan kurir sampai penerimaan kembali di fasilitas dicatat. **Gambar 6**, halaman *Pengantaran*.

### 2.2.7 Service Interface dan Sequence — Penyelesaian Klaim

Claim Submitter mengirimkan kategori, item, uraian, dan bukti kepada Claim Resolution Provider. T07 menyimpan kasus melalui E08 dan menggunakan M04 untuk mengevaluasi kelayakan serta menghitung usulan kompensasi. Administrator menginvestigasi; Owner atau pengguna berizin menetapkan keputusan dan nominal sesuai kewenangan.

Tenggat kualitas 24 jam dan kerusakan atau kehilangan 48 jam dihitung dari penerimaan awal. Waktu pengajuan pertama tetap dipertahankan saat bukti dilengkapi. Garansi yang disetujui menggunakan kembali T02, T05, dan T06 untuk pengambilan, cuci ulang, dan pengantaran kembali tanpa biaya. Penyelesaian finansial dicatat melalui T04 dan E07 setelah pengesahan dan bukti pelaksanaan tersedia. Persetujuan tidak langsung menutup kasus. **Gambar 7**, halaman *Klaim*.

Untuk kerusakan atau kehilangan, M04 mengusulkan nilai wajar berdasarkan harga pembelian dan faktor nilai sisa sesuai umur barang, kemudian membandingkannya dengan batas per item. Faktor awal rancangan adalah 10 kali biaya jasa item; batas nominal wilayah diterapkan apabila telah ditetapkan. Sistem menggunakan nilai minimum yang berlaku dan memperhitungkan penyelesaian sebelumnya. Tabel penyusutan, batas nominal wilayah, dan metode alokasi biaya item layanan kiloan perlu disahkan. Perhitungan tidak menetapkan kelalaian dan tidak otomatis membatasi kompensasi barang pada total invoice jasa.

## 2.3 Service Participant

*Service Participant* menunjukkan pihak yang menyediakan dan menggunakan kemampuan dalam suatu kolaborasi. Satu partisipan dapat menjadi penyedia pada satu hubungan dan pengguna pada hubungan lain. Pada Swash, ruang kerja mewakili komponen sistem yang digunakan manusia; beberapa ruang kerja dapat berada dalam satu aplikasi.

**Tabel 2. Partisipan layanan Swash**

| Participant | Peran dan hubungan layanan |
| --- | --- |
| Aplikasi Pelanggan | Meminta pemesanan, memulai pembayaran, memantau pesanan, dan mengajukan klaim milik pelanggan. |
| Ruang Kerja Administrator | Meminta pengelolaan jadwal, rute, pengantaran, bantuan, dan investigasi pada cabang berwenang. |
| Ruang Kerja Operator | Meminta finalisasi inspeksi dan mencatat pekerjaan, QC, serta pengemasan sesuai permission. |
| Aplikasi Kurir | Menggunakan manifest serta mencatat hasil kunjungan yang ditugaskan. |
| Ruang Kerja Pengambil Keputusan | Memasukkan keputusan klaim, izin pengerjaan ulang, dan pengesahan finansial sesuai kewenangan. |
| T01–T07 | Menyediakan koordinasi proses kepada peminta dan menggunakan entity, utility, atau kandidat microservice. |
| E01–E08 | Menyediakan data serta operasi entitas dan menjaga integritas data yang dimiliki. |
| U01–U06 dan M01–M04 | Menyediakan kapabilitas teknis dan evaluasi khusus bagi task service. |

Sebagai contoh, T04 bertindak sebagai penyedia koordinasi bagi aplikasi pelanggan dan sebagai peminta kapabilitas kepada U06. Hubungan tersebut memisahkan tanggung jawab inisiasi serta verifikasi pembayaran dari pencatatan status bisnis pada E07. Peran manusia tidak menjadi keputusan otomatis sistem.

## 2.4 Service Contract

*Service Contract* mendefinisikan peran, informasi, prasyarat, perilaku, dan hasil yang disepakati dalam kolaborasi. Ketentuan di bawah melengkapi operasi interface dan urutan interaksi pada Bagian 2.2.

**Tabel 3. Ketentuan kontrak layanan**

| Kontrak | Prasyarat dan kewajiban | Hasil atau pengecualian |
| --- | --- | --- |
| Pemesanan | Alamat dan layanan valid; cabang ditetapkan sebelum slot; kapasitas direservasi. | Pesanan terkonfirmasi atau kegagalan disampaikan; reservasi dilepas apabila konfirmasi gagal. |
| Penjemputan | Penugasan sah dan rute telah ditinjau; pelaksana mencatat hasil fisik serta bukti. | Hasil kunjungan dan penguasaan tercatat; gagal jemput tidak menjadi keberhasilan. |
| Inspeksi | Penerimaan tercatat, inspeksi lengkap, dan selisih penghambat diselesaikan. | Harga final, invoice, dan aktivasi pengerjaan konsisten dan idempoten. |
| Pembayaran | Invoice sah; sumber, referensi, nominal, dan hasil pembayaran diverifikasi. | Status dicatat idempoten; pending atau hasil tidak sesuai tidak melunasi invoice. |
| Pengerjaan | Rincian layanan difinalisasi; petugas memiliki permission yang relevan. | Kesiapan hanya setelah seluruh pekerjaan lulus QC dan dikemas; pengerjaan ulang berulang memerlukan izin. |
| Pengantaran | Kelayakan dan penguasaan diperiksa menurut jenis pengantaran. | Penerimaan aktual beserta bukti tercatat; kegagalan memerlukan penerimaan kembali sebelum penjadwalan ulang. |
| Klaim | Pesanan, kategori, waktu, bukti, kebijakan, dan kewenangan diperiksa. | Keputusan tercatat; penyelesaian ditutup setelah hasil yang disahkan terbukti atau penolakan disampaikan. |

## 2.5 Service Architecture

Arsitektur layanan Swash menggunakan pola orkestrasi. T00 mengoordinasikan siklus pesanan, sementara T01–T07 mengatur urutan dan pengecualian pada proses masing-masing. Layanan entity menyediakan data melalui operasi yang dimiliki; utility mendukung autentikasi, notifikasi, bukti, audit, normalisasi alamat, dan pembayaran. M01–M04 menyediakan perhitungan harga, validasi rute, evaluasi penyerahan, dan penilaian klaim.

Pemesanan dan penjemputan menghasilkan data penguasaan dan inspeksi. Setelah finalisasi, T04 dan T05 berjalan paralel. T06 menggunakan kesiapan E06 serta pembayaran E07 untuk menentukan pengantaran awal. Setelah penerimaan, T07 mengoordinasikan klaim dan dapat menggunakan kembali T02, T05, serta T06 untuk cuci ulang. T04 dan E07 mendukung pencatatan penyelesaian finansial yang telah disahkan. **Gambar 8** tersedia pada halaman *Arsitektur* dalam file draw.io.

Model tersebut merupakan batas tanggung jawab logis. Pada rancangan prototype, kapabilitas dapat diimplementasikan sebagai modul dalam satu backend Go tanpa menyatakan bahwa semua layanan berjalan sebagai microservice terdistribusi.

# BAB III — PROTOTYPE

## 3.1 Functional dan Non-Functional Requirements

Kebutuhan berikut diturunkan dari Deliverable 1 dan interaksi frontend LaundryMoe. Kode `FR-*` adalah identitas kebutuhan laporan ini dan berbeda dari F01–F59 pada inventori operasi Deliverable 1. Fitur frontend yang masih berupa simulasi menjadi referensi interaksi, sedangkan pengendalian server merupakan kebutuhan rancangan Swash.

### 3.1.1 Functional Requirements

**Tabel 4. Akun pelanggan dan identitas**

| ID | Kebutuhan dan kondisi penerimaan |
| --- | --- |
| FR-CID-01 | Pengunjung dapat melihat informasi publik dan menyimpan draf pemesanan sebelum masuk; konfirmasi pesanan memerlukan sesi pelanggan. |
| FR-CID-02 | Pelanggan dapat mendaftar dengan nama, nomor yang dinormalisasi, password, dan persetujuan ketentuan; nomor duplikat ditolak. |
| FR-CID-03 | Pelanggan dapat masuk menggunakan nomor dan password; percobaan gagal dibatasi dan pesan kegagalan tidak mengungkap data akun. |
| FR-CID-04 | Sistem menyediakan masuk atau daftar melalui Google OpenID Connect setelah backend memvalidasi identitas; akun baru melengkapi kontak dan persetujuan. |
| FR-CID-05 | Identitas Google disimpan berdasarkan issuer dan subject; penggabungan akun existing memerlukan pembuktian kepemilikan dan tidak dilakukan berdasarkan kecocokan email semata. |
| FR-CID-06 | Mockup menyediakan OTP telepon simulasi; kanal OTP nyata dan pengganti berbasis email belum diputuskan. Apabila diaktifkan, kode harus sekali pakai, kedaluwarsa, memiliki batas percobaan dan pengiriman ulang. |
| FR-CID-07 | Pelanggan dapat memperbarui nama, foto, dan email pemulihan; perubahan email memerlukan verifikasi ulang. |
| FR-CID-08 | Perubahan nomor memerlukan autentikasi ulang, pembuktian nomor baru melalui kanal yang tersedia, serta pemeriksaan keunikan. |
| FR-CID-09 | Pelanggan dapat menghubungkan atau melepas metode login setelah pembuktian identitas; sistem mempertahankan sedikitnya satu metode yang dapat digunakan. |
| FR-CID-10 | Reset password menggunakan token sekali pakai pada email terverifikasi; sistem mencabut sesi lama dan token terkait setelah berhasil. |
| FR-CID-11 | Pelanggan dapat melihat dan mengakhiri sesi aktif. Draf tamu dapat dilanjutkan setelah autentikasi dan divalidasi ulang. |

**Tabel 5. Pengguna internal dan akses**

| ID | Kebutuhan dan kondisi penerimaan |
| --- | --- |
| FR-STF-01 | Pengelola berizin membuat identitas staf dengan nama, username unik, dan kontak opsional. |
| FR-STF-02 | Sistem menghasilkan password awal acak yang ditampilkan sekali, mempunyai masa berlaku, dan hanya disimpan sebagai hash. |
| FR-STF-03 | Staf login menggunakan username dan password; pada login pertama sesi dibatasi sampai password diganti. |
| FR-STF-04 | Akun aktif tanpa grant dapat login dan melihat informasi bahwa belum ada akses kerja; pendaftaran pelanggan tidak memberikan akses staf. |
| FR-STF-05 | Pengelola menetapkan, mengubah, atau mencabut role beserta cakupan cabangnya sesuai kewenangannya sendiri. |
| FR-STF-06 | Satu pengguna dapat memiliki beberapa role pada cakupan berbeda; permission tidak meluas ke cabang lain tanpa grant. |
| FR-STF-07 | Pengelola membuat atau menduplikasi role, mengubah permission beserta prasyarat baca, dan melihat izin efektif serta sumber grant. |
| FR-STF-08 | Pengelola dapat menerbitkan password sementara baru; sistem mencabut kredensial sementara dan sesi internal sebelumnya. |
| FR-STF-09 | Penonaktifan menghentikan sesi serta izin internal pada permintaan berikutnya tanpa menghapus riwayat, pekerjaan, atau profil pelanggan. |
| FR-STF-10 | Sistem memperlihatkan pekerjaan dan penguasaan barang yang terdampak sebelum pencabutan; pengalihan dilakukan melalui tindakan operasional sah. |
| FR-STF-11 | Sistem mencegah pencabutan pengelola akses global aktif terakhir dan mencatat perubahan akun serta grant pada audit. |
| FR-STF-12 | Staf dapat menghubungkan Google setelah autentikasi ulang; login Google tanpa keanggotaan internal aktif tidak membuka workspace. |
| FR-STF-13 | Pada MVP, akun dengan izin pengelolaan akses, administrasi server, atau pengesahan finansial wajib mendaftarkan dan menggunakan MFA. |

**Tabel 6. Katalog, lokasi, dan pemesanan**

| ID | Kebutuhan dan kondisi penerimaan |
| --- | --- |
| FR-BKG-01 | Sistem menampilkan katalog aktif, satuan, tarif cabang, minimum, estimasi durasi, cara kerja, FAQ, dan ketentuan. |
| FR-BKG-02 | Pelanggan dapat menambah, mengubah, menghapus, dan memilih alamat utama dengan kontak, patokan, pin, serta instruksi. |
| FR-BKG-03 | Sistem memeriksa cakupan alamat dan kemampuan layanan lalu menetapkan satu cabang sebelum menampilkan slot. |
| FR-BKG-04 | Wizard menyediakan tahap alamat, layanan, penjemputan, dan ringkasan; satu pesanan dapat memuat beberapa layanan. |
| FR-BKG-05 | Pelanggan memasukkan estimasi kuantitas, jumlah kantong, instruksi, dan bentuk penyerahan langsung, titip, atau tanpa pertemuan dengan informasi pendukungnya. |
| FR-BKG-06 | Draf dipulihkan setelah pengguna kembali; alamat tamu dapat disimpan ke akun atau dipakai hanya untuk pesanan terkait. |
| FR-BKG-07 | Promo diperiksa berdasarkan periode dan syaratnya; estimasi ditandai belum final dan dihitung ulang setelah inspeksi. |
| FR-BKG-08 | Ringkasan menampilkan layanan, alamat, jadwal, komponen estimasi, dan ketentuan sebelum konfirmasi. |
| FR-BKG-09 | Server memvalidasi ulang slot dan mereservasi kapasitas secara atomik; jika penuh, sistem menolak konfirmasi dan menawarkan slot lain. |
| FR-BKG-10 | Konfirmasi menyimpan identitas pesanan, snapshot alamat, layanan, dan cabang; cabang tidak berubah setelah konfirmasi. |
| FR-BKG-11 | Pelanggan dapat membuat draf pesan ulang atau preferensi berulang; pemesanan berikutnya tetap memerlukan konfirmasi dan validasi ulang. |

**Tabel 7. Pesanan, jadwal, dan rute**

| ID | Kebutuhan dan kondisi penerimaan |
| --- | --- |
| FR-ORD-01 | Pelanggan melihat daftar aktif, riwayat, timeline, rincian layanan, jadwal, pembayaran, dan tindakan pada pesanannya sendiri. |
| FR-ORD-02 | Pembatalan atau penjadwalan ulang tersedia sesuai status, cutoff, penugasan, dan kebijakan yang disahkan; perubahan tercatat dan kapasitas disesuaikan. |
| FR-DSP-01 | Petugas berizin mengelola slot per cabang, kapasitas titik dan muatan, serta penutupan sementara. |
| FR-DSP-02 | Administrator memilih pesanan, menyusun urutan, memilih kendaraan serta kurir, dan menyimpan draf rute. |
| FR-DSP-03 | Sistem memeriksa waktu, titik, muatan, dan konflik kurir sebelum penguncian; parameter demo 90 menit, delapan titik, dan dua belas unit perlu validasi operasional. |
| FR-DSP-04 | Pembatalan atau perubahan rute mencatat alasan dan tidak menghapus riwayat; barang yang telah dilepas harus diterima kembali secara fisik. |

**Tabel 8. Penjemputan dan inspeksi**

| ID | Kebutuhan dan kondisi penerimaan |
| --- | --- |
| FR-PUP-01 | Kurir melihat manifest penugasan aktif beserta alamat, kontak, instruksi, dan tautan navigasi. |
| FR-PUP-02 | Kurir mencatat hasil jemput, jumlah kantong, penyerah, waktu, koordinat kejadian apabila tersedia, dan bukti; kegagalan dicatat terpisah. |
| FR-PUP-03 | Petugas mencatat penerimaan fisik di fasilitas dan menyelesaikan selisih sebelum finalisasi inspeksi. |
| FR-INS-01 | Operator mencatat kondisi, kuantitas aktual per layanan, dan bukti inspeksi tanpa mengubah jenis layanan pada alur dasar. |
| FR-INS-02 | Sistem menghitung harga berdasarkan tarif dan kuantitas aktual serta menyimpan rincian dan versi aturan. |
| FR-INS-03 | Finalisasi ditolak apabila inspeksi belum lengkap atau selisih menghambat; apabila berhasil, sistem menerbitkan invoice dan mengaktifkan pekerjaan tanpa persetujuan harga ulang. |
| FR-INS-04 | Pengulangan permintaan finalisasi yang sama tidak membuat invoice atau pekerjaan ganda; konflik payload dan versi ditolak. |

**Tabel 9. Produksi, QC, dan pengemasan**

| ID | Kebutuhan dan kondisi penerimaan |
| --- | --- |
| FR-PRD-01 | Sistem membentuk satu pekerjaan per rincian layanan secara idempoten setelah inspeksi final. |
| FR-PRD-02 | Petugas melihat papan atau daftar pekerjaan dan memfilter status, layanan, cabang, serta penanggung jawab. |
| FR-PRD-03 | Petugas mencatat perkembangan pekerjaan sesuai transisi sah dan permission. |
| FR-PRD-04 | Petugas QC mencatat hasil setiap pemeriksaan; gagal QC mengarahkan pekerjaan ke pengerjaan ulang. |
| FR-PRD-05 | Pengerjaan ulang pertama mengikuti izin operator; siklus kedua dan berikutnya memerlukan persetujuan tambahan dan menyimpan alasannya. |
| FR-PRD-06 | Petugas mencatat jumlah paket dan lokasi penyimpanan; `readyAt` ditetapkan ketika seluruh pekerjaan lulus QC dan dikemas. |

**Tabel 10. Invoice dan pembayaran**

| ID | Kebutuhan dan kondisi penerimaan |
| --- | --- |
| FR-PAY-01 | Pelanggan melihat invoice dengan kuantitas aktual, tarif, biaya, diskon, dan total yang dihitung server. |
| FR-PAY-02 | Sistem membuat atau melanjutkan sesi checkout untuk invoice aktif menggunakan kunci idempotensi. |
| FR-PAY-03 | Sesi gagal atau kedaluwarsa dapat dicoba kembali setelah status transaksi sebelumnya diperiksa; kedaluwarsa sesi tidak membatalkan invoice. |
| FR-PAY-04 | Server memverifikasi tanda tangan, identitas merchant, referensi, nominal, dan mata uang sebelum mencatat hasil. |
| FR-PAY-05 | Webhook duplikat tidak menggandakan pembayaran; hasil tertunda tidak menurunkan status berhasil; ketidaksesuaian masuk pemeriksaan. |
| FR-PAY-06 | Sistem memeriksa kembali transaksi yang belum pasti dan menampilkan kuitansi setelah pelunasan terverifikasi. |

**Tabel 11. Pengantaran dan serah terima**

| ID | Kebutuhan dan kondisi penerimaan |
| --- | --- |
| FR-DLV-01 | Sistem mengevaluasi pekerjaan, penguasaan barang, dan pelunasan sebelum menjadwalkan pengantaran awal. |
| FR-DLV-02 | Petugas berizin menjadwalkan pengantaran pada kapasitas tersedia dan mencatat pelepasan paket kepada kurir. |
| FR-DLV-03 | Kurir mencatat penerima, jumlah, waktu aktual, dan bukti; sistem menyimpan `deliveredAt` saat penerimaan awal berhasil. |
| FR-DLV-04 | Kegagalan kunjungan tidak menutup pesanan; barang tetap pada kurir sampai penerimaan kembali tercatat. |
| FR-DLV-05 | Pesanan yang belum lunas tetap disimpan dan diingatkan; setelah pembayaran diverifikasi, sistem menawarkan pengantaran tanpa mengalihkan pelanggan ke pengambilan mandiri. |
| FR-DLV-06 | Pengembalian hasil garansi yang disetujui dan lulus QC dijadwalkan tanpa biaya baru. |

**Tabel 12. Bantuan dan klaim**

| ID | Kebutuhan dan kondisi penerimaan |
| --- | --- |
| FR-CLM-01 | Pelanggan mengirim laporan bantuan terkait pesanan atau akun, melampirkan bukti, serta melihat riwayat dan tanggapan. |
| FR-CLM-02 | Pelanggan memilih pesanan, item, kategori kualitas atau kerusakan/kehilangan, uraian, dan bukti untuk klaim setelah penerimaan. |
| FR-CLM-03 | Sistem menilai 24 jam untuk kualitas dan 48 jam untuk kerusakan/kehilangan berdasarkan `deliveredAt` dan `submittedAt` awal. |
| FR-CLM-04 | Petugas meminta pelengkapan bukti, mencatat investigasi dan temuan; pelengkapan tidak mengubah waktu pengajuan pertama. |
| FR-CLM-05 | Pihak berizin mencatat keputusan dan alasan; pengajuan di luar tenggat standar tidak disetujui otomatis dan dapat ditinjau sebagai pengecualian. |
| FR-CLM-06 | Cuci ulang yang disetujui menghasilkan rencana penjemputan, pekerjaan, QC, dan pengantaran kembali tanpa biaya; kasus tetap terbuka sampai penyerahan terbukti. |
| FR-CLM-07 | Usulan kompensasi menggunakan nota, usia, faktor penyusutan, biaya jasa item, batas wilayah, dan penyelesaian terdahulu; nilai yang belum memiliki kebijakan sah menunggu peninjauan. |
| FR-CLM-08 | Sistem memisahkan pengembalian biaya jasa dan kompensasi barang, pengesahan nominal, pelaksanaan, bukti, dan penutupan klaim. |

**Tabel 13. Notifikasi dan email**

| ID | Kebutuhan dan kondisi penerimaan |
| --- | --- |
| FR-NTF-01 | Sistem menyediakan inbox pribadi berisi kategori, isi, waktu, referensi objek, dan status dibaca. |
| FR-NTF-02 | Pengguna dapat menandai satu atau semua notifikasi telah dibaca dan membuka objek terkait setelah otorisasi. |
| FR-NTF-03 | Sistem menghasilkan pemberitahuan terkait jadwal, penjemputan, invoice, pembayaran, kesiapan, pengantaran, bantuan, dan klaim sesuai penerimanya. |
| FR-NTF-04 | Staf memperoleh pemberitahuan atau daftar perhatian mengenai penugasan, selisih, rework, pengecualian pembayaran, dan keputusan klaim. |
| FR-NTF-05 | Kejadian dan outbox disimpan konsisten dengan perubahan bisnis; worker memproses retry dan mencegah pemrosesan duplikat. |
| FR-NTF-06 | Email verifikasi, reset, dan pesan transaksional dikirim melalui adaptor penyedia; status antrean, penerimaan penyedia, delivery, kegagalan, serta bounce dibedakan sesuai data yang tersedia. |
| FR-NTF-07 | Preferensi promosi dipisahkan dari notifikasi transaksional. Inbox dalam aplikasi diperbarui melalui polling saat aktif. |

**Tabel 14. Data induk, bukti, dan pelaporan**

| ID | Kebutuhan dan kondisi penerimaan |
| --- | --- |
| FR-ADM-01 | Pengguna berizin mengelola draf dan mengaktifkan versi cabang, cakupan, layanan, tarif, promo, armada, dan template. |
| FR-ADM-02 | Versi baru tidak menulis ulang snapshot pesanan lama; perubahan sensitif dicatat. Editor data induk pada mockup masih sandbox. |
| FR-ADM-03 | Sistem menyediakan pencarian dan filter pesanan, pekerjaan, transaksi, dan kasus sesuai cakupan akses. |
| FR-ADM-04 | Laporan dan ekspor dibatasi menurut cabang, periode, dan izin data finansial. |
| FR-ADM-05 | Audit merekam pelaku, waktu, objek, tindakan, hasil, dan alasan tanpa menyimpan kredensial atau token. |
| FR-MED-01 | Server memvalidasi format dan ukuran bukti, menyimpan objek privat, dan menautkan metadata ke objek bisnis terkait. |
| FR-MED-02 | Akses bukti memerlukan otorisasi dan URL bertanda tangan dengan masa berlaku terbatas. |
| FR-MED-03 | Label thermal 80 mm memiliki identitas tetap dan QR; cetak ulang tidak mengubah identitas dan tidak menjadi bukti serah terima fisik. |
| FR-MED-04 | PWA mendukung pemasangan, cache shell, indikator offline, dan draf; konfirmasi bisnis memerlukan respons server. |

**Tabel 15. Contoh acceptance criteria lintas proses**

| ID | Kondisi awal dan tindakan | Hasil yang diharapkan |
| --- | --- | --- |
| AC-01 | Dua pelanggan secara bersamaan meminta kapasitas terakhir. | Paling banyak satu reservasi berhasil; yang lain menerima status kapasitas tidak tersedia. |
| AC-02 | Operator mengirim finalisasi identik dengan kunci idempotensi yang sama. | Hasil sebelumnya dikembalikan tanpa invoice atau pekerjaan tambahan; payload berbeda dengan kunci sama ditolak. |
| AC-03 | Hasil pembayaran pending diterima sesudah hasil berhasil yang sah. | Invoice tetap lunas dan riwayat penerimaan tetap dapat ditelusuri. |
| AC-04 | Semua pekerjaan siap, tetapi invoice belum lunas. | Pengantaran awal ditahan; setelah pelunasan terverifikasi, jadwal antar dapat ditawarkan. |
| AC-05 | Pelanggan melengkapi bukti klaim yang diajukan tepat waktu. | `submittedAt` awal tetap digunakan dalam evaluasi tenggat. |
| AC-06 | Garansi disetujui tetapi cuci ulang belum diserahkan kembali. | Kasus tetap terbuka; tidak ada biaya pencucian maupun logistik garansi. |
| AC-07 | Staf yang dinonaktifkan mencoba melakukan mutasi pada sesi lama. | Permintaan ditolak; riwayat dan penguasaan barang tetap tersimpan. |
| AC-08 | Email gagal dikirim sementara setelah invoice diterbitkan. | Invoice tetap sah; outbox mencatat kegagalan dan menjadwalkan retry tanpa menggandakan invoice. |

### 3.1.2 Non-Functional Requirements

**Tabel 16. Non-functional requirements**

| ID | Parameter | Kebutuhan dan verifikasi |
| --- | --- | --- |
| NFR-01 | Security | HTTPS, hash password yang sesuai praktik terkini, cookie sesi `HttpOnly`/`Secure`, perlindungan CSRF, dan otorisasi server; diuji dengan skenario akses tidak sah. |
| NFR-02 | Privacy | Data dibatasi berdasarkan tujuan, kepemilikan, dan retensi yang disahkan; bukti privat hanya dapat diakses pihak berwenang. |
| NFR-03 | Integrity | Reservasi, invoice, pekerjaan, pembayaran, dan serah terima menggunakan transaksi, idempotensi, dan pemeriksaan versi sesuai kebutuhan. |
| NFR-04 | Compatibility | UI responsif pada ponsel dan desktop; kemampuan PWA serta fallback diuji pada browser target. |
| NFR-05 | Usability | Formulir memberi validasi, status, dan tindak lanjut yang dapat dipahami; navigasi keyboard serta label elemen diuji. |
| NFR-06 | Performance | Target latensi, volume pesanan, dan pengguna bersamaan ditetapkan sebelum uji beban; p95 dan tingkat error direkam sesuai skenario. |
| NFR-07 | Recoverability | Target demo dan MVP mengikuti Tabel 24; pencapaian dibuktikan melalui restore, bukan keberadaan file backup saja. |
| NFR-08 | Auditability | Audit perubahan akses, data, dan keputusan sensitif dapat ditelusuri dengan pelaku serta waktu tanpa menyimpan secret. |
| NFR-09 | Maintainability | Batas modul, kontrak OpenAPI, migrasi berversi, dan pengujian integrasi memudahkan perubahan. |

## 3.2 Front-End

Sisi *front-end* diusulkan menggunakan **React, TypeScript, Vite, dan Tailwind CSS**. Antarmuka pelanggan dan kurir diprioritaskan untuk perangkat seluler, sedangkan ruang kerja operasional mendukung papan, daftar, filter, dan detail pekerjaan pada layar yang lebih besar. Manifest dan service worker menyediakan kemampuan PWA dengan penyimpanan draf selektif.

Antarmuka pelanggan meliputi informasi publik, autentikasi, alamat, wizard pemesanan, detail pesanan, invoice, pembayaran, inbox, bantuan, dan klaim. Ruang kerja petugas meliputi kapasitas, rute, penerimaan, inspeksi, produksi, QC, pengantaran, keuangan, kasus, serta pengelolaan akses. Mockup saat ini menjadi referensi visual; login Google, pengaturan metode masuk, login staf sebenarnya, dan penyelesaian garansi perlu dirancang pada layar tambahan.

State formulir dan draf dibedakan dari status bisnis yang berasal dari server. Setelah autentikasi, draf tamu dipindahkan dan divalidasi ulang. Antarmuka menampilkan kondisi memuat, kegagalan, konflik versi, dan offline. Konfirmasi reservasi, pembayaran, serta perubahan operasional bergantung pada hasil backend. Menu yang tersembunyi bukan pengganti pemeriksaan permission pada server.

### Referensi Tampilan Antarmuka

Tabel berikut menyajikan tangkapan layar dari prototipe frontend LaundryMoe yang digunakan sebagai referensi rancangan Swash. Gambar menunjukkan hierarki informasi, alur interaksi, dan bentuk ruang kerja yang telah tersedia dalam lingkungan demo. Sebagian konten masih menggunakan identitas LaundryMoe dan data simulasi; sebelum digunakan sebagai prototype Swash, identitas, kebijakan, serta alur yang bertentangan dengan Deliverable 1 perlu disesuaikan.

**Tabel 17. Tangkapan layar referensi frontend**

| No. | Tampilan dan referensi | Tangkapan layar mockup | Fungsi dan penyesuaian Swash |
| --- | --- | --- | --- |
| 1 | Beranda pelanggan — FR-BKG | <img src="../design-references/home-qa/07-customer-mobile.png" alt="Referensi beranda pelanggan" width="190"> | Menampilkan layanan, pesanan aktif, akses notifikasi, dan tindakan Pesan Jemput. Identitas merek dan isi layanan disesuaikan untuk Swash. |
| 2 | Pilihan masuk — FR-CID | <img src="../design-references/onboarding-qa/02-welcome-mobile.png" alt="Referensi layar pilihan masuk pelanggan" width="190"> | Menunjukkan jalur masuk pelanggan pada mockup. Tombol Google dan alur backend autentikasi menjadi kebutuhan pengembangan Swash. |
| 3 | Penentuan lokasi — FR-BKG | <img src="../design-references/onboarding-qa/09-pickup-map-mobile.png" alt="Referensi pemilihan titik lokasi pelanggan" width="190"> | Pelanggan menentukan titik lokasi sebelum sistem memeriksa cakupan cabang dan pilihan jadwal. |
| 4 | Detail pesanan — FR-ORD dan FR-PAY | <img src="../design-references/order-details-qa/04-finalized-promo.png" alt="Referensi rincian pesanan dan harga final" width="190"> | Menampilkan rincian layanan dan harga final. Status pembayaran serta kebijakan penyerahan disesuaikan dengan rancangan Swash. |
| 5 | Pelacakan pesanan — FR-ORD | <img src="../design-references/tracking-qa/03-journey-mobile.png" alt="Referensi perjalanan dan status pesanan" width="190"> | Memperlihatkan perkembangan pesanan agar pelanggan dapat memahami tahapan pelayanan. Status yang ditampilkan harus berasal dari backend Swash. |
| 6 | Penerimaan dan inspeksi — FR-PUP dan FR-INS | <img src="../design-references/asana-intake/merged-form-1280.png" alt="Referensi formulir penerimaan dan inspeksi" width="310"> | Petugas mencatat kondisi, kuantitas, dan bukti inspeksi untuk finalisasi invoice serta aktivasi pekerjaan. |
| 7 | Penyusunan rute — FR-DSP | <img src="../design-references/asana-dispatch/create-route-1280.png" alt="Referensi penyusunan rute operasional" width="310"> | Administrator menyiapkan kelompok kunjungan dan penugasan kurir sebelum validasi dan penguncian. |
| 8 | Pengelolaan klaim — FR-CLM | <img src="../design-references/asana-cases/claims-active-1280.png" alt="Referensi workspace klaim dan investigasi" width="310"> | Petugas meninjau dan menindaklanjuti kasus. Kategori, tenggat, penilaian kompensasi, dan cuci ulang perlu mengikuti rancangan Swash. |

Tampilan login staf, pemilihan metode login pelanggan, detail notifikasi staf, serta rangkaian garansi cuci ulang masih memerlukan rancangan layar tambahan. Tangkapan layar ini tidak digunakan sebagai bukti bahwa autentikasi server, pembayaran, maupun integrasi vendor telah beroperasi.

## 3.3 Back-End

### 3.3.1 Arsitektur

Pengembangan sisi *back-end* Swash diusulkan menggunakan pendekatan *modular monolith* untuk mengintegrasikan logika bisnis dalam satu aplikasi dengan pembagian tanggung jawab yang terstruktur. Setiap modul mengikuti batas layanan yang telah diidentifikasi, sehingga pengelolaan pesanan, operasional, pembayaran, dan klaim dapat dikembangkan serta dipelihara secara konsisten. Rincian komponen dan teknologi yang digunakan disajikan pada tabel berikut.

**Tabel 18. Rancangan arsitektur backend Swash**

| Komponen | Technology Stack | Penjelasan |
| --- | --- | --- |
| **Aplikasi Backend** | Go, `net/http`, Chi | Menangani permintaan aplikasi dan menjalankan logika bisnis. Kode disusun secara modular untuk pengelolaan identitas, katalog, pemesanan, logistik, inspeksi, produksi, pembayaran, dan klaim. |
| **Antarmuka API** | REST, JSON, OpenAPI 3.1 | Menyediakan kontrak komunikasi antara frontend dan backend. Spesifikasi mencakup operasi, struktur data, autentikasi, serta respons keberhasilan dan kegagalan. |
| **Basis Data** | PostgreSQL, pgx, sqlc | Menyimpan data bisnis secara relasional. Transaksi database, batasan integritas, dan pemeriksaan versi digunakan untuk menjaga konsistensi reservasi, invoice, pekerjaan, pembayaran, serta serah terima. |
| **Identitas dan Pengendalian Akses** | Sesi server, cookie `HttpOnly` dan `Secure`, Google OpenID Connect | Mendukung autentikasi pelanggan dan staf serta pemeriksaan permission, kepemilikan pesanan, cakupan cabang, dan penugasan. Kredensial serta status sesi dikelola pada server; mutasi dilindungi dari CSRF. |
| **Pembayaran Digital** | DOKU Checkout API, webhook HTTPS | Menginisiasi pembayaran berdasarkan invoice dan memverifikasi hasil transaksi sebelum pelunasan dicatat. Redirect browser hanya digunakan untuk navigasi. Demo menggunakan DOKU Sandbox, sedangkan MVP menggunakan lingkungan produksi setelah aktivasi dan pengujian [3]. |
| **Notifikasi dan Komunikasi** | Inbox aplikasi, HTTP API penyedia email transaksional | Menyediakan pemberitahuan pesanan, pembayaran, dan perkembangan kasus. Email juga mendukung verifikasi alamat serta pemulihan password. Status pengiriman dibedakan berdasarkan informasi yang tersedia dari penyedia; kanal OTP pelanggan nyata masih memerlukan keputusan. |
| **Penyimpanan Bukti Digital** | Cloudflare R2, API kompatibel S3, presigned URL | Menyimpan bukti penjemputan, inspeksi, pengantaran, dan klaim pada bucket privat. Metadata disimpan dalam database, sedangkan akses objek diberikan setelah pemeriksaan kewenangan. |
| **Pemrosesan Latar Belakang** | Go Worker, scheduler, transactional outbox berbasis PostgreSQL | Menjalankan pengiriman notifikasi, percobaan ulang, dan rekonsiliasi secara persisten. Proses tetap berjalan ketika aplikasi pengguna ditutup dan dikendalikan agar tidak menggandakan hasil bisnis. |
| **Pencatatan Aktivitas** | Structured logging dan audit persisten pada PostgreSQL | Mencatat aktivitas teknis serta perubahan bisnis penting dengan identitas pelaku, waktu, objek, dan correlation ID. Kredensial, token, dan secret tidak dimasukkan ke dalam log. |

REST/JSON melalui HTTPS dipilih untuk komunikasi browser dan backend, sedangkan komunikasi antarmodul dilakukan melalui interface Go. Pilihan ini mendukung pengujian dan dokumentasi dengan OpenAPI tanpa memerlukan lapisan gRPC-Web. gRPC dapat dievaluasi apabila kebutuhan komunikasi antarlayanan terpisah muncul pada pengembangan berikutnya [2].

**Arsitektur sistem.** Rancangan terdiri atas PWA pelanggan dan ruang kerja staf, reverse proxy, aplikasi API Go, worker dan scheduler, PostgreSQL, serta integrasi eksternal. Backend mempertahankan batas modul layanan; worker mengonsumsi pekerjaan persisten tanpa memisahkan kepemilikan data bisnis. Gambar 9 direncanakan berdasarkan spesifikasi berikut.

**Prompt pembuatan Gambar 9 — Diagram Arsitektur Sistem Swash**

```text
Buat diagram arsitektur sistem Swash berorientasi container yang formal, jelas,
dan dapat diedit dalam diagrams.net/draw.io. Gunakan orientasi lanskap, latar
putih, warna lembut, judul, legenda, batas jaringan, serta arah panah berlabel.
Diagram menggambarkan rancangan MVP self-hosted; jangan mencantumkan komponen
yang belum dipilih sebagai implementasi yang telah berjalan.

1. Di sisi kiri, tampilkan dua kelompok pengguna: Customer melalui PWA React
   dan petugas internal (Branch Admin, Laundry Operator, Courier, Owner) melalui
   ruang kerja React responsif. Bedakan aktor manusia dari aplikasi klien.
2. Tampilkan batas public network dan private server. Keduanya mengakses domain
   aplikasi melalui HTTPS menuju Caddy sebagai reverse proxy. Caddy menyajikan
   aset frontend dan meneruskan /api/v1 ke Go API melalui jaringan internal.
3. Di dalam Go API gambarkan satu container modular monolith dengan modul Identity
   and Access, Catalog, Order Booking, Logistics, Intake, Laundry Processing,
   Payment Coordination, Claim Resolution, Notification, dan Audit. Modul ini
   adalah batas logis, bukan microservice yang sudah berjalan terpisah.
4. Tampilkan Go Worker dan Scheduler sebagai proses terpisah. Go API menyimpan
   transaksi bisnis dan outbox pada PostgreSQL; worker membaca job/outbox secara
   persisten, mengirim email, dan menjalankan rekonsiliasi sesuai kebutuhan.
   Scheduler memicu pekerjaan terjadwal. Hindari panah yang menyatakan bahwa
   seluruh perubahan data bisnis hanya dilakukan oleh worker.
5. Letakkan PostgreSQL pada host database dan private network terpisah. Tampilkan
   penyimpanan data persisten, backup penuh dan arsip WAL terenkripsi menuju
   penyimpanan cadangan pada failure domain berbeda.
6. Tampilkan integrasi eksternal: DOKU Checkout untuk sesi pembayaran dan webhook
   HTTPS; penyedia email transaksional untuk pengiriman dan webhook status bila
   tersedia; Google OpenID Connect untuk autentikasi; dan bucket Cloudflare R2
   privat untuk bukti. Hubungkan Go API/worker sesuai tanggung jawab masing-masing.
   Jelaskan bahwa akses bukti menggunakan otorisasi dan signed URL terbatas.
7. Gambarkan jalur webhook publik melalui Caddy menuju Go API; verifikasi
   notifikasi DOKU dilakukan backend. Redirect pelanggan bukan bukti pelunasan.
   Tambahkan jalur administrasi server melalui VPN/bastion dan MFA untuk admin
   berwenang, serta monitoring yang memeriksa API, database, worker, dan backup.
8. Bedakan data, pesan asinkron, akses administrasi, dan backup melalui warna
   atau jenis garis. Beri label alur HTTPS/JSON, private network, S3-compatible
   API, database connection, outbox, webhook, dan backup sesuai kebutuhan.
9. Sertakan catatan: 'Rancangan konseptual MVP; dua server belum menyediakan
   high availability. Demo menggunakan satu server, DOKU Sandbox, dan data
   sintetis. Kebijakan lokasi R2 dan vendor diverifikasi sebelum data nyata.'
Hasilkan file XML draw.io yang dapat dibuka dan diedit; hindari logo vendor yang
tidak diperlukan. Periksa agar arah panah dan batas trust konsisten dengan teks.
```

**Gambar 9.** Arsitektur sistem Swash — gambar akan disisipkan setelah diagram dibuat dan ditinjau berdasarkan prompt di atas. Diagram SoaML pada BAB II menjelaskan kontrak dan hubungan layanan secara logis, sedangkan gambar ini menjelaskan penempatan komponen dan batas jaringan.

### 3.3.2 Spesifikasi API

Tabel berikut merupakan rancangan endpoint representatif, bukan endpoint yang sudah aktif. Permintaan mutasi menggunakan cookie sesi, CSRF protection, dan `Idempotency-Key` pada operasi yang dapat diulang; versi agregat dikirim ketika konflik pembaruan perlu dideteksi. Otorisasi selalu memeriksa peran, permission, cabang, kepemilikan, atau penugasan yang relevan. Contoh data bersifat ilustratif.

**Tabel 19. Spesifikasi API utama Swash**

| Fungsi | Method dan endpoint | Otorisasi | Request dan response ringkas |
| --- | --- | --- | --- |
| Registrasi | `POST /api/v1/auth/register` | Publik | `{name,phone,password,consent}` → `{userId}`. |
| Login | `POST /api/v1/auth/login` | Publik | `{identifier,password}` → profil dan cookie sesi; identifier mengikuti konteks pelanggan atau staf. |
| Google | `GET /api/v1/auth/google/start`, `GET /api/v1/auth/google/callback` | Publik/sesi untuk penghubungan | OIDC state, nonce dan PKCE diverifikasi; hasil membentuk sesi atau meminta pelengkapan profil. |
| Reset password | `POST /api/v1/auth/password-reset`, `POST /api/v1/auth/password-reset/confirm` | Publik/token | `{identifier}` → respons umum; `{token,newPassword}` → konfirmasi dan pencabutan sesi. |
| Buat staf | `POST /api/v1/staff` | Permission pengelolaan pengguna | `{name,username,phone?,email?}` → identitas dan password sementara yang ditampilkan sekali. |
| Penugasan akses | `POST /api/v1/access/assignments` | Permission pemberian role dan cakupan | `{userId,roleId,branchIds}` → grant; role dan cabang diperiksa. |
| Cakupan dan slot | `POST /api/v1/booking/coverage`, `GET /api/v1/branches/{id}/slots` | Pelanggan | `{address,serviceIds}` → cabang; slot mengembalikan kapasitas tersedia. |
| Konfirmasi booking | `POST /api/v1/orders` | Pelanggan | `{addressId,serviceLines,slotId,instructions}` → `{orderId,branchId,status}`. |
| Detail pesanan | `GET /api/v1/orders/{id}` | Pemilik/staf berizin | Tanpa body → detail, milestone dan versi sesuai cakupan. |
| Buat rute | `POST /api/v1/routes` | Dispatch | `{slotId,courierId,orderedOrderIds}` → draf rute; penguncian dilakukan melalui `POST /api/v1/routes/{id}/lock`. |
| Hasil jemput | `POST /api/v1/visits/{id}/pickup` | Kurir ditugaskan | `{bagCount,handoverPerson,evidenceId}` → hasil kunjungan dan custody. |
| Penerimaan dan inspeksi | `POST /api/v1/orders/{id}/intake`, `POST /api/v1/orders/{id}/finalize-inspection` | Operator berizin | Hasil penerimaan/kuantitas aktual dan bukti → invoice serta pekerjaan; finalisasi belum valid ditolak. |
| Invoice dan checkout | `GET /api/v1/orders/{id}/invoice`, `POST /api/v1/orders/{id}/checkout` | Pemilik/staf berizin | Tanpa nominal dari client → invoice atau `{paymentId,checkoutUrl,expiresAt}`. |
| Notifikasi DOKU | `POST /api/v1/payments/doku/notifications` | Verifikasi tanda tangan penyedia | Payload mentah diverifikasi → acknowledgment setelah penerimaan persisten; hasil tidak sah ditolak. |
| Progres dan QC | `POST /api/v1/jobs/{id}/transitions`, `POST /api/v1/jobs/{id}/quality` | Permission produksi/QC | `{status,expectedVersion}` atau `{passed,note}` → pekerjaan versi terbaru. |
| Jadwal antar | `POST /api/v1/orders/{id}/delivery-schedule` | Permission penjadwalan | `{slotId}` → jadwal; ditolak bila syarat belum terpenuhi. |
| Serah terima | `POST /api/v1/visits/{id}/delivery`, `POST /api/v1/visits/{id}/failed-return` | Kurir ditugaskan/petugas penerima | Penerima, jumlah dan bukti atau penerimaan kembali → hasil dan custody. |
| Klaim | `POST /api/v1/orders/{id}/claims`, `GET /api/v1/claims/{id}` | Pemilik/staf berizin | `{category,itemIds,description,evidenceIds}` → `{claimId,status}`. |
| Keputusan dan pelaksanaan | `POST /api/v1/claims/{id}/decisions`, `POST /api/v1/claims/{id}/settlements` | Permission keputusan/pencatatan | Keputusan atau bukti pelaksanaan → status yang relevan; penutupan mengikuti prasyarat. |
| Bukti | `POST /api/v1/evidence`, `GET /api/v1/evidence/{id}/access` | Pengguna berizin | Upload multipart tervalidasi → ID bukti; akses → URL bertanda tangan berumur terbatas. |
| Notifikasi | `GET /api/v1/notifications`, `POST /api/v1/notifications/{id}/read` | Pemilik | Daftar pribadi dan status dibaca; akses objek tujuan diperiksa ulang. |

Respons kesalahan menggunakan format konsisten, misalnya `{"error":{"code":"SLOT_FULL","message":"Jadwal tidak tersedia","requestId":"..."}}`. Status `401`, `403`, `409`, dan `422` dibedakan sesuai autentikasi, kewenangan, konflik, dan validasi. Kontrak rinci, format provider, serta kebijakan retry diuji sebelum integrasi digunakan.

## 3.4 Hosting dan Deployment

### 3.4.1 Deployment Versi Demo

Lingkungan demo menggunakan satu private server untuk memperlihatkan integrasi pemesanan hingga klaim menggunakan data contoh. Caddy menyajikan frontend dan meneruskan API melalui HTTPS. Docker Compose menjalankan Go API, worker, dan PostgreSQL pada jaringan internal. DOKU Sandbox, bucket R2 demo, dan penyedia email dengan domain terverifikasi digunakan untuk integrasi pengujian. Penerima email dibatasi kepada penguji dan pesan diberi penanda demo.

**Tabel 20. Rancangan infrastruktur deployment versi demo**

| Komponen Infrastruktur | Teknologi atau Konfigurasi | Penjelasan |
| --- | --- | --- |
| Server aplikasi dan database | Satu private server; minimal **2 vCPU, RAM 4 GB, dan SSD 40 GB**. | Menjalankan aplikasi, worker, dan database untuk demonstrasi dengan beban ringan. Spesifikasi merupakan baseline awal. |
| Sistem operasi dan container | Ubuntu Server 24.04 LTS atau setara, Docker Engine, dan Docker Compose. | Menyediakan lingkungan terkelola untuk menjalankan layanan dan menyimpan konfigurasi deployment. |
| Akses aplikasi | Domain demo, HTTPS, dan Caddy sebagai reverse proxy. | Menyajikan frontend serta meneruskan permintaan API dan webhook; database tidak dibuka ke internet. |
| Frontend dan backend | Aset build React, Go API, Go Worker, dan scheduler. | Mendukung demonstrasi interaksi dan pemrosesan pekerjaan asinkron secara terpisah. |
| Database | PostgreSQL dengan volume persisten dan jaringan internal. | Menyimpan data sintetis, transaksi demo, sesi, audit, dan outbox. |
| Pembayaran | DOKU Sandbox dengan kredensial pengujian. | Menguji pembuatan sesi, penerimaan webhook, verifikasi, dan rekonsiliasi tanpa transaksi produksi. |
| Bukti digital | Bucket privat Cloudflare R2 Standard khusus demo. | Menyimpan bukti contoh; akses dikendalikan backend dan signed URL. |
| Email transaksional | Penyedia email melalui HTTP API dan domain pengirim terverifikasi. | Penerima dibatasi pada penguji; template diberi penanda demo dan status pengiriman dicatat. |
| Backup dan monitoring | Cadangan database terenkripsi harian di lokasi terpisah; health check dan log terotasi. | Mendukung pemulihan lingkungan demonstrasi dan identifikasi gangguan dasar. |

Cloudflare R2 Standard menyediakan free tier bulanan 10 GB-month, satu juta operasi Class A, dan sepuluh juta operasi Class B; egress langsung dari R2 tidak dikenakan biaya [4]. Pemakaian dan ketentuan akun dipantau, sedangkan kelebihan penggunaan mengikuti tarif yang berlaku. Bucket demo memakai data sintetis dan terpisah dari bucket produksi.

### 3.4.2 Deployment Versi MVP

Lingkungan MVP memisahkan server aplikasi dari server database serta memisahkan staging dan produksi. DOKU Production digunakan setelah aktivasi merchant dan pengujian. Email produksi menggunakan domain pengirim terverifikasi, SPF, DKIM, DMARC, pemantauan bounce, dan status dari penyedia. Database diakses melalui jaringan privat, sementara akses administrasi menggunakan VPN atau bastion dan MFA sesuai kewenangan.

**Tabel 21. Rancangan infrastruktur deployment versi MVP**

| Komponen Infrastruktur | Teknologi atau Konfigurasi | Penjelasan |
| --- | --- | --- |
| Server aplikasi | Private server dengan baseline **4 vCPU, RAM 8 GB, dan SSD 60 GB**. | Menjalankan reverse proxy, frontend, Go API, worker, dan scheduler untuk pilot operasional. |
| Server database | Private server terpisah dengan baseline **4 vCPU, RAM 8 GB, dan SSD 100 GB**. | Menyediakan PostgreSQL dan storage persisten pada jaringan privat. |
| Koneksi dan akses administrasi | HTTPS; private network; VPN atau bastion dan MFA. | Membatasi akses publik pada aplikasi dan endpoint webhook, serta membatasi administrasi server kepada personel berwenang. |
| Runtime dan rilis | Container image berversi; staging terpisah; deployment dan migrasi terkontrol. | Memungkinkan pemeriksaan perubahan, penelusuran versi, dan pemulihan menggunakan image sebelumnya bila kompatibel. |
| Pembayaran | DOKU Production setelah aktivasi merchant dan pengujian penerimaan. | Menjalankan checkout dan menerima notifikasi yang diverifikasi oleh backend. |
| Bukti digital | Bucket R2 privat dan kredensial produksi terpisah. | Menyimpan bukti dengan pengaturan akses dan retensi; lokasi serta ketentuan vendor dievaluasi sebelum pemrosesan data nyata. |
| Email transaksional | API penyedia email produksi; SPF, DKIM, DMARC, dan webhook status apabila tersedia. | Mendukung verifikasi, pemulihan, dan pesan transaksi dengan pemantauan delivery serta bounce. |
| Observabilitas | Log terstruktur, metrik, health check eksternal, dan alert. | Memantau API, PostgreSQL, antrean, integrasi, kapasitas, dan keberhasilan backup. |
| Pencadangan | Backup penuh, arsip WAL untuk PITR, serta salinan terenkripsi pada failure domain berbeda. | Mendukung pemulihan data ke titik waktu yang dapat dipertanggungjawabkan dan diuji. |

Spesifikasi pada kedua tabel merupakan baseline perencanaan dan perlu divalidasi dengan pengukuran beban, volume bukti, serta target pengguna. Pemisahan dua host pada MVP belum memberikan *high availability*. Webhook DOKU dan penyedia email memerlukan endpoint HTTPS yang dapat dijangkau melalui reverse proxy atau tunnel yang dikonfigurasi. RPO, RTO, dan pengujian pemulihan dibahas pada Bagian 3.4.4.

### 3.4.3 Keamanan, Governance, Risk, dan Compliance

Pengelolaan keamanan Swash dirancang berdasarkan prinsip kerahasiaan, integritas, dan ketersediaan informasi. Pengendalian diterapkan pada aplikasi, infrastruktur, integrasi eksternal, serta proses kerja petugas. Untuk menjaga keterlacakan, setiap pengendalian memiliki penanggung jawab dan bukti pelaksanaan yang dapat diperiksa selama pengembangan maupun pengoperasian.

**1. Tata kelola dan kewenangan.** Pengelola layanan menetapkan pemilik risiko, penanggung jawab teknis, pengelola akses, dan pihak yang mengesahkan perubahan. Fungsi tersebut dapat dijalankan oleh orang yang berbeda atau dirangkap sesuai ukuran tim, dengan pembatasan kewenangan dan pencatatan keputusan. Pada MVP, pemisahan pengajuan, pengesahan, dan pencatatan penyelesaian finansial diterapkan melalui permission; apabila terjadi perangkapan, pengecualian dan alasannya dicatat serta ditinjau.

**Tabel 22. Tata kelola dan tanggung jawab pengendalian**

| Fungsi Pengelolaan | Tanggung Jawab | Rekaman atau Bukti |
| --- | --- | --- |
| Pemilik layanan | Menetapkan kebijakan bisnis, toleransi risiko, prioritas perbaikan, dan persetujuan operasional. | Keputusan kebijakan, daftar risiko, dan penerimaan risiko sisa. |
| Pengelola akses | Membuat akun staf, memberikan atau mencabut role serta cakupan sesuai kewenangannya. | Audit akun dan grant, hasil peninjauan akses, serta pencabutan sesi. |
| Pengelola sistem | Mengelola server, konfigurasi, deployment, pemantauan, backup, dan pemulihan. | Inventaris aset, catatan rilis, hasil backup, dan uji restore. |
| Penanggung jawab data | Menginventarisasi data, tujuan pemrosesan, retensi, vendor, dan permintaan subjek data. | Peta aliran data, kebijakan retensi, dan catatan permintaan. |
| Penangan insiden | Mengoordinasikan analisis, pembatasan dampak, pemulihan, dan eskalasi. | Tiket insiden, kronologi, keputusan, dan tindak lanjut. |

**2. Identitas dan pengendalian akses.** Server memeriksa identitas, permission, kepemilikan pesanan, penugasan, dan cakupan cabang pada setiap permintaan. Kurir memperoleh akses terhadap kunjungan yang ditugaskan, sedangkan pengesahan finansial memerlukan permission yang sesuai. Akun staf memiliki kredensial individual; password awal wajib diganti dan hanya dapat digunakan selama masa berlakunya. Pada MVP, akun yang memiliki kewenangan pengelolaan akses, administrasi server, atau pengesahan finansial menggunakan MFA. Perubahan grant dan penonaktifan mencabut akses pada permintaan berikutnya tanpa menghapus riwayat pekerjaan maupun tanggung jawab atas barang.

**3. Pelindungan data dan integrasi pihak ketiga.** Data Swash mencakup identitas dan kontak, alamat dan koordinat, foto bukti, invoice, serta keputusan klaim. Sistem membatasi data menurut tujuan pemrosesan dan kewenangan pengguna. Bukti disimpan pada bucket privat, sedangkan aksesnya diberikan melalui URL bertanda tangan yang memiliki masa berlaku. Password disimpan sebagai hash; kredensial provider disimpan pada konfigurasi terlindungi dan tidak dimasukkan ke kode maupun log. Retensi dan penghapusan ditetapkan per kelas data dengan memperhatikan bukti pada kasus yang masih aktif.

Inventaris vendor mencakup DOKU, penyedia email, Google, dan Cloudflare R2, termasuk jenis data, tujuan, lokasi pemrosesan, serta tanggung jawab masing-masing pihak. R2 APAC merupakan *location hint* best effort dan tidak menjamin penyimpanan di Indonesia [4]. Karena itu, lokasi, perjanjian pemrosesan, dan ketentuan transfer data dievaluasi sebelum data nyata digunakan.

**4. Pengelolaan perubahan dan risiko.** Setiap rilis MVP melalui peninjauan perubahan, pengujian pada staging, pemindaian dependency dan image, pemeriksaan migrasi, serta pencatatan versi yang digunakan. Pengelola sistem menyiapkan prosedur rollback yang memperhitungkan kompatibilitas migrasi database. Risiko dicatat dengan dampak, kemungkinan, penanggung jawab, pengendalian, status tindak lanjut, dan keputusan atas risiko sisa.

**Tabel 23. Risiko dan pengendalian Swash**

| Risiko | Pengendalian yang Dirancang | Bukti Verifikasi |
| --- | --- | --- |
| Akses pesanan di luar cakupan cabang. | Permission, kepemilikan, dan cakupan diperiksa pada server serta query. | Hasil uji akses silang dan rekaman audit. |
| Penyalahgunaan akun staf. | Kredensial individual, penggantian password awal, MFA untuk izin sensitif, dan pencabutan sesi. | Uji login, reset, MFA, dan offboarding. |
| Bukti terbuka atau digunakan pihak yang tidak berhak. | Bucket privat, validasi unggahan, otorisasi akses, dan signed URL terbatas. | Uji akses tanpa izin dan URL kedaluwarsa. |
| Pembayaran tercatat lebih dari satu kali. | Verifikasi provider, unique constraint, idempotensi, dan rekonsiliasi. | Pengujian webhook berulang, tertunda, dan tidak sesuai. |
| Penyelesaian finansial tanpa kewenangan. | Pengajuan, pengesahan, serta pelaksanaan dibedakan berdasarkan permission dan diaudit. | Uji permission, keputusan, nominal, dan bukti pembayaran. |
| Email transaksional tertunda atau gagal. | Outbox persisten, retry terkontrol, pencatatan bounce, dan alert. | Pengujian gangguan penyedia serta catatan penanganannya. |
| Kehilangan data atau ketidaksesuaian setelah pemulihan. | Backup terpisah, pemantauan arsip WAL, uji restore, dan rekonsiliasi bisnis. | Laporan restore, RPO/RTO aktual, serta hasil rekonsiliasi. |

**5. Acuan kepatuhan.** Rancangan menggunakan ISO/IEC 27001:2022 dan NIST CSF 2.0 sebagai acuan tata kelola serta manajemen risiko, dan OWASP ASVS 5.0 sebagai acuan verifikasi keamanan aplikasi. UU No. 27 Tahun 2022 dan PP No. 71 Tahun 2019 digunakan untuk memetakan kewajiban yang relevan dengan penyelenggara dan pemrosesan data [5–9]. Peta tersebut perlu ditinjau terhadap peraturan pelaksana serta ketentuan sektoral yang berlaku pada saat implementasi. Penerapan rancangan ini tidak dengan sendirinya menyatakan sertifikasi atau pemenuhan hukum.

### 3.4.4 Backup, Monitoring, dan Pemulihan

Ketersediaan Swash bergantung pada kondisi aplikasi, database, penyimpanan bukti, serta layanan eksternal. Oleh karena itu, pemantauan dan pencadangan dirancang sebagai satu rangkaian: gangguan terdeteksi, petugas menangani dampaknya, data dipulihkan, dan hasil pemulihan diperiksa terhadap keadaan bisnis sebelum layanan digunakan kembali.

**1. Strategi pencadangan dan target pemulihan.** Pencadangan mencakup database, bukti digital, konfigurasi deployment, versi aplikasi dan migrasi, serta material pemulihan kunci yang dilindungi terpisah. Salinan backup dienkripsi dan ditempatkan pada failure domain berbeda dengan kredensial yang dibatasi. Sasaran *Recovery Point Objective* (RPO) menunjukkan batas kehilangan data yang ditargetkan, sedangkan *Recovery Time Objective* (RTO) menunjukkan waktu pemulihan layanan yang ditargetkan.

**Tabel 24. Strategi backup dan pemulihan**

| Cakupan | Versi Demo | Versi MVP dan Verifikasi |
| --- | --- | --- |
| PostgreSQL | Backup harian terenkripsi; target RPO maksimal 24 jam. | Backup penuh dan pengarsipan WAL untuk PITR; target RPO maksimal 15 menit. Pantau waktu backup dan keterlambatan arsip. |
| Bukti digital | Data sintetis dan bukti contoh dapat dibuat ulang; salinan disiapkan apabila diperlukan untuk demo. | Siapkan perlindungan penghapusan dan salinan pemulihan sesuai kebijakan retensi. Sasaran kehilangan objek ditetapkan dan diuji terpisah dari database. |
| Konfigurasi dan aplikasi | Simpan konfigurasi deployment dan referensi image berversi di lokasi terkendali. | Simpan versi image, migrasi, konfigurasi, serta prosedur pemulihan secret dan kunci dengan akses terpisah. |
| Pemulihan layanan | Target RTO awal maksimal 4 jam; uji restore sebelum demonstrasi penting. | Target RTO awal maksimal 4 jam; uji berkala dan setelah perubahan besar pada prosedur pemulihan. |
| Hasil pengujian | Catat waktu pemulihan dan temuan. | Catat titik pemulihan, RPO/RTO aktual, konsistensi bukti dan transaksi, penanggung jawab, serta tindak lanjut. |

Angka tersebut merupakan target awal rancangan dan belum merupakan hasil pengukuran. Keberhasilan backup ditentukan melalui pemulihan dan pemeriksaan data, termasuk hubungan antara metadata pada PostgreSQL dan objek bukti.

**2. Pemantauan dan penanganan gangguan.** Monitoring mengamati ketersediaan, kapasitas, antrean, dan integrasi sesuai Tabel 25. Alert dikirim kepada penanggung jawab melalui kanal yang tetap dapat diakses ketika penyedia email utama terganggu. Log terstruktur memiliki rotasi, pembatasan akses, serta tidak memuat password, token reset, atau secret.

**Tabel 25. Pemantauan dan penanganan layanan**

| Layanan atau Aset | Indikator yang Dipantau | Tindakan Awal |
| --- | --- | --- |
| Frontend dan API | Health check eksternal, tingkat kesalahan, dan waktu respons. | Periksa ketersediaan proxy dan API; eskalasi apabila gangguan berlanjut. |
| PostgreSQL | Koneksi, kapasitas disk, kegagalan query, status backup, dan keterlambatan WAL. | Periksa kapasitas serta koneksi; lindungi data dan ikuti prosedur pemulihan apabila diperlukan. |
| Worker dan scheduler | Jumlah serta umur pekerjaan tertunda, kegagalan berulang, dan proses tidak aktif. | Periksa worker dan dependensinya; proses ulang pekerjaan yang aman sesuai kunci idempotensi. |
| DOKU | Webhook gagal, transaksi berstatus belum pasti, dan ketidaksesuaian rekonsiliasi. | Periksa status ke penyedia dan tahan perubahan pelunasan sampai hasil terverifikasi. |
| Email | Pesan tertunda, retry, bounce permanen, dan kegagalan API. | Periksa antrean dan status penyedia; hentikan retry untuk kegagalan permanen sesuai kebijakan. |
| R2 dan backup | Kegagalan unggah/akses, pertumbuhan objek, hasil backup, dan restore terakhir. | Periksa otorisasi serta kapasitas; eskalasi bila bukti atau cadangan tidak dapat dipulihkan. |

Ambang alert, jadwal pemeriksaan, kontak eskalasi, dan masa retensi log ditetapkan sesuai hasil uji dan kebutuhan pilot. Pemisahan tingkat gangguan sekurang-kurangnya mempertimbangkan dampak terhadap pelayanan, data, pembayaran, dan jumlah pengguna terdampak.

**3. Prosedur pemulihan dan pemeriksaan bisnis.** Ketika insiden memerlukan restore, pengelola sistem mengisolasi penyebab, memilih titik pemulihan, dan mengembalikan database, aplikasi, konfigurasi, serta akses objek sesuai runbook. Setelah itu, petugas memeriksa integritas pesanan, bukti, slot, pekerjaan, dan penugasan yang terdampak. Transaksi pembayaran direkonsiliasi dengan DOKU; pekerjaan outbox dan notifikasi diperiksa sebelum diproses ulang. Penguasaan barang diverifikasi bersama cabang dan kurir karena kondisi fisik dapat berubah selama gangguan. Layanan dibuka kembali setelah pemeriksaan teknis dan bisnis selesai, kemudian hasil insiden serta perbaikan dicatat.

## 3.5 Link Penting

**Tabel 26. Link penting**

| Artefak | Lokasi atau status |
| --- | --- |
| Deliverable 1 | [Swash_Deliverables1.md](Swash_Deliverables1.md) |
| Referensi laporan | [FinalEase_Deliverables2.md](FinalEase_Deliverables2.md) |
| Diagram SoaML dan urutan | [Swash_Deliverables2.drawio](Swash_Deliverables2.drawio) |
| Repositori dan deployment Swash | Diisi setelah repositori dan lingkungan demo tersedia. |
| OpenAPI Swash | Disusun dan diterbitkan bersama backend Swash. |

# BAB IV — KESIMPULAN

## 4.1 Kesimpulan

Berdasarkan hasil perancangan, Swash diusulkan sebagai sistem terintegrasi untuk mendukung layanan pencucian pesan antar dari pemesanan hingga penyelesaian klaim. Pemodelan SoaML memperjelas peran peminta dan penyedia, operasi, kontrak, serta interaksi tujuh layanan koordinasi yang diturunkan dari Deliverable 1. Hubungan antarpartisipan mendukung pencatatan penguasaan barang, pemrosesan pekerjaan, verifikasi pembayaran, dan penyerahan yang dapat ditelusuri.

Rancangan prototype menggunakan React dan TypeScript pada sisi antarmuka, serta Go, REST API, dan PostgreSQL pada sisi server. DOKU Sandbox, R2, dan email transaksional diusulkan sebagai integrasi pendukung. Infrastruktur dibedakan menjadi demo satu server dan MVP dengan pemisahan aplikasi serta database. Kebutuhan, arsitektur, dan target pemulihan menjadi dasar implementasi serta pengujian; manfaat operasional perlu dibuktikan melalui uji coba.

## 4.2 Saran

Pengembangan selanjutnya perlu memprioritaskan autentikasi dan otorisasi server, reservasi atomik, finalisasi inspeksi, pekerjaan per layanan, verifikasi pembayaran, pengantaran, serta penyelesaian garansi secara menyeluruh. Kanal OTP pelanggan, kebijakan penyusutan, alokasi biaya jasa per item, batas wilayah, dan saluran pelaksanaan kompensasi perlu diputuskan sebelum digunakan.

Pengujian lintas peran perlu mencakup konkurensi, pengulangan permintaan, pembayaran pending atau duplikat, pengantaran gagal, tenggat klaim, akses bukti, pengiriman email gagal, dan latihan restore. Diagram draw.io perlu ditinjau bersama tim untuk memastikan notasi dan detail operasinya sesuai dengan kontrak implementasi.

# DAFTAR PUSTAKA

1. Object Management Group. *Service-Oriented Architecture Modeling Language (SoaML), Version 1.0.1*. https://www.omg.org/spec/SoaML/1.0.1/
2. gRPC Authors. *gRPC-Web Basics Tutorial*. https://grpc.io/docs/platforms/web/basics/
3. DOKU. *DOKU Checkout Backend Integration*. https://developers.doku.com/accept-payments/doku-checkout/integration-guide/backend-integration
4. Cloudflare. *R2 Data Location* dan *R2 Pricing*. https://developers.cloudflare.com/r2/reference/data-location/ dan https://developers.cloudflare.com/r2/pricing/
5. International Organization for Standardization. *ISO/IEC 27001:2022*. https://www.iso.org/standard/27001
6. NIST. *Cybersecurity Framework 2.0*. https://www.nist.gov/cyberframework
7. OWASP. *Application Security Verification Standard 5.0.0*. https://owasp.org/www-project-application-security-verification-standard/
8. Republik Indonesia. *Undang-Undang Nomor 27 Tahun 2022 tentang Pelindungan Data Pribadi*. https://peraturan.go.id/id/uu-no-27-tahun-2022
9. Republik Indonesia. *Peraturan Pemerintah Nomor 71 Tahun 2019 tentang Penyelenggaraan Sistem dan Transaksi Elektronik*. https://peraturan.go.id/id/pp-no-71-tahun-2019
10. Google. *OpenID Connect*. https://developers.google.com/identity/openid-connect/openid-connect
11. Tim Swash. [Swash Deliverables 1](Swash_Deliverables1.md). Analisis proses bisnis dan identifikasi layanan.
12. Tim FinalEase. [FinalEase Deliverables 2](FinalEase_Deliverables2.md). Referensi struktur dan gaya penulisan.
