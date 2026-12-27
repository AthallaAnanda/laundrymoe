# Kontrak RBAC dan domain — integrasi backend mendatang

Status: kebijakan/command prototype sudah berjalan di browser; endpoint di bawah **rancangan**, belum server aktif.

## Schema

InternalUser{id,name,email?,phone?,active}; AccessRole{id,name,description,permissions[],active,template?}; RoleAssignment{id,userId,roleId,branchIds[],active,createdAt,updatedAt}. Scope`*` eksplisit organization/allbranches. `all` hanyalah filter UI. Audit immutable menyimpan actor ID/nama, object,scope,permission/action,time,event/version.

Server menetapkan identity dari sesi, bukan dari role selector, request.actor, nama user atau queryhash. Semua grant menghitung user/role/grant aktif dan scope terlebih dahulu; permissions union hanya matchinggrants. Enforceglobalpermission/matchingbranch/driverassignment pada server. UI menggunakan effectiveaccess untuk presentation saja.

## Endpoint rancangan

| Endpoint | Permission | Catatan |
|---|---|---|
| GET /api/me/access | Identitas sesi | Effective permissions,branches,role provenance,revision |
| GET /api/users | users.read | Scoped identity directory/projection |
| POST/PATCH /api/users | users.create/update/archive | Global identity perubahan mencakup seluruh scope user |
| GET /api/roles | roles.read | Definisi reusable |
| POST/PATCH /api/roles | roles.create/update/archive organisasi | Permissionknown/dependencyclosure,delegationceiling,version |
| GET /api/role-assignments | access.read | Tampilkan hanya scope yang boleh dibaca |
| POST/PATCH /api/role-assignments | access.assign per scope | User-role-branch explicit,grantor capabilities ceiling |
| POST /api/role-assignments/{id}/revoke | access.assign per originalscope | Keep history;revocationrevision |
| GET /api/users/{id}/effective-access?branchId=... | access.read+users.read+roles.read | Role/grant provenance perbranch |
| GET /api/users/{id}/work-impact | Appropriate scoped work read | Actual active jobs/routes/custody |

Mutations Idempotency-Key+expectedVersion. Actor/time berasal server. Unknownpermission/scope422,forbidden403,versionconflict409. Last active global access administrator protection attransactionboundary. Revocationinvalidatespermissioncache/tokens/readprojections andpushesrevisionevent.

## Operational command authorization

Replace old role-name table in OPERATIONS.md with these permission checks:

| Command | Permission |
|---|---|
| Receive/resolve intake | intake.receive / intake.resolve |
| Finalize inspection | inspection.finalize; automaticinvoice issuance viaFinancecontract |
| Job start/finish/reassign | production.start / complete / assign |
| Record QC/rework/repeated approval | qc.inspect / rework / approve_rework |
| Pack/update storage | packing.confirm / packing.update |
| Schedule/retry | scheduling.delivery / scheduling.pickup |
| Draft/reorder/assign/lock/cancel route | dispatch.create/update/lock/cancel |
| Execute/fail assigned visit | visits.execute/fail + actualassignment |
| Release/recall/return/branch collection | handover.release/return/branch |
| Receive physical return from running route without courier confirmation | handover.return + exact count, reason, active route and courier custody |
| Interrupt/reschedule an uncollected active pickup | scheduling.pickup + customer custody, available slot and reason |
| Preview/print/reprint | labels.read/print/reprint |
| Reconcile | reconciliation.update; no manualpaid |
| Support | support.update |
| Claim investigate/escalate/decide | claims.investigate/escalate/decide |
| Refund propose/approve/record | refunds.propose/approve/record |
| Report/audit exports | reports.export / audit.export + scopedreadprojection |

Role grants never bypass process guards: alljobsQCpacked,immutableinvoice,readyclock24h,positivecount,capacity,physicalcustody/proof,verifiedpaid,failed-returnack. WorkerownQC allowed. Claim financial approval has separate refundApproved{amount,at,by}; recording payout requires immutable approvedamount. Payment webhooks authority remains Finance, notstaffRBAC CRUD.

## Modular monolith ownership

IdentityAccess owns access/users; CatalogConfiguration definitions/snapshots; Fulfillment order/jobs/QC/container/custody; Logistics slots/routes/visits; Finance invoice/payment/refund; CustomerSupport requests/claims; Reporting projections; Audit append-only events; PlatformOperations readiness/integrations/incidents.

Modules use commands/queries/events rather than writing others' tables. Transactional outbox and idempotentconsumer needed before extractingservice. Board reads authorized projection; action revalidates latestowneraggregate. Crossdomainpayment/invoice/fulfillment transitions need explicittransaction ororchestration semantics, not naiveHTTP replacement. Frontendaggregateprototype remains reference adapter untilbackendhydrates realserver IDs/media.
