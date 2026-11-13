# All orders — Asana-inspired registry

## Reference-first method
Mobbin MCP search for Asana task tables was performed before editing. Selected screens:
- https://mobbin.com/screens/51306f13-9292-4de9-bed2-b5720e39d0a0 (project list, selected task and property columns)
- https://mobbin.com/screens/c91d267c-031b-4238-a070-e2dbb5e737c4 (assignee-grouped list)
Original high-resolution images are downloaded to `docs/design-references/asana-orders/`.
These are raster references, not Asana HTML/CSS/source. The implementation reconstructs their visual hierarchy with explicit LaundryMoe adaptation tokens.

## Current-code audit
`OrdersPanel.tsx` uses an unscoped section title, an enclosing card, a small table, and a second mobile card tree. Its table lacks assigned staff/pickup schedule and sorting, and its selected prop is ignored. Financial columns are hidden for all-branch mode rather than checked per record. Cancellation is a separate checkbox, detached from the rest of the work-view controls.

## Visual / interaction contract
- Consistent project header and flat underlined view tabs; white canvas and fine neutral table rules, matching the operational workspace redesign.
- Default flat registry. Actual views: Semua (all authorized orders including cancellations), Aktif, Selesai, Dibatalkan. Counts reflect the authorized scope, while filters/search narrow the current view.
- Optional grouping by operational stage or actual assigned staff; group headings can collapse. No duplicate board view of the journey page.
- Reuse inline project search (`/`), scoped filter popover, sort/direction menu and existing right detail pane.
- Semantic table with sticky header and first identity column; table owns overflow on tablet/laptop. No phone-style replacement cards for internal work.
- Columns: order/customer, service, actual assignee, recorded pickup schedule, stage/physical location/attention, authorized payment and authorized estimate/final total.
- Click identity or row to open the existing validated detail pane. Selected row is highlighted. Completion markers are indicators, not unrestricted mutation controls.
- Footer shows number of matching records and grouping; empty state provides real filter reset.
- Inter, title22px, row name13px, metadata12px, subtle #e5e6e8 dividers, red#e60023 / rose#fff0f2 active states. 44px touch targets; restrained hover; reduced motion respected via shared surfaces.

## Business semantics
- All rows come from readableOrders(state,branchId), and every financial cell checks its own branch permissions. Inaccessible financial values render no amount/status.
- Cancelled orders stay available in the complete registry and have their own view. Legacy declined-price returns are labeled explicitly rather than presented as normal production; returned dispositions count as completed.
- Unfinalized prices are marked Estimasi / Belum ditimbang, not silently presented as final invoices. Unissued payment shows Belum ditagihkan rather than claiming an overdue bill.
- Ownership uses actual active production-job or visit assignment; eligibility to perform a next step is not assignment. Completed/cancelled orders do not claim an active assignee.
- Grouping/filter status includes cancellation and legacy returns. Sort orders visible records, with missing dates/assignees at the end. No backend or status mutation changes.

## Verification
Capture before/after at1440,1024,768 and short laptop1280×600. Verify all/active/completed/cancelled views, counts, sort directions, grouping/collapse, search/filter/empty/reset, selection/detail/history, branch changes, financial permission masking, sticky columns/headers and bounded scroll. Run build and appropriate RBAC/workspace checks.

## Delivered / QA results
- `OrdersPanel.tsx` rebuilt as a single semantic registry table with shared work-surface styling and dedicated `orders.css`.
- View counts verified against fresh demo scope:20 total,18 active,1 completed,1 cancelled. All authorized records are included in Semua.
- Flat, stage-grouped and assignee-grouped modes work; groups collapse/reopen and the selected row highlights beside the detail panel.
- Search by customer/service, empty/reset, stage/cancellation filtering, code sorting in both directions and keyboard row opening passed browser checks.
- Header and identity column remain pinned during vertical/horizontal scrolling.1440×1000,1024×768,768×1024,1280×600 have bounded scroll regions and no page-level horizontal overflow. No duplicate mobile card tree.
- All-branch owner view correctly includes23 authorized orders. Operator view has20 records with no payment/invoice columns or currency text.
- Mixed-scope verification used an isolated browser-only QA identity with finance access in sby1 and order-only access in sby2. All21 readable records render, but payment/amount cells for the sby2 record are masked; other branches remain absent.
- Legacy return labels verified separately: Pengembalian, Dikembalikan and Dibatalkan are not conflated.
- Visual review completed for desktop, tablet, horizontal-scroll, grouped, operator and mixed-scope screenshots.
- `scripts/verify-asana-orders.mjs` passed; no browser page errors. Raw results in `docs/research/asana-orders-verification.json`.
- Shared component regression (`scripts/verify-asana-operations.mjs`) passed for journey/production board/list and complete QC/rework/packing lifecycle.
- `npx tsc --noEmit` and `npm run build` passed (existing Vite bundle-size advisory).
- Domain tests: RBAC26 + workspace6 =32 passed.
- Final screenshots use `all-{width}.png`, `horizontal-scroll-{width}.png`, `grouped-stage-1440.png`, `grouped-assignee-1440.png`, `operator-1440.png`, `mixed-branch-permissions-1440.png` in the reference directory.
