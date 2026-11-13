# Detail pesanan — polish dan verifikasi

## Referensi

Mobbin MCP dipakai untuk mencari dan memeriksa [talabat Order Details](https://mobbin.com/screens/bd832419-3e23-472d-a705-7ef3fbf64ad0), [receipt viewer](https://mobbin.com/screens/27e8d95e-1473-4a8f-8693-c669d95bd96e) dan [summary/support](https://mobbin.com/screens/6fc0be6a-5b8b-4ea4-ab7e-a0bb3997a982).

Dua gambar layout resolusi tinggi disimpan di `docs/design-references/talabat-order-details/`. Analisis/pemetaan lengkap: `docs/research/components/order-details.spec.md`. Nilai CSS adalah adaptasi visual screenshot native, bukan extracted computed CSS.

## Implementasi

- `src/components/OrderDetailsContent.tsx`: identitas layanan/tanggal/nomor, pickup/return, jadwal/kantong, catatan, rincian biaya/discount/total, receipt/payment/help.
- `src/order-details.css`: common inset, identitas compact, separator tipis, metadata sejajar, angka tabular, total strip hangat dan pill actions; scoped hanya pada sheet detail.
- `src/screens/OrderDetail.tsx`: memakai komponen baru dan meneruskan callback serta pengaturan recurring existing.
- `src/main.tsx`: mengimpor stylesheet.

Revisi berdasarkan koreksi pengguna: susunan informasi dikembalikan seperti sebelumnya, dengan tampilan kuitansi putih sederhana. Header hanya nomor pesanan dan tanggal; nama/ilustrasi layanan tidak diulang di header. Rincian fulfillment berupa pasangan label–nilai, tanpa ikon dekoratif. Jika kembali ke alamat yang sama, alamat tidak dicetak berulang; tujuan berbeda tetap menampilkan alamat lengkap/unit/lantai. Jumlah kantong dan catatan tampil langsung.

Nama layanan dan kuantitas berada pada satu baris, dengan angka sejajar kanan. Fee, voucher dan total tersusun berurutan dengan separator putus-putus seperti kuitansi. Invoice lines/discount/total mengikuti snapshot invoice jika tersedia. Berat yang belum diketahui tetap terlihat sebagai layanan yang menunggu timbang; angka total dikenal diberi label subtotal, bukan harga final. Status pembayaran hanya menyebut `Lunas`, tanpa metode. Badge estimasi, panel total berwarna, penjelasan estimasi berulang, dan tombol bantuan tambahan di sheet dihapus.

## Pemeriksaan

- Build TypeScript/Vite/PWA lulus.
- Seluruh **74 tes proyek lulus**.
- `scripts/verify-order-details.mjs`: **enam kelompok QA browser lulus**.
- No horizontal overflow pada320×640,390×844,768×1024,1440×900 dan landscape844×390.
- Contoh sepatu1pasang Rp45.000 + jemput/antar Rp5.000 = Rp50.000 terverifikasi.
- Unknown weight: layanan masih terlihat, subtotal diketahui Rp5.000 dan tidak ditampilkan sebagai charge nol.
- Invoice final + HEMAT10 Rp10.000 menghasilkan Rp40.000; invoice/pay membuka sheet existing.
- Pending memberikan resume; paid menampilkan Lunas tanpa BCA/Virtual Account dan membuka kuitansi.
- Branch return, dua layanan yang masing-masing ditampilkan sekali, alamat panjang berbeda, unit/lantai, multiline note dan recurring settings terverifikasi.
- Escape menutup sheet; tidak ada JavaScript page error.

Screenshot diperiksa secara visual dan disimpan di `docs/design-references/order-details-qa/`, termasuk `01-estimated-shoe-mobile.png`, `02-estimated-320.png`, `02-estimated-1440.png`, `03-unknown-weight.png`, `04-finalized-promo.png`, `05-paid-branch.png`, `06-multiple-long-address-recurring.png`. JSON hasil ada di folder yang sama.

## Menjalankan QA

Dengan Vite/Playwright/Chromium tersedia:

```sh
node scripts/verify-order-details.mjs
```

`PLAYWRIGHT_MODULE` dan `CHROMIUM_PATH` mendukung instalasi QA di luar dependency aplikasi; `APP_URL` default `http://localhost:5173`, `QA_OUTPUT` default `/tmp/opencode/order-details-qa`. Fixture dijalankan dalam browser context terisolasi. Screenshot ditulis sementara lalu disalin setelah selesai agar watcher tidak mengganggu flow.
