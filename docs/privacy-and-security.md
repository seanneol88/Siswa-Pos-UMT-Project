# Privacy and security boundary

## Scope

Siswa Pos is an academic prototype using fictional local/demo records only. It is not approved for real receiver, parcel, label, account, or institution-owned operational data.

The MVP uses the minimum operational record:

```text
tracking number, receiver name, operational status,
responsible staff, timestamps, staff attestation,
and optional non-sensitive operational notes
```

## Data that must not be collected or persisted

- Matric number, student ID, recipient identity-document data, email, phone number, or address
- Courier identity/details
- Recipient claim token or Siswa Pos-generated parcel QR label
- Label image, raw OCR text, OCR diagnostics, or other label content
- Database URLs, cloud credentials, access tokens, encryption private keys, or B2 application keys

## Access and workflow controls

- Require an authenticated staff session before parcel lookup or receiver name exposure.
- Return only tracking number, receiver name, and status from scanner lookup.
- Normalise/validate tracking values server-side and reject duplicate records.
- Keep manual tracking entry available when camera scanning is unavailable.
- Record collection with staff visual verification and staff attestation; never scan, type, photograph, or store recipient ID/matric information.
- Lock collected records from further operational editing.
- Never restore public tracking/recipient lookup.

## Browser-only OCR

OCR is optional and limited to English/Latin labels. The browser processes a camera/file image locally to suggest a receiver name; staff must review or edit it and select a status before the API receives a record.

Do not upload/store/log label images or raw OCR text, and do not use server-side or third-party/cloud OCR.

## Development and testing

- Use strictly fictional records and labels.
- Do not seed, commit, screenshot, or otherwise use real parcel/receiver/label data.
- Keep runtime secrets outside Git and inject them only through an approved runtime mechanism.
- Do not run `npm audit fix`/`--force` automatically; review dependency changes separately.
- Security assessment is an authorised non-destructive review, not a certified third-party penetration test.

## Operational boundary

A protected-staging backup/restore drill, immutable backup image, application-side encryption, B2 runtime credential handling, Kubernetes Secrets, and deployment/migration change window remain separate future work. Do not use the old demo deployment configuration for this workflow.
