---
name: laundrymoe-copywriting
description: Panduan menulis, mengaudit, dan memperbaiki copy antarmuka pengguna LaundryMoe dengan bahasa Indonesia yang akrab, ringkas, jelas, dan berorientasi tindakan, terinspirasi pola komunikasi Gojek.
---

# LaundryMoe — Copywriting Skill

Versi 1.0 · Riset 14 Oktober 2026

## 1. Tujuan dan cara memakai panduan

Gunakan panduan ini untuk semua teks sisi pelanggan: onboarding, akun, layanan, pemesanan, pembayaran, pelacakan, alamat, promo, notifikasi, bantuan, instalasi, dan ketentuan. Termasuk bottom sheet, dialog, pesan validasi, loading, empty state, label aksesibilitas, dan teks yang berasal dari modul data.

**Suara LaundryMoe: teman yang membantu urusan cucian dengan jelas dan bisa diandalkan.**

Urutan prioritas: **benar → jelas → berguna → ringkas → akrab**. Keramahan tidak boleh mengubah arti status, syarat, biaya, atau tindakan.

Saat diminta memperbaiki copy:

1. Baca komponen layar, handler tombol, sumber status, dan aturan bisnisnya.
2. Tentukan apa yang perlu diketahui pengguna dan tindakan yang tersedia pada kondisi itu.
3. Pilih nada sesuai situasi pada bagian 4.
4. Tulis satu rekomendasi utama dengan istilah pada bagian 5.
5. Periksa semua kondisi terkait, bukan hanya layar sukses.
6. Perbarui copy bersama yang tampil di kartu, detail, notifikasi, dan bantuan secara konsisten.
7. Verifikasi teks pada layar kecil dan dengan nilai dinamis panjang.

Dokumen ini berisi rekomendasi editorial; contoh usulan belum berarti copy aplikasi sudah diganti. Ini bukan pedoman resmi Gojek. Pola Gojek disimpulkan dari sampel layar dan sumber publik, lalu diadaptasi untuk LaundryMoe.

## 2. Temuan riset Gojek

### 2.1 Observasi langsung dari Mobbin

Sampel yang ditinjau: 10 layar iOS, mencakup Beranda, status pesanan, dan keadaan kosong. Beberapa Beranda serupa; jumlah sampel tidak mewakili seluruh aplikasi. Sampel mencampur teks UI Inggris dan banner Indonesia. Kesimpulan tentang bahasa Indonesia didukung banner dan sumber web, bukan terjemahan UI yang diasumsikan sebagai copy asli Gojek.

| Referensi yang dilihat | Bukti pada layar | Pelajaran untuk LaundryMoe |
| --- | --- | --- |
| [Beranda — banner makanan](https://mobbin.com/screens/1aa15a37-c15f-4818-8f42-80e29a22e880) | “Menu bikin kenyang cuma 10 ribuan” dan “Pesan GoFood sekarang” | Manfaat sehari-hari + angka konkret + ajakan langsung. |
| [Beranda — banner promo](https://mobbin.com/screens/a74293bd-f572-4c6a-a3dc-4d2d826efb63) | “Selalu hemat pakai promo dari Gojek” dan “Cek promonya di sini” | Pilih kata umum seperti “pakai”, “hemat”, dan “cek”; tombol meneruskan pesan banner. |
| [Beranda — varian makanan](https://mobbin.com/screens/5d1a8bc8-4226-40e2-ae1f-18162d56f364) | Banner Indonesia berdampingan dengan pencarian dan kartu rating Inggris | Jangan menganggap semua teks dalam sampel menggunakan satu bahasa atau satu tingkat keakraban. |
| [Beranda — varian langganan](https://mobbin.com/screens/a865f7d4-ec06-4d54-a973-a954aecdfd54) | Banner diskon dengan angka dominan; bagian bawah menyapa “Gojekers” | Kepribadian lebih kuat pada promo. LaundryMoe tidak perlu membuat julukan pelanggan agar terasa akrab. |
| [Status belanja GoMart](https://mobbin.com/screens/3c5a79bd-915a-4eab-b777-ab3942e90ee1) | “Purchase confirmed”, “Your purchase is almost ready”, “Driver will pick it up shortly” | Pisahkan fakta saat ini dari langkah berikutnya. Jangan menerjemahkan “shortly” menjadi janji durasi LaundryMoe tanpa data. |
| [Status GoFood — sedang disiapkan](https://mobbin.com/screens/c7318eb1-a9a9-4b28-a907-949288dc0dae) | “Chef is cooking something good” dengan penjelas “Driver is heading to the restaurant” | Headline dapat hangat, tetapi penjelas harus memberi informasi operasional. |
| [Status GoFood — menunggu konfirmasi](https://mobbin.com/screens/177da621-5b5d-4b1e-9dc3-91143c738428) | “Processing your purchase…” dan “Resto will confirm your purchase soon”; estimasi tampil terpisah | Bedakan status, penjelasan, dan estimasi. Jangan menyatakan suatu tahap sudah selesai ketika masih menunggu. |
| [Pencarian bantuan tanpa hasil](https://mobbin.com/screens/d0030339-da48-41d1-a78d-799095285cd6) | “No results found for ‘coffee’”, saran kata kunci lain, “Go to Help” | Empty state menyebut konteks pencarian, menawarkan jalan keluar, dan tidak menyalahkan pengguna. |
| [Chat kosong](https://mobbin.com/screens/fe820b2e-41bf-40e2-b7dc-27aead8960bd) | “No chats yet”, penjelasan pesan yang akan muncul, “Start chatting” | “Belum ada” lebih tepat daripada “tidak ada” untuk kondisi yang dapat berubah. |
| [Kontak kosong](https://mobbin.com/screens/9fe2d630-4047-40d2-bb67-4f84a9f70028) | “You have no friends in Gojek yet”, penjelasan kapan kontak muncul, toast “Contact updated” | Bedakan penjelas empty state dari konfirmasi tindakan yang singkat. |

**Sintesis:** akrab bukan berarti banyak slang. Copy yang membantu menjelaskan keadaan, manfaat, atau tindakan dengan cepat. Promosi boleh lebih ekspresif; tugas penting perlu lebih lugas.

### 2.2 Penelusuran web dan sumber yang dibaca

Penelusuran menggunakan kueri `Gojek UX writing tone voice copywriting` dan `"Gojek" "UX writing"` melalui Google/Bing, lalu membaca sumber publik Gojek. Google menampilkan halaman pengalihan dan hasil Bing tidak cukup spesifik untuk membuktikan pedoman UX writing resmi. Tidak ada klaim bahwa riset ini menemukan atau mengikuti brand voice handbook internal Gojek.

Sumber yang dapat dibaca:

- [Gojek Design — How A Small Design Change Uplifted The GoShop Experience](https://www.gojek.io/blog/how-a-small-design-change-uplifted-the-goshop-experience), Fatih Hamzah, 27 Mei 2022. Artikel menjelaskan bahwa menampilkan input catatan lokasi langsung pada checkout meningkatkan penggunaan catatan dan booking completion rate secara signifikan dalam eksperimen mereka. **Implikasi:** bantuan menulis catatan harus muncul di tempat pengguna mengambil keputusan. Artikel membahas desain dan penempatan input, bukan bukti bahwa suatu kalimat copy tertentu meningkatkan konversi.
- [Gojek — Pantau Pengiriman di GoSend!](https://www.gojek.com/blog/gosend/pantau-pengiriman-gosend), 9 Oktober 2026. Bagian pembuka menggunakan “jadi makin mudah”, “Nggak perlu lagi tanya-tanya”, dan pertanyaan “Udah sampai mana ya paketnya?”. **Implikasi:** jelaskan manfaat lewat situasi yang dikenali pengguna. Nada blog promosi lebih ekspresif daripada pesan transaksi.
- [Pusat bantuan GoSend](https://www.gojek.com/id-id/help/gosend). Judul seperti “Status paket saya”, “Saya membayar pesanan dua kali”, dan “Tidak bisa menukarkan kode promo” mengikuti bahasa masalah pengguna. **Implikasi:** topik bantuan LaundryMoe sebaiknya berbunyi “Cucian saya belum dijemput”, bukan “Kendala fulfillment”.
- [Blog Gojek Indonesia](https://www.gojek.com/blog). Judul “Pilih Layanan GoSend yang Tepat Sesuai Ukuran Paket Kamu!” menempatkan kebutuhan dan pilihan pengguna di depan. **Implikasi:** judul layanan LaundryMoe membantu memilih perawatan, bukan hanya mengenalkan fitur.

### 2.3 Adaptasi untuk LaundryMoe

Ambil prinsipnya: manfaat konkret, bahasa sehari-hari, tindakan jelas, dan nada yang mengikuti situasi. Gunakan identitas LaundryMoe: cucian, kantong, perawatan, jemput, antar, cabang.

Keputusan editorial LaundryMoe berikut adalah adaptasi sendiri, bukan aturan yang diklaim berasal dari Gojek:

- Gunakan **kamu/kami**, dengan “-mu” secukupnya.
- Gunakan **tidak** untuk instruksi dan transaksi; “nggak” boleh terbatas pada kampanye ringan.
- Hindari julukan pelanggan, slang berlebihan, dan humor saat ada kendala.
- Utamakan kejelasan berat, jumlah, tagihan, waktu, dan status tiap layanan.

## 3. Diagnosis copy LaundryMoe saat ini

Audit awal membaca alur di `src/App.tsx`, layar utama, komponen pemesanan/pembayaran, dan sumber aturan/status. Tabel ini memakai contoh aktual dari kode; pemetaan bagian 9 merupakan panduan cakupan, bukan klaim audit visual seluruh layar.

| Temuan | Contoh aktual dan lokasi | Arah perbaikan |
| --- | --- | --- |
| Campuran bahasa tanpa kebutuhan | “Hey there!” di `WelcomeScreen.tsx`; “Checkout” di `CheckoutSummary.tsx`; “Help Center” di `ReportIssue.tsx` | “Halo!”, “Cek pesanan”, “Pusat bantuan”. |
| Istilah orang dan dokumen tidak konsisten | “Driver” pada `orderTracking.ts`; “kurir” pada `BookingPickup.tsx`; “invoice” dan “tagihan” pada berbagai layar | Gunakan “kurir” dan “tagihan” untuk pelanggan. |
| Detail proses internal masuk ke pesan pelanggan | “Penjemputan sudah dikunci untuk pelaksanaan” di `cancellationPolicy.ts` | Jelaskan dampaknya: “Pesanan ini sudah masuk jadwal kurir. Hubungi bantuan untuk membahas pembatalan.” |
| Pesan hasil tindakan kurang spesifik | “Terima kasih!” di layar sukses `ReportIssue.tsx` | “Laporanmu sudah terkirim”, lalu beri tahu tempat melihat tanggapan. |
| Headline abstrak saat pengguna membutuhkan fakta | “Semua tenang di sini” pada notifikasi kosong di `Inbox.tsx` | “Belum ada notifikasi”, lalu jelaskan informasi yang akan muncul. |
| Empty state semua pesanan dan riwayat belum dibedakan | `Orders.tsx` memakai “Belum ada riwayat pesanan” juga untuk tab Semua yang kosong | Beri copy khusus untuk Semua, Aktif, Riwayat, dan hasil pencarian. |
| Instruksi mengandung istilah yang terlalu administratif | “Layanan antar gugur” di `orderTracking.ts` | “Layanan antar tidak lagi tersedia untuk pesanan ini”, diikuti alasan dan cara mengambil. |
| Informasi harga perlu konsisten lintas layanan | “Harga final setelah ditimbang” di `CheckoutSummary.tsx`, sementara ada layanan per item/pasang | “Harga final mengikuti berat atau jumlah yang diperiksa di cabang.” |
| Beberapa copy sudah efektif | “Mau cuci apa?”, “Jemput di mana?”, “Tidak perlu bayar sekarang”, “Pesan jemput” | Pertahankan jika sesuai tindakan; jangan menulis ulang hanya untuk membuatnya terdengar baru. |

## 4. Voice dan tone

### Voice tetap

1. **Akrab:** berbicara langsung, tanpa basa-basi panjang. “Pilih jadwal jemputmu.”
2. **Membantu:** berikan langkah berikutnya. “Jadwal ini sudah penuh. Pilih jam lain.”
3. **Jelas:** sebut benda, biaya, waktu, dan kondisi yang relevan. “2 layanan · 3 kantong.”
4. **Bisa diandalkan:** hanya menyatakan fakta yang tersedia. “Pembayaran belum terkonfirmasi.”

### Tone mengikuti situasi

| Situasi | Nada | Contoh |
| --- | --- | --- |
| Beranda/onboarding | Hangat, ringan | “Cucian menumpuk? Kami jemput.” |
| Memilih layanan/jadwal | Percakapan, langsung | “Kapan kami jemput?” |
| Review pesanan | Lugas, menenangkan | “Cek alamat, layanan, dan jadwal sebelum memesan.” |
| Proses normal | Informatif, tenang | “Cucianmu sedang diperiksa di cabang.” |
| Berhasil | Positif, spesifik | “Alamat sudah disimpan.” |
| Validasi | Jelas, membantu | “Isi nama minimal 2 karakter.” |
| Gangguan/pembayaran | Tenang, presisi | “Status pembayaran belum bisa diperiksa. Coba lagi.” |
| Barang hilang/rusak | Empatik, serius | “Maaf ada kendala dengan cucianmu. Ceritakan yang terjadi agar kami bisa meninjaunya.” |
| Batas waktu/ketentuan | Netral, lengkap | “Lunasi paling lambat {batasWaktu} agar cucian tetap bisa diantar.” |
| Promo | Ceria, manfaat konkret | “Hemat {potongan} untuk cucianmu.” |

**Kadar keakraban:** satu sentuhan hangat per blok biasanya cukup. Jangan menambahkan “yuk”, “ya”, “nih”, atau nama pengguna pada setiap kalimat.

Hindari “Tenang, pasti beres!” pada laporan barang rusak, “Oops, pembayaranmu gagal nih 😅”, atau “Buruan bayar!” saat ada tenggat.

## 5. Kamus istilah

| Konsep | Istilah utama | Catatan |
| --- | --- | --- |
| Satu transaksi | Pesanan | Satu pesanan dapat berisi beberapa layanan. Jangan memakai nama layanan pertama sebagai identitas seluruh pesanan. |
| Jenis perawatan | Layanan | Nama katalog tetap konsisten; perubahan nama layanan bukan sekadar perubahan kalimat. |
| Barang pelanggan | Cucian | Cakup pakaian, sepatu, dan bed cover. Pada detail, sebut barang spesifik jika membantu. |
| Kemasan yang dijemput | Kantong | Jangan tertukar dengan jumlah layanan atau item. |
| Orang yang menjemput/mengantar | Kurir | Ganti “driver” pada teks pelanggan; tidak perlu mengubah nama field internal. |
| Lokasi laundry | Cabang | Hindari berganti-ganti dengan outlet. |
| Harga sebelum diperiksa | Estimasi biaya / estimasi total | Bukan tagihan. |
| Biaya belum menghitung semua layanan | Subtotal sementara | Jelaskan layanan yang belum dihitung; jangan memberi kesan total final. |
| Biaya sesudah diperiksa | Harga final | Mengikuti berat/jumlah aktual. |
| Invoice | Tagihan | “Nomor tagihan”, “Rincian tagihan”. Nama resmi dokumen/integrasi boleh dipertahankan jika perlu. |
| Payment pending | Pembayaran belum terkonfirmasi | Tidak sama dengan “gagal”, “lunas”, atau “sedang dibayar”. |
| Payment paid | Lunas / pembayaran terkonfirmasi | “Lunas” untuk badge; kalimat lengkap untuk pemberitahuan. |
| Checkout pemesanan | Cek pesanan | Jangan mengganti nama produk halaman pembayaran pihak ketiga. |
| Pickup | Jemput / penjemputan | Tombol: “Pesan jemput”; judul tahap: “Penjemputan”. |
| Delivery | Antar / pengantaran | “Jadwalkan pengantaran”, “Diantar kembali”. |
| Branch pickup | Ambil di cabang | Berbeda dari jemput cucian ke rumah. |
| Help Center / FAQ | Pusat bantuan / pertanyaan umum | Menu dan tujuan navigasi memakai istilah yang sama. |
| Support request | Permintaan bantuan | “Laporan” untuk masalah yang dikirim; “permintaan bantuan” untuk daftar gabungan. |
| Refund | Pengembalian dana | Boleh “Klaim & pengembalian dana” pada menu; tidak menjanjikan hasil pengajuan. |
| Escalation | Peninjauan lanjutan | Terangkan bahwa batas klaim biasa sudah lewat; alur pengajuan tetap mengikuti sistem. |
| Recurring order | Jadwal rutin | Hindari “langganan otomatis” jika pesanan berikutnya masih perlu dikonfirmasi. |
| Location pin | Titik jemput | “Pin” boleh pada bantuan peta jika diperjelas; hindari “koordinat” sebagai instruksi utama. |
| Draft | Pesanan yang belum selesai | “Draft” boleh untuk penjelasan teknis, bukan pilihan utama pada dialog pengguna. |

Gunakan “pakai” untuk ajakan ringan; “gunakan” untuk instruksi. Kata “cek” boleh untuk tindakan memeriksa. Gunakan “ubah”, bukan “edit”; “simpan”, bukan “submit”; “pesan”, bukan “booking” pada UI pelanggan.

## 6. Aturan menulis

### 6.1 Struktur kalimat dan format

- Mulai dengan informasi terpenting. Satu kalimat membawa satu gagasan utama.
- Gunakan kata kerja langsung: pilih, isi, tambah, simpan, lihat, bayar, kirim, ubah.
- Jangan mengulang judul dalam penjelas. Setelah “Kapan kami jemput?”, jelaskan batasan jadwal bila ada.
- Gunakan sentence case: “Pesan jemput”, bukan “Pesan Jemput”. Nama brand dan nama katalog mengikuti penamaan resminya.
- Judul, label, badge, dan tombol tidak memakai titik akhir. Kalimat penjelas memakai titik.
- Gunakan pertanyaan saat benar-benar meminta pilihan: “Mau cuci apa?” Hindari seluruh layar berupa pertanyaan.
- Gunakan “yuk” hanya untuk ajakan ringan opsional. Hindari sapaan “kak”, “bestie”, dan “sobat Moe”.
- Emoji tidak dipakai pada transaksi, validasi, bantuan masalah, dan ketentuan. Pada kampanye opsional, maksimal satu dan bukan pembawa arti utama.
- Pakai `…` untuk proses yang berlangsung: “Menyimpan…”. Label loading harus sesuai proses nyata.

### 6.2 Panjang sebagai target, bukan batas keras

| Elemen | Target editorial |
| --- | --- |
| Judul layar | 2–5 kata; utamakan identitas tujuan |
| Headline/empty state | 3–7 kata |
| Tombol | 1–4 kata; tambah objek bila perlu membedakan tindakan |
| Badge | 1–3 kata |
| Penjelas/helper | 1–2 kalimat pendek |
| Pesan error | Masalah + tindakan; tambahkan konsekuensi bila diperlukan |
| Notifikasi | Judul menyebut peristiwa; isi menyebut konteks dan langkah berikutnya |

Jika pemendekan membuang syarat pembayaran atau akibat tindakan, pertahankan informasi dan izinkan baris tambahan. Jangan mengecilkan font untuk memaksakan copy panjang.

### 6.3 Angka, tanggal, dan nilai dinamis

- Rupiah: `Rp104.000`; berat: `6,4 kg`; jumlah: `2 pasang`, `3 kantong`, `2 layanan`.
- Jam: `09.00–11.00 WIB`. Batas tindakan: `{tanggal}, {jam} WIB`, bukan hanya hitung mundur.
- Harga katalog: `Rp10.000/kg`. Hindari “mulai dari” jika tidak ada variasi harga yang mendukungnya.
- Jangan menambahkan “gratis”, “pasti”, “langsung”, “100% bersih”, atau durasi baru tanpa dasar.
- `{namaDepan}` hanya jika tersedia; fallback jangan menjadi “Halo, undefined”.
- Teks yang menyebut `{kodePesanan}` dan `{batasWaktu}` tidak boleh terpotong hingga kehilangan identitas atau tenggat.
- `0` berat dapat berarti belum diketahui, bukan layanan gratis. Tulis “Ditimbang di cabang”, bukan “0 kg · Rp0”.

### 6.4 Label dan aksesibilitas

- Label form harus tetap terlihat; placeholder memberi contoh, bukan menggantikan label.
- Contoh catatan konkret: “Contoh: titip ke Pak Budi di pos keamanan”.
- Tandai “(opsional)” hanya pada input yang benar-benar opsional pada kondisi itu.
- Label tombol ikon menjelaskan tindakan: “Cari pesanan”, “Ubah alamat jemput”, “Tutup rincian tagihan”.
- Nama aksesibel tombol dan teks yang terlihat harus selaras. Bila beberapa tombol bertuliskan “Ubah”, label aksesibelnya menjelaskan objek.
- Alasan tombol belum aktif tampil dekat tindakan atau isian yang perlu dilengkapi; jangan hanya mengandalkan warna.
- Alt text gambar informatif menjelaskan isi yang relevan. Ilustrasi dekoratif tidak perlu mengulang headline.

## 7. Pola microcopy yang bisa dipakai ulang

### Tombol

**Kata kerja + objek/hasil**, sesuai handler:

| Tindakan nyata | Copy |
| --- | --- |
| Membuka alur pemesanan | Pesan jemput |
| Berpindah ke pilihan layanan | Pilih layanan |
| Berpindah ke pilihan jadwal | Pilih jadwal |
| Membuka review terakhir | Cek pesanan |
| Membuat pesanan/penjemputan setelah review | Konfirmasi penjemputan |
| Masuk sebelum meneruskan draft | Masuk untuk melanjutkan |
| Memulai halaman pembayaran DOKU | Bayar melalui DOKU |
| Melanjutkan checkout pembayaran yang masih berlaku | Lanjutkan pembayaran |
| Menampilkan kode, bukan menyelesaikan serah terima | Lihat kode ambil |
| Membuka booking dari pesanan lama | Pesan lagi |
| Mengirim laporan | Kirim laporan |
| Mengirim klaim | Kirim klaim |
| Meminta peninjauan setelah batas klaim | Ajukan peninjauan lanjutan |

“Masuk untuk melanjutkan” hanya digunakan jika konteks pesanan masih tampak dan alurnya benar-benar diteruskan setelah masuk. Jangan menamai tombol “Pesan sekarang” jika baru membuka pilihan layanan atau pembayaran.

### Empty state

**Apa yang belum ada + apa yang akan muncul/cara memulai + satu tindakan relevan.**

- Judul: “Belum ada pesanan”
- Isi: “Pilih layanan dan jadwal jemput. Pesananmu akan muncul di sini.”
- Tombol: “Pesan jemput”

Untuk hasil pencarian: “Pesanan tidak ditemukan” → “Coba nomor pesanan atau nama layanan lain.” → “Hapus pencarian”. Jangan memakai ajakan memesan sebagai jalan keluar pertama dari pencarian yang gagal.

### Error dan validasi

**Apa yang terjadi + cara memperbaiki.** Penyebab hanya disebut jika diketahui.

| Kondisi | Usulan copy |
| --- | --- |
| Nomor telepon tidak sesuai format | “Periksa nomor teleponmu. Gunakan nomor Indonesia yang aktif.” |
| Kode tidak cocok | “Kode tidak cocok. Periksa 6 digitnya atau minta kode baru.” |
| Kode sudah kedaluwarsa | “Kode ini sudah kedaluwarsa. Minta kode baru.” |
| Jadwal penuh | “Jadwal ini sudah penuh. Pilih jam lain.” |
| Kapasitas tidak cukup untuk jumlah kantong | “Kapasitas jadwal ini tidak cukup untuk cucianmu. Pilih jadwal lain.” |
| Alamat di luar jangkauan | “Alamat ini belum terjangkau jemput–antar. Pilih alamat lain.” |
| Lokasi perangkat tidak diizinkan | “Lokasi perangkat belum bisa digunakan. Pilih titik jemput di peta.” |
| Foto laporan gagal ditambahkan | “Foto belum berhasil ditambahkan. Coba pilih ulang.” |
| Permintaan pembayaran tidak bisa diperiksa | “Status pembayaran belum bisa diperiksa. Coba lagi sebelum membuat pembayaran baru.” |
| Tagihan berubah | “Tagihan berubah. Muat ulang pesanan dan periksa rinciannya sebelum membayar.” |
| Promo tidak mencapai minimum | “Promo ini berlaku untuk pesanan minimal {minimum}.” |
| Perubahan belum tersimpan | “Perubahan belum tersimpan. Coba lagi.” |

Jangan menganggap koneksi sebagai penyebab semua error. Jangan menggunakan “belum” untuk menyamarkan penolakan final: “Klaim tidak disetujui” harus diikuti alasan keputusan yang tersedia.

### Dialog tindakan penting

**Tindakan + akibat + pilihan yang jelas.**

Contoh pembatalan: “Batalkan pesanan?” → “Penjemputan untuk pesanan ini akan dibatalkan.” → “Batalkan pesanan” / “Tetap lanjutkan”. Jika ada biaya atau konsekuensi lain, tampilkan hanya yang didukung aturan sistem.

Hindari “Ya” / “Tidak” tanpa objek dan ajakan yang membuat pengguna merasa bersalah.

### Notifikasi

- Judul: “Tagihanmu sudah tersedia”
- Isi: “Pesanan {kodePesanan}: {total}. Lihat rinciannya dan lunasi sebelum cucian diserahkan.”

- Judul: “Cucianmu sudah siap”
- Isi, belum lunas dan masih berhak antar: “Lunasi pesanan {kodePesanan} paling lambat {batasWaktu} agar tetap bisa diantar.”

- Judul: “Kami perlu informasi tambahan”
- Isi: “Buka permintaan bantuan {nomorPermintaan} untuk melihat pertanyaan tim kami.”

Tulis sebagai notifikasi dalam aplikasi sesuai implementasi saat ini. Jangan menyatakan SMS, WhatsApp, email, atau push perangkat sudah dikirim jika mekanismenya belum tersedia.

## 8. Fakta produk yang wajib dipertahankan

Sumber kebenaran saat implementasi: kode aturan terkini. Jika dokumentasi dan kode bertentangan, tandai perbedaannya sebelum mengganti copy. Angka di bawah mengikuti implementasi pada tanggal riset.

| Fakta | Sumber | Implikasi copy |
| --- | --- | --- |
| Satu pesanan dapat berisi beberapa layanan | `src/data.ts`, `Order.serviceIds` | Ringkasan pesanan tidak boleh terdengar seperti hanya satu layanan. |
| Harga final mengikuti pemeriksaan berat/jumlah aktual | `src/legalContent.ts`, `src/components/CheckoutSummary.tsx` | Sebut “berat atau jumlah”; jangan menyebut estimasi sebagai harga final. |
| Tidak perlu bayar saat membuat pesanan; perawatan berjalan setelah tagihan terbit tanpa menunggu persetujuan/pembayaran | `src/legalContent.ts`, `src/orderTracking.ts` | Hindari “Setujui harga agar kami mulai mencuci”. |
| Cucian diserahkan setelah lunas; penjadwalan antar memerlukan seluruh cucian siap dan pembayaran lunas | `src/paymentPolicy.ts` | Jangan menyatakan lunas otomatis berarti cucian sudah siap atau langsung diantar. |
| Batas pembayaran agar tetap berhak antar adalah 24 jam sejak seluruh cucian siap; sesudah batas, ambil di cabang setelah lunas | `src/paymentPolicy.ts`, `src/legalContent.ts` | Jelaskan awal hitungan dan akibatnya. Ini bukan batas waktu yang membatalkan seluruh pesanan. |
| Pembatalan mandiri paling lambat 2 jam sebelum awal jadwal jemput, dengan syarat status dan penjadwalan kurir | `src/cancellationPolicy.ts` | Jangan menjanjikan pembatalan hanya karena masih lebih dari 2 jam. Ikuti eligibility aktual. |
| Klaim biasa dalam 48 jam sejak serah terima; setelahnya memakai eskalasi/peninjauan lanjutan | `src/data.ts`, `src/claimSubmission.ts`, `src/workflow.ts` | Jangan menulis klaim tertutup total setelah tenggat. Jangan menghitung dari waktu cucian siap. |
| Laporan dapat dikirim pada semua tahap; kompensasi mengikuti pemeriksaan/keputusan | `src/legalContent.ts` | “Laporan terkirim” bukan “Masalah selesai” atau “Dana akan dikembalikan”. |
| Jadwal rutin memerlukan konfirmasi pesanan berikutnya pada alur booking aktif | `src/components/CheckoutSummary.tsx`, `src/components/RepeatOrderPicker.tsx` | Hindari janji jemput otomatis tanpa konfirmasi. |
| Verifikasi telepon demo tidak mengirim SMS/panggilan; email pemulihan lokal; pembayaran demo tidak memakai uang nyata | `PhoneOnboarding.tsx`, `Profile.tsx`, `src/legalContent.ts` | Pertahankan keterangan simulasi di titik relevan, dengan bahasa pendek dan konkret. |
| Notifikasi saat ini berupa inbox aplikasi; pemasangan PWA tidak otomatis mengaktifkan push/izin perangkat | `src/legalContent.ts` | “Cek pembaruan di Notifikasi”, bukan janji pesan di luar aplikasi. |

Contoh aturan antar yang lebih mudah dipahami:

> Lunasi tagihan dalam 24 jam sejak seluruh cucian siap agar tetap bisa diantar. Setelah batas itu, cucian perlu diambil di cabang setelah tagihan lunas.

Untuk satu pesanan yang memiliki tenggat pasti, tampilkan juga `{tanggal}, {jam} WIB`. Jika timestamp tidak tersedia, jangan membuat jam batas sendiri.

## 9. Arahan per layar pengguna

Nama file membantu implementasi; contoh berikut adalah usulan, bukan string replacement otomatis. Pilihan CTA harus sesuai tindakan yang benar-benar tersedia.

| Layar / sumber | Tujuan copy dan contoh arah |
| --- | --- |
| `Onboarding.tsx` | Pilih area dengan jelas: “Di mana kami jemput?” → “Pilih area untuk melihat layanan yang tersedia.” Tombol lewat dapat “Pilih nanti”. Jangan menganggap pilihan area sudah menjadi alamat terjangkau. |
| `WelcomeScreen.tsx` | “Halo!” → “Masuk atau daftar untuk pesan jemput dan pantau cucianmu.” Pertahankan pilihan nomor telepon, kata sandi, dan akun demo secara jelas. |
| `PhoneOnboarding.tsx` | “Pakai nomor teleponmu” → “Gunakan nomor Indonesia yang aktif.” Sheet demo: “Masukkan kode demo” dengan “6 digit”; “Kode demo dibuat untuk {nomor}”. Jangan menyebut kode sudah dikirim lewat SMS. |
| `Auth.tsx` | Judul fungsional: “Masuk ke LaundryMoe”, “Buat akun”, “Lupa kata sandi?”, “Buat kata sandi baru”. Untuk hasil pemulihan demo: “Cek kotak pesan demo”; jangan mengonfirmasi keberadaan akun dari input yang belum diverifikasi. |
| `AccountSetup.tsx` | Memakai `LocationPicker` dan `AddressForm`; tekankan boleh mengisi nanti bila alur mengizinkan. Tidak perlu menambah sapaan baru di antara langkah. |
| `Home.tsx`, `HomePromos.tsx`, `HomeServiceRail.tsx` | Pertahankan “Mau cuci apa hari ini?” dan “Cucian menumpuk? Kami jemput.” Headline pesanan aktif lebih berguna sebagai “Pesanan aktifmu”; kondisi bermasalah tidak memakai janji “Tenang, kami urus.” Promo menampilkan syarat nyata. |
| `Services.tsx` | “Layanan laundry”, placeholder “Cari layanan”. Empty state “Layanan tidak ditemukan” → “Coba kata lain atau pilih kategori berbeda.” |
| `ServiceDetail.tsx` | Jelaskan barang yang cocok, isi layanan, satuan harga, minimum, dan estimasi waktu. “Perkiraan berat” bukan “Berat final”. Jangan menjanjikan semua noda hilang atau warna pasti tidak berubah. |
| `Booking.tsx` | Pertahankan “Jemput di mana?” dan “Mau cuci apa?”. Penjelas layanan: “Bisa pilih beberapa layanan dalam satu pesanan.” Catatan biaya: “Harga final mengikuti pemeriksaan di cabang. Tidak perlu bayar sekarang.” |
| `BookingPickup.tsx` | “Kapan kami jemput?”, “Cara menyerahkan cucian”, “Cara menerima cucian”. Pilihan “Serahkan ke kurir”, “Titip ke orang lain”, “Letakkan di titik aman”. Tunjukkan petunjuk dan foto wajib sesuai pilihan. |
| `CheckoutSummary.tsx` | Judul “Cek pesanan”; penjelas “Cek layanan, alamat, dan jadwal jemputmu.” Gunakan “Estimasi total” hanya jika semua layanan dihitung; “Subtotal sementara” jika masih ada berat yang belum diketahui. |
| Booking sukses | “Jadwal jemput sudah dibuat” → “Siapkan cucian dalam kantong tertutup. Cek jadwal dan alamat di pesananmu.” Jangan menyatakan kurir sedang berangkat hanya karena pesanan dibuat. |
| `Orders.tsx`, `OrderSummaryCard.tsx` | “Pesanan”, filter “Semua / Aktif / Riwayat”. Identitas “Pesanan {kode}”; ringkasan layanan; jumlah layanan. Tombol “Lihat rincian”, “Lacak pesanan”, “Pesan lagi” tetap sesuai tujuan. |
| `OrderDetail.tsx`, `OrderTracking.tsx`, `orderTracking.ts` | Gunakan state matrix bagian 10. Info pembayaran dibedakan dari tahap cucian; setiap layanan bisa punya progres sendiri. |
| `OrderDetailsContent.tsx`, `TrackingProgress.tsx` | Rincian menunjukkan layanan, kuantitas, biaya, alamat, dan metode menerima cucian. Label “Riwayat pesanan” untuk kejadian tercatat; langkah yang belum terjadi tidak dinarasikan sebagai selesai. |
| `PaySheet.tsx`, `DemoDokuCheckout.tsx` | “Bayar tagihan”, “Rincian tagihan”, “Bayar melalui DOKU”. Demo: “Simulasi pembayaran. Tidak ada uang yang ditransaksikan.” Pending belum berarti uang gagal atau pengguna perlu membayar ulang. |
| `ReceiptSheet.tsx` | “Bukti pembayaran”; status lunas hanya sesudah terkonfirmasi. Bedakan bukti bayar dari tagihan yang belum lunas. Nomor transaksi, nilai, dan waktu harus mengikuti data. |
| `Fulfillment.tsx` | “Jadwalkan pengantaran” / “Ambil di cabang”. Jelaskan prasyarat siap dan lunas secara singkat. Menampilkan kode ambil tidak sama dengan menyelesaikan pengambilan. |
| `CancelOrderSheet.tsx`, `CancelledOrder.tsx` | Konfirmasi “Batalkan pesanan?”; hasil “Pesanan dibatalkan”. Jelaskan alasan tidak tersedia tanpa jargon penjadwalan internal. |
| `PickupRescheduleSheet.tsx` | “Atur ulang jadwal jemput”. Beri tanggal/jam baru dan status sukses yang hanya muncul setelah perubahan tersimpan. Jangan menyatakan seluruh layanan harus dipilih ulang jika tidak diperlukan. |
| `RepeatOrderPicker.tsx`, sheet jadwal rutin | “Jadwal rutin” → “Pesanan berikutnya perlu kamu konfirmasi.” Bedakan mengubah jadwal rutin dari membatalkan pesanan aktif. |
| `Addresses.tsx` | “Alamat tersimpan”; kosong: “Belum ada alamat” → “Simpan alamat agar lebih mudah dipilih saat memesan.” → “Tambah alamat”. |
| `AddressForm.tsx` | “Tambah alamat” / “Ubah alamat”. Label seperti “Nama alamat”, “Alamat lengkap”, “Catatan untuk kurir”. Berikan contoh patokan; jangan sekadar mengulang label sebagai placeholder. |
| `LocationPicker.tsx`, `MapPicker.tsx` | “Titik jemput” → “Geser peta sampai titiknya sesuai alamatmu.” Tombol “Gunakan titik ini”. Pencarian hanya alamat tersimpan/cabang saat ini: jangan menjanjikan pencarian semua tempat. |
| `Branches.tsx` | “Cabang LaundryMoe”; “Cek jangkauan jemput–antar”. Bedakan cabang buka dari alamat terjangkau. Jam dan alamat demo tetap ditandai sebagai data demo. |
| `Account.tsx` | Akun tamu: “Masuk untuk pesan jemput dan lihat pesananmu.” Menu “Pesanan”, “Alamat tersimpan”, “Pusat bantuan”, “Pasang aplikasi”. Hindari sapaan berulang tanpa manfaat. |
| `Profile.tsx` | “Profil & keamanan”; hasil “Profil sudah disimpan di browser ini.” Kata sandi memakai syarat sebenarnya; data lokal dan pemulihan demo tetap dijelaskan. |
| `Settings.tsx` | “Pengaturan”, “Notifikasi promo”, “Bahasa”, “Area layanan”. Bedakan inbox aplikasi dari izin notifikasi perangkat. Keluar: “Keluar dari akun?” dengan “Keluar” / “Tetap masuk”. |
| `Inbox.tsx` | “Notifikasi”; kosong “Belum ada notifikasi” → “Pembaruan pesanan, pembayaran, dan bantuan akan muncul di sini.” CTA ke pesanan hanya jika tersedia dan berguna. |
| `Help.tsx`, `helpContent.ts` | “Pusat bantuan”, “Ada yang bisa kami bantu?”, “Cari topik bantuan”. Topik mengikuti keluhan pengguna: “Kurir belum datang”, “Tagihan tidak sesuai”, “Cucian hilang atau rusak”. |
| `ReportIssue.tsx`, `ClaimPhoto.tsx` | “Ceritakan yang terjadi”. Foto: “Tambahkan foto jika ada” hanya jika opsional. Sukses “Laporanmu sudah terkirim” → “Lihat tanggapan tim kami di Permintaan bantuan.” Untuk klaim gunakan “Klaimmu sudah terkirim”. |
| `RequestTracking.tsx`, `requestTracking.ts` | “Permintaan bantuan”; status “Terkirim”, “Sedang ditinjau”, “Perlu informasi”, “Selesai”. Klaim disetujui dan dana dikembalikan tetap dua hasil berbeda. Balasan memberi tahu informasi sudah terkirim, bukan masalah selesai. |
| `Info.tsx`, `InstallGuide.tsx` | “Pasang LaundryMoe” → “Buka pesanan dan bantuan dari layar utama.” Instruksi mengikuti perangkat/browser. Hindari klaim satu ketukan jika pengguna masih perlu beberapa langkah. |
| `LegalContent.tsx`, `legalContent.ts` | “Ketentuan & privasi”, bahasa sederhana tetapi lengkap. Pertahankan syarat, hak, batas waktu, penyimpanan lokal, dan status draft demo. |
| Banner global di `App.tsx` | Offline: “Kamu sedang offline. Data demo terakhir tetap bisa dilihat; konfirmasi pesanan perlu koneksi.” Pembaruan: “Versi baru tersedia” → “Muat versi baru”. Dialog draft: “Simpan alamat ini?” dengan pilihan penggunaan yang sesuai handler. |

### Layar yang tidak menjadi rute utama saat riset

`Claims.tsx` dan `Subscriptions.tsx` ada di repositori, tetapi tidak diimpor oleh `App.tsx` pada alur pelanggan utama yang ditinjau. `claims` diarahkan ke `Help` dan daftar permintaan terpadu. Jika layar lama diaktifkan kembali:

- `Claims.tsx`: gunakan istilah klaim/pengembalian dana dan aturan 48 jam yang sama dengan alur bantuan aktif.
- `Subscriptions.tsx`: judul “Jadwal rutin”; periksa tindakan membuat pesanan dan perhitungan tanggal sebelum menyatakan “otomatis”. Implementasi lama tidak boleh menjadi dasar janji produk pada alur baru.

## 10. State matrix pelacakan

Usulan ini mengikuti `src/orderTracking.ts`. CTA yang tidak tersedia dalam suatu state tidak perlu dipaksakan tampil. Peta, bukti, dan waktu menggunakan data yang ada.

| Kondisi | Headline | Penjelas / tindakan |
| --- | --- | --- |
| Penjemputan dijadwalkan | Jadwal jemput sudah dibuat | “Siapkan {jumlahKantong} kantong tertutup sebelum kurir tiba.” Tampilkan jadwal sebenarnya. |
| Kurir berangkat menjemput | Kurir menuju alamatmu | “Siapkan cucian sesuai cara serah terima yang kamu pilih.” Jangan menebak menit kedatangan. |
| Cucian diambil | Cucianmu sudah dijemput | “Cucian sedang dibawa ke cabang untuk diperiksa.” |
| Pemeriksaan berlangsung | Cucianmu sedang diperiksa | “Kami cek kondisi, berat, dan jumlahnya. Harga final tersedia setelah pemeriksaan.” |
| Perawatan berlangsung | Cucianmu sedang dirawat | “Cek progres tiap layanan di bawah ini.” Jika tagihan sudah terbit dan belum lunas: “Bayar tagihan”. |
| Seluruh layanan siap, belum lunas, hak antar masih tersedia | Cucianmu sudah siap | “Lunasi paling lambat {batasWaktu} agar tetap bisa diantar.” → “Bayar tagihan”. |
| Seluruh layanan siap, pembayaran pending | Pembayaran belum terkonfirmasi | “Cek status pembayaran sebelum melanjutkan.” Tambahkan tenggat antar bila relevan; jangan menyatakan semua pending pasti gagal. |
| Siap, lunas, menunggu jadwal antar | Siap diantar kembali | “Pilih jadwal pengantaran yang cocok untukmu.” → “Jadwalkan pengantaran”. |
| Jadwal antar sudah dipilih | Jadwal antar sudah dibuat | “Cucian akan diantar sesuai jadwal yang kamu pilih.” |
| Kurir berangkat mengantar | Cucian menuju alamatmu | “Kurir sedang mengantarkan cucianmu.” |
| Ambil di cabang, belum lunas | Cucianmu siap diambil | “Lunasi tagihan sebelum mengambil cucian di cabang.” → “Bayar tagihan”. |
| Ambil di cabang, lunas | Cucianmu siap diambil | “Tunjukkan kode ambil kepada tim cabang.” → “Lihat kode ambil”. |
| Batas pembayaran antar lewat | Cucian perlu diambil di cabang | “Batas pembayaran untuk layanan antar sudah lewat. Lunasi tagihan, lalu ambil cucian di cabang.” Jika sudah lunas, jangan meminta bayar lagi. |
| Penjemputan gagal | Cucian belum berhasil dijemput | Tampilkan alasan yang tercatat. → “Atur ulang jadwal jemput” jika diizinkan. |
| Pengantaran gagal | Cucian belum berhasil diantar | Tampilkan alasan dan lokasi cucian hanya jika diketahui. CTA mengikuti hak antar dan pembayaran. |
| Pesanan dibatalkan | Pesanan dibatalkan | Alasan yang tercatat. → “Pesan lagi”. Jangan menyatakan cucian hilang/dikembalikan dari status pembatalan saja. |
| Pengembalian khusus sedang diatur | Pengembalian sedang diatur | Jelaskan alasan yang tersimpan, bukan mengajak menyetujui harga pada alur normal. → “Bantuan pesanan”. |
| Pengembalian khusus selesai | Cucian sudah dikembalikan | Bedakan dari pesanan yang selesai dirawat. → “Pesan lagi”. |
| Serah terima selesai | Cucianmu sudah kembali | “Terima kasih sudah memakai LaundryMoe.” → “Pesan lagi”. Bantuan tetap dapat diakses. |

**Untuk pesanan campuran:** jangan menulis “Cucian sudah siap” jika hanya satu layanan siap. Gunakan “{jumlahSiap} dari {jumlahLayanan} layanan sudah siap” jika tersedia dari data job. Progres pembayaran dan perawatan tidak boleh saling menggantikan.

## 11. Contoh sebelum → sesudah

Semua “sebelum” di bawah berasal dari kode yang ditinjau. “Sesudah” merupakan usulan yang harus diterapkan bersama pemeriksaan konteks.

| Sebelum | Sesudah | Alasan |
| --- | --- | --- |
| Hey there! | Halo! | Konsisten dengan bahasa aplikasi. |
| Checkout | Cek pesanan | Membantu memahami tugas layar. |
| Kembali ke Help Center | Kembali ke pusat bantuan | Konsisten dengan nama tujuan. |
| Semua tenang di sini | Belum ada notifikasi | Langsung menjelaskan keadaan kosong. |
| Driver menuju alamatmu | Kurir menuju alamatmu | Konsisten dengan istilah LaundryMoe. |
| Harga final dan invoice terbit setelah pemeriksaan. | Harga final dan tagihan tersedia setelah pemeriksaan. | Istilah dokumen lebih mudah dipahami. |
| Layanan antar sudah gugur. | Layanan antar tidak lagi tersedia untuk pesanan ini. | Dampak lebih jelas; tambahkan alasan tenggat pada penjelas. |
| Tambahkan perawatan untuk melanjutkan pesanan. | Pilih layanan untuk melanjutkan pesanan. | Menunjuk tindakan nyata. |
| Pilih promo untuk dibawa ke pesananmu. | Pilih promo untuk pesananmu. | Menghapus frasa yang tidak membantu. |
| Syarat dan potongan diperiksa kembali saat checkout. | Syarat dan potongan dicek saat kamu memesan. | Lebih natural; penempatan tetap sebelum konfirmasi. |
| Apa yang bisa kami bantu? | Ada yang bisa kami bantu? | Pertanyaan yang lebih natural. |
| Terima kasih! | Laporanmu sudah terkirim | Mengonfirmasi hasil pengiriman; ucapan terima kasih boleh pada penjelas. |

Contoh perbaikan bukan berarti semua kalimat perlu dibuat lebih santai. “Isi nama minimal 2 karakter” dan “Pesan jemput” sudah jelas dan layak dipertahankan.

## 12. Workflow audit dan implementasi

### Inventaris

Catat setiap string dengan struktur:

```text
ID/konteks:
File dan elemen:
Kondisi tampil:
Tujuan pengguna:
Copy sekarang:
Usulan copy:
Tindakan tombol sebenarnya:
Nilai dinamis dan fallback:
Aturan bisnis terkait:
Alasan perubahan:
Status verifikasi:
```

Cari juga string yang dibentuk dari data: `src/data.ts`, `src/orderTracking.ts`, `src/helpContent.ts`, `src/legalContent.ts`, `src/orderOptions.ts`, `src/requestTracking.ts`, `src/auth.ts`, modul pembayaran, serta produsen notifikasi di store/prototype/workflow. Folder `screens/` saja tidak mencakup seluruh copy pelanggan.

### Urutan perbaikan yang disarankan

1. **Pesan berkonsekuensi:** harga, pembayaran, deadline antar, pembatalan, klaim.
2. **Alur utama:** masuk, alamat, layanan, booking, review, sukses, daftar/detail pesanan.
3. **Pemulihan:** error, empty state, izin lokasi, upload, offline, bantuan.
4. **Konsistensi:** istilah, notifikasi, akun, pengaturan, instalasi, ketentuan.
5. **Kepribadian:** headline Beranda dan promo, setelah tugas utama jelas.

Saat mengimplementasikan, jangan mengganti label yang menjadi kunci pencocokan data secara sembarang. Contohnya, rincian layanan masih dapat dicocokkan menggunakan `service.name`. Bedakan display copy dari identifier, enum, kode promo, field kontrak, dan nama produk pembayaran.

### Review kualitas

- [ ] Pengguna bisa memahami keadaan dan langkah berikutnya tanpa menebak.
- [ ] Copy sesuai handler dan state yang benar-benar tampil.
- [ ] Istilah konsisten dengan kamus; nama layanan tidak berubah sepihak.
- [ ] Estimasi, subtotal sementara, harga final, dan tagihan dibedakan.
- [ ] Pending, gagal, lunas, siap, dan selesai tidak tertukar.
- [ ] Batas waktu menyebut awal hitungan dan konsekuensi yang benar.
- [ ] Tidak ada janji otomatis, durasi, kompensasi, atau kanal pesan yang tidak didukung.
- [ ] Pesanan beberapa layanan tetap direpresentasikan sebagai satu pesanan.
- [ ] Label isian, contoh input, status opsional, dan error sesuai validasi sebenarnya.
- [ ] Nada sesuai emosi pengguna; pesan masalah tidak bercanda atau menyalahkan.
- [ ] Copy demo tetap menjelaskan simulasi/lokal saat informasi itu relevan.
- [ ] Tidak ada kalimat mubazir atau sapaan berulang.
- [ ] Nama aksesibel dan label terlihat tetap selaras.
- [ ] Nama panjang, jumlah besar, nilai kosong, kode pesanan, dan tanggal diuji.
- [ ] Teks diperiksa pada lebar 320–390 px dan pembesaran teks; angka/syarat penting tidak hilang.
- [ ] Saat kode diubah, build dijalankan; tes yang memverifikasi perilaku terkait diperbarui bila perlu.

Untuk pesan kritis, semua cek makna harus lolos sebelum copy disetujui. Target panjang dan keramahan tidak boleh mengalahkan akurasi.

### Evaluasi setelah diterapkan

Gunakan tugas nyata untuk menguji pemahaman: “Kapan perlu bayar?”, “Apakah harga ini sudah final?”, “Apa yang terjadi jika melewati batas antar?”, “Apakah satu layanan siap berarti seluruh pesanan siap?”, dan “Ke mana melihat balasan laporan?”.

Jika ada analitik, amati pengguna yang berhenti pada review, salah memilih jadwal, mengulang pembayaran, atau mencari bantuan karena istilah tidak dipahami. Jangan mengklaim peningkatan konversi hanya karena copy sudah diganti; bandingkan data sebelum/sesudah atau eksperimen yang sesuai.

## 13. Instruksi ringkas untuk penulis/AI

> Tulis copy sisi pengguna LaundryMoe dalam bahasa Indonesia yang akrab, jelas, dan ringkas. Gunakan kamu/kami, istilah kurir, cabang, layanan, pesanan, dan tagihan secara konsisten. Dahulukan fakta dan langkah berikutnya. Ambil kehangatan dan orientasi tindakan dari pola Gojek, lalu sesuaikan dengan konteks laundry. Jaga perbedaan estimasi dan harga final, status perawatan dan pembayaran, serta pesanan dan layanan. Hindari jargon internal, slang berlebihan, humor pada masalah, dan janji yang tidak didukung sistem. Periksa handler, state, aturan bisnis, serta seluruh varian error/empty/sukses sebelum mengusulkan perubahan. Berikan satu rekomendasi utama beserta konteks dan alasan singkat; tandai kebutuhan data bila informasi belum tersedia.
