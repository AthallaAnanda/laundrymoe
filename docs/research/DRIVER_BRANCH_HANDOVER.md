# Driver-confirmed final branch receipt

## Approved workflow
Driver closes every route stop (successful pickup/delivery or documented failure), then explicitly confirms physical pickup-bag handover at the destination branch. This is the final branch receipt, without a second acceptance step by branch staff. Matching counts proceed to inspection; discrepancies remain held until an authorized decision.

## Implemented changes
- `src/routeHandover.ts`: route cargo/progress projections. Completed visits and returned physical cargo are separate concepts. A route with pickup bags or failed-delivery packages still in courier custody remains `awaiting_branch`.
- `Batch.pickupLoads`: binds each successful pickup to its immutable pickup handoff ID/count. Pickup/dispatch handoffs record route and driver IDs.
- `handoverRouteAtBranch` in `src/prototype.ts`: checks the active assigned driver and existing visits.execute permission, branch, departed/locked route, all stops closed, unique complete pending pickup list,1–50 integer counts, discrepancy notes, receiver and proof. Entire payload is validated before one orders/batch/audit commit.
- `Batch.branchHandover`: durable receipt snapshot with time, driver ID/name, receiver name, evidence and per-order counts/notes. Per-order intake events reference the receipt and route. Pickup proof is retained; inspection proof remains independently recorded.
- Identical retries (including item reordering/trimmed text) return the existing receipt with no duplicate audit, notification or custody change. Conflicting retries reject. Stored return values are defensive clones. Retry remains valid after inspection advances.
- `RouteBranchHandover.tsx` and CourierPanel: completed stops remain active while physical return is pending. Driver fills all successful pickup counts, notes for any discrepancy, branch receiver and photo/reference. History exposes saved receipt. Failed pickups do not enter this form; failed-delivery parcels retain their existing branch-return flow.
- `Scheduling.tsx`: dispatch badge/filter distinguish Berjalan / Menunggu penyerahan cabang / Selesai. Receipt summary remains on route history.
- `IntakeWorkspace.tsx`: one Penerimaan & inspeksi module with Dibawa driver, Siap diperiksa, Tertahan and Harga final tabs. No branch reacceptance button. Receipt metadata/evidence is visible; existing quantity/condition/evidence/pricing commands continue unchanged.
- Sidebar/dashboard/search/detail links use one module. Old `receive` navigation aliases to `intake`; URL `workspacePage=receive` resolves to the merged page.
- Existing visits.execute permission enables own-route handover; no broad orders/inspection permissions are granted to courier roles. Inspection and discrepancy resolution remain separately authorized.

## Legacy handling
Existing counts, handoffs, invoices and grants remain authoritative. Old real pickup events are bound only to an unambiguous completed departed route and matching driver. No acceptance, proof, cargo, or timestamp is fabricated for orphan seed/legacy records. Existing administrative receiveAtBranch command remains available at the domain boundary for compatibility/recovery; it is not rendered as the normal branch UI step.

## Verification
- `scripts/route-handover.test.mjs`:12 domain tests cover completed-route custody, atomic validation, active/assigned driver restrictions, revoked/cross-branch access, invalid IDs/counts/evidence, offline no-op failure, mixed pickup/delivery/failure routes, discrepancy/resolution, idempotent/conflicting retries, public mutation guards, failed-delivery returns and conservative legacy migration.
- `scripts/verify-driver-branch-handover.mjs`: actual UI pickup2 successes+1 failure → awaiting branch → receipt with one discrepancy → immediate ready/held branch tabs → Admin resolution → both inspections finalized unpaid. Receipt/history survives reload and duplicate retry after inspection leaves state unchanged. Dispatch filters checked before/after receipt.
- Driver form screenshots at1440×1000,768×1024,390×844,1280×600. Unified table at1440/1024/768/1280. Fixed dialog footer and page bounds checked; no browser errors.
- `scripts/verify-asana-intake.mjs` updated for merged module: no second acceptance button, count/quantity/evidence guards, photo validation/compression/removal, live tariff preview, saved invoice/history, nested label preview and operator financial masking.
- `scripts/verify-asana-operations.mjs`: journey/production UI and full QC/rework/packing regression passed.
- Existing operations15, RBAC26 and workspace6 tests passed. Build/TypeScript passed.
- Full `pnpm test` reaches the existing date-sensitive failure in tracking-sections.test.mjs: fixture orders dated2026-10-14 expire under the current real clock, yielding branch instead of delivery. All earlier suites, including new route tests, pass. This pre-existing failure was recorded before this change.

Evidence: `docs/design-references/driver-branch-handover/`, `docs/research/driver-branch-handover-verification.json` and updated `docs/research/asana-intake-verification.json`.
