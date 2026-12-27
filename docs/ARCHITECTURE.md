# Rencana Arsitektur Produksi LaundryMoe PWA

**Keputusan terkunci:** React PWA (lanjut dari prototype) · backend Go · PostgreSQL · 4 cabang, cabang bisa di-CRUD · 1 VPS region Indonesia · tim 1–3 dev.

> [!NOTE]
> Dokumen ini menggantikan §8–9 [blueprint](./LaundryMoe_PWA_Blueprint_Implementasi.md) (Laravel/Livewire). Aturan bisnis, status, skenario uji T01–T18, dan kontrak [PAYMENTS.md](./api/PAYMENTS.md) tetap berlaku.

---

## 1. Gambaran sistem

```mermaid
flowchart LR
  subgraph Client["Browser / PWA terpasang"]
    Landing["Landing (statis)"]
    Customer["PWA pelanggan app.laundrymoe.id"]
    Staff["PWA staf staff.laundrymoe.id"]
    SW["Service worker (Workbox)"]
  end
  subgraph VPS["VPS Indonesia (Docker Compose)"]
    Caddy["Caddy: TLS + file statis + reverse proxy"]
    API["Go API: lmoe serve"]
    Worker["Go worker: lmoe worker (River jobs + cron)"]
    PG[("PostgreSQL 16 + PostGIS")]
  end
  R2[("Cloudflare R2: foto bukti privat + backup")]
  DOKU["DOKU Checkout"]
  WA["WhatsApp / Web Push / Email"]
  Client --> Caddy --> API --> PG
  Worker --> PG
  API -- presigned URL --> R2
  Client -- upload langsung --> R2
  API --> DOKU
  DOKU -- webhook --> Caddy
  Worker --> WA
  PG -- WAL backup --> R2
```

Prinsip:
1. **Server adalah otoritas.** Logika di prototype (`access/rbac.ts`, `workflow.ts`, `paymentPolicy.ts`) di frontend hanya untuk menampilkan tombol/peringatan. Setiap command divalidasi ulang di Go: auth, permission, scope cabang, kepemilikan, state.
2. **Contract-first.** Satu file OpenAPI menjadi sumber kebenaran. Server Go dan client TS digenerate dari situ, jadi tipe tidak drift meski beda bahasa.
3. **Modular monolith.** Satu binary Go, modul berbatas jelas. Pecah layanan hanya jika metrik menuntut.
4. **Stateless app.** Sesi di Postgres, file di R2. Menambah instance API cukup ubah `replicas`.

---

## 2. Struktur repository (monorepo)

```
laundrymoe/
├─ api/openapi.yaml            # kontrak tunggal (dipecah per modul via $ref)
├─ apps/
│  ├─ landing/                 # index.html + wilun (statis) → laundrymoe.id
│  ├─ customer/                # PWA pelanggan → app.laundrymoe.id
│  ├─ staff/                   # PWA staf + kurir → staff.laundrymoe.id
│  └─ server/                  # Go module
├─ packages/
│  ├─ ui/                      # ui.tsx, kit.tsx, token, ikon, ilustrasi bersama
│  ├─ api-client/              # client hasil generate OpenAPI + hooks TanStack Query
│  ├─ domain/                  # helper tampilan: label status, format rupiah/WIB
│  └─ fixtures/                # fixture JSON bersama (contoh: payment-fixtures.json) untuk contract test Go + TS
├─ deploy/                     # docker-compose.yml, Caddyfile, backup, runbook
├─ docs/                       # blueprint, user story, ADR
└─ .github/workflows/          # CI/CD
```

Artefak mockup, `brand guideline/`, skrip `download-*`, dan referensi desain dikeluarkan sepenuhnya dari repository aplikasi.

---

## 3. Backend Go

### 3.1 Stack (sedikit dependency, tanpa framework magic)

| Kebutuhan | Pilihan | Alasan |
|---|---|---|
| HTTP router | `chi` (kompatibel `net/http`) | Ringan, middleware standar |
| Kontrak | `oapi-codegen` (strict server) | Interface handler digenerate dari OpenAPI; request/response tervalidasi |
| Database | `pgx/v5` + **`sqlc`** | Tulis SQL biasa, kode Go type-safe digenerate. Mengurangi boilerplate CRUD Go secara drastis |
| Migrasi | `goose` | File SQL berurutan, dijalankan di CI/deploy |
| Job queue + scheduler | **`River`** (berbasis Postgres) | Tanpa Redis. Enqueue di dalam transaksi yang sama dengan perubahan bisnis = pola outbox gratis. Periodic job untuk deadline 24 jam, pengingat, dll |
| Sesi/auth | Cookie sesi HttpOnly host-only + tabel `sessions` (kolom `audience`: customer/staff) | Lebih aman dari JWT di localStorage, mudah dicabut. Sesi pelanggan tidak pernah lolos ke endpoint staf |
| Login pelanggan | Nomor HP + **OTP WhatsApp** (Cloud API resmi), fallback OTP email; interface `OTPSender` | Lihat §3.4 |
| Login staf | Email + password (`argon2id`) + TOTP wajib untuk Owner/Pengelola Sistem | Akun dibuat admin, bukan registrasi publik |
| Validasi | dari OpenAPI + aturan domain di service | Satu sumber |
| Storage | `aws-sdk-go-v2` S3 → R2, presigned PUT/GET | Upload langsung dari browser, API tidak memikul file |
| Realtime | Server-Sent Events | Tracking pesanan & papan produksi; jauh lebih sederhana dari WebSocket |
| Push | `webpush-go` (VAPID) | Notifikasi PWA. iOS hanya untuk PWA terpasang (16.4+) |
| Logging/error | `log/slog` JSON + Sentry SDK (atau GlitchTip self-host) | |
| Testing | `testing` + `testcontainers-go` (Postgres asli) | Uji race slot/payment pada DB nyata (T01, T02, T08) |

> [!WARNING]
> DOKU tidak punya SDK Go resmi. Client + verifikasi signature webhook (HMAC-SHA256, header `Client-Id`/`Request-Id`/`Request-Timestamp`/`Signature`) ditulis sendiri dan diuji dengan fixture dari sandbox. Anggarkan waktu khusus.

### 3.2 Layout modul

```
apps/server/
├─ cmd/lmoe/main.go            # subcommand: serve | worker | migrate | seed
├─ internal/
│  ├─ platform/                # db, config, http, auth middleware, storage, mailer, clock
│  ├─ identity/                # users, sessions, roles, grants(user, role, branch), permission catalog
│  ├─ branch/                  # CRUD cabang, jam operasional, area cakupan (PostGIS)
│  ├─ catalog/                 # layanan, tarif per cabang ber-effective date
│  ├─ customer/                # profil, alamat (snapshot saat order)
│  ├─ scheduling/              # slot, kapasitas, reservasi (SELECT ... FOR UPDATE)
│  ├─ orders/                  # order, requested/actual line, state machine
│  ├─ routing/                 # batch, stop, assignment kurir, attempt
│  ├─ operations/              # intake kantong, inspeksi, job/QC/rework, paket, label
│  ├─ billing/                 # invoice, DOKU checkout, webhook, receipt, refund, deadline 24 jam
│  ├─ handover/                # custody, bukti, delivery gagal, ambil di cabang
│  ├─ claims/                  # klaim, investigasi, keputusan, refund approval
│  ├─ notifications/           # inbox, web push, WhatsApp/email adapter
│  └─ audit/                   # audit event immutable, laporan, ekspor
└─ sql/
   ├─ migrations/
   └─ queries/<module>/*.sql   # input sqlc
```

Tiap modul: `handler.go` (implement interface hasil oapi-codegen) → `service.go` (aturan bisnis, transaksi, cek permission) → `store` (hasil sqlc). Modul lain memanggil **service**, bukan tabel milik modul lain.

### 3.3 Pola penting

- **Authorization per command:** `authz.Require(ctx, perm.OrderInspect, branchID)` di service, bukan hanya di route. Katalog 99 permission dari `src/access/catalog.ts` diekspor jadi seed SQL (`scripts/export-permission-catalog.mjs` sudah ada).
- **Idempotency:** header `Idempotency-Key` untuk create order, checkout, dan konfirmasi lapangan. Disimpan di tabel `idempotency_keys` (hasil respons di-cache).
- **Optimistic concurrency:** kolom `version` pada order/batch; update dengan `WHERE version = $n`, kalau gagal kembalikan 409, dan UI menampilkan data terbaru.
- **Webhook DOKU:** verifikasi signature → simpan raw event (dedupe by request id) → enqueue job River → proses idempoten. Status lunas hanya dari webhook/inquiry server, tidak pernah dari redirect browser (sudah diikuti `App.tsx`).
- **Waktu:** simpan UTC, tampilkan WIB. `clock` diinjeksi supaya deadline bisa diuji.
- **Provider di balik interface:** `OTPSender` (WhatsApp/email/log-dev), `PaymentProvider` (DOKU/demo), `Geocoder` (Photon/none), `Storage` (R2/lokal-dev). Development dan staging bisa jalan sebelum akun vendor siap.

### 3.4 Login pelanggan (keputusan)

**Nomor HP + OTP WhatsApp, tanpa password.**
- Pelanggan laundry di Indonesia sudah terbiasa OTP WhatsApp. Nomor HP tetap dibutuhkan kurir, jadi sekalian dijadikan identitas.
- Tidak ada password yang bisa lupa, jadi tidak perlu alur reset password dan beban support berkurang.
- Biaya: pesan template kategori *authentication* dihitung per pesan oleh Meta. Cek tarif Indonesia terbaru saat setup; untuk volume 4 cabang biasanya kecil.
- **Fallback:** OTP via email (SMTP gratis/murah) jika WhatsApp gagal terkirim atau pelanggan memilihnya.
- **Selama verifikasi Meta Business belum selesai** (bisa makan waktu): staging pakai OTP email + `log` sender di dev.
- Aturan: OTP 6 digit, berlaku 5 menit, maks 5 percobaan, rate limit per nomor & IP, kode disimpan sebagai hash.
- Sesi pelanggan panjang (30 hari, sliding) agar PWA terpasang tidak sering minta login.

### 3.5 Peta, geocoding, cakupan (semua open source)

| Kebutuhan | Pilihan |
|---|---|
| Render peta | **MapLibre GL JS** (sudah dipakai prototype) |
| Tile | Mulai dengan OpenFreeMap; tahap produksi **self-host Protomaps PMTiles** area Indonesia di R2 (satu file statis, tanpa server tile, tidak bergantung layanan publik) |
| Gambar polygon cakupan (admin) | **Terra Draw** di atas MapLibre |
| Geocoding/autocomplete | **Photon** (berbasis OSM) self-host *opsional*. Public Nominatim melarang autocomplete & pemakaian berat |
| Query cakupan | **PostGIS** di Postgres yang sama |
| Optimasi rute kurir (nanti) | OSRM / Valhalla self-host, fase F6 |

> [!IMPORTANT]
> Data alamat OSM di Indonesia belum lengkap. Desainnya **pin-first**: pelanggan menaruh pin di peta (sumber kebenaran untuk cakupan & kurir), alamat tertulis + patokan diketik manual. Geocoding hanya membantu, bukan syarat. Ini sudah sama dengan perilaku prototype.

Photon untuk Indonesia butuh RAM dan disk lumayan, jadi jangan dijalankan di VPS 4 GB bersama Postgres. Mulai tanpa geocoder (reverse geocode cukup dari pin, atau dilewati), tambahkan bila memang terasa perlu.

### 3.6 Cakupan cabang: polygon **dan** radius

- Tiap cabang punya `coverage_type`: `radius` (km dari titik cabang) atau `polygon` (digambar admin). Admin bisa ganti kapan saja.
- Cek: radius → `ST_DWithin(branch.location, pin, radius_m)`; polygon → `ST_Covers(branch.coverage, pin)`.
- **Area tumpang tindih:** pilih cabang dengan `priority` tertinggi, lalu jarak terdekat. Pelanggan tidak memilih cabang manual (bisa ditambahkan nanti).
- **Perubahan cakupan berversi** (`branch_coverage_versions`) agar audit tahu aturan mana yang berlaku saat order dibuat. Order lama tidak berubah cabang.
- Pratinjau di admin: tampilkan alamat pelanggan aktif yang akan keluar dari cakupan sebelum perubahan disimpan.

---

## 4. Data model inti (ringkas)

| Tabel | Catatan |
|---|---|
| `branches` | `id, code, name, address, location geography(Point), coverage_type(radius/polygon), radius_m, coverage geography(MultiPolygon), priority, phone, hours jsonb, status(active/inactive/archived)`. **Hapus = arsip** karena order lama mereferensikannya. Index GiST di `location` & `coverage` |
| `branch_coverage_versions` | Riwayat perubahan cakupan + siapa yang mengubah |
| `otp_challenges` | `phone/email, code_hash, expires_at, attempts, channel` |
| `users`, `sessions`, `roles`, `role_permissions`, `user_role_grants(user_id, role_id, branch_id)` | Role dinamis; pasangan role–cabang tidak dicampur (sesuai prototype) |
| `services`, `branch_rates(branch_id, service_id, price, unit, effective_from)` | Tarif berversi; order menyimpan snapshot |
| `customer_addresses` | Pin wajib untuk booking; snapshot ke `orders.address_snapshot` |
| `slots`, `slot_reservations` | Kapasitas stop/unit per cabang |
| `orders`, `order_lines(kind=requested/actual)`, `order_events` | `order_events` = riwayat status & audit tracking |
| `batches`, `batch_stops`, `custody_events` | Siapa memegang kantong/paket kapan |
| `bags`, `jobs`, `qc_results`, `packages` | Operasional produksi |
| `invoices`, `invoice_lines`, `payment_checkouts`, `payment_events`, `refunds` | Nominal `bigint` rupiah |
| `media` | `object_key, owner, kind, checksum, status(pending/available), size` |
| `claims`, `claim_events` | |
| `notifications`, `push_subscriptions` | |
| `audit_log` | Append-only, before/after untuk harga, refund, akses |

Constraint minimum: unique `(branch_id, code)`, FK di semua relasi, `CHECK` nominal ≥ 0, partial unique satu checkout `pending` per invoice.

---

## 5. Frontend React PWA

### 5.1 Yang dipertahankan
Semua UI, CSS, aset, ilustrasi, dan komponen (`src/components`, `src/screens`, `src/workspace`). Ini bagian paling berharga dari prototype.

### 5.2 Yang diganti

| Sekarang (prototype) | Produksi |
|---|---|
| Navigasi via `useState<View>` | **TanStack Router**: URL nyata (`app.laundrymoe.id/orders/:id`, `staff.laundrymoe.id/production`), deep link dari notifikasi & QR label, tombol back benar |
| `usePrototype` + `localStorage` sebagai database | **TanStack Query** untuk server state (cache, retry, invalidasi via SSE). `localStorage` hanya untuk preferensi UI |
| `auth.ts` simulasi | Sesi cookie dari API; `useSession()` dari `/me` |
| Tipe ditulis manual (`payments/contracts.ts`) | `openapi-typescript` + `openapi-fetch`, digenerate dari `api/openapi.yaml` di CI |
| Foto jadi data URL di localStorage | Kompres di client (768px) → presigned PUT ke R2 → `media_id` dikirim ke API |
| `public/sw.js` manual | `vite-plugin-pwa` (Workbox) dengan aturan cache Tabel 21 blueprint |
| Pratinjau role / `Reset demo` | Dihapus dari build produksi; tetap ada di mode demo (lihat 5.4) |

### 5.3 Dua PWA terpisah (subdomain)

| | `app.laundrymoe.id` (pelanggan) | `staff.laundrymoe.id` (staf + kurir) |
|---|---|---|
| Isi dari prototype | `src/screens`, `src/components` | `src/workspace`, layar kurir mobile |
| Manifest | "LaundryMoe", warna merah | "LaundryMoe Staf", ikon beda agar tidak tertukar di HP kurir |
| Sesi | cookie `lm_c` host-only | cookie `lm_s` host-only, TOTP untuk role sensitif |
| Service worker | scope sendiri, cache sendiri | scope sendiri; tidak pernah cache data operasional |
| Indexing | landing & app boleh diindeks | `noindex`, tidak tertaut dari landing |

Struktur tiap app:
```
src/app/        # router, providers, layout
src/features/   # pelanggan: booking, orders, tracking, payments, claims, addresses
                # staf: intake, production, dispatch, finance, access, branches, ...
src/mocks/      # handler MSW berbasis logika prototype (demo & E2E)
```

Kenapa terpisah: install icon terpisah di HP, bundle pelanggan tidak memuat kode workspace, kebocoran sesi antar audience mustahil karena cookie host-only, dan CSP bisa berbeda.

### 5.4 Jalur migrasi tanpa menunggu backend
1. Ganti akses `usePrototype` dengan hooks query yang memanggil client OpenAPI.
2. Selama backend belum ada, **MSW** menjawab request memakai logika `prototype.ts`/`demoOrders.ts` yang sudah ada.
3. Frontend dan backend dikerjakan paralel terhadap kontrak yang sama. Saat endpoint siap, matikan handler MSW per modul.
4. Mode demo (`VITE_DEMO=1`) tetap bisa dideploy untuk sales/training.

### 5.5 PWA & offline

| Resource | Strategi |
|---|---|
| JS/CSS/font/ikon versi build | Precache, cache-first |
| Landing & konten publik | Stale-while-revalidate |
| `/api/*` (order, slot, pembayaran, staf) | **Network only**, `Cache-Control: no-store` |
| Draft booking/form | IndexedDB, **di-scope per user id**, dihapus saat logout/berhasil |
| Bukti kurir offline | Fase lanjutan: IndexedDB + `client_event_id` + status "Belum tersinkron"; tidak pernah tampil sukses sebelum server ack |
| Update app | Prompt "Versi baru tersedia", tanpa reload paksa saat form terisi |
| Logout | Hapus IndexedDB user, unsubscribe push, invalidasi sesi |

Manifest: tambah ikon `maskable`, `shortcuts` (Pesan Jemput, Pesanan), dan screenshot untuk install prompt Android.

---

## 6. Keamanan

- Cookie `HttpOnly; Secure; SameSite=Lax` + CSRF token untuk request yang mengubah data.
- Rate limit login/OTP/checkout per IP & akun (middleware + tabel atau token bucket in-memory per instance).
- Upload: allowlist MIME, batas 5 MB, object key acak, GET via presigned URL berumur pendek yang diotorisasi.
- Secret (DOKU, R2, VAPID) hanya di env server. Tidak ada secret di `VITE_*`.
- Log meredaksi OTP, token, nomor telepon lengkap, signed URL.
- Header: CSP ketat, HSTS, `X-Content-Type-Options` di Caddy.
- MFA (TOTP) untuk Owner & Pengelola Sistem.

---

## 7. Infrastruktur & deployment (1 VPS)

**Spesifikasi awal:** 2 vCPU / 4 GB RAM / 80 GB SSD, region Jakarta (Biznet Gio, IDCloudHost, atau sejenis). Staging bisa VPS kecil terpisah atau compose project kedua.

**Domain:**

| Host | Isi |
|---|---|
| `laundrymoe.id` | Landing statis |
| `app.laundrymoe.id` | PWA pelanggan, `/api/*` diproxy ke Go |
| `staff.laundrymoe.id` | PWA staf, `/api/*` diproxy ke Go |
| `pay-hook.laundrymoe.id` (atau path khusus) | Endpoint webhook DOKU saja |

Tiap frontend memanggil `/api` di host-nya sendiri (same-origin lewat Caddy), jadi **tanpa CORS** dan cookie tetap host-only. Go membaca `Host` untuk menentukan audience dan hanya mendaftarkan route yang sesuai (route staf tidak ada di host pelanggan).

`deploy/docker-compose.yml`:
- `caddy`: TLS otomatis untuk semua subdomain, serve hasil build `landing`/`customer`/`staff`, proxy `/api` ke `api`
- `api`: `lmoe serve`
- `worker`: `lmoe worker` (binary yang sama)
- `postgres`: 16 + PostGIS, volume persisten
- `backup`: `wal-g` ke R2 (bucket terpisah). Base backup harian + WAL kontinu → **RPO ≤ 1 jam realistis**, bisa PITR

**CI/CD (GitHub Actions):**
1. PR: lint (`golangci-lint`, `eslint`), `sqlc diff`, cek kode generate OpenAPI tidak berubah, test Go (testcontainers), Vitest, build web, Playwright smoke dengan MSW.
2. Merge `main`: build image → push GHCR → deploy staging (ssh, `migrate up`, `compose up -d`) → smoke test.
3. Tag release: deploy produksi dengan urutan blueprint §14.3 (backup point → migrate expand → deploy → health check → smoke).

**Monitoring:** `/healthz` (live) dan `/readyz` (DB, queue lag, heartbeat cron); Uptime Kuma dari luar VPS; Sentry untuk Go + React; alert bila job penting tertunda > 5 menit.

> [!IMPORTANT]
> Satu VPS = satu titik kegagalan. Wajib: backup offsite ke R2 dan **restore drill sebelum pilot**. Jalur scale berikutnya: pindah Postgres ke managed/VPS kedua dulu, baru tambah instance API.

---

## 8. Roadmap bertahap

| Fase | Hasil | Gate |
|---|---|---|
| **F0 Keputusan & kontrak** | OpenAPI semua modul (mulai dari `payments.openapi.json`, `RBAC.md`, `OPERATIONS.md`), skema DB, ADR, jawaban open decisions di bawah | Kontrak direview, keputusan wajib tertutup |
| **F1 Fondasi** | Monorepo, Go skeleton, migrasi, auth + sesi, RBAC + grant per cabang, **CRUD cabang + cakupan**, CI/CD, staging; frontend: router, query, client generate, MSW | Uji akses lintas cabang (T03) lulus, deploy staging otomatis |
| **F2 Order & pickup** | Katalog/tarif per cabang, alamat + cek cakupan, slot & reservasi, booking, rute & tugas kurir, upload bukti R2 | T01, T02, T10 lulus |
| **F3 Fulfillment & bayar** | Intake, inspeksi → invoice, produksi/QC/rework, DOKU sandbox + webhook, deadline 24 jam (cron), delivery/ambil cabang, custody | Alur end-to-end kritis lulus; T07, T08, T13, T18 |
| **F4 Pasca layanan** | Klaim & refund, inbox + web push, laporan & audit, label thermal 80mm dari data server | T11, T12, T14, T16 |
| **F5 Hardening & pilot** | Security review, uji beban race slot, restore drill, matriks perangkat (Android, iPhone, tablet outlet), UAT; pilot 1 cabang → 4 cabang | Sign-off operasional |
| **F6 Lanjutan** | WhatsApp otomatis, offline kurir, live GPS, Smartlink/POS | Sesuai prioritas bisnis |

Durasi ditentukan setelah F0 dan jumlah dev pasti.

---

## 9. Keputusan

| # | Topik | Keputusan |
|---|---|---|
| 1 | Login pelanggan | Nomor HP + OTP WhatsApp, fallback OTP email (§3.4) |
| 2 | Peta | Open source: MapLibre + PMTiles self-host, Terra Draw, PostGIS, pin-first (§3.5) |
| 3 | Cakupan cabang | Polygon dan radius, per cabang, berversi (§3.6) |
| 4 | DOKU | Belum ada akun → lihat tindakan di bawah |
| 5 | Domain | Subdomain terpisah: `app.` dan `staff.` (§5.3, §7) |

### Tindakan segera (jalur kritis, di luar kode)

> [!WARNING]
> Dua hal ini butuh waktu tunggu dari pihak luar. Mulai minggu ini supaya tidak menghambat F3 dan pilot.

1. **DOKU:** buat akun sandbox (gratis, dari dashboard DOKU) supaya dev bisa langsung integrasi. Paralel ajukan merchant produksi: siapkan dokumen badan usaha (NIB, NPWP, akta/KTP pemilik, rekening). Sampai siap, `PaymentProvider=demo` (checkout prototype yang sudah ada).
2. **Meta Business verification + WhatsApp Cloud API:** daftarkan nomor khusus (bukan nomor WA pribadi/outlet yang sedang dipakai), ajukan template OTP kategori authentication.
3. Beli domain dan VPS, siapkan akun Cloudflare (DNS + R2).

### Masih terbuka (tidak menghambat F1)
- **Smartlink:** tetap rekonsiliasi manual di rilis pertama? (asumsi: ya)
- **Provider VPS** dan siapa yang memegang on-call.
- **Pemilihan cabang saat area tumpang tindih:** otomatis (asumsi) atau pelanggan boleh memilih.
