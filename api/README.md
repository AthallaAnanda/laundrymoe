# LaundryMoe OpenAPI 3.1 Contract

Sumber kebenaran tunggal untuk server Go (`apps/server`) dan client TypeScript (`apps/customer`, `apps/staff`).

## Struktur

- `openapi.yaml` — Root specification (`openapi: 3.1.0`), host servers, security schemes, dan daftar path.
- `components/common.yaml` — Parameter bersama (`Idempotency-Key`, `X-CSRF-Token`, pagination), respons error baku, dan tipe dasar (`UUID`, `Timestamp`, `IdrAmount`, `GeoPoint`, `GeoMultiPolygon`).
- `schemas/` — Skema per domain (`auth_access.yaml`, `branch_catalog.yaml`, `orders_ops.yaml`, `billing_support.yaml`).
- `paths/` — Definisi endpoint per modul (`auth.yaml`, `branches_catalog.yaml`, `customer_orders.yaml`, `operations_logistics.yaml`, `billing.yaml`, `access_platform.yaml`).

## Codegen di Fase F1

- **Go server (strict chi interface):**
  ```bash
  oapi-codegen -config apps/server/oapi-codegen.yaml api/openapi.yaml
  ```
- **TypeScript client (`packages/api-client`):**
  ```bash
  pnpm dlx openapi-typescript api/openapi.yaml -o packages/api-client/src/schema.d.ts
  ```

## Validasi lokal

Jalankan:
```bash
python3 scripts/validate-f0.py
```
Skrip ini memeriksa validitas YAML & `$ref`, keunikan `operationId`, kelengkapan security/idempotency, paritas skema pembayaran terhadap `docs/api/payment-fixtures.json`, dan menguji seluruh migrasi PostgreSQL (`Up` dan `Down`) pada instance PostgreSQL lokal.
