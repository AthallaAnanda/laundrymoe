# Pembayaran & rekonsiliasi — Asana-inspired finance workspace

## Reference-first method
Mobbin was searched before editing. Reviewed references:
- [Asana property-column list](https://mobbin.com/screens/51306f13-9292-4de9-bed2-b5720e39d0a0): concise identity cells, status groups and task properties.
- [Asana grouped project list](https://mobbin.com/screens/200e254a-de84-4654-a14a-270fcc213292): project tabs, thin rules, compact toolbar and collapsible groups.

High-resolution originals, the before capture and QA screenshots are in `docs/design-references/asana-finance/`. These are raster visual references, not original Asana HTML/computed CSS. The implementation reconstructs their hierarchy with existing LaundryMoe workspace components and tokens.

## Before
`Finance.tsx` rendered the same card-contained list for invoice, payment and reconciliation tabs. Search did not include the invoice number despite its placeholder. The reconciliation tab still filtered by payment status rather than matching result. Source amounts were entered but not persisted; reopening defaulted to the invoice amount, making an earlier discrepancy impossible to inspect faithfully.

## Delivered design
- One shared project header with authorized **Invoice / Pembayaran / Rekonsiliasi** views and scope counts. Views remain available for a permitted branch even when empty.
- Invoice table: actual invoice number, customer/order/branch context, issue time, services, final amount and separately authorized payment/matching status.
- Payment table: stored payment state, method/source, receipt reference, payment time and authorized invoice amount. Failed/expired checkout metadata stays distinct from the invoice payment state.
- Reconciliation table: independent pending/discrepancy/matched queues, reference, persisted source amount/difference and matching time/actor. Saved legacy status/reference without an amount is labeled honestly.
- Compact result summary with count, authorized invoice total and status counts. Partial-scope totals disclose how many invoices are included. Amounts, summary calculations and numeric sorting evaluate invoice access per record.
- Search recognizes actual invoice numbers, customer/order/branch context and authorized receipt/POS references. `/` focuses search; Escape/clear/reset works. Status/source and WIB invoice-date filters, bidirectional sorting and collapsible status grouping are functional.
- Centered financial inspector with actual invoice lines/subtotal/discount/total, separately authorized payment/checkout/receipt context, stored reconciliation and an authorized link to the existing order pane.
- Comparison form shows invoice vs source side by side, required unique reference, positive whole-rupiah source amount and live exact/short/excess result. Source amount begins empty unless previously recorded. Fixed Cancel/Save footer; duplicate/invalid/unchanged drafts disable save.
- Shared white canvas, Inter, red/rose active states and thin table rules. Table owns scrolling; first identity column/header are pinned. Tablet/coarse-pointer controls retain 44px targets; shared dialog focus/escape/animation behavior is reused.

## Persistence and operational semantics
- New optional `Order.reconciliationRecord`: source `amount`, `invoiceId`, `invoiceTotal`, `at`, `by` and `staffId`. Existing `posReference` and `reconciliation` fields continue to represent the current reference/result. Legacy metadata is not fabricated or backfilled.
- `recordOrderReconciliation` validates an active branch-authorized `reconciliation.update` identity, eligible finalized invoice, expected invoice ID/total, trimmed reference up to 120 characters, positive safe-integer amount and branch-local reference uniqueness. All validation occurs before one commit/audit.
- Identical normalized retry is a no-op. Corrections replace the current snapshot and append actual comparison/audit details. Timestamp and actor come from the command, not form input.
- Comparison changes only reconciliation fields. Payment, receipt, checkout, final invoice, custody, production stage and delivery eligibility/deadline are retained; no customer payment notification is generated.
- Generic order updates cannot forge the new snapshot; new customer bookings discard it. Existing records survive reload through the normal state migration path.
- Invoice/payment/reconciliation reads remain independent. A payment-only user sees method/reference/status but no amounts or invoice lines. An invoice-only user sees final billing without transaction context. Reconciliation-only readers see result/reference without nominal values or mutation controls. Update permission retains its existing invoice-read dependency.
- Mixed branch grants are evaluated per row, detail section, search field, numeric sort and aggregate. No new role or payment-grant expansion is introduced.
- The displayed delivery-payment deadline is explicitly a service-delivery eligibility boundary, not an invented invoice due date. Prototype, DOKU and archived sources remain distinguishable.

## Verification
`scripts/verify-asana-finance.mjs` passed:
- All three views and status queues; collapse/flat grouping; invoice-number and receipt-reference search; empty/reset; source/date filters; numeric sorting both directions.
- Empty source amount, required reference, invalid/negative/fractional/unsafe amounts and duplicate-reference guard; live matching/excess preview.
- Exact matching of an unpaid invoice leaves it unpaid. Discrepancy persists through reload; correction updates only reconciliation and remains unpaid. Actor/source amount are retained.
- Legacy matching metadata remains empty instead of inventing source amount/time.
- Invoice lines and receipt/checkout inspection; authorized order-detail link.
- Separate payment-only, invoice-only, reconciliation-read and reconciliation-edit identities. Mixed full-finance sby1 and payment/reconciliation-only sby2 grants: sby2 nominal values are masked and excluded from aggregate totals; the invoice tab excludes that branch. Cross-branch invoice fixture was created through actual booking, pickup, driver branch handover and inspection commands.
- Tables at 1440×1000, 1024×768, 768×1024 and 1280×600. Comparison dialog additionally at 390×844. Pinned identity header, fixed modal footer, bounded scroll and no page-level horizontal overflow/browser errors.

Domain checks: reconciliation **9**, payments **17**, RBAC **26**, workspace **6** = **58 passed**. Reconciliation tests cover source/actor persistence, exact/short/excess correction, stale invoice/invalid input rejection, branch-local reference uniqueness, read-only/revoked/inactive/cross-branch denial, idempotency, offline preservation, pending/paid invariants, forged snapshot rejection and reload.

`scripts/verify-asana-intake.mjs` passed again for inspection/final invoice calculation, evidence handling, saved history and financial masking. TypeScript and production build passed. Raw UI results: `docs/research/asana-finance-verification.json`.

## Main files
- `src/workspace/FinanceWorkspace.tsx`: views, queues, summary and tables.
- `src/workspace/FinanceControls.tsx`: search/status/date/source/sort controls.
- `src/workspace/FinanceDetailDialog.tsx`: invoice/payment inspector and comparison form.
- `src/workspace/financeView.ts`, `finance.css`: read projections and scoped styling.
- `src/workspace/Finance.tsx`: existing claims component plus finance workspace export.
- `src/data.ts`, `src/prototype.ts`: optional comparison snapshot and validated recording command.
- `src/workspace/Workspace.tsx`: authorized order-detail integration.
