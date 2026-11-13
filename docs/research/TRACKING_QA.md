# Lacak pesanan — polish talabat → LaundryMoe

## Analisis dan tahap rekonstruksi

Screen yang persis sama dengan gambar pengguna ditemukan melalui Mobbin MCP: [talabat — preparing order](https://mobbin.com/screens/0eb2fefe-f270-43a1-a94c-1fdde2701e65).

Lima referensi diperiksa dan diunduh dari URL gambar MCP ke `docs/design-references/talabat-tracking/`: preparing, placed, peta kurir aktif, sheet perjalanan, dan selesai. Referensi lengkap/citation ada di `sources.json` serta `docs/research/components/tracking.spec.md`.

Tahap kode referensi sebelum adaptasi tersedia di `docs/design-references/talabat-tracking/reconstruction.html`, dengan screenshot `reconstruction.png`. Rekonstruksi memakai susunan dan teks talabat, orange, aset merchant/kurir/reward/pattern yang dipotong dari gambar MCP, serta sheet perjalanan yang bisa dibuka. Ikon progres pada HTML studi adalah placeholder struktural; aplikasi LaundryMoe memakai Lucide dan ilustrasi laundry lokal. Screenshot aplikasi native tidak menyediakan computed CSS atau perilaku animasi asal, sehingga nilai styling adalah hasil adaptasi visual.

Analisis utama: breathing room header, hierarki waktu/progres/status/penjelasan, node/rail progres, identitas kurir dalam baris terbuka, ritme panel peach, tujuan pengantaran terbuka, sheet perjalanan, peralihan hero menjadi peta, serta state sukses yang berbeda. Perbandingan lebih rinci dan pemetaan bisnis ditulis dalam spec.

## Implementasi

File utama:
- `src/screens/OrderDetail.tsx`: komposisi hero, kontak, tagihan/konteks, tujuan, action footer dan sheet existing.
- `src/components/OrderTracking.tsx`: hero, kontak, tujuan, banner tagihan, perawatan, peta dan perjalanan.
- `src/components/TrackingProgress.tsx`: progres lima fase berlabel, rail tersegmentasi, penanda fase aktif/done/upcoming/paused.
- `src/tracking.css`: pola laundry, wave, spacing/typography, banner peach, state selesai/exception, responsive dan overlay peta.
- `src/components/CourierMap.tsx`: class eksplisit kanvas untuk menjaga posisi absolut ketika CSS MapLibre dimuat asynchronous.
- `src/main.tsx`: import stylesheet tracking.

Warna utama merah LaundryMoe `#e60023`; pendukung peach/oranye/kuning. Selesai memakai hero peach terang dan tanda sukses, bukan hero merah proses. Exception memakai latar netral hangat dengan judul perhatian. Tidak ada logo LaundryMoe baru pada hero/receipt tracking, sesuai desain existing; gambar identitas di kartu adalah ilustrasi layanan.

## Pemetaan proses bisnis

- Waktu berasal dari slot pickup, estimasi care, atau slot delivery yang benar. Tidak ada ETA menit/punctuality yang dibuat.
- Progres mengikuti lima fase nyata: Jemput → Periksa → Rawat → Serahkan → Selesai. Detail sheet mempertahankan semua tahap operasional, timestamp yang tersedia dan perbedaan done/current/upcoming.
- Kurir nyata diambil dari batch terkunci aktif terlebih dahulu, kemudian assignment pesanan. Nama/telepon hanya berasal dari data yang tersedia; tombol bantuan membuka bantuan existing. Saat selesai, exception atau siap diambil di cabang, kontak utama menjadi cabang.
- Panel reward talabat menjadi tagihan final/hasil pemeriksaan atau banner tahap sebelum invoice terbit. Perawatan bisa berlangsung sebelum pembayaran; pembayaran belum muncul sebelum invoice.
- Deadline 24 jam dihitung sejak cucian siap. Jika layanan antar gugur, tujuan efektif dan tindakan menjadi ambil di cabang. Pembayaran pending, kedaluwarsa/gagal, paid dan receipt memiliki tampilan yang sesuai.
- Method change hanya tahap siap yang valid; reschedule hanya keadaan yang memang dapat diedit. Penjadwalan antar/kode ambil memakai pemeriksaan pembayaran dan aturan existing.
- Map hanya saat pickup aktif atau delivery paid aktif, bukan saat care/complete/exception. Lokasi pickup tidak digunakan untuk delivery.
- Cancellation, failed pickup/delivery dan rejected-price return mengganti progres normal dengan state perhatian/tindakan yang sesuai.
- Reorder, klaim/escalation dan recurring memakai alur yang sudah ada.

## Hasil verifikasi

- `npm run build`: **lulus** TypeScript, Vite dan cache PWA.
- `npm test`: **74 tes lulus**.
- `scripts/verify-tracking.mjs`: **11 kelompok pemeriksaan browser lulus**, tanpa JavaScript page error.
- Tidak ada overflow horizontal/gambar rusak pada 320×640, 390×844, 768×1024, 1440×900 dan landscape844×390.
- Footer tetap dapat diakses dan tidak menyembunyikan tindakan/konten terakhir.
- Hero/journey, invoice, pay, help, schedule, method change, pickup code, receipt, claim dan reorder diperiksa.
- Scheduled, collected, inspection, care, pending/expired checkout, ready-unpaid, expired-delivery, paid-branch, scheduled delivery, live pickup, live delivery, complete dan lima exception diperiksa.
- Enam layanan serta alamat panjang diuji pada empat ukuran viewport.
- Peta MapLibre nyata berhasil dimuat. Posisi kanvas absolut dan tinggi >400px diperiksa setelah stylesheet/library asynchronous; marker live dan stale diuji.
- Provider peta sengaja dibuat gagal dalam konteks QA: status pesanan tetap terbaca, fallback tampil, retry berhasil memuat kembali peta nyata.
- Tidak ada bocoran koordinat leg pickup ke delivery.
- Tombol telephone hanya muncul ketika fixture memiliki kontak; default tanpa nomor memakai bantuan.

Screenshot diperiksa secara visual terhadap referensi (mobile, desktop, map, journey, completion, exceptions dan alamat panjang). Bukti dan JSON berada di `docs/design-references/tracking-qa/`, antara lain:
- `01-care-mobile.png`, `02-care-320.png`, `02-care-1440.png`
- `03-journey-mobile.png`
- `06-inspecting.png`, `08-ready-unpaid.png`, `09-delivery-expired.png`
- `11-pickup-live-map.png`, `12-delivery-map.png`
- `13-complete.png`, `14-cancelled.png`, `18-delivery-failed.png`
- `19-long-address-and-services.png`, `20-map-no-pin.png`, `21-map-network-fallback.png`

Perbedaan desain yang disengaja: lima fase laundry berlabel alih-alih empat ikon makanan, waktu care yang bisa berupa hari/tanggal, banner invoice alih-alih reward/promo makanan, tindakan operasional LaundryMoe dan shell PWA520px pada desktop. Tidak ada backend/aturan workflow atau kebijakan pembayaran yang diganti oleh perubahan visual.

## Polish alamat dan jadwal penjemputan

Section tujuan kini memakai kartu putih dengan garis tepi tipis, ikon pin pada bidang peach, serta label/nama/alamat yang sejajar. Tombol `Ubah jadwal` dipindahkan ke panel jadwal yang menampilkan tanggal dan jam terpisah. Catatan memakai summary berikon dan chevron, dengan isi berbidang lembut ketika dibuka. Pada320px tombol jadwal berpindah baris agar teks tetap terbaca.

Build dan QA tracking lulus kembali, termasuk pembukaan/penutupan catatan, reschedule, panel jadwal320px, tujuan cabang/delivery dan alamat panjang. Close-up: `docs/design-references/tracking-qa/22-pickup-details-polish.png` dan `23-pickup-notes-open.png`.

## Menjalankan ulang

Jalankan `npm run dev`, lalu dengan Playwright/Chromium tersedia:

```sh
node scripts/verify-tracking.mjs
```

Gunakan `PLAYWRIGHT_MODULE`/`CHROMIUM_PATH` bila modul dan browser berada di luar dependency aplikasi. `APP_URL` default `http://localhost:5173`; `QA_OUTPUT` default `/tmp/opencode/tracking-qa`.

Fixture visual ditulis dalam browser context terisolasi dan mengirim storage event untuk menyinkronkan state ke UI (termasuk ketika Vite menggunakan URL modul dengan timestamp). Data browser pengguna tidak diubah oleh script. Screenshot ditulis sementara lalu disalin setelah selesai agar tidak mengganggu watcher saat flow berlangsung. Mobbin MCP digunakan untuk pencarian/gambar; QA memakai Playwright dengan Chromium lokal karena executable yang dicari browser MCP tidak tersedia.
