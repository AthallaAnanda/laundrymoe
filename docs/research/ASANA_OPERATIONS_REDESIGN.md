# Asana → LaundryMoe operational workspaces

## Method and sources
Mobbin MCP searches were performed first for Asana project boards and grouped task lists. Selected high-resolution screenshots were downloaded from each result's image_url and inspected directly:
- Board: https://mobbin.com/screens/0a9f2bf5-409a-4af8-9493-531dd6868124
- List: https://mobbin.com/screens/88702db9-a6d3-4515-a42b-86c0d615ee03
- Assignee grouping: https://mobbin.com/screens/c91d267c-031b-4238-a070-e2dbb5e737c4

Local originals and source manifest: `docs/design-references/asana-operations/`.
Mobbin supplies raster references, not Asana HTML/CSS/source. The code reconstruction below is based on observed hierarchy, not a claim of extracted proprietary source or exact computed CSS.

## Extracted visual structure
1. White project header: small colored project icon, strong project name, quiet contextual metadata.
2. Flat view tabs with bottom active rule; no rounded segmented control.
3. Separate slim toolbar: actions on the left, filtering/sorting/search on the right.
4. Board: horizontally arranged pale-gray lanes, simple title/count, thin-border white cards with generous but purposeful spacing.
5. Card: task/completion glyph and name first; small property tags; assignee/avatar and date last. Completion is a task property, not a large promotional status block.
6. List: actual column-aligned table, fine horizontal/vertical rules, bold collapsible section rows; task, assignee, date and other properties remain separate columns.
7. State color is restrained: small tags/dots, while whitespace, alignment and typography carry hierarchy.

## Existing code extraction / diagnosis
- `OperationsBoard.tsx`: valid seven-stage business projection and order actions; card/list markup reused too aggressively and list is a flex-card representation instead of a table.
- `Production.tsx`: valid service-level production commands and QC/packing gates; cards repeat column status and expose dense paragraphs and competing buttons. Default packed history overwhelms active work.
- `asana-fidelity.css`: some labels are reduced to10px, board height is tied to viewport magic numbers, metadata is hard to scan, list rows hide operational warnings.
- `WorkFilters.tsx`: reusable branch-aware filters, but search/filter/summary float inconsistently; completed work is discoverable only inside the filter dialog.
- `TaskMetadata.tsx`: existing avatars/date/custody can be reused, with clearer hierarchy.

## Reconstruction contract
Shared `WorkSurface.tsx` components: flat view tabs, board lane shell, semantic grouped table, sort comparator.
Scoped `work-surface.css` applies only inside `.ws-workspace` in these two modules. Use Inter; white canvas; neutral borders#e5e6e8; gray lanes#f6f7f8; LaundryMoe red#e60023 / soft rose#fff0f2 for active views/actions. Colors/sizes are explicit adaptation tokens inferred from raster, not computed Asana styles.
- Header title22px, card name14px/20px, metadata12px/18px, table body13px. Avoid the prior10px operational text.
- Lanes296px, gaps16px, card padding14px, radius8px, subtle border/shadow. Lane header does not scroll with cards.
- Board/table fill remaining work area and own overflow; responsive tablet retains horizontal board/table navigation and44px controls.
- Hover/focus highlights actual clickable task titles; no decorative dead buttons, fake social counters, or drag handles.
- Sort options must really reorder records; search/filter/active chips/completed toggle must work across both views.

## Business mapping
Journey task=order; groups=existing seven stages. Card shows service, customer, order code, payment if authorized, physical custody, schedule and attention reason. Click opens existing operational order detail.
Production task=one service job; groups=Antrean/Dikerjakan/QC/Perlu diperbaiki/Dikemas. Click opens job detail, explicit next-step control invokes the existing validated command. QC result, rework and package/storage requirements remain authoritative.
Packed history is optional via a visible completed toggle (default hidden), with counts in header. No uncontrolled drag-and-drop status changes.
List columns map real business properties: order/service, customer, assignee, pickup/quantity, payment/QC, next action. Warnings remain available in both views.

## Validation
Capture desktop1440 and tablet1024/768 board and list screenshots. Verify module navigation, filters, sort, completed visibility, group collapse, order details, service completion→QC→rework→QC pass/packing and nested label preview. Run TypeScript, production build, operations/RBAC/workspace tests.

## Implementation / final QA
- Implemented shared view tabs, lane wrapper, semantic grouped table and real order comparator in `src/workspace/WorkSurface.tsx`, with scoped `work-surface.css`.
- Reconstructed journey cards/list in `OperationsBoard.tsx` and production cards/list in `Production.tsx`.
- Updated `WorkFilters.tsx` with working sort and visible completion controls, and `TaskMetadata.tsx` with clearer scheduling/ownership information. Journey avatars now show actual assignments rather than the first eligible worker.
- Notices use a bottom-left toast inside these two workspaces, following the observed Asana notification placement and preserving header controls.
- Production card-title detail works for active stages as well as QC/packed jobs. All status changes still call the existing validated business commands.
- Screenshots at1440×1000,1280×600,1024×768,768×1024 passed visual inspection. Final screenshots use `after-{journey|production}-{board|list}-{width}.png`. Additional screenshots record rework, QC form and packed-list states.
- Browser assertions verified bounded independent scroll regions and no page-level horizontal overflow,14px card titles, brand-red active tabs,44px tablet controls, completed history, search/empty/filter/reset states, actual sorting, collapsible table groups and order details.
- UI lifecycle verified: finish care→QC, reason-required QC failure→rework→care→QC, reject13 packages, accept2 packages with storage, successful packing, correct assignee and nested label preview.
- Operator role verified to receive no unauthorized payment badges. No browser page errors observed.
- `npx tsc --noEmit` passed. `npm run build` passed (existing Vite bundle-size advisory).
- `operations.test.mjs`15, `rbac.test.mjs`26, `workspace.test.mjs`6: all47 passed.
- Browser script: `scripts/verify-asana-operations.mjs`; raw results: `docs/research/asana-operations-verification.json`.

These are adaptations of the Asana visual hierarchy, not claims of source-code extraction or pixel-identical Asana CSS. All interactive controls added here have actual business/UI behavior.
