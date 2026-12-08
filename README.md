# GCET CUP 2027 — Docker-free Supabase Edition

**Full source**: mobile-first Next.js registration site, API/backend, Prisma/PostgreSQL, uploads, UTR tracking, admin approvals, configurable UPI QR, approval email/PDF pass, entry scanning and architecture diagram. This ZIP **replaces** the earlier Docker-dependent ZIP; there is no need to combine downloads.

## First test entry, no Docker required

1. Install **Node.js 20+**. Create a **separate test project** at [Supabase](https://supabase.com/dashboard). Do not use live production data for synthetic payments.
2. In Supabase **Storage**, create a bucket named `gcet-cup-private` and keep it **PRIVATE**. In **S3 Connection Settings**, enable the S3 protocol and generate S3 access credentials. Copy the **region and endpoint as shown by your dashboard**. Supabase's endpoint usually resembles `https://PROJECT_REF.storage.supabase.co/storage/v1/s3`.
3. In Supabase **Connect**, copy the **transaction pooler** URL to `DATABASE_URL` (typically port 6543, with `?pgbouncer=true&connection_limit=1`) and the **session pooler** URL to `DIRECT_URL` (typically port 5432). Replace placeholders with the actual project and URL-encoded database password. Both URLs MUST reference the **same** Supabase project/database. The session pooler is used by Prisma schema operations. Do not reuse credentials from someone else's project.
4. In the extracted project directory (Windows PowerShell):

   ```powershell
   Copy-Item .env.supabase.example .env
   notepad .env
   ```

   Edit all `CHANGE_ME` values with **your own** Supabase/project credentials, admin email, strong password and session secret. Keep `EMAIL_TEST_MODE=file` for local testing only. Do not publish `.env` or push it to Git.

5. Execute:

   ```bash
   npm install
   npm run setup:check
   npx prisma generate
   npx prisma db push
   npm run db:seed
   npm run dev
   ```

6. Open **http://localhost:3000** for student registration and **http://localhost:3000/admin/login** for admin. Log in with the `SEED_ADMIN_EMAIL` / `SEED_ADMIN_PASSWORD` you configured. Go to **Admin → Settings** and set the payment UPI ID/payee name and optionally upload a QR PNG/JPG. You can also change these settings later without redeployment.
7. Create a **synthetic sample booking** using the full HTTP flow:

   ```bash
   npm run test:first
   ```

   The script logs in to admin, ensures test UPI settings, sends 11 fictional players with a clearly marked screenshot/ID, and checks that its UTR and registration persist in **the same database** visible to admin. It writes `first-test-result.json` with the private status URL. Test confirmation email is saved in `.local-outbox/` because `EMAIL_TEST_MODE=file`.
8. Important: The first-test script will set the admin UPI to `gcettest@upi` if the existing value is different. Only run it in your isolated Supabase test project, NEVER in production.

8. In admin, inspect the **TEST** payment screenshot and college proof. In your **isolated TEST project only**, manually approve the clearly synthetic booking to exercise approval and PDF pass creation. Approval email content and PDF will be written to `.local-outbox/`. Download approved passes from the status page and try the admin QR scanner on an HTTPS context or localhost (camera permission required).

**No actual transaction/payment is made or verified by the test script.** Admin approval is always manual. Do not approve synthetic payments in a live environment.

## Single database for deployment and admin

Both admin and student pages share the same Next.js server-side Prisma client (`lib/db.ts`) and the **same `DATABASE_URL`**. `DIRECT_URL` is a *second connection path to the same database* used for schema operations; it is **not** a separate database. PostgreSQL stores student registration, team players, UTR IDs, storage object keys, approvals and scan records. Uploaded screenshots, college documents and custom payment QR images live in the **private Supabase Storage bucket**. Staff read them through authenticated server routes only.

For production, create a **separate production Supabase project** and configure Vercel Production environment variables with its URLs and S3 credentials. For day-to-day local testing, keep the isolated test project. **Never** share your production database with a preview/testing environment unless you intentionally want tests to change live records.

## Official email + deployment

`EMAIL_TEST_MODE=file` works **only for local development**. Set `EMAIL_TEST_MODE` to empty/unset in production and provide real `SMTP_HOST`, `SMTP_USER`, `SMTP_PASSWORD`, `SMTP_FROM`, etc. In production, a failure to send email is recorded; it must be monitored and retried operationally. Set `NEXT_PUBLIC_APP_URL` to the deployed HTTPS domain, `SESSION_SECRET` to a secure random value, and run production schema setup carefully. Never leave seed passwords, test UPI data or fixtures active for the live launch.

Recommended hosting: **Vercel** for Next.js + **Supabase** for PostgreSQL and the private S3-compatible bucket. Do not use local disk for production proof uploads or official email.

## Reference documentation / wiring

- `docs/ARCHITECTURE.svg`: visual wire/network diagram.
- `docs/ARCHITECTURE.md`: routes, storage, database and admin relationships.
- `docs/DOCKER_FREE_MAPPING.md`: environment and end-to-end flow.

## Important limitations

A live Supabase project and official college SMTP account **cannot be provisioned from the ZIP**. This package is a configured application intended for local functional testing with your credentials; no real networked end-to-end test was run in this workspace. It is **not** yet a security-certified production deployment. Before public launch, add operational monitoring, file malware screening, backups/restore tests, mail delivery retries, privacy/retention policy, final event rules, and a full QA/security review.
