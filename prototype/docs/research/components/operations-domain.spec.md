# Operations domain specification

Target: src/data.ts, src/prototype.ts, src/workflow.ts, new src/operations.ts and meaningful workflow tests. Interaction model: validated commands, not presentation. N/A screenshot/CSS/assets/text/responsiveness.

## Contract for parallel builders
- Add optional Order fields `packageCount?: number`, `storageLocation?: string`, `containers?: {id:string;code:string;kind:'bag'|'package';sequence:number}[]`, `custody?: {holder:'customer'|'courier'|'branch'|'recipient';at:string;by:string}`, `handoffs?: {id:string;at:string;by:string;kind:'pickup'|'intake'|'dispatch'|'failed_return'|'delivery'|'branch_handover';count:number;note?:string}[]`.
- Extend jobs with optional `qc?: {passed:boolean;at:string;by:string;note?:string}`, `assignedTo?:string`, `updatedAt?:string`.
- src/operations.ts exports pure `getOrderContainers(order,kind)` (persisted list preferred, deterministic legacy fallback), `custodyLabel(order)`, `productionLabels` mapping all five job states.
- Export commands from prototype.ts:
  - `receiveAtBranch(orderId, actualBags, note?)`: operator; physical receipt even with discrepancy; hold inspection until resolved.
  - `moveProductionJob(orderId, serviceId, status, options?:{qcPassed?:boolean;reason?:string;packageCount?:number;storageLocation?:string})`: operator normal transitions; Admin approves repeated rework; persist QC result. Final job packed must record positive final package count/storage location and set readiness once.
  - `startCourierVisit(orderId)`; `completeCourierPickup(orderId,{bags,recipient,proof})`; `completeCourierDelivery(orderId,{bags,recipient,proof})`; `failCourierVisit(orderId,reason)`.
  - `releaseForDelivery(orderId, count)`: admin/operator; ready-paid scheduled order; branch custody → assigned courier; matching packages. Required before delivery batch departure.
  - `acceptFailedDeliveryReturn(orderId,count,note?)`: admin/operator; failed order, match packages, courier → branch. Rebooking blocked before return acknowledgment.
  - `recordTicketPrint(orderId, kind, containerIds:string[])`: admin/operator; validate identities and record print request in audit, distinguish reprint. No customer status notification.
- Existing updateOrder must enforce legal stage/job transitions and role restrictions, protect history/identity, generate custody records atomically and reject stale snapshots where applicable. Preserve customer help/payment/cancel paths. Restrict changes without active staff for operational roles, owner/system do not masquerade as operators.
- Fix failed pickup customer retry exception narrowly; validate slot and ensure batch cleanup on reschedule/cancellation; do not remove historical completed visits.
- getOrderContainers fallback derives safe IDs from order.id; display codes distinguish bag/package. Legacy stage >=6 can infer package count from bags; initialize legacy custody without rewriting timestamps/deadlines.

## Business requirements
- Production while unpaid; invoice finalized before production. All service jobs packed before readiness. readyAt/deadline immutable. 24h delivery entitlement and verified paidAt policy preserved.
- Valid bag/package count integer 1..50. Match actual physical count and require proof/recipient at customer handover. Driver assignment/locked departed route guards.
- Failed delivery returns to ready stage but custody stays courier until branch receipt. Hidden customer eligibility changes forbidden.
- QC cannot be bypassed by generic updateOrder. Rework needs reason; repeated rework needs admin approval. Prior QC must not apply to a new attempt.
- Meaningful tests for cross-role happy path, invalid stage/role/QC shortcuts, partial multi-service readiness, failed delivery custody/retry, print identity/audit, and migration/reload idempotency. Update legacy tests to use new required proofs and QC commands rather than weaken checks.

## Integration follow-up
- `cancelBatch(batchId,reason)`: active Admin same branch, unstarted route only, disallow courier-held packages (must physically recall first); preserve canceled route history via optional Batch.cancelled{at,by,reason} and mark visits completed, clear only matching current assignments.
- `recallDeliveryRelease(orderId,count,reason)`: Admin/Operator physically receives matching packages from released but NOT departed route. Return order to ready/failed delivery with branch custody and failed_return history; close that visit in old route. Also works after entitlement expires; does not restore eligibility.
- `completeBranchHandover(orderId,{bags,recipient,proof})`: Admin/Operator; branch custody, ready/lunas/effective branch pickup; match immutable package count and generate event.
- Validate generic custody-intake/driver-success/branch-handover use commanded path only so physical count and note cannot be bypassed by old updateOrder callers; retain generic final inspection and support/payment/cancel. Adapt tests to command APIs.
