# RBAC dinamis dan workspace Asana LaundryMoe

## Keputusan dan hasil

- Satu user dapat memiliki banyak role, berbeda per cabang. Pemberian role selalu pasangan user–role–cabangan; tidak ada perkalian silang role/cabang.
- Staf boleh mengerjakan sekaligus QC jika memiliki kedua permission. QC dan pengemasan juga dapat diberikan ke dua staf berbeda.
- Role lama menjadi template; nama role bukan sumber kewenangan. Akun Owner/System juga memiliki user ID dan grant nyata. Konteks tanpa ID selalu deny.
- UI internal mengikuti pola Asana: sidebar charcoal, halaman putih, tab underlined, kartu status, filter cepat dan drawer aktivitas. Driver tetap mobile serasi pelanggan.

## Mencoba

1. Buka `#owner` pada sesi browser baru atau pilih **Nadia Rahma** di **Pratinjau akun**. Selector adalah alat demo, bukan autentikasi produksi.
2. Pilih cabang. **Semua cabang yang diizinkan** mengagregasikan izin per cabang; bukan grant global.
3. **Role & permission**: buat dari kosong/template/duplikasi, pilih tindakan, lihat prasyarat yang ikut ditambahkan dan pratinjau. Definisi reusable/global hanya diubah pemegang izin organisasi eksplisit.
4. **Pengguna**: buat identitas. Pengguna baru tidak otomatis memperoleh akses.
5. **Penugasan akses**: pilih user, role, dan cabang. Role kedua di cabang lain disimpan pada row grant tersendiri. `*` adalah grant semua cabang eksplisit, bukan teks `all`.
6. **Izin efektif**: pilih user/cabang, lihat izin dan provenance role/grant. Ini hanya baca; tidak mengganti identitas Anda.
7. Pilih user baru dari toolbar untuk mencoba menu/aksi sebenarnya. Role/grant/user nonaktif segera mengubah akses. Pilihan preview akun bertahan pada sessionStorage tab setelah reload.

## Pendukung kerja

- Papan/daftar perjalanan dan produksi dengan filter Semua/Tugas saya/Butuh perhatian, status, layanan, penanggung jawab, tanggal jemput, metode penyerahan, serta pembayaran jika diizinkan.
- Chip aktif, reset dan hitungan hasil; tanggal yang tidak terstruktur tidak diperlakukan sebagai tanggal valid. Pergantian identitas/cabang mereset view-local filters.
- Kartu menyebut staf berizin untuk langkah berikutnya dan menunjukkan jika belum ada staf yang dapat menangani. Hak driver tetap membutuhkan assignment rute.
- Drawer menampilkan nominal hanya dengan `invoices.read`, status transaksi dengan `payments.read`, audit dengan `audit.read`. Eligibility operasional tidak memberikan akses seluruh keuangan.
- QC-only bisa menyimpan lulus/gagal; packing-only memakai hasil QC yang sudah lulus. Rework berulang membutuhkan izin persetujuan.
- Alihkan penanggung jawab layanan/rute melalui command; rute yang sudah berangkat atau barang yang masih dibawa tidak dialihkan secara buta. Pencabutan akses tidak menghapus pekerjaan/custody/history.
- Jika driver tidak bisa mengonfirmasi rute berjalan, cabang dapat menerima paket yang benar-benar tiba kembali dengan alasan dan jumlah sesuai. Kunjungan ditutup sebagai gagal, bukan pengantaran berhasil. Jemput yang barangnya masih pada pelanggan dapat dihentikan dan diatur ulang oleh pemegang izin penjadwalan; kunjungan lama dilepas tanpa menghapus riwayat.
- Keputusan klaim, persetujuan nominal refund dan pencatatan pelaksanaan adalah langkah terpisah. User yang punya kedua izin boleh mengambil keputusan dan persetujuan nominal bersamaan.

## Model dan batas otorisasi

`src/access/types.ts`: InternalUser,AccessRole,RoleAssignment,AccessState. `catalog.ts`:31modul/7kelompok/9domain + permission/prasyarat. `rbac.ts`: additive scoped evaluation,strict permission closure,migration,provenance. `prototype.ts`: application commands/mutation checks. `workflow.ts`: aturan bisnis terpisah dari nama role. `workspace/access/`: UI pengelolaan.

User/role/grant harus aktif. Permission dievaluasi setelah scope matching. Grantor tidak boleh memberikan kemampuan/cabang yang tidak dimiliki. Organization mutations perlu grant`*`. Read dependencies dihitung secara transitif. Penugasan memakai timestamp conflict token; editor role/user juga mendeteksi perubahan snapshot. Audit mencatat user aktif. Public `change` tidak lagi boleh mengubah order,batch,staff,access atauaudit tanpa command domain.

## Lingkup prototype

RBAC ini adalah simulasi kebijakan pada frontend/browser, belum sesi/auth/authorization server. Database, sinkronisasi perangkat, webhook dan private media belum terhubung. State lama dimigrasikan di key yang sama tanpa reset pesanan. Same-origin tabs mendapat perubahan via storage event; belum transactional multi-device concurrency.

Katalog permission bukan klaim bahwa semua fitur dari31modul sudah menjadi backend penuh. Misalnya create-order internal, ekspor kuitansi internal, konfigurasi kebijakan aktif dan pengelolaan infrastruktur masih perlu implementasi lanjutan. Master config global masih sandbox, bukan perubahan layanan/radius/tarif nyata. Perubahan global tersebut ditahan tanpa kewenangan organisasi, meski pemegang akses cabang dapat melihatnya.

Backend modular monolith mendatang tetap mengikuti9domain; identity-access dipisahkan dari workflow dan komunikasi melalui commands/contracts. Prototype ini bukan backend modular monolith atau microservices yang sudah terpasang. Lihat `docs/api/RBAC.md`.

## Riset/desain

`docs/research/asana-rbac/REQUIREMENTS.md`, `SCREEN_MAPPING.md`, `references.json`, `MODULE_CATALOG.md`. Sepuluh gambar high-resolution di `docs/design-references/mobbin-asana-rbac/`.

Mobbin viewer telah diperiksa via Playwright. Ia menampilkan screenshot produk, bukan source Asana. Kode React LaundryMoe direkonstruksi dari referensi; `computed-components.json` menyimpan DOM/CSS hasil implementasi lokal. Tidak mengklaim bundle Mobbin sebagai kode Asana.
