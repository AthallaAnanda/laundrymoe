# Production board and driver specification

Targets: rewrite src/workspace/Production.tsx; add src/workspace/ProductionBoard.tsx if useful; separate local CSS allowed. Keep OperatorPanel/CourierPanel public signatures. Interaction model: click actions and view switch; validated optional native drag for production. Shared kit and official BrandLogo.

## Appearance and structure
Reference screenshot: docs/design-references/gr8r-taskmanagement.vercel.app/board-1440.png.
Reference actual CSS: board flex gap12px; column width284px; card radius8px/padding10px12px/white; muted warm surface #f7f6f3; borders #e9e7e2; card hover translateY(-1px),140ms shadow/180ms transform. Adapt Inter/red #e60023; touch actions min44px. Main builder provides global workspace.css.
- Production: heading and counts, Board/List switch, search. Per-service cards with order code/customer/service/actual quantity/status/assignee/primary next action. Antrean/Dikerjakan/QC/Perlu diperbaiki/Dikemas; completed jobs remain visible (don't filter entire order out after last packing).
- Card details/dialog: linked order context, next step, stored QC results, rework reason and final packing count/storage field. Avoid requiring a generic manual task.
- Intake: receive count and discrepancy note; allow physical receipt with discrepancy and show inspection held. Inspection modal uses existing finalizeInspection plus existing actual qty/condition/proof validation. Ticket accessible from receive/intake via OrderTicket (separate agent).
- Driver: max520px shell styling handled globally, task list with next-stop focus, pickup vs delivery tag, full address/contact/unit/customer instructions/placement photo if available, navigate/contact actions; assigned route controls; completed/failed visit history plus active visits. Account GPS component retained.
- Driver task dialog: one primary next action; recipient/proof/count for success, separate failure reason action, require fields. Provide branch release acknowledgment visibility. New pickup/finish/fail commands must be used, no unguarded generic mutation.
- Driver custody return visibility after failed delivery/pickup, explain next owner; no package opening.

## Data contracts
New commands/domain fields detailed in operations-domain.spec.md. Import all commands from ../prototype. getOrderContainers/custodyLabel/productionLabels from ../operations. OrderTicket default export from ./OrderTicket with props `{order:Order;run:Run;compact?:boolean}`; modal built internally, use it in intake cards and completed packed cards.
- `moveProductionJob(orderId,serviceId,status,{qcPassed?,reason?,packageCount?,storageLocation?})`. Pack final job form asks packageCount and storageLocation. QC passed recorded via this command; rework requires reason. Use activeStaff id for display assignment.
- `receiveAtBranch(id,actualBags,note?)`, `startCourierVisit(id)`, `completeCourierPickup(id,{bags,recipient,proof})`, `completeCourierDelivery(id,{bags,recipient,proof})`, `failCourierVisit(id,reason)`.
- All mutations through run(); close dialogs only after success (command must execute before clearing local state).

## Responsive and states
1440: horizontally scrollable columns and side details;768: touch-friendly board/list, no document overflow;390 driver: stacked task cards, mobile bottom nav safe padding supplied by shell. Empty/loading/no-account/error/success states use existing kit. Disabled action explanation visible, not only hover title. No global CSS edits or Workspace.tsx edits (owned by main).
## Verification
Run npx tsc --noEmit once dependencies land; run available meaningful workflow tests if relevant. Report files changed and unresolved integration details. Do not commit. Work directly in assigned files because repository has no git/worktrees.
