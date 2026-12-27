# Bag receipt and inspection/pricing — Asana adaptation

> Workflow update: physical receipt is now confirmed by the assigned driver at route end. The two branch pages are unified as Penerimaan & inspeksi. See `DRIVER_BRANCH_HANDOVER.md` for the current contract; the original extraction below documents the prior design baseline.

## Reference-first research
Mobbin MCP searches were performed first for Asana grouped task lists and task properties/attachment detail.
- https://mobbin.com/screens/51306f13-9292-4de9-bed2-b5720e39d0a0
- https://mobbin.com/screens/d291d24c-dc7b-4b87-874b-5f6cb1907158
High-resolution originals are saved in `docs/design-references/asana-intake/`.
Mobbin provides screenshots, not original Asana code/computed CSS. Reconstruct the observed hierarchy in application components with LaundryMoe tokens.

## Current code audit
Both pages currently live in `Production.tsx` as a card-grid branch, with no queue search/sort, no separation of blocked work, and generic vertical forms. Receipt action is inside scrolling form content; inspection does not preview the final lines/discount and only reports bag-count mismatches at save. Evidence upload handles image validation/compression/race cancellation and must preserve these behaviors.

## Implementation contract
- New `IntakeWorkspace.tsx` handles both pages independently from production/QC, reusing project header, condition filters, sorting, grouped table and centered modal infrastructure.
- Bag receipt views: awaiting physical acceptance, unresolved discrepancies after acceptance, accepted history. Stage2 remains receivable even when pickup reported a discrepancy; record the new physical count through receiveAtBranch.
- Inspection views: ready, blocked by open discrepancy, finalized-price history. Only valid branch-custody stage3/4 estimated records can be finalized; read-only users can inspect context/history.
- Table fields: order/customer, service, registered/received bag counts, driver or inspection status, physical custody, next action/label. Table owns overflow with pinned identity/header and44px touch targets.
- Receipt form: title/context properties, registered versus actual count, required discrepancy reason when counts differ, existing pickup discrepancy context, fixed cancel/confirm footer.
- Inspection form: branch/count properties; editable service quantities in a structured table; condition notes; attachment/reference evidence; fixed save footer. Quantity/pricing snapshot and original fixed fees drive the draft preview; discount uses the existing invoice calculation. Unit prices, subtotal and totals require invoices.read per branch.
- Shared `EvidenceField.tsx` preserves existing courier behavior and adds a compact attachment presentation for inspection. JPG/PNG/WebP≤5MB, resize/compress, cancellation and busy guard remain intact.
- Admin discrepancy resolution reuses OrderExceptions and existing permission-checked updateOrder command. Operator cannot resolve; inspection remains held until an authorized decision.
- History displays actual stored receipt events/invoice/evidence, with honest empty metadata for legacy records. No invented timestamps or worker assignments.
- LaundryMoe red#e60023/rose#fff0f2, white canvas, thin gray table rules,13px text/12px metadata, centered forms with fixed action footer. No mobile-card replacement of internal table.

## Verification contract
Laptop1440/1280×600 and tablet1024/768: queue/form layout, table and footer scrolling, search/filter/sort, received history and final invoice history. Exercise exact receipt, discrepancy with reason, operator hold, Admin resolution, invalid/mismatched quantities, required condition/evidence, valid image upload/invalid files, original tariff/fee/promo calculations, finalization without payment, audit actor identity and branch/permission isolation. Re-run operations/RBAC/workspace and production/QC UI regression.
