# Kontrak operasional — rancangan integrasi backend

Status: **perintah prototype lokal sudah diimplementasikan; endpoint server berikut merupakan rancangan, belum aktif.** Kontrak pembayaran tetap mengikuti PAYMENTS.md/OpenAPI yang tersedia.

**Pembaruan RBAC:** nama peran pada tabel historis di bawah adalah contoh pembagian kerja, bukan guard otorisasi saat ini. Permission user–role–cabang dan mapping command terbaru berada di [RBAC.md](RBAC.md). QC boleh dilakukan pelaksana yang sama dengan izin terkait; finance/claim/refund juga dipisahkan menurut permission.

## Aggregate dan projection

Order menyimpan jobs per service, qc{passed,at,by,note},assignee/update time,bag count,final packageCount,storageLocation,stable containers{id,code,kind,sequence},custody{holder,at,by},append-only handoffs{kind,count,actor,time,note}. Batch menyimpan ordered visits,completed IDs,lock/departure dan cancellation reason/time/actor.

Papan hanya projection aggregate: jangan membuat order status/task status yang terpisah dan bisa berbeda. Customer tetap menerima lima fase sederhana; pembayaran terpisah dari fulfillment.

## Endpoint rancangan

Semua POST memerlukan sesi staf/customer sesuai peran, branch/ownership checks, `Idempotency-Key` dan expected aggregate version. Actor/time berasal dari server, bukan payload.

| Endpoint | Input utama | Peran |
|---|---|---|
| POST /api/orders/{id}/receive | actualBags,note,evidenceRef | Operator |
| POST /api/orders/{id}/jobs/{serviceId}/transition | status,qcPassed,reason,packageCount,storageLocation | Operator; Admin untuk rework berulang |
| POST /api/orders/{id}/visits/start | visitId | Kurir assigned |
| POST /api/orders/{id}/visits/pickup | visitId,bags,recipient,evidenceRef | Kurir assigned |
| POST /api/orders/{id}/visits/deliver | visitId,packages,recipient,evidenceRef | Kurir assigned |
| POST /api/orders/{id}/visits/fail | visitId,reason | Kurir assigned |
| POST /api/orders/{id}/dispatch-release | batchId,packages | Admin/Operator |
| POST /api/orders/{id}/dispatch-recall | batchId,packages,reason | Admin/Operator |
| POST /api/orders/{id}/failed-return | visitId,packages,note | Admin/Operator |
| POST /api/orders/{id}/branch-handover | packages,recipient,evidenceRef | Admin/Operator |
| POST /api/orders/{id}/delivery-schedule | slotId | Admin |
| POST /api/orders/{id}/pickup-reschedule | slotId,reason | Owner customer/Admin sesuai rules |
| POST /api/orders/{id}/labels/print-request | kind,containerIds | Admin/Operator |
| GET /api/containers/{id} | identifier | Staf scoped branch |
| POST /api/batches | slotId,courierId,orderedOrderIds,vehicleId | Admin |
| POST /api/batches/{id}/lock | expectedVersion | Admin |
| POST /api/batches/{id}/depart | expectedVersion | Kurir assigned |
| POST /api/batches/{id}/cancel | reason | Admin |

## Atomic validation

Within one transaction load latest aggregate/slot/batch/payment: role/branch,allowedtransition,physicalcount,proof,QC,all-services-packed,capacity,livecourier,assignment and uniquevisit. Return updatedaggregate/version plus authoritative events. Finalpacking/ready/invoice must integrate payment API idempotently; do not duplicate readiness clocks.

Canceled/failed visits retain history. Courier custody persists until branch receipt. Payment authoritative on server; browser redirect and manual reconciliation do not confer paid state. Recall after expiry must allow packages physically returning without restoring delivery entitlement. No notification/physical event claimed by merely printing/scanning.

Store private evidence by reference, durable audit/containerprint history, transactional outbox for customer/staff notifications. Add server hydration + multi-device updates before switching prototype persistence to API. Conflict409 preserves form and asks refresh/reconciliation; unauthorized403,invalid422 expose actionable domain errors. Live GPS/batch route needs separate authenticated transport.
