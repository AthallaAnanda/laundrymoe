# Customer redesign validation

## Completed
- All16 existing routed customer views are restyled (Home, Services, ServiceDetail, Orders, OrderDetail, Booking, Account, Profile, Addresses, AddressForm, Inbox, Claims, Auth, and the three Info variants). Dormant onboarding/subscription components also receive consistent presentation without new routes.
- New shared BrandLogo and typed ArtIcon; all16 imagegen assets delivered as alpha WebP, with original PNGs and prompts preserved. App artwork totals507,040 bytes; local Inter font48,256 bytes, OFL included.
- Customer-only theme; staff components/assets retain their previous identity. Mobile bottom navigation, tablet grids, desktop top navigation and detail/booking sidebars are implemented.
- TypeScript and `npm run build` pass. Production shell includes26 cached paths. `node scripts/pwa.test.mjs`:7 passed,0 failed.
- Asset preview reviewed for composition, coherent colors and transparency. PWA icon dimensions/palette/deterministic SVG rendering verified.
- Static source review corrected transform containment of fixed detail docks, safe-area clearance for booking/address editing, and shell height when the update banner appears. Home uses canonical discounted totals and valid slot selection with minute refresh.

## Browser verification pending
No rendered page screenshots or real interaction results are claimed: local server listening and both Chromium executables are blocked by this sandbox before rendering. Node worker tests simulate browser APIs and do not verify installation or actual browser storage.

On a browser-capable host, check widths390/768/1440 for overflow, nav/header placement, all booking steps/draft reload, service search/filter, active/history orders, pricing approval/rejection, payment sheet, receipt download, address/pin loading and errors, claims, notifications, logout/demo sign-in, focus/Escape/backdrop behavior, device safe areas, reduced motion, PWA update banner and actual offline use. Recheck all five staff roles for visual isolation.

## Typography limitation
Manrope could not be obtained under the network restrictions. Inter Latin variable is bundled as the offline customer font fallback; see FONT_NOTES.md. This is an explicit deviation from the original font choice, not a claim that the screenshot font was identified.

## Follow-up control and copy cleanup
Native number spinners are hidden with Firefox and WebKit appearance rules while number input validation remains available. Directional buttons use text labels, FAQ toggles use Buka/Tutup, and unread notifications use a Baru badge. Decorative dot indicators and middot/em dash separators are removed from presentation. Legacy saved copy is normalized at display boundaries without rewriting stored order or address records. Brand control dots are replaced by short lines, including install icons and downloaded receipts.

## Mobile booking and catalog refinement
Address options now use a single selected border and wrapping content. The new branch matching panel reads the existing coverage result; branch assignment, capacity/cutoff validation and confirmation remain unchanged. Date navigation has its own full-width row, pickup/return choices stack on phones, and step navigation resets scroll. Catalog cards use horizontal icon/content layouts with compact duration/price footers. Production build and PWA worker checks are rerun; browser visual checks remain pending under the environment restriction documented above.

## Review, promo and repeat implementation
The review page now uses the supplied price-first/editable-details layout. Coupon validation runs both in the form and at confirmation. Detail, payment and receipt totals use the capped applied discount. Recurring preferences persist, expose pause/resume/stop, and pre-fill the next booking inside the available window; confirmation transfers the active routine and blocks duplicate continuation. Monthly anchors are retained across shorter months.

Validation commands: `npm run build`, `node scripts/order-options.test.mjs` (6 business-rule checks), `node scripts/pwa.test.mjs` (7 worker checks). Browser rendering and end-to-end touch/focus verification remain pending under the previously documented environment restriction. Future pickups require explicit confirmation; there is no background scheduler.

## Harga final otomatis dan DOKU contract

- Harga final dan invoice terbit setelah inspeksi, langsung masuk antrean perawatan. Persetujuan harga dan pembayaran outlet/manual dihapus untuk pesanan baru.
- Deadline layanan antar 24 jam sejak seluruh layanan siap disimpan sekali. Guard berlaku pada penjadwalan, batch, keberangkatan, dan serah terima. Pembayaran tepat waktu dengan webhook terlambat tetap eligible; pembayaran lewat tenggat mengarah ke pengambilan cabang.
- Tersedia kontrak OpenAPI, client TypeScript dengan validasi respons, fixture pengujian, contoh environment, dan panduan backend. Belum ada backend/sandbox atau transaksi DOKU nyata. API kosong menampilkan pembayaran online belum tersedia tanpa simulasi lunas.
- Migrasi demo menjaga pesanan yang sudah ditolak, invoice lama, dan riwayat pembayaran; bukti manual tertunda diarsipkan dan tidak dianggap lunas.
- `npm test`: 35 subtests lulus pada lima file (pembayaran, tracking phases, courier tracking, promo/repeat booking, dan PWA). Runner memanggil file langsung untuk menghindari keterbatasan transport child test runner pada lingkungan ini.
- `npm run build`: lulus. Pemeriksaan visual/interaksi browser tetap belum tersedia karena batas Chromium/local sockets yang tercatat pada PWA_QA.md. Kelulusan unit test bukan bukti transaksi DOKU atau screenshot review.
