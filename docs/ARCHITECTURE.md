# GCET CUP 2027 — Connected Codebase Map

This document maps each public page, server endpoint, business rule, and persisted record. Open `ARCHITECTURE.svg` for the complete **wired/web-like** diagram or edit `architecture.dot` with Graphviz.

## Single production database rule

Both `/register` and `/admin/*` are pages **in the same Next.js deployment**. Their server routes use `lib/db.ts` → Prisma → **one managed PostgreSQL `DATABASE_URL`**. There is no separate admin database. All production instances must receive the **same** `DATABASE_URL` secret from the deployment provider. Do not use SQLite, local JSON files, or a second database for production.

**Images/PDF uploads:** file bytes reside in a private S3-compatible object-storage bucket; **PostgreSQL owns their immutable storage keys** (`paymentProofKey`, `collegeProofKey`, `qrImageKey`), metadata, registration, approval state, and audit history. Admin file endpoints retrieve objects only after admin authentication. This is durable production storage, unlike local deployment disk.

## Main user flow

1. `/` → `/register` → `GET /api/public/config` (fee/deadline/active QR).
2. Form posts `POST /api/public/register` with 11–15 players, college proof, payment screenshot and UTR.
3. Server validates → private S3 upload → Prisma `Booking` insert → notification via official SMTP.
4. `/status/[token]` → status / approved PDF download.
5. `/admin/bookings` reads booking rows and private screenshots → manual UTR review → approve or reject.
6. Approval writes status and audit log → generates branded PDF + unique entry code → emails team leader.
7. `/admin/scan` scans the pass QR → `/api/admin/scan` validates → `/api/admin/bookings/[id]/checkin` writes first check-in.
8. `/admin/settings` updates UPI ID, receiver name and QR → DB config version increment → new registrations see new payment details; old bookings retain the UPI ID and config version used.

## Data links

- `AdminUser` 1 → many `AuditLog` records.
- `Booking`: one squad (JSON array), one sport, one unique UTR, one payment proof S3 key, one college ID proof S3 key, one unique entry QR secret, one status.
- `PaymentSettings`: single active payment destination (`id=current`) with QR key, version and last-updated admin.
- `EventSettings`: open/close registration and optional sport-specific team limits.
- `RateLimit`: database-backed request abuse counter shared across deployment instances.

## Environment topology

`Browser → Vercel (public + admin pages + API routes) → managed PostgreSQL` and `→ private S3 storage` and `→ SMTP college mail server`.

**One database in deployment and production** means the production deployment and admin portal use the same persistent cluster and schema, not different project databases. Development or preview deployments should normally use a separate testing database so fake registrations cannot overwrite real ones. If the college explicitly chooses to point local development at the production database, it is technically possible but risky and not recommended.

## File-to-feature map

| Feature | Files | Persisted data |
|---|---|---|
| Student landing | `app/page.tsx` | — |
| Student intake | `components/Registration.tsx`, `app/api/public/register/route.ts` | `Booking`, `RateLimit`; S3 payment and ID proofs |
| Active UPI settings | `app/api/public/config/route.ts`, `app/api/public/payment-qr/route.ts` | `PaymentSettings`; private S3 QR |
| Student status | `app/status/[token]/page.tsx`, `app/api/registration/[token]/*` | `Booking` |
| Admin auth | `app/admin/login/page.tsx`, `app/api/auth/*`, `lib/auth.ts` | `AdminUser` |
| Registrations / verification | `app/admin/bookings/page.tsx`, `app/api/admin/bookings/*` | `Booking`, `AuditLog` |
| Protected proof viewer | `app/api/admin/file/[kind]/[id]/route.ts`, `lib/storage.ts` | storage keys in `Booking` |
| UPI/QR rotation | `app/admin/settings/page.tsx`, `app/api/admin/settings/route.ts` | `PaymentSettings`, `EventSettings`, `AuditLog` |
| Admin accounts | `app/admin/users/page.tsx`, `app/api/admin/users/route.ts` | `AdminUser`, `AuditLog` |
| Venue QR check-in | `app/admin/scan/page.tsx`, `app/api/admin/scan/route.ts`, `app/api/admin/bookings/[id]/checkin/route.ts` | `Booking.checkedInAt`, `AuditLog` |
| Pass generation and delivery | `lib/pass.ts`, `lib/mail.ts` | `Booking.emailSentAt`, `Booking.emailError` |
| DB schema | `prisma/schema.prisma`, `lib/db.ts` | managed PostgreSQL |

## First-entry integration / local test wiring

```mermaid
flowchart LR
  Browser[Student form] --> API[POST /api/public/register]
  Fixture[Test entry script] --> API
  API --> Prisma[Prisma shared client]
  Prisma --> DB[(PostgreSQL: Booking + UTR + settings + audit)]
  API --> S3[(Private S3/MinIO: screenshot + college proof)]
  API --> SMTP[SMTP / Mailpit test inbox]
  Admin[Admin dashboard] --> AdminAPI[/api/admin/bookings and review APIs]
  AdminAPI --> Prisma
  AdminAPI --> S3
  AdminAPI --> SMTP
  Scan[Entrance scanner] --> ScanAPI[/api/admin/scan + checkin]
  ScanAPI --> Prisma
```

Local setup: `docker-compose.yml` starts PostgreSQL, MinIO and Mailpit. `.env.test.example` sets the same `DATABASE_URL` for all Next.js endpoints. `scripts/first-test-entry.mjs` makes the first test entry and checks persistence; synthetic, clearly labeled fixtures reside in `fixtures/`. See README for executable steps.
