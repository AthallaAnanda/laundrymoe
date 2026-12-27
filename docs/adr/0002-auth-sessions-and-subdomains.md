# ADR-0002: Isolasi Subdomain, Autentikasi Pelanggan & Staf

- **Status:** Accepted
- **Tanggal:** 2026-11-27

## Konteks

LaundryMoe melayani dua audiens berbeda: pelanggan (mobile PWA) dan staf internal termasuk kurir (workspace desktop/tablet + layar lapangan mobile). Prototype memisahkan mereka lewat role switcher lokal, yang tidak boleh ada di produksi.

## Keputusan

### 1. Subdomain terpisah, same-origin API
| Host | Aplikasi | Proxy API | Cookie sesi |
|---|---|---|---|
| `laundrymoe.id` | Landing statis | — | — |
| `app.laundrymoe.id` | PWA Pelanggan | `/api/v1/*` → Go | `lm_c` (host-only) |
| `staff.laundrymoe.id` | PWA Staf + Kurir (`noindex`) | `/api/v1/*` → Go | `lm_s` (host-only) |
| `pay-hook.laundrymoe.id` | Webhook DOKU saja | `/webhooks/doku/*` → Go | — (HMAC signature) |

- Caddy melakukan reverse proxy same-origin `/api/v1/*` sehingga tidak memerlukan CORS lintas origin.
- Go memeriksa `Host` dan hanya mendaftarkan router audiens yang sesuai. Cookie `lm_c` dan `lm_s` tidak pernah memakai atribut `Domain`, sehingga sesi pelanggan secara fisik tidak dapat dikirim ke host staf dan sebaliknya.

### 2. Sesi dan keamanan cookie
- Sesi disimpan di tabel PostgreSQL `sessions(id, user_id, audience, token_hash, expires_at, revoked_at, ...)`.
- Cookie: `HttpOnly; Secure; SameSite=Lax; Path=/`.
- Semua mutasi (`POST`, `PUT`, `PATCH`, `DELETE`) memverifikasi header `Origin` sesuai host + header `X-CSRF-Token` (double-submit / bound to session).
- Pencabutan akses/nonaktif akun langsung merevoke sesi dan menaikkan `access_revision` pengguna.

### 3. Autentikasi pelanggan
- **Utama:** Nomor HP Indonesia ternormalisasi (`+62...`) + **OTP WhatsApp** (Meta Cloud API, template kategori *authentication*). Tanpa password.
- **Fallback:** OTP email (SMTP) bila WhatsApp gagal atau selama verifikasi Meta Business belum selesai.
- OTP 6 digit, TTL 5 menit, maks 5 percobaan, disimpan sebagai hash (`argon2id` atau HMAC-SHA256 dengan pepper), rate limit per nomor dan IP.
- Masa berlaku sesi: 30 hari sliding agar PWA terpasang tidak sering meminta login.

### 4. Autentikasi staf & RBAC
- Email + password (`argon2id`). Akun staf dibuat oleh admin berizin `users.create` (tanpa registrasi publik).
- **TOTP (MFA)** wajib untuk akun yang memiliki izin global sensitif (`roles.*`, `access.assign` lintas cabang, `refunds.approve`, `policies.update`).
- Masa berlaku sesi staf: 12 jam idle / 7 hari absolut.
- Otorisasi di setiap command service memakai katalog 99 permission (`permissions` table) dan grant eksplisit `(user_id, role_id, branch_id | global)`. Pasangan role–cabang tidak pernah dicampur. Grantor hanya dapat memberikan permission dan cakupan yang dimilikinya (delegation ceiling).

## Konsekuensi

- Instalasi PWA pelanggan dan staf terpisah di home screen HP kurir/staf.
- Dua jalur kritis non-kode harus dimulai sejak F0: verifikasi Meta Business (WhatsApp Cloud API) dan pendaftaran sandbox/merchant DOKU.
