# QA Asana / RBAC LaundryMoe

> Role & permission kini menggunakan matriks permission × role dengan tooltip. Kontrak desain serta verifikasi terbaru ada di `../STACKAI_ROLE_MATRIX.md` dan `scripts/verify-role-matrix.mjs`. Catatan di bawah merekam baseline RBAC sebelumnya.

> Halaman Pengguna kini menggunakan registry dan menu tindakan dengan detail ringkas. Lihat `../USERS_WORKSPACE_REDESIGN.md` dan `scripts/verify-users-workspace.mjs` untuk kontrak serta verifikasi terbarunya.

> Halaman Penugasan akses kini memakai status efektif/tidak efektif/dicabut, formulir pengguna–role–cabang dan pratinjau perubahan akses. Lihat `../ACCESS_ASSIGNMENTS_REDESIGN.md` dan `scripts/verify-access-assignments.mjs`.

Untuk revisi visual terbaru yang lebih dekat ke layar Asana, lihat [Asana fidelity QA](../asana-fidelity/QA.md). Kebijakan/flow RBAC tetap diuji melalui script yang sama; screenshot revisi berada di `asana-fidelity-qa/`.

## Hasil final

- Baseline build lulus sebelum perubahan. Final `npm run build` memeriksa TypeScript, Vite dan PWA.
- `npm test`: **19 suite, 163 tes, 0 gagal**. Suite RBAC baru **26 tes** mencakup matching scopes, dependency closure, migrasi, revocation, delegation, command guards, own-QC, separate QC/packing, route assignment, label reprint, tiga pelaku klaim/refund, serta pemulihan rute setelah akses driver dicabut.
- Playwright langsung dengan Chromium:1440/768/390px, semua menu akun demo yang diizinkan. Tidak ada overflow document/main atau pageerror.
- Driver tetap menggunakan mobileworkmode; QC/packing berdasarkanpermission, bukan template role.

## Bukti browser

Script `scripts/verify-asana-rbac.mjs` menggunakan konteks browser baru. Setup booking/pembayaran/assignment awal dilakukan melalui command sebagai fixture, tanpa menyentuh sesi pengguna. Role/user/grant baru dibuat lewat UI; produksi/QC/packing,failed-delivery receipt,jadwalulang,routecomposer/lock/release,driverdelivery dijalankan lewat UI.

Checks:
1. Modul berizin per akun,widths,drawer,filter dan mode driver.
2. Filter status+layanan menghasilkan satu kartu yang tepat,reset mengembalikan hasil.
3. Customrole/user dan dua grant terpisah:produksiPusat/read-onlyBarat. Menu/nominal keuangan tidak bocor ke user operasional.
4. Worker sama mengerjakan+QC+packing saat unpaid;3paket dan rak tersimpan.
5. Assigneddriver,failedvisit retainingcustody,branchreceipt,reschedule,rute baru+lock,physicalrelease,delivery/reload.
6. QC-only menyimpan pass;packer-only mengemas dengan hasil QC lama tanpa kewenangan QC.
7. Rename role tetap berizin. Tab kedua revokegrant; tab pertama segera menghapus menu/action,orderhistory tetap. Akun preview danrevocation survive reload.
8. Driver kehilangan akses saat rute berjalan: cabang menerima seluruh paket yang benar-benar kembali dengan alasan. Kunjungan ditutup sebagai gagal, tidak dipalsukan menjadi berhasil; deadline tetap. Jemput yang belum mengambil barang dapat dihentikan dan dijadwalkan ulang, menjaga custody pelanggan dan tanpa membuat bukti jemput palsu.

Screenshot+DOM/computedCSS hasilimplementasi: `docs/design-references/asana-rbac-qa/`. `computed-components.json` menyimpan kode DOM lokal beserta styles, bukan source Asana. Textartifacts ditulis setelah interaksi selesai supaya watcherVite tidakmerefresh halaman di tengahQA.

## Thermal

`/tmp/opencode/thermal-ticket.test.mjs`: actualQRdecode tigaidentitas,80mmPDF/72mmcontent/4mmmargins,uniquecontainers,actualestimate,escaping,longtext,44px,staleIDs/cancellation,imagefailure,afterprintfallback. Lulus setelah fixtureconcurrentupdate diperbarui supaya tidakmelewati commandguardbaru. Printerfisik danprintbrowsernonChromium belum diuji.

## Referensi visual dan batas ekstraksi

10gambar full-resolution Mobbin disimpan per-site;canonical links di SCREEN_MAPPING/references.json. Viewer screenshot Asana dibuka viaPlaywright(status200);Mobbin DOM/bundle adalah viewer, bukan Asanaapp. `mobbin-viewer-evidence.json` dan `mobbin-viewer-dom.html.txt` merekam batas tersebut.

Kesesuaian:sidebarcharcoal,whitecanvas,underlineviewtabs,softcolumns,compactcards,rightdetails,quickfilters;LaundryMoe logo/red,Inter dan44pxtouch adalah adaptasi yang disengaja. Tidak mengklaim pixel-perfect/sourceCSS asli Asana atau perilaku responsive asli dari screenshot.

## Batas tersisa

RBAC/frontendstate bukan keamanan server. Backendauth,APIhydration,privateevidence,multi-deviceconcurrency dan infrastructure belumterhubung. Masterdata/kebijakan tetap sandbox dan beberapa katalogpermission adalah persiapanfiturlanjutan. Tidak menambahkan microservices/backend baru dalam scope ini. Vite masih mengeluarkan peringatan chunk utama >500kB seperti baseline.
