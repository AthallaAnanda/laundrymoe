# Tracking — deep comparison and adaptation

## Sources inspected through MCP
- Exact supplied preparing screen: https://mobbin.com/screens/0eb2fefe-f270-43a1-a94c-1fdde2701e65
- Placed: https://mobbin.com/screens/16d8feef-1ce6-41cd-8e5e-5b3f7e1650fa
- Active map: https://mobbin.com/screens/4418e499-c89b-49ff-8205-9d37c0c6af8a
- Journey sheet: https://mobbin.com/screens/06aced2d-ab5a-4169-b943-823630279351
- Complete: https://mobbin.com/screens/81773dd9-acfd-4b8c-a5d8-2b19beff92f4

Five full-resolution downloads: `docs/design-references/talabat-tracking/`. Sources in `sources.json`. The original is a native iOS app: DOM, computed CSS, transitions and timing cannot be extracted from screenshots. Values below are measured/proposed web adaptations, not original computed CSS.

## Screenshot-to-code first
`docs/design-references/talabat-tracking/reconstruction.html` is the standalone reference-stage reconstruction: original orange, merchant identity, ETA, progress, preparing status, courier, rewards, destination and merchandising. `scripts/crop-tracking-reference.py` extracts original merchant/rider/reward/header/detail assets from the downloaded MCP image for this study. No reference food content/assets are used by production LaundryMoe.

## Detailed visual analysis
1. **Hero footprint**: talabat leaves breathing room between the circular close control and the white card. Food silhouettes are low-contrast decoration, not primary imagery. Header ends in a very shallow wave; body is white.
2. **Status hierarchy**: first row has merchant icon, bold ETA and small green badge; below comes a segmented icon journey, then current status and short supporting copy with chevron. The whole status card opens detail. Current LaundryMoe starts with status, then a long ETA, then unlabeled tiny icons; there is no identity/context line and the header looks cramped.
3. **Progress**: talabat uses thick horizontal rails and four icons; past rails fully colored, current rail partially filled, future pale gray. LaundryMoe requires five real phases; preserve them, add compact labels, and distinguish current from completed. Do not invent minute ETA or punctuality.
4. **Courier**: an open row with a small illustration, strong name and context, actions to the right. Current LaundryMoe only shows a courier in live-map states even though assignment is available during care. Surface the real assigned courier while active and distinguish assigned vs on-trip; absent assignment becomes a branch contact row.
5. **Reward panel**: a peach illustrated rectangle provides visual rhythm and one underlined action. LaundryMoe replaces it with an invoice/payment banner when eligible, or contextual inspection/collection message before billing. It does not fabricate reward points.
6. **Destination**: open white section with muted eyebrow, bold place label, full address, optional valid change action. Current information is boxed and duplicated. Use one destination section reflecting pickup, home delivery or effective branch collection. The talabat Change button becomes only actions supported by LaundryMoe (stage-0 reschedule or stage-6 return-method change).
7. **Journey sheet**: top-left close, title beneath, vertical line, dark completed nodes, outlined current node, gray future nodes. Only real recorded timestamps displayed. Use existing Sheet accessibility/dismissal and preserve full operational sequence.
8. **Map state**: map replaces colored header; status card overlaps its lower edge. Controls float over map, courier remains below. Keep real MapLibre, scoped location transport and freshness/failure states. Position labels and recenter controls must not collide with header or card.
9. **Complete**: pale peach success hero, full progress and address/details; action becomes reorder. This is distinct from active processing and exception states.

## LaundryMoe target structure
Targets: `src/screens/OrderDetail.tsx`, `src/components/OrderTracking.tsx`, `src/components/TrackingProgress.tsx`, `src/tracking.css`.

Header: close/back to home, order number, help; 40px whitespace before status card. Red #e60023 with laundry motif silhouettes, not food. Completion pale warm canvas with decorative check; exceptions neutral warm/red warning.
Card: service illustration 40px, heading/time18px bold, secondary time14px where necessary, compact phase badge (stage, not punctuality), five labeled phases with4px tracks; current state16px/600 and explanatory copy14px; radius18px, inset16px. Main: open contact row, payment/context banner, per-service care statuses, destination and optional editing/details. No repetitive cards for the same state.
Action footer: one supported primary action, amount/status helper only where relevant; positioned at the bottom of the existing customer shell, with page padding reserving its space so the last content is never hidden.

## Information and business invariants
`getOrderTrackingState`, payment policy, workflow validation and backend/payment contracts remain the source of truth. Pickup schedule only for pickup; care ETA only for care; delivery slot only for confirmed delivery. Never reuse a pickup ETA for delivery or fabricate live minutes/On time.
- stage0: scheduled pickup, valid reschedule/note/cancel only when no locked batch.
- stage1: pickup map and assigned courier; collection failure replaces map.
- stage2: custody recorded, transport to branch, no payment action.
- stages3/4: inspection, no invoice/payment until issued; actual amount after inspection.
- stage5: care continues regardless of payment; invoice and actual per-service jobs. Pending payment shows resume, failure/expiry allows retry.
- stages6–8: all services ready; 24-hour payment deadline counted from readyAt, not placement; unpaid cannot schedule/collect. Loss of delivery switches to branch collection, including after late payment. Paid ready supports scheduling or code collection; active paid delivery uses map.
- stage9: completion, receipt, reorder, existing claim/recurring controls.
- cancellation, rejected-price return, failed collection/delivery: clear exception state and appropriate existing action, no false completion or live map.
- Assigned courier from active locked batch first, then assignedCourier. Show available real phone actions; absent phone uses help sheet. No dead chat button or invented contact.

## Interaction model and responsiveness
Native vertical scroll. Click status/progress → journey sheet; contact/help → actual telephone or help; invoice → receipt sheet; primary CTA → existing payment/fulfillment flow. No original animations inferred from static images. Existing reduced-motion handling remains.
Retain current520px PWA shell; 16px insets; responsive heading18–20px, state16px, description14px, phase labels10–11px. Test320/390/768/1440 and landscape, long addresses/multiple services, complete and exceptions. Internal map canvas absolute position must survive async MapLibre stylesheet, and observers keep geometry correct after viewport changes.
