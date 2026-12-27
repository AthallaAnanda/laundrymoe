# Bantuan & laporan / Klaim & refund — Asana-inspired case workspaces

## Reference-first method
Mobbin was searched before editing. Reviewed references:
- [Asana task detail and comments](https://mobbin.com/screens/bfe4aa10-a69d-4bb4-976a-ca14365c9c59): grouped list/detail hierarchy, task properties and conversation composer.
- [Asana activity and request detail](https://mobbin.com/screens/92d6d454-08dc-4927-8b9c-5199533f04b3): author context, chronological activity and attachments.

Full-resolution references, before captures and verification screenshots are in `docs/design-references/asana-cases/`. These are raster visual references, not Asana source HTML or computed CSS. LaundryMoe reconstructs their hierarchy using its existing work-surface, dialog and popover components.

## Before
Both pages displayed card grids with expanded descriptions and generic dialogs. Support status labels were customer-facing rather than staff-facing. Claims mixed investigation, escalation, final decision, amount approval and execution controls inside one scrolling form. Neither page had focused queue tabs, status grouping, date/category filters or sorting. Attachments lacked an enlarged preview.

## Delivered: Bantuan & laporan
- Shared project header and real **Perlu ditangani / Menunggu pelanggan / Selesai** views, with authorized counts.
- Semantic table with report topic and stable display code, related order/scope, staff-facing status, last recorded activity/author, attachment count and contextual action.
- Search by report ID/display code, topic, original description, order number and branch. `/` focuses search; Escape clears it.
- Status, problem category, related-order/unassigned context and WIB submission-date filters. Sorting by activity, submission, topic or order in both directions; optional collapsible status groups.
- Centered detail with original stage snapshot, actual timestamps and **Percakapan / Bukti** tabs. Chronological messages distinguish customers from actual staff authors. Photo thumbnails have an enlarged nested preview and visible filenames.
- Composer selects response, information request or resolution. Reply length remains 3–2,000 characters. Footer action stays visible while scrolling. Successful replies remain in the open detail, showing the updated conversation; resolution removes the composer and retains readable history.
- Related-order navigation opens the existing detail pane only with `orders.read`.

## Delivered: Klaim & refund
- Shared project header and **Klaim aktif / Refund / Riwayat** views. Rejected and refunded claims remain in history; approved claims remain active until the existing lifecycle closes them.
- Table shows actual order/customer, problem type, claim state, escalation, next step, last recorded activity and separately authorized refund amount.
- Refund queue distinguishes **Menunggu persetujuan nominal / Siap dicatat / Refund tercatat**. It is available only for readable refund records in the applicable branch.
- Search/category/status/submission-date and escalation filters; sorting/grouping reuse the case controls.
- Detail shows affected services, recorded escalation, timestamps, conversation, original photos and saved refund evidence. Legacy claims use the existing history fallback and explicitly leave unknown times unrecorded.
- One contextual action selector exposes only currently permitted actions: investigation, information request, escalation, claim approval/rejection, approved-claim proposal update, amount approval and execution recording. Notes start empty for a new action rather than silently reusing a previous decision.
- Refund proposal uses whole-rupiah validation and the existing paid-amount ceiling. Previously approved amounts are read-only. The recorder remains blocked until the required matching amount approval exists.
- Refund execution supports the shared image/reference evidence control, with the existing MIME/size/compression/cancellation/busy handling. New image execution records store the actual proof separately and a concise text history entry rather than embedding image data into activity text.
- Existing refund reference proof and approval actor/time remain readable to `refunds.read` users. Structured refund amounts, approval metadata, execution proof and the refund tab are evaluated per branch. Original claim messages remain the recorded conversation.

## Shared design and operational rules
- White canvas, Inter, LaundryMoe red/rose active states, fine table rules and subdued metadata, consistent with the previous workspace redesigns.
- Sticky table header and first identity column; table owns horizontal/vertical scrolling. Centered forms retain fixed action footers, focus handling, Escape behavior and shared reduced-motion support. Tablet/coarse-pointer controls use 44px targets.
- No new schema, permission, refund transfer or backend command was introduced. Support uses `handleSupportRequest`; claims use existing validated `updateOrder` and `approveClaimRefund` commands.
- Support updates do not change orders, payment, custody, scheduling or routes. Resolving a report does not finish a laundry order or execute a refund.
- Claim decision, refund proposal, amount approval and execution permissions remain independent. Existing combined-permission behavior in the domain is retained; separately authorized users can perform the stages independently.
- Claim handling/execution retains the original paid receipt, invoice, payment state, readiness/deadline and custody. Recording execution remains the local prototype operation labeled **Catat pelaksanaan demo**.
- Unassigned support reports retain their existing explicit global `support.read`/`support.update` scope; they are not assigned a fabricated branch. Branch-only readers do not receive these tickets.
- No staff assignment, SLA, creation time or financial event is invented. List activity follows stored request history, not order creation or an inferred worker.

## Verification
`scripts/verify-asana-cases.mjs` passed using isolated historical order fixtures and real support/claim handling commands:
- Support queue counts, search/empty/reset, unassigned/category/date filters, group collapse/flat view and both topic-sort directions.
- Response length gate; information request → actual customer reply → resolution, retained conversation and removed terminal composer. All orders remain byte-equivalent across support handling.
- Evidence thumbnail/enlarged nested preview, retained background lock after preview closes, and filename bounds.
- Claim active/refund/history views, category/status/escalation filtering and honest legacy times.
- Approved claim proposal update without amount approval; new claim investigation/proposal → customer question/reply → escalation → claim decision by a decision-only identity → amount approval by an approver-only identity → execution by a recorder-only identity with uploaded proof.
- Invalid/negative/fractional/excess proposal values, note-required actions, recorder blocked before approval, invalid evidence MIME and successful compressed image proof.
- Paid receipt, invoice, payment/stage, custody and readiness/deadline invariants retained after refund execution. Final history actors are the real decider, approver and recorder. Terminal evidence/history survives reload.
- Read-only support/claims actions, separate refund visibility and mixed-branch grants: a claim-only branch contributes no structured refund amount and is excluded from the refund queue. Global unassigned reports remain absent for branch-only readers.
- Support/claim/refund tables at 1440×1000, 1024×768, 768×1024 and 1280×600. Support and execution dialogs additionally at 390×844. Pinned identity header, fixed footer, evidence captions and bounded scrolling verified. No page-level horizontal overflow or browser errors.

Domain checks passed: general support **5** + support **5** + request tracking **3** + claim submission **4** + RBAC **26** + workspace **6** = **49 tests**.

`scripts/verify-asana-intake.mjs` passed again for shared evidence validation/compression, inspection finalization, nested preview and financial masking. TypeScript and production build passed. Raw UI results: `docs/research/asana-cases-verification.json`.

## Main implementation files
- `src/workspace/SupportRequests.tsx`, `SupportCaseDialog.tsx`: support queue and handling.
- `src/workspace/ClaimsWorkspace.tsx`, `ClaimCaseDialog.tsx`: claims/refund queues and authorized actions.
- `src/workspace/CaseControls.tsx`, `CaseContent.tsx`, `caseView.ts`: case search/filter/sort, conversation/evidence and read projections.
- `src/workspace/cases.css`: scoped queue/detail/responsive styling.
- `src/workspace/EvidenceField.tsx`: optional context-specific reference placeholder; existing upload behavior retained.
- `src/workspace/Finance.tsx`: workspace exports; `Workspace.tsx`: authorized order-detail integration.
