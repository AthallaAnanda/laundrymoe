# Katalog modul dan permission implementasi

Sumber: src/access/catalog.ts. 31 modul, 99 permission, 7 kelompok, 9 domain arsitektur.

Katalog hak akses mencakup tindakan yang sudah ada dan permission yang disiapkan untuk pengembangan berikutnya. Permission tidak menciptakan fitur backend yang belum tersedia. Data induk/kebijakan/infrastruktur masih mengikuti scope prototype.

## Pesanan (orders)
Kelompok: Pemenuhan pesanan · Domain: Laundry Fulfillment
Identitas dan perjalanan pesanan

| Permission | Label | Prasyarat | Cakupan khusus |
|---|---|---|---|
| orders.read | Lihat | — | Cabang / grant eksplisit |
| orders.create | Buat pesanan internal | orders.read | Cabang / grant eksplisit |
| orders.update | Ubah detail yang diizinkan | orders.read | Cabang / grant eksplisit |
| orders.cancel | Batalkan sesuai aturan | orders.read | Cabang / grant eksplisit |

## Penerimaan kantong (intake)
Kelompok: Pemenuhan pesanan · Domain: Laundry Fulfillment
Jumlah fisik dan selisih penerimaan

| Permission | Label | Prasyarat | Cakupan khusus |
|---|---|---|---|
| intake.read | Lihat | orders.read | Cabang / grant eksplisit |
| intake.receive | Terima kantong | intake.read, orders.read | Cabang / grant eksplisit |
| intake.resolve | Putuskan selisih | intake.read, orders.read | Cabang / grant eksplisit |

## Inspeksi (inspection)
Kelompok: Pemenuhan pesanan · Domain: Laundry Fulfillment
Kondisi dan kuantitas aktual

| Permission | Label | Prasyarat | Cakupan khusus |
|---|---|---|---|
| inspection.read | Lihat | orders.read | Cabang / grant eksplisit |
| inspection.update | Catat pemeriksaan | inspection.read, orders.read | Cabang / grant eksplisit |
| inspection.finalize | Finalisasi & terbitkan invoice | inspection.update | Cabang / grant eksplisit |

## Produksi (production)
Kelompok: Pemenuhan pesanan · Domain: Laundry Fulfillment
Pekerjaan layanan ringkas

| Permission | Label | Prasyarat | Cakupan khusus |
|---|---|---|---|
| production.read | Lihat | orders.read | Cabang / grant eksplisit |
| production.start | Mulai pekerjaan | production.read, orders.read | Cabang / grant eksplisit |
| production.complete | Selesaikan pekerjaan | production.read, orders.read | Cabang / grant eksplisit |
| production.assign | Atur penanggung jawab | production.read, orders.read | Cabang / grant eksplisit |

## Quality Control (qc)
Kelompok: Pemenuhan pesanan · Domain: Laundry Fulfillment
Hasil lulus/gagal tiap percobaan

| Permission | Label | Prasyarat | Cakupan khusus |
|---|---|---|---|
| qc.read | Lihat | orders.read, production.read | Cabang / grant eksplisit |
| qc.inspect | Periksa & catat QC | qc.read, production.read, orders.read | Cabang / grant eksplisit |
| qc.rework | Kirim hasil QC gagal untuk diperbaiki | qc.read, production.read, orders.read | Cabang / grant eksplisit |
| qc.approve_rework | Setujui perbaikan berulang | qc.read, production.read, orders.read | Cabang / grant eksplisit |

## Pengemasan & penyimpanan (packing)
Kelompok: Pemenuhan pesanan · Domain: Laundry Fulfillment
Paket akhir dan lokasi rak

| Permission | Label | Prasyarat | Cakupan khusus |
|---|---|---|---|
| packing.read | Lihat | orders.read, production.read | Cabang / grant eksplisit |
| packing.confirm | Konfirmasi pengemasan | packing.read, qc.read, production.read, orders.read | Cabang / grant eksplisit |
| packing.update | Ubah lokasi penyimpanan | packing.read, orders.read | Cabang / grant eksplisit |

## Jadwal & kapasitas (scheduling)
Kelompok: Pemenuhan pesanan · Domain: Logistics
Slot dan penjadwalan kunjungan

| Permission | Label | Prasyarat | Cakupan khusus |
|---|---|---|---|
| scheduling.read | Lihat | — | Cabang / grant eksplisit |
| scheduling.update | Kelola slot / kapasitas | scheduling.read | Cabang / grant eksplisit |
| scheduling.pickup | Atur ulang penjemputan | scheduling.read, orders.read | Cabang / grant eksplisit |
| scheduling.delivery | Jadwalkan / ubah pengantaran | scheduling.read, orders.read | Cabang / grant eksplisit |

## Rute & penugasan (dispatch)
Kelompok: Pemenuhan pesanan · Domain: Logistics
Rute, urutan, dan driver

| Permission | Label | Prasyarat | Cakupan khusus |
|---|---|---|---|
| dispatch.read | Lihat | orders.read | Cabang / grant eksplisit |
| dispatch.create | Buat draft rute | dispatch.read, scheduling.read, orders.read | Cabang / grant eksplisit |
| dispatch.update | Ubah urutan / penugasan | dispatch.read, orders.read | Cabang / grant eksplisit |
| dispatch.lock | Kunci rute | dispatch.read, orders.read | Cabang / grant eksplisit |
| dispatch.cancel | Batalkan rute | dispatch.read, orders.read | Cabang / grant eksplisit |

## Kunjungan driver (visits)
Kelompok: Pemenuhan pesanan · Domain: Logistics
Pelaksanaan kunjungan yang ditugaskan

| Permission | Label | Prasyarat | Cakupan khusus |
|---|---|---|---|
| visits.read | Lihat kunjungan sendiri | — | Cabang / grant eksplisit |
| visits.read_all | Lihat semua kunjungan | visits.read | Cabang / grant eksplisit |
| visits.execute | Mulai / konfirmasi kunjungan sendiri | visits.read | Cabang / grant eksplisit |
| visits.fail | Catat kunjungan gagal sendiri | visits.execute | Cabang / grant eksplisit |

## Serah-terima paket (handover)
Kelompok: Pemenuhan pesanan · Domain: Laundry Fulfillment
Custody pelepasan, kembali dan penyerahan

| Permission | Label | Prasyarat | Cakupan khusus |
|---|---|---|---|
| handover.read | Lihat | orders.read | Cabang / grant eksplisit |
| handover.release | Serahkan paket ke driver | handover.read, orders.read | Cabang / grant eksplisit |
| handover.return | Terima / tarik kembali paket | handover.read, orders.read | Cabang / grant eksplisit |
| handover.branch | Konfirmasi pengambilan cabang | handover.read, orders.read | Cabang / grant eksplisit |

## Label kantong & paket (labels)
Kelompok: Pemenuhan pesanan · Domain: Laundry Fulfillment
Tiket thermal dan QR identitas

| Permission | Label | Prasyarat | Cakupan khusus |
|---|---|---|---|
| labels.read | Lihat | orders.read | Cabang / grant eksplisit |
| labels.print | Cetak label | labels.read, orders.read | Cabang / grant eksplisit |
| labels.reprint | Cetak ulang label | labels.print | Cabang / grant eksplisit |

## Invoice & kuitansi (invoices)
Kelompok: Keuangan · Domain: Finance
Rincian nominal dan dokumen

| Permission | Label | Prasyarat | Cakupan khusus |
|---|---|---|---|
| invoices.read | Lihat | — | Cabang / grant eksplisit |
| invoices.export | Unduh / cetak dokumen | invoices.read | Cabang / grant eksplisit |

## Pembayaran (payments)
Kelompok: Keuangan · Domain: Finance
Transaksi terverifikasi, bukan manual lunas

| Permission | Label | Prasyarat | Cakupan khusus |
|---|---|---|---|
| payments.read | Lihat | — | Cabang / grant eksplisit |

## Rekonsiliasi (reconciliation)
Kelompok: Keuangan · Domain: Finance
Pencocokan referensi dan nominal

| Permission | Label | Prasyarat | Cakupan khusus |
|---|---|---|---|
| reconciliation.read | Lihat | — | Cabang / grant eksplisit |
| reconciliation.update | Catat / koreksi pencocokan | reconciliation.read, invoices.read | Cabang / grant eksplisit |

## Refund (refunds)
Kelompok: Keuangan · Domain: Finance
Usulan dan pelaksanaan kompensasi

| Permission | Label | Prasyarat | Cakupan khusus |
|---|---|---|---|
| refunds.read | Lihat | — | Cabang / grant eksplisit |
| refunds.propose | Ajukan nominal | refunds.read, claims.read | Cabang / grant eksplisit |
| refunds.approve | Setujui / tolak refund | refunds.read, claims.read | Cabang / grant eksplisit |
| refunds.record | Catat bukti pelaksanaan | refunds.read, claims.read | Cabang / grant eksplisit |

## Bantuan & laporan (support)
Kelompok: Layanan pelanggan · Domain: Customer Support
Percakapan dan kendala pelanggan

| Permission | Label | Prasyarat | Cakupan khusus |
|---|---|---|---|
| support.read | Lihat | — | Cabang / grant eksplisit |
| support.update | Tanggapi / selesaikan laporan | support.read | Cabang / grant eksplisit |

## Klaim (claims)
Kelompok: Layanan pelanggan · Domain: Customer Support
Investigasi dan keputusan klaim

| Permission | Label | Prasyarat | Cakupan khusus |
|---|---|---|---|
| claims.read | Lihat | — | Cabang / grant eksplisit |
| claims.investigate | Investigasi / minta informasi | claims.read | Cabang / grant eksplisit |
| claims.escalate | Eskalasi klaim | claims.read | Cabang / grant eksplisit |
| claims.decide | Setujui / tolak klaim | claims.read | Cabang / grant eksplisit |

## Cabang & cakupan (branches)
Kelompok: Data induk & kebijakan · Domain: Catalog & Configuration
Konfigurasi cabang demo

| Permission | Label | Prasyarat | Cakupan khusus |
|---|---|---|---|
| branches.read | Lihat | — | Cabang / grant eksplisit |
| branches.create | Buat | branches.read | Cabang / grant eksplisit |
| branches.update | Ubah | branches.read | Cabang / grant eksplisit |
| branches.archive | Arsipkan / aktifkan | branches.read | Cabang / grant eksplisit |

## Katalog layanan (services)
Kelompok: Data induk & kebijakan · Domain: Catalog & Configuration
Definisi dan ketersediaan layanan

| Permission | Label | Prasyarat | Cakupan khusus |
|---|---|---|---|
| services.read | Lihat | — | Cabang / grant eksplisit |
| services.create | Buat | services.read | Cabang / grant eksplisit |
| services.update | Ubah | services.read | Cabang / grant eksplisit |
| services.archive | Arsipkan / aktifkan | services.read | Cabang / grant eksplisit |

## Tarif, biaya & promo (pricing)
Kelompok: Data induk & kebijakan · Domain: Catalog & Configuration
Tarif snapshot / konfigurasi sandbox

| Permission | Label | Prasyarat | Cakupan khusus |
|---|---|---|---|
| pricing.read | Lihat | — | Cabang / grant eksplisit |
| pricing.create | Buat | pricing.read | Cabang / grant eksplisit |
| pricing.update | Ubah | pricing.read | Cabang / grant eksplisit |
| pricing.archive | Arsipkan / aktifkan | pricing.read | Cabang / grant eksplisit |

## Armada (fleet)
Kelompok: Data induk & kebijakan · Domain: Catalog & Configuration
Kendaraan dan kapasitas

| Permission | Label | Prasyarat | Cakupan khusus |
|---|---|---|---|
| fleet.read | Lihat | — | Cabang / grant eksplisit |
| fleet.create | Buat | fleet.read | Cabang / grant eksplisit |
| fleet.update | Ubah | fleet.read | Cabang / grant eksplisit |
| fleet.archive | Arsipkan / aktifkan | fleet.read | Cabang / grant eksplisit |

## Kebijakan & standar (policies)
Kelompok: Data induk & kebijakan · Domain: Catalog & Configuration
Parameter dan checklist demo

| Permission | Label | Prasyarat | Cakupan khusus |
|---|---|---|---|
| policies.read | Lihat | — | Cabang / grant eksplisit |
| policies.update | Kelola kebijakan / checklist | policies.read | Cabang / grant eksplisit |

## Template komunikasi (templates)
Kelompok: Data induk & kebijakan · Domain: Catalog & Configuration
Template notifikasi

| Permission | Label | Prasyarat | Cakupan khusus |
|---|---|---|---|
| templates.read | Lihat | — | Cabang / grant eksplisit |
| templates.create | Buat | templates.read | Cabang / grant eksplisit |
| templates.update | Ubah | templates.read | Cabang / grant eksplisit |
| templates.archive | Arsipkan / aktifkan | templates.read | Cabang / grant eksplisit |

## Pengguna internal (users)
Kelompok: Pengguna & akses · Domain: Identity & Access
Identitas staf, terpisah dari grant

| Permission | Label | Prasyarat | Cakupan khusus |
|---|---|---|---|
| users.read | Lihat | — | Cabang / grant eksplisit |
| users.create | Buat pengguna | users.read | Cabang / grant eksplisit |
| users.update | Ubah identitas | users.read | Cabang / grant eksplisit |
| users.archive | Aktifkan / nonaktifkan | users.read | Cabang / grant eksplisit |

## Role & permission (roles)
Kelompok: Pengguna & akses · Domain: Identity & Access
Definisi izin reusable

| Permission | Label | Prasyarat | Cakupan khusus |
|---|---|---|---|
| roles.read | Lihat | — | Cabang / grant eksplisit |
| roles.create | Buat / duplikasi role | roles.read | Organisasi eksplisit (*) |
| roles.update | Ubah permission / nama | roles.read | Organisasi eksplisit (*) |
| roles.archive | Aktifkan / nonaktifkan role | roles.read | Organisasi eksplisit (*) |

## Penugasan akses (access)
Kelompok: Pengguna & akses · Domain: Identity & Access
Pasangan user-role-cabang

| Permission | Label | Prasyarat | Cakupan khusus |
|---|---|---|---|
| access.read | Lihat | users.read, roles.read | Cabang / grant eksplisit |
| access.assign | Berikan / ubah / cabut role | access.read, users.read, roles.read | Cabang / grant eksplisit |

## Laporan & analitik (reports)
Kelompok: Pelaporan & aktivitas · Domain: Reporting
Agregat scoped operasional/keuangan

| Permission | Label | Prasyarat | Cakupan khusus |
|---|---|---|---|
| reports.read | Lihat | — | Cabang / grant eksplisit |
| reports.finance | Lihat laporan keuangan | reports.read, invoices.read | Cabang / grant eksplisit |
| reports.export | Ekspor laporan | reports.read | Cabang / grant eksplisit |

## Audit aktivitas (audit)
Kelompok: Pelaporan & aktivitas · Domain: Audit
Riwayat tindakan append-only

| Permission | Label | Prasyarat | Cakupan khusus |
|---|---|---|---|
| audit.read | Lihat | — | Cabang / grant eksplisit |
| audit.export | Ekspor audit | audit.read | Cabang / grant eksplisit |

## Monitoring & integrasi (monitoring)
Kelompok: Pengelolaan sistem · Domain: Platform Operations
Status integrasi prototype

| Permission | Label | Prasyarat | Cakupan khusus |
|---|---|---|---|
| monitoring.read | Lihat | — | Cabang / grant eksplisit |

## Insiden sistem (incidents)
Kelompok: Pengelolaan sistem · Domain: Platform Operations
Gangguan dan progres penanganan

| Permission | Label | Prasyarat | Cakupan khusus |
|---|---|---|---|
| incidents.read | Lihat | — | Cabang / grant eksplisit |
| incidents.create | Catat insiden | incidents.read | Organisasi eksplisit (*) |
| incidents.update | Perbarui penanganan | incidents.read | Organisasi eksplisit (*) |

## Kesiapan, pemulihan & rilis (readiness)
Kelompok: Pengelolaan sistem · Domain: Platform Operations
Checklist, bukan eksekusi infrastruktur

| Permission | Label | Prasyarat | Cakupan khusus |
|---|---|---|---|
| readiness.read | Lihat | — | Cabang / grant eksplisit |
| readiness.update | Kelola checklist / bukti | readiness.read | Organisasi eksplisit (*) |
