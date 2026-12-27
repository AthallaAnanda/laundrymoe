# ADR-0004: Konvensi Kontrak OpenAPI 3.1, Idempotency, dan Konsistensi

- **Status:** Accepted
- **Tanggal:** 2026-11-27

## Konteks

Frontend React (TypeScript) dan backend Go akan dikembangkan paralel dengan MSW sebagai jembatan selama endpoint belum siap. Kontrak harus selaras dengan aturan [PAYMENTS.md](../api/PAYMENTS.md), [RBAC.md](../api/RBAC.md), dan [OPERATIONS.md](../api/OPERATIONS.md).

## Keputusan

### 1. Versi & struktur kontrak
- Menggunakan **OpenAPI 3.1.0** di `api/openapi.yaml`, dipecah per modul (`api/paths/*.yaml`, `api/schemas/*.yaml`, `api/components/common.yaml`).
- Semua endpoint publik/autentikasi berada di bawah prefix `/api/v1`. Webhook eksternal di `/webhooks/...`. Health check di `/healthz` dan `/readyz`.
- Penamaan field JSON: **camelCase** agar 1:1 dengan kontrak `payments.openapi.json` dan tipe prototype React yang sudah ada (`orderId`, `deliveryPaymentDeadline`, `branchId`, `expectedVersion`).

### 2. Amplop respons & error
- Endpoint yang mengembalikan resource tunggal atau koleksi memakai amplop `{ "data": ..., "meta": ... }` **kecuali** endpoint kontrak pembayaran (`GET /orders/{orderId}/invoice`, `POST /orders/{orderId}/checkout`, `GET /orders/{orderId}/payment`, `POST /orders/{orderId}/finalize-inspection`, `POST /orders/{orderId}/ready`) yang mempertahankan shape persis dari `docs/api/payments.openapi.json` agar client `src/payments/client.ts` dan fixture tidak pecah.
- Semua error memakai shape konsisten:
  ```json
  {
    "code": "SLOT_CAPACITY_EXCEEDED",
    "message": "Slot ini sudah penuh. Pilih jadwal lain.",
    "fields": { "pickupSlotId": ["Kapasitas tidak tersedia"] },
    "requestId": "01J..."
  }
  ```
- Status HTTP baku: `400` malformed JSON, `401` unauthenticated, `403` forbidden (permission/scope/ownership), `404` tidak ditemukan, `409` konflik versi/kapasitas/state/idempotency payload berbeda, `422` validasi aturan bisnis, `429` rate limit, `503` dependensi eksternal/DB sementara tidak tersedia.

### 3. ID, waktu, dan uang
- Primary key internal: **UUIDv7** (terurut waktu, ramah index B-tree Postgres, tipe `uuid` native).
- Nomor publik order & invoice: string terformat unik (`LM-YYMMDD-XXXX`, `INV-YYMMDD-XXXX`) terpisah dari PK.
- Timestamp: ISO-8601 UTC (`timestamptz` di Postgres), dikonversi ke `Asia/Jakarta` (WIB) di lapisan tampilan.
- Uang: **integer Rupiah (`int64` / `bigint`)**, tidak pernah float. Berat: `numeric(8,3)` kg (JSON number).

### 4. Idempotency & Optimistic Concurrency
- Semua mutasi bisnis wajib menyertakan header `Idempotency-Key` (1–128 karakter). Server menyimpan `(actor_scope, route_key, key, request_hash, status_code, response_body)` dalam transaksi yang sama. Key sama + payload sama → kembalikan respons tersimpan; key sama + payload beda → `409 IDEMPOTENCY_CONFLICT`.
- Mutasi pada aggregate yang dapat diedit bersamaan (`orders`, `route_batches`, `roles`, `role_assignments`, `branches`) menyertakan `expectedVersion` (integer positif). Update memakai `WHERE id = $1 AND version = $2`; kegagalan mengembalikan `409 VERSION_CONFLICT` disertai `currentVersion`.

### 5. Pembayaran DOKU & tenggat 24 jam
- Harga final otomatis terbit saat `finalize-inspection` tanpa persetujuan pelanggan.
- Pembayaran hanya melalui DOKU Checkout (tidak ada tombol manual lunas).
- `readyAt` ditetapkan sekali saat semua service line `packed`; `deliveryPaymentDeadline = readyAt + 24 jam` (hanya untuk `returnMethod = delivery`).
- Webhook DOKU diverifikasi HMAC-SHA256 atas raw body, disimpan durable sebelum HTTP `200`, lalu diproses idempoten via River. `paidAt` dari provider yang `<= deliveryPaymentDeadline` memulihkan kelayakan antar meski webhook tiba terlambat.

### 6. Realtime & pagination
- List endpoint memakai cursor pagination (`cursor`, `limit` default 20, maks 100).
- Update realtime tracking pesanan dan papan produksi memakai **Server-Sent Events (SSE)** (`text/event-stream`) dengan `Last-Event-ID` untuk resume.

## Konsekuensi

- Client pembayaran eksisting (`src/payments/client.ts`) kompatibel tanpa rewrite besar.
- CI dapat memvalidasi kontrak tunggal dan menjamin tidak ada drift antara server Go dan frontend React.
