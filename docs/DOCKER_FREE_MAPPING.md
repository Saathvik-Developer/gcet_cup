# Docker-free system and code mappings

```mermaid
flowchart TD
  Students[Student mobile website] --> RegUI[components/Registration.tsx]
  RegUI --> PublicAPI[app/api/public/register/route.ts]
  PublicAPI --> Validate[Zod validation, rate limit, UTR uniqueness]
  Validate --> Prisma[lib/db.ts → Prisma]
  Prisma --> SupaDB[(Supabase PostgreSQL)]
  PublicAPI --> Upload[lib/storage.ts → S3 API]
  Upload --> Private[(Supabase PRIVATE Storage bucket)]
  PublicAPI --> Mail[lib/mail.ts]
  Mail --> Dev[Local .local-outbox OR official SMTP]
  Admin[Admin pages + session authentication] --> AdminAPI[app/api/admin/*]
  AdminAPI --> Prisma
  AdminAPI --> Upload
  AdminAPI --> Approve[Manual payment verification]
  Approve --> PDF[lib/pass.ts → PDF and QR]
  PDF --> Mail
  Scanner[Admin QR check-in] --> ScanAPI[app/api/admin/scan and checkin]
  ScanAPI --> Prisma
```

`DATABASE_URL`: runtime Prisma (student website and admin panel), Supabase project A.
`DIRECT_URL`: schema operations, **same Supabase project A**.
`S3_ENDPOINT`, `S3_BUCKET`, `S3_REGION`, `S3_ACCESS_KEY_ID`, `S3_SECRET_ACCESS_KEY`: private bucket in same Supabase project A.

Test only: `EMAIL_TEST_MODE=file` writes email content and pass PDFs to `.local-outbox/` locally; production requires official SMTP.

Files: player names, leader, UTR and uploaded object keys stored in `Booking` (`prisma/schema.prisma`). Staff roles in `AdminUser`; payment QR versions in `PaymentSettings`; audit records in `AuditLog`.
