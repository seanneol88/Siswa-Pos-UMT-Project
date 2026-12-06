# Siswa Pos architecture

## Purpose and boundary

Siswa Pos is an academic, staff-operated parcel-intake prototype that uses fictional data only. It is not an official UMT or Pos Siswa production service.

The MVP is intentionally minimum-data:

```text
tracking number + receiver name + operational status
```

It does not collect or persist matric number, student ID, email, phone number, courier, recipient claim token, label image, raw OCR text, address, or other label content.

## Application boundary

```text
Authenticated staff browser
  -> Next.js staff workspace
  -> protected staff API routes
  -> PostgreSQL
```

A future protected-staging edge may use Cloudflare Access, Cloudflare Tunnel, Traefik, and Kubernetes. That infrastructure remains separately gated and is not part of the local MVP or this submission.

## Implemented workflow

1. Staff signs in before using parcel lookup or operational records.
2. Staff scans an existing courier QR/barcode where a camera-capable HTTPS/local environment is available, or enters a tracking number manually.
3. The server normalises and validates the tracking value.
4. An existing parcel returns only tracking number, receiver name, and status to the authenticated scanner workspace.
5. An unknown parcel is registered with tracking number, reviewed receiver name, and staff-selected status.
6. Optional local browser OCR can suggest a Latin-script receiver name from a camera/file label image. The image and raw OCR output remain in the browser and are never sent to the server.
7. Staff visually verifies collection without entering/scanning/storing recipient ID or matric information, then records staff attestation and an optional non-sensitive note.
8. A collected parcel is operationally locked.

## Data model

| Model | Purpose |
| --- | --- |
| `User` and `Session` | Authenticated staff/admin access and accountable actions |
| `Parcel` | Unique normalised tracking number, receiver name, status, non-sensitive operational notes, timestamps, and registering staff identity |
| `Collection` | One staff-attested collection event per parcel, with responsible staff, timestamp, and optional non-sensitive note |
| `ParcelEvent` | Operational audit events such as registration, status change, collection, exception, and note activity |

The schema excludes the former Student, courier, claim-token, and recipient-identity workflow.

## Security and privacy decisions

| Concern | Decision |
| --- | --- |
| Lookup access | Require an authenticated staff session before tracking lookup or receiver name exposure. |
| Minimum disclosure | Scanner lookup selects/returns only tracking number, receiver name, and status. |
| Tracking integrity | Normalise/validate server-side and enforce unique tracking values at the database layer. |
| OCR privacy | Browser-only local OCR; no image upload, server OCR, cloud OCR, raw OCR storage, or raw OCR logging. |
| Collection | Staff visual verification plus staff attestation, never recipient ID/matric capture. |
| Auditability | Persist parcel/staff/timestamp/attestation and only optional non-sensitive notes. |
| Delivery checks | GitHub Actions runs lint and production build validation. |

## Explicit non-goals

The MVP has no public lookup, notifications, courier API, recipient claim QR/code, real-data workflow, or approved live deployment. The prior demo deployment configuration is not a release manifest for this workflow.
