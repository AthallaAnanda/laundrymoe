# ADR-0001: Stack Produksi — React PWA, Go Modular Monolith, PostgreSQL

- **Status:** Accepted
- **Tanggal:** 2026-11-27
- **Menggantikan:** Bagian §8–9 [LaundryMoe_PWA_Blueprint_Implementasi.md](../LaundryMoe_PWA_Blueprint_Implementasi.md) (rekomendasi Laravel + Blade/Livewire).

## Konteks

Prototype frontend React + TypeScript + Tailwind sudah matang (~12.000 baris UI, komponen, aset, alur pelanggan, dan workspace staf bergaya Asana). Target rilis produksi awal adalah 4 cabang (dengan CRUD cabang), tim 1–3 developer, pada satu VPS region Indonesia.

## Keputusan

1. **Frontend:** Melanjutkan codebase React + TypeScript sebagai dua PWA terpisah (`apps/customer`, `apps/staff`) ditambah landing statis (`apps/landing`) dengan package UI/domain/API bersama. Mengganti state lokal prototype dengan TanStack Router + TanStack Query + `vite-plugin-pwa` (Workbox).
2. **Backend:** Satu modular monolith **Go** (`apps/server`) dengan satu binary (`lmoe serve`, `lmoe worker`, `lmoe migrate`, `lmoe seed`).
   - Router: `chi`
   - Kontrak: `oapi-codegen` (strict server) dari `api/openapi.yaml`
   - Database access: `pgx/v5` + `sqlc` (menulis SQL eksplisit, menghasilkan kode Go type-safe)
   - Migrasi: `goose`
   - Queue & scheduler: **River** di atas PostgreSQL (menghilangkan kebutuhan Redis dan memberi transactional outbox gratis)
3. **Database:** PostgreSQL 16+ dengan ekstensi `postgis`, `pgcrypto`, `citext`, `btree_gist`.
4. **Object Storage:** Cloudflare R2 (presigned PUT/GET; media bukti tidak pernah lewat disk VPS).
5. **Kontrak tunggal:** `api/openapi.yaml` menjadi sumber kebenaran untuk server Go (`oapi-codegen`) dan client TypeScript (`openapi-typescript` + `openapi-fetch`).

## Konsekuensi

- **Positif:** UI prototype terpakai langsung; binary Go ringan di VPS 2 vCPU/4 GB; stabil jangka panjang; kontrak lintas bahasa dijaga di CI.
- **Negatif / mitigasi:**
  - DOKU tidak memiliki SDK Go resmi → tulis client + verifikasi signature HMAC-SHA256 sendiri, uji dengan fixture sandbox.
  - Boilerplate CRUD Go lebih banyak → ditekan dengan `sqlc` dan `oapi-codegen`.
  - Logika validasi di `src/workflow.ts`, `src/paymentPolicy.ts`, `src/access/rbac.ts` tetap harus diimplementasikan ulang secara otoritatif di Go; versi TS di frontend hanya untuk presentasi.
