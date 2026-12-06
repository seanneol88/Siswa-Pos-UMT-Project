# Siswa Pos

> **Academic prototype · fictional demo data only · not an official UMT or Pos Siswa production service.**

Siswa Pos is a staff-operated parcel-intake prototype. It supports minimum-data parcel registration, protected lookup, staff-attested collection, courier-label scanning, and optional browser-only receiver-name suggestions.

## Implemented MVP

- Staff authentication is required before parcel lookup or receiver name is exposed.
- Staff can scan an existing courier QR/barcode with a camera where supported, or enter a tracking number manually.
- Tracking input is normalised and validated server-side; duplicate tracking numbers are rejected.
- Unknown parcels can be registered with only a tracking number, receiver name, and operational status.
- Authenticated scanner lookup returns only tracking number, receiver name, and status.
- Collection records the parcel, responsible staff member, timestamp, staff attestation, and optional non-sensitive note. A collected parcel is locked from later operational editing.
- Optional OCR runs locally in the browser for English/Latin labels only. It can suggest a receiver name, but staff must review/edit it and choose a status before saving.
- Label images, raw OCR text, addresses, phone numbers, IDs, and other label content are not uploaded, logged, sent to third parties, or persisted.

## Deliberately out of scope

- Public tracking/recipient lookup
- Matric number, student ID, email, phone number, courier, recipient claim token, or a Siswa Pos-generated parcel label
- Courier API integration and notifications
- Real receiver, parcel, label, account, or credential data

## Stack

- **Application:** Next.js, TypeScript, React
- **Data:** PostgreSQL, Prisma
- **Local development:** Docker Compose
- **Delivery validation:** Docker and GitHub Actions
- **Planned protected staging:** Kubernetes, Traefik, Cloudflare Tunnel

## Fictional local development

Use fictional local data only. Do not run migration/reset/seed commands against protected staging or production without a separately approved change plan.

```bash
cp .env.example .env
docker compose up -d db
npm ci
npm run db:generate
npm run db:migrate
npm run db:seed
powershell -ExecutionPolicy Bypass -File .\scripts\setup-local-ocr-assets.ps1
npm run dev
```

Open `http://localhost:3000` and sign in with the fictional local seed account values you created privately.

## Validation and demo checklist

```bash
npm run check
```

For a fictional-data demonstration:

1. Sign in as staff.
2. Scan or manually enter a fictional courier tracking value.
3. Register an unknown parcel with receiver name and status only.
4. Show duplicate rejection after retrying the same tracking value.
5. Look up the parcel while authenticated and confirm the compact response fields.
6. Optionally use local OCR to suggest a receiver name, then review it before saving.
7. Record collection using staff visual verification and staff attestation; do not enter ID/matric data.
8. Confirm the collected record is locked.

## Deployment boundary

The protected-staging backup, rollback, image, and routing material in `docs/` is source-only planning. The old demo deployment manifest must not be used for this minimum-data workflow. No staging deployment, migration, backup, restore, Cloudflare/Tunnel/Traefik route change, or real-data use is part of this submission.

Read before any future operational change:

- [`docs/architecture.md`](docs/architecture.md)
- [`docs/privacy-and-security.md`](docs/privacy-and-security.md)
- [`docs/deployment.md`](docs/deployment.md)
- [`docs/staging-postgres-backup-and-rollback.md`](docs/staging-postgres-backup-and-rollback.md)
