# Security Hardening Audit — LaundryMoe PWA (Phase F5)

Acuan: Blueprint §14.1, ADR-0002, ADR-0004, OWASP ASVS L2 baseline.

## 1. Matriks kontrol yang telah diimplementasikan

| Kontrol | Implementasi & bukti file | Status |
|---|---|---|
| **Isolasi audiens & subdomain** | `HostRouter` ([hostrouter.go](../../apps/server/internal/platform/httpapi/hostrouter.go)) + [Caddyfile](../../deploy/Caddyfile). Host pelanggan (`app.`), staf (`staff.`), dan webhook (`pay-hook.`) memisahkan route secara ketat; cookie `lm_c` dan `lm_s` host-only (tanpa atribut `Domain`). | Terimplementasi |
| **Cookie sesi & CSRF/Origin** | `HttpOnly; Secure; SameSite=Lax` + verifikasi header `Origin` & `X-CSRF-Token` SHA-256 konstan ([csrf.go](../../apps/server/internal/platform/httpapi/csrf.go)). Pencabutan akses langsung merevoke sesi di tabel `sessions`. | Terimplementasi |
| **Password & OTP hashing** | Password staf memakai `argon2id` (`m=64MiB, t=3, p=2`) + verifikasi constant-time; OTP 6 digit di-hash HMAC-SHA256 + pepper, TTL 5 menit, maks 5 percobaan ([password.go](../../apps/server/internal/identity/password.go)). | Terimplementasi |
| **MFA TOTP untuk role sensitif** | RFC 6238 TOTP ±1 step + proteksi replay `last_used_step` + enkripsi AES-256-GCM at-rest (`LMOE_TOTP_ENCRYPTION_KEY`, prefix `v1:`) ([totp.go](../../apps/server/internal/identity/totp.go)) pada `/api/v1/staff/auth/totp/verify` untuk pemegang izin global sensitif (`roles.*`, `access.assign`, `refunds.approve`, `policies.update`). | Terimplementasi |
| **Rate limiting** | `RateLimiter` per IP/akun dengan header `Retry-After` ([ratelimit.go](../../apps/server/internal/platform/httpapi/ratelimit.go)): OTP 5/5m, staff login/TOTP 10/5m, coverage check 30/m, DOKU checkout 10/m. | Terimplementasi |
| **Otorisasi server-side & RBAC** | Katalog 99 permission + dependency closure + delegation ceiling + proteksi pengelola akses global terakhir ([authz.go](../../apps/server/internal/identity/authz.go), [service.go](../../apps/server/internal/identity/service.go)). Role selector prototype tidak dipercaya. | Terimplementasi |
| **Media bukti privat (R2)** | Allowlist MIME (`jpeg`, `png`, `webp`, `pdf`), maks 5 MB, object key UUID acak, presigned PUT 15m, verifikasi `HeadObject` sebelum `available`, presigned GET 5m berotorisasi ([media/service.go](../../apps/server/internal/media/service.go)). | Terimplementasi |
| **Integritas pembayaran DOKU** | Nominal selalu dari tabel `invoices` (tidak pernah dari browser), verifikasi `HMACSHA256` constant-time atas raw body, dedupe `(client_id, request_id)`, mismatch nominal dikarantina tanpa melunasi, plus fallback status inquiry berkala ([billing/doku.go](../../apps/server/internal/billing/doku.go), [billing/service.go](../../apps/server/internal/billing/service.go)). | Terimplementasi |
| **Web Push VAPID (RFC 8291/8292)** | Enkripsi payload `aes128gcm` (ECDH P-256 + HKDF-SHA256) + signing JWT ES256 VAPID + auto-prune subscription HTTP 404/410 ([notifications/webpush.go](../../apps/server/internal/notifications/webpush.go)). | Terimplementasi |
| **Audit log append-only** | Trigger Postgres `forbid_append_only_mutation()` memblokir `UPDATE`/`DELETE` pada `audit_logs`, `order_events`, `handover_records`, `custody_events`, `payment_receipts` ([00001](../../apps/server/sql/migrations/00001_extensions_and_types.sql), [00008](../../apps/server/sql/migrations/00008_support_claims_media_audit.sql)). | Terverifikasi di Postgres 18 |
| **Header keamanan & CSP** | HSTS, `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, `Referrer-Policy`, `Permissions-Policy`, CSP ketat, `X-Robots-Tag: noindex` pada `staff.` ([Caddyfile](../../deploy/Caddyfile)). | Terimplementasi |
| **Isolasi cache PWA (T15)** | Service worker melewati `/api/`, `/webhooks/`, `/media/`; seluruh respons API membawa `Cache-Control: no-store`; logout membersihkan token CSRF & sesi ([customer sw.js](../../apps/customer/public/sw.js), [staff sw.js](../../apps/staff/public/sw.js), [response.go](../../apps/server/internal/platform/httpapi/response.go)). | Terverifikasi di test |
| **Secret & redaksi log** | Secret hanya di env server (`deploy/.env.production`, tidak pernah `VITE_*`); helper redaksi nomor HP & signed URL ([redact.go](../../apps/server/internal/platform/httpapi/redact.go)). | Terimplementasi |

## 2. Item wajib sebelum Go-Live produksi

1. Generate kunci acak 32-byte untuk `LMOE_TOTP_ENCRYPTION_KEY`, `LMOE_OTP_PEPPER`, dan pasangan kunci VAPID (`LMOE_VAPID_PUBLIC_KEY` / `LMOE_VAPID_PRIVATE_KEY`) lalu simpan di `deploy/.env.production` pada VPS dengan `chmod 600`.
2. Konfigurasikan firewall VPS (`ufw`/`nftables`): hanya buka port `80/tcp`, `443/tcp+udp`, dan SSH berbasis kunci (matikan password SSH). Port Postgres `5432` tidak pernah terekspos ke publik.
3. Aktifkan akun sandbox + produksi DOKU, simpan `DOKU_CLIENT_ID` & `DOKU_SECRET_KEY` di VPS dengan `chmod 600`.
4. Jalankan `go test -race ./...` dan `govulncheck ./...` di CI sebelum rilis tag `v1.0.0`.
5. Lakukan restore drill ([restore-drill.sh](../../deploy/scripts/restore-drill.sh)) dan simpan buktinya pada checklist `readiness_items`.
