# Tracking actions — talabat refinement

Reference found through Mobbin MCP: https://mobbin.com/screens/76af8b32-c54d-4f7c-9512-c6214020e907. High-resolution image already saved in `docs/design-references/talabat-cancellation/02-order-summary.webp`.

Visible pattern: Support and Cancel Order as open, full-width rows, leading icons, trailing chevrons, subtle separators. No stacked boxed button groups. Adapt native screenshot hierarchy; do not claim extracted computed CSS.

Remove the Ubah pesanan accordion and duplicate schedule action. Keep Ubah jadwal only alongside the actual pickup schedule in TrackingDestination. Bottom actions become a single flat group: optional editable Catatan pesanan, Detail pesanan, Rincian perjalanan, and eligible-stage cancellation with existing cutoff caption/disabled rules.

Targets: OrderDetail.tsx, tracking.css, cancellation.css. Common20px gutter, row58px minimum, icons19px, label14px, no surrounding card/columns. Destructive row uses LaundryMoe red; cutoff caption11px aligned to the label. At320px use16px gutter. Native buttons and existing sheets/callbacks; note editor reloads the current persisted note on opening.

QA: exactly one Ubah jadwal when editable, working schedule sheet, note save/reopen, detail/journey sheet and cancellation; correct disabled cancellation after cutoff; no overflow/hidden final rows across320/390/768/1440 and landscape.
