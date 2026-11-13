# Rute & pengantaran — Asana-inspired dispatch workspace

## Reference-first method
Mobbin search was performed before the redesign. Visually reviewed references:
- [Asana assignee-grouped task list](https://mobbin.com/screens/c91d267c-031b-4238-a070-e2dbb5e737c4): flat property columns, collapsible group rows and compact view controls.
- [Asana status-grouped task list](https://mobbin.com/screens/6acfc137-c509-455c-b151-f2f7aeee7968): underlined project views and thin table separators.

Original high-resolution reference files, the before capture and QA screenshots are in `docs/design-references/asana-dispatch/`. These are raster references; no original Asana HTML/CSS is supplied. Application components reconstruct the observed hierarchy with LaundryMoe's existing tokens.

## Before
The workspace rendered two vertically stacked sections: delivery scheduling cards followed by route cards with every visit expanded. Route status/driver/date controls were always expanded. There was no route search, sorting, group collapse, concise history view or focused route inspector. The new-route and schedule forms placed submission inside the scrolling body.

## Delivered design
- One project header and three real views: **Rute aktif**, **Jadwal pengantaran**, **Riwayat rute**. Counts reflect authorized records. Scheduling-only users receive the scheduling view without inaccessible route tabs.
- Routes: semantic table, default collapsible status groups (Draft, Terkunci, Berjalan, Menunggu penyerahan cabang). Optional flat view. Route/branch, actual driver and vehicle, schedule, closed/remaining stop count, physical return status and next action are separate columns.
- History: completed and cancelled routes with saved receipt or cancellation metadata. Cancelled stops are not presented as successful completions.
- Delivery queue: order/customer, recorded destination, package/load count, eligibility/status, schedule and contextual scheduling action. Ready, scheduled-but-unrouted and retry states remain distinct. Saved scheduling explains the next step into a matching route.
- Search by route/driver/authorized order or customer; `/` focuses search and Escape clears it. Scoped filter popover supports status/driver/day; delivery filter supports status/day. Removable conditions, result count, empty reset, sorting in both directions and group collapse are functional.
- Route inspector: centered dialog with driver/schedule/vehicle properties, numbered visits, physical custody, conditional package release, up/down draft ordering, assignment/cancellation actions, return warnings and saved branch-receipt evidence. Order links open the existing authorized order pane.
- New-route form: schedule/driver fields, current stop/unit capacity and selectable eligible pickups/deliveries. Busy drivers are identified. Selections exceeding slot/vehicle capacity are disabled. Fixed Cancel/Save footer.
- Schedule, reassign and cancel forms also use shared centered dialogs with fixed action footers, validation, error reporting, focus management and reduced-motion support.
- White canvas, existing Inter type, red/rose active states, thin neutral rules, compact metadata. Sticky table header and first identity column; the table owns horizontal/vertical overflow. Tablet/coarse-pointer controls have 44px targets.

## Operational contract retained
- No command, custody, payment or permission schema changes. Views invoke existing scheduling, batch, reorder, assignment, cancellation, lock and release commands.
- `routeProgress` remains authoritative: closing stops does not receive bags at the branch. Successful pickups still carried and failed-delivery packages awaiting physical return keep the route active.
- Physical driver handover remains final branch receipt. Route history reads the saved snapshot and does not invent receipt time or receiver details.
- Route stop kind prefers recorded pickup/dispatch metadata over the order's current stage, because orders can progress after the route visit.
- Reassignment/cancellation stops after departure and is disabled while released packages remain with the driver. Draft ordering disappears after lock. Required reasons and audit actors remain command-validated.
- Delivery candidates must be ready/paid/eligible, held at the branch, readable and outside an active unfinished route. Failed delivery must return physically before scheduling again.
- Branch and action permissions are evaluated per record. Order search and detail respect `orders.read`. All-branch mode requires selecting one branch before route creation. Read-only users receive no mutation controls.

## Verification results
`scripts/verify-asana-dispatch.mjs` passed using isolated browser fixtures created through existing commands, including real pickup/receipt records:
- Active/history tabs and counts; status-group collapse/flat view.
- Route search by a customer in a stop; empty/reset; status/driver/day filters; code sorting ascending/descending; keyboard search.
- Recorded pending return, saved branch receipt and cancellation context.
- Draft reordering, reason-required driver reassignment, lock, reason-required route cancellation and persisted history.
- Ready delivery scheduling, customer notification path, route creation at the matching slot, lock, package release through order detail, and disabled reassignment/cancellation after release.
- Persistence after reload; read-only action masking; branch switching and all-branch creation restrictions.
- Route and delivery tables at 1440×1000, 1024×768, 768×1024 and 1280×600. Inspector/create dialogs additionally checked at 390×844. Sticky identity header and fixed inspector footer verified; no page-level horizontal overflow or browser errors.

`scripts/verify-driver-branch-handover.mjs` passed again with the new route tabs/filter UI: pickup/failure → pending branch return → final driver receipt → ready/held inspection → authorized discrepancy resolution → final invoices. Retry after inspection/reload remains idempotent.

Domain regression: route handover 12 + operations 15 + RBAC 26 + workspace 6 = **59 passed**. TypeScript and production build passed. Raw browser results: `docs/research/asana-dispatch-verification.json` and `docs/research/driver-branch-handover-verification.json`.

## Main implementation files
- `src/workspace/RouteWorkspace.tsx`: project views and route table.
- `src/workspace/RouteDialogs.tsx`: create/inspect/reassign/cancel route.
- `src/workspace/DeliveryScheduling.tsx`: delivery table and scheduling form.
- `src/workspace/DispatchControls.tsx`: search/filter/sort.
- `src/workspace/dispatchView.ts`: shared read projections and labels.
- `src/workspace/dispatch.css`: scoped layout and responsive styling.
- `src/workspace/Workspace.tsx`: module integration. `Scheduling.tsx` retains the separate slot-capacity page.
