# Harga final, invoice, dan pembayaran DOKU

Status: kontrak API dan integrasi client tersedia. Backend, kredensial, transaksi sandbox, webhook receiver, dan scheduler belum diimplementasikan.

## Alur yang berlaku

Booking memakai estimasi. Setelah inspeksi aktual, operator menerbitkan invoice dan pesanan masuk tahap perawatan dalam satu operasi. Pelanggan tidak menyetujui atau menolak harga. Pembayaran dapat dilakukan selama pencucian; pekerjaan tidak menunggu pembayaran.

Setelah seluruh layanan lolos QC dan dikemas, simpan `readyAt` dan `deliveryPaymentDeadline = readyAt + 24 jam` sekali. Pembayaran lunas membuka penjadwalan antar. Jika belum lunas saat tenggat, layanan antar gugur, tetapi invoice tetap dapat dibayar untuk pengambilan di cabang. Pembayaran lewat tenggat tidak memulihkan layanan antar dan tidak mengubah nominal atau membuat refund otomatis. Pesanan tidak dibatalkan karena terlambat membayar. Pilihan ambil di cabang sejak awal tidak memiliki countdown layanan antar.

Untuk callback terlambat, waktu penyelesaian transaksi sah DOKU menjadi acuan, bukan waktu webhook diterima. `paidAt <= deliveryPaymentDeadline` mempertahankan kelayakan antar, termasuk mengoreksi penandaan kedaluwarsa sementara. Pending checkout bukan pembayaran. Pengiriman tetap menunggu server memverifikasi sukses.

## Kontrak

Sumber kontrak: [payments.openapi.json](payments.openapi.json), tipe [contracts.ts](../../src/payments/contracts.ts), dan contoh [payment-fixtures.json](payment-fixtures.json). Nilai contoh bukan transaksi dan tidak digunakan sebagai respons jaringan dalam aplikasi.

| Endpoint | Tujuan |
| --- | --- |
| `POST /api/orders/{orderId}/finalize-inspection` | Kuantitas aktual dan referensi bukti inspeksi; server menghitung tarif, biaya, promo, invoice, dan antrean produksi |
| `POST /api/orders/{orderId}/ready` | Memvalidasi seluruh job telah dikemas dan menetapkan tenggat sekali |
| `GET /api/orders/{orderId}/invoice` | Membaca invoice final yang diterbitkan server |
| `POST /api/orders/{orderId}/checkout` | Membuat atau memakai kembali checkout DOKU untuk invoice aktif |
| `GET /api/orders/{orderId}/payment` | Membaca hasil pembayaran, waktu transaksi, dan kelayakan antar |
| `POST /api/payments/doku/notifications` | Menerima notifikasi DOKU pada backend saja |

Semua mutasi pelanggan/operator memerlukan `Idempotency-Key`. Gunakan kembali key saat request timeout dan hasil belum diketahui. Server menyimpan attempt sebelum memanggil provider dan menahan pembuatan attempt lain sampai status sebelumnya diketahui. Referensi transaksi ke DOKU berupa alfanumerik unik maksimum 30 karakter; berbeda dari nomor invoice tampilan. Sesi checkout dapat kedaluwarsa sebelum atau setelah tenggat layanan antar. Kedaluwarsa sesi bukan pembatalan invoice. Checkout pengganti untuk invoice yang sama tetap dapat digunakan sesudah layanan antar gugur.

Nominal IDR berupa integer. Server menghitung setiap baris `round(qty * price)`, subtotal, promo sesuai snapshot aturan, dan total. Browser tidak mengirim nominal checkout. Invoice final tidak dapat diedit melalui patch pesanan biasa. Koreksi tagihan memerlukan alur server terpisah yang diaudit, di luar perubahan ini.

## Integrasi backend mendatang

1. Implementasikan endpoint sesuai kontrak menggunakan penyimpanan transaksi server. Hidrasikan pesanan/invoice produksi ke PWA; jangan mengirim invoice `demo-invoice-*` dari localStorage sebagai tagihan nyata. Hubungkan finalisasi inspeksi dan kesiapan operator ke client API menggantikan operasi demo lokal.
2. Terapkan autentikasi sesi HttpOnly/Secure/SameSite=Strict, pemeriksaan Origin untuk mutasi, serta otorisasi kepemilikan/cabang/peran. Pemilih peran prototype tidak memberi otorisasi server. Jika frontend berbeda origin, gunakan daftar origin eksplisit dan kredensial dengan perlindungan CSRF yang sesuai; jangan memakai wildcard.
3. Buat DOKU Checkout di server. Merchant secret hanya di environment server. Gunakan signature sesuai dokumentasi provider. Kembalikan URL HTTPS milik DOKU dan expiry yang valid. Pengaturan metode pembayaran mengikuti kanal aktif akun merchant.
4. Validasi webhook dari raw body, signature, merchant, referensi attempt, nominal, dan invoice. Deduplicate event serta receipt dalam transaksi database. SUCCESS tidak boleh diturunkan oleh PENDING/FAILED/EXPIRED. Nominal/referensi tidak cocok masuk antrean rekonsiliasi tanpa melunasi invoice. Acknowledge setelah penerimaan durable; periksa ulang transaksi timeout melalui API status DOKU.
5. Jalankan evaluasi tenggat dan rekonsiliasi pada server meskipun browser tutup. Periksa ulang kelayakan saat jadwal antar dibuat, batch dikunci, kurir berangkat, dan serah terima. Simpan notifikasi invoice terbit, cucian siap beserta tenggat, pembayaran berhasil, dan layanan antar gugur dengan deduplikasi. PWA hanya menyegarkan tampilan waktu; bukan scheduler bisnis.
6. Isi `VITE_PAYMENT_API_BASE_URL` dengan base API, misalnya `/api`, setelah backend dan hidrasi tersedia. PWA mengambil status saat detail dibuka, kembali fokus/online, dan setiap 15 detik. Set return URL ke `APP_URL?paymentOrder=ORDER_ID#customer` untuk membuka kembali detail pesanan milik pelanggan; query redirect tidak pernah menjadi sumber status lunas. Respons invoice/pembayaran harus `Cache-Control: no-store`; service worker mengecualikan `/api/`.

Client API tetap menampilkan kondisi tidak tersedia bila base API kosong. Untuk validasi prototype, UI kini membuka simulasi lokal terpisah di `src/payments/demo.ts` khusus invoice `demo-invoice-*`. Pilihan QRIS/VA BCA/VA Mandiri menyediakan hasil berhasil, gagal, kedaluwarsa, dan coba ulang. Sesi pending dapat dilanjutkan selama 15 menit. Pembayaran berhasil mencatat nominal invoice, waktu, metode, kuitansi `DEMO-DOKU-*`, notifikasi, dan audit; sumbernya `demo`, bukan `doku`. Ilustrasi QR dan nomor VA demo tidak melakukan pembayaran. Simulasi mengikuti tenggat layanan antar yang sama dan tidak menerima invoice server. Saat base API terisi, simulasi dinonaktifkan dan alur API digunakan.

## Migrasi prototype

Data browser tetap memakai storage key lama agar alamat, draft, dan pesanan tidak hilang. `approved` menjadi `finalized`. Pesanan `awaiting_approval` dengan rincian final masuk perawatan; yang belum punya rincian dikembalikan ke pemeriksaan. Pesanan yang sudah ditolak/dibatalkan tidak dimasukkan ke produksi. Bukti manual tertunda diarsipkan sebagai `legacyPayment` dan status menjadi belum bayar. Receipt lama yang sudah lunas tetap bersumber `legacy`, bukan diklaim sebagai DOKU. Timestamp kesiapan lama dihitung sekali dari usia demo dan disimpan, sehingga reload tidak memperpanjang batas waktu.

## Referensi provider

- [DOKU Checkout backend integration](https://developers.doku.com/accept-payments/doku-checkout/integration-guide/backend-integration)
- [DOKU notification payloads](https://developers.doku.com/get-started-with-doku-api/notification/http-notification-sample-non-snap)
- [DOKU signature verification](https://developers.doku.com/get-started-with-doku-api/signature-component/non-snap/signature-component-from-request-header)
- [DOKU check status](https://developers.doku.com/get-started-with-doku-api/check-status-api/non-snap)
