# Deferred staging PostgreSQL backup Job implementation

> **Source-only design.** This document and its companion template do not use the Backblaze B2 writer key, create a Kubernetes Secret, run a backup, access PostgreSQL, upload an object, or alter staging. Do not put a bucket name, endpoint, key ID, application key, database URL, encryption private key, receiver detail, tracking value or label image in this repository.

## Purpose and boundary

This design prepares the future one-shot Kubernetes Job that will create an encrypted custom-format PostgreSQL logical backup before an approved staging migration or release.

It is deliberately a **Job**, not a CronJob. Scheduled retention and operational-data backup cadence require a separately approved policy. The Job template is also deliberately suspended and references a non-existent immutable image placeholder, so it cannot perform a backup as committed.

The design uses the bucket-restricted, write-only B2 application key already stored privately by the project owner. That key must not be used in a local shell, application Deployment, CI workflow or routine restore environment.

## Deferred artifacts

| File | Role | Safety property |
| --- | --- | --- |
| `k8s/deferred/siswa-pos-staging-postgres-backup-job.template.yaml` | Suspended Job template and explicit runtime-secret interfaces | Not referenced by kustomize; placeholder image and a second execution gate cannot run |
| `backup-image/Dockerfile` and `backup-image/siswa-pos-postgres-backup` | Dedicated backup image recipe and quiet backup entrypoint | Required immutable-source placeholders make the image intentionally non-buildable as committed |
| `docs/staging-postgres-backup-image-build.md` | Image supply-chain, runtime and future test gate | Source-only; no image is built or published |
| `docs/staging-postgres-backup-image-candidate-review.md` | Public candidate-artifact review before source pinning | Dockerfile values remain placeholders; no image is built or published |
| `docs/staging-postgres-backup-image-pinning-proposal.md` | `amd64` source-pinning proposal and unresolved registry-digest gate | No Dockerfile value is filled and no image is built or published |
| `docs/staging-postgres-backup-image-pinning-evidence.md` | Public registry/config and tool-candidate evidence with remaining gates | No Dockerfile value is filled and no image is built or published |
| `docs/staging-postgres-backup-and-rollback.md` | Backup/restore gate and recovery decision tree | Planning only |
| `docs/backblaze-b2-backup-foundation-checklist.md` | Bucket/key account controls | No resource values committed |

## Required immutable backup image

Before this template can be made runnable, build and review the dedicated image described in [staging-postgres-backup-image-build.md](./staging-postgres-backup-image-build.md). It must be pinned by digest and contain:

- PostgreSQL **16** client tools compatible with the staging database major version;
- an S3-compatible client that supports the selected B2 endpoint;
- an approved application-side encryption tool that accepts a public recipient key;
- SHA-256 checksum tooling;
- a non-root runtime user; and
- the reviewed `/usr/local/bin/siswa-pos-postgres-backup` entrypoint.

The image must not contain a database URL, B2 credential, B2 endpoint, bucket name, encryption private key, shell history or test backup object. Scan/review the image before publication and record its immutable digest in the approved change record.

## Runtime-secret contract

Create the following values directly in Kubernetes only during an approved implementation change. The names are interfaces, not instructions to create Secrets now.

| Source | Required keys | Mounted only by | Notes |
| --- | --- | --- | --- |
| Existing `siswa-pos-runtime` Secret | `DATABASE_URL` | Dedicated backup Job | Never expose it to application logs or source control |
| Future `siswa-pos-backup-writer` Secret | `AWS_ACCESS_KEY_ID`, `AWS_SECRET_ACCESS_KEY`, `S3_ENDPOINT`, `S3_REGION`, `S3_BUCKET` | Dedicated backup Job | Contains the privately stored, bucket/prefix-restricted B2 writer credential; never mount in web Deployment/CI |
| Future `siswa-pos-backup-encryption` Secret or ConfigMap | `BACKUP_ENCRYPTION_RECIPIENT` | Dedicated backup Job | Public encryption recipient only; decryption private key remains offline |

The restore-reader credential is intentionally absent. A write-only backup Job must not gain read/delete access simply to verify its own output.

## Required backup algorithm

The future entrypoint must implement this sequence without `set -x`, debug tracing, or printing environment values:

```text
validate required environment names without echoing values
→ create a permission-restricted ephemeral work directory
→ pg_dump custom format with no owner/privilege replay
→ encrypt dump with public recipient key
→ calculate SHA-256 of encrypted artifact
→ upload encrypted dump, checksum and non-sensitive manifest through the B2 S3 endpoint
→ report only timestamp/object suffix/checksum status/exit status
→ remove local work artifacts before exit
```

Required properties:

- use `pg_dump --format=custom --no-owner --no-privileges`;
- never stream a dump to terminal output or Kubernetes logs;
- use a UTC timestamp and random suffix in object names to avoid overwrite;
- place artifacts only below the restricted `siswa-pos/staging/postgres/` prefix;
- upload only encrypted dump bytes, checksum and non-sensitive manifest;
- include no database rows, raw OCR text, label image, address, phone number, identity material, database URL, endpoint or credential in the manifest;
- do not use `sync`, recursive list/delete, bucket creation, object deletion, or lifecycle commands; and
- exit non-zero on failed dump, encryption, checksum or upload.

A successful S3 upload response is the writer Job's evidence of delivery. Availability and decryption are verified later through the separately controlled restore-reader process, not by broadening writer-key access.

## Suspended Job template review checklist

Before an approved unsuspend/apply, review that the template has all properties below:

- [ ] `spec.suspend: true` remains until the approved runtime image and Secrets are ready.
- [ ] `BACKUP_EXECUTION_APPROVED` remains `not-approved` until the approved change window explicitly permits a one-shot test or staging backup.
- [ ] Image reference is changed from placeholder to an approved immutable digest only.
- [ ] `automountServiceAccountToken: false` remains set.
- [ ] The backup Pod runs as the reviewed image's non-root user/group; its `fsGroup` makes only the `emptyDir` work volume writable.
- [ ] The backup Pod has privilege escalation disabled, all Linux capabilities dropped, a read-only root filesystem and RuntimeDefault seccomp.
- [ ] An `emptyDir` is the only writable work area.
- [ ] The Job has `backoffLimit: 0`, bounded active deadline and cleanup TTL.
- [ ] No `envFrom` imports broad Secret contents.
- [ ] Only explicit required keys are injected.
- [ ] No restore-reader key or decryption private key is present.
- [ ] The namespace, Service/Secret names and PostgreSQL major version still match live staging.

## Controlled test sequence — future approved change

1. Build and scan the dedicated backup image using fictional test data only.
2. Create a disposable test Secret in an isolated test namespace using a **separate test writer key**, not the stored staging writer key.
3. Upload one harmless encrypted fictional test object under the restricted prefix.
4. Confirm unauthenticated/public access fails and the writer cannot operate outside its permitted bucket/prefix.
5. Create a separate restore-reader key only when the restore test is ready; keep it out of the backup Job.
6. Restore the harmless object into an isolated database and validate checksum/decryption/dump readability.
7. Revoke test keys and remove only test artifacts in accordance with approved lifecycle/retention rules.
8. Record non-sensitive evidence. Do not attach credentials, object IDs, data rows or screenshots with account details.

A live staging `pg_dump` is not authorised until the B2 bucket controls, image, Secrets, restore test and change window have all passed review.

## Explicit non-goals

This implementation design does not authorise:

- creating a Kubernetes Secret, ConfigMap, Job, CronJob, namespace, account or B2 key;
- using the stored B2 writer key;
- building/pushing the backup image;
- running `pg_dump`, `pg_restore`, migration, reset or seed commands;
- uploading even a fictional test object;
- changing Cloudflare, the Tunnel, Traefik or application routing; or
- using real receiver, parcel, label, OCR, account or credential data.
