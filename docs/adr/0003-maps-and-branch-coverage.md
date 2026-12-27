# ADR-0003: Peta Open Source, Pin-First Addressing, dan Cakupan Cabang

- **Status:** Accepted
- **Tanggal:** 2026-11-27

## Konteks

Kebutuhan operasional meliputi: CRUD cabang (awal 4 cabang, bisa ditambah/ubah/arsipkan), pengecekan apakah alamat pelanggan berada dalam cakupan cabang, serta koordinat jemput/antar bagi kurir. Biaya API peta komersial (Google Maps) ingin dihindari.

## Keputusan

1. **Stack peta 100% open source:**
   - Render peta: **MapLibre GL JS** (sudah dipakai di prototype).
   - Tile peta: Mulai dengan OpenFreeMap saat pengembangan; untuk produksi gunakan **Protomaps PMTiles** potongan wilayah Indonesia yang di-host statis di Cloudflare R2 (tanpa tile server tambahan, biaya bandwidth nol di R2).
   - Editor polygon cakupan di workspace admin: **Terra Draw** di atas MapLibre.
   - Query spasial: **PostGIS** (`geography(Point, 4326)` dan `geography(MultiPolygon, 4326)`) di PostgreSQL yang sama.
   - Geocoding: **Opsional / tidak wajib di F1–F5**. Public Nominatim dilarang untuk autocomplete. Self-host Photon butuh RAM tambahan sehingga baru dievaluasi setelah pilot jika memang dibutuhkan.
2. **Pin-first addressing:**
   - Karena data jalan/nomor rumah OSM di Indonesia belum lengkap, **koordinat pin** adalah sumber kebenaran untuk cakupan dan navigasi kurir. Teks alamat, patokan, lantai/unit, dan kontak ditulis manual oleh pelanggan.
   - Alamat tanpa koordinat pin boleh disimpan dengan status `pending_verification`, tetapi tidak dapat dipakai untuk membuat order.
3. **Model cakupan per cabang (Radius dan Polygon):**
   - Setiap cabang memiliki `coverage_type` ∈ `{'radius', 'polygon'}`.
   - `radius`: memakai `ST_DWithin(branch.location, pin, branch.radius_m)`.
   - `polygon`: memakai `ST_Covers(branch.coverage, pin)`.
   - Saat dua atau lebih cabang aktif mencakup titik yang sama, sistem memilih berdasarkan `priority DESC`, lalu jarak terdekat `ST_Distance(branch.location, pin) ASC`.
   - Setiap perubahan cakupan disimpan ke `branch_coverage_versions` (berisi snapshot geometri/radius, alasan, aktor, waktu) dan didahului endpoint `preview` yang menghitung jumlah alamat pelanggan aktif yang terdampak.
   - Order yang sudah dibuat menyimpan `branch_id` dan `coverage_version_id` serta snapshot alamat; edit cakupan atau alamat tidak pernah memindahkan order aktif.

## Konsekuensi

- Tidak ada biaya per-request peta dan tidak ada vendor lock-in.
- Admin cabang dapat memulai cepat dengan radius km, lalu mengganti ke polygon presisi kapan saja tanpa migrasi data.
