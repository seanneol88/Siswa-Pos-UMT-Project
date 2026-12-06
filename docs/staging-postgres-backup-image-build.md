# Deferred PostgreSQL backup image build design

> **Source-only and intentionally non-buildable as committed.** This design does not build or push an image; access PostgreSQL; generate encryption keys; read a B2 key; create Kubernetes resources; or upload, download, encrypt, decrypt, restore or delete any object. The files use required placeholder values so an unreviewed build fails closed.

## Purpose

The future protected-staging backup Job needs a purpose-built runtime image rather than the Siswa Pos web image. This image supplies only the reviewed tools required to produce an encrypted logical dump and write it through the restricted B2 writer key:

- PostgreSQL **16** `pg_dump` client, supplied by an official PostgreSQL 16 base image;
- `age` for application-side encryption using a public recipient only;
- `s5cmd` for direct S3-compatible object uploads; and
- standard checksum and temporary-file tooling from the reviewed base image.

The final image must be referenced in Kubernetes only by its immutable digest. A tag is never sufficient for the deferred Job.

## Source artifacts

| File | Role | Source-only protection |
| --- | --- | --- |
| `backup-image/Dockerfile` | Minimal dedicated image recipe | Required base/tool version, architecture, URL and SHA-256 placeholders make it fail before an unreviewed build |
| `backup-image/.dockerignore` | Restricts the Docker context to the Dockerfile and entrypoint | A future build cannot receive the repository, `.env` files, manifests or docs |
| `backup-image/siswa-pos-postgres-backup` | Quiet backup algorithm entrypoint | Explicit execution-approval gate; no debug tracing; no secret output |
| `k8s/deferred/siswa-pos-staging-postgres-backup-job.template.yaml` | Suspended future consumer | Not referenced by kustomize and has a non-approved execution value |

The `backup-image` directory must be the build context. Never run a backup-image build using the repository root as context.

## Immutable dependency record — required before any build

The source-only candidate record in [staging-postgres-backup-image-candidate-review.md](./staging-postgres-backup-image-candidate-review.md) identifies public candidate artifacts without approving or inserting them. The follow-on [staging-postgres-backup-image-pinning-proposal.md](./staging-postgres-backup-image-pinning-proposal.md) records the `amd64` proposal and its unresolved official-registry digest gate. A future, separately approved source-pinning/image-build change must create a fresh private/reviewable change record with the following non-secret facts and update all placeholder values in the Dockerfile in the same reviewed change:

| Item | Required evidence |
| --- | --- |
| PostgreSQL base image | Official source, PostgreSQL major 16 compatibility, exact immutable OCI digest, architecture and vulnerability-scan result |
| `age` release | Exact version, HTTPS release URL, upstream release provenance and SHA-256 of the Linux archive |
| `s5cmd` release | Exact version, HTTPS release URL, upstream release provenance and SHA-256 of the Linux archive |
| Target platform | Approved target architecture compatible with the protected-staging node; do not infer or record sensitive host details in Git |
| Entry point | Source review confirming no `set -x`, credential echo, remote shell fetch, `sync`, wildcard copy, list, delete or bucket-administration command |
| Output image | Immutable registry digest, image scan/SBOM result, and a private record of who approved publication |

Never replace the checksum gates with `--no-check-certificate`, unauthenticated package installs, a mutable `latest` tag, an unpinned Git branch, or `curl | sh`.

## Why two downloaded tools are checksum-gated

The PostgreSQL image provides PostgreSQL 16 tooling. The image recipe then obtains age and s5cmd from explicit HTTPS release URLs only after Docker verifies a pre-reviewed SHA-256 archive checksum. This avoids installing broad package-manager dependencies inside the final image and makes the supplied tool bytes independently reviewable.

The published B2 endpoint, bucket name, key ID, application key, database URL, encryption private key, real backup object key and any staff/parcel information are never Docker build arguments, labels, environment defaults, files or image-layer content.

## Runtime security posture

The Dockerfile and deferred Job jointly require:

- an immutable PostgreSQL 16 base image digest;
- the existing non-root `postgres` account in that reviewed base image;
- a read-only root filesystem;
- a dedicated writable `/work` `emptyDir` only;
- no Kubernetes service-account token;
- all Linux capabilities dropped, no privilege escalation and RuntimeDefault seccomp;
- no `envFrom`; only explicit runtime values; and
- a write-only B2 credential that can operate only in the approved backup prefix.

Before applying the Job, the reviewer must confirm the PostgreSQL base image still uses the configured non-root numeric user/group and that the Pod `fsGroup` makes `/work` writable without elevating privileges.

## Entrypoint flow

The entrypoint exits before doing anything if `BACKUP_EXECUTION_APPROVED` is not exactly `approved`. The committed deferred Job sets it to `not-approved`.

Only after the future image/Secrets/Job gate is approved, the entrypoint will:

```text
validate tool availability and required runtime configuration without showing values
→ require staging and the exact restricted object prefix
→ require an HTTPS object-store endpoint and an age public recipient
→ create a private temporary directory below /work
→ pg_dump custom format with no owner/privilege replay
→ encrypt with the public age recipient
→ calculate SHA-256 of encrypted bytes
→ create a non-sensitive JSON manifest
→ direct-copy encrypted dump, checksum and manifest to distinct object keys
→ emit timestamp, random suffix, checksum and success only
→ delete all temporary artifacts on every exit path
```

The script passes the runtime database URL through `PGDATABASE`, rather than a command-line database argument, and unsets it once `pg_dump` exits. It suppresses S3-client output so endpoints, bucket configuration or protocol responses do not enter Pod logs.

`pg_dump`, `age` and `s5cmd` failures are fatal. The script performs no `s5cmd sync`, list, remove, bucket creation, policy change, object download or restore action. A failure after an earlier upload can leave an encrypted orphan object; that is expected for a write-only credential and must be addressed by the separately approved retention/lifecycle policy, never by granting delete access to the writer Job.

## Required harmless test sequence — future approval only

Do not run these steps during the current planning phase. A future controlled change must first obtain approval for each action.

1. Fill/verify placeholders and build the image on a trusted administrator workstation using no Secrets and no real application data.
2. Scan the built image and record its immutable digest/SBOM privately.
3. Run only static/self-checks in the image: confirm non-root execution, required binary versions, read-only-root compatibility and no secret files/layers.
4. Create isolated fictional test infrastructure using a **separate test B2 writer key**, public age recipient and disposable database.
5. Run one approved harmless backup, then use a separately restricted restore-reader key plus offline private recovery key to verify an isolated restore.
6. Record non-sensitive checksum and outcome evidence; revoke test credentials and dispose of test artifacts in line with an approved retention decision.
7. Only after the restore drill succeeds can a separate staging backup/change window be considered.

## Explicit non-goals

This source design does not authorise building/pushing an image; filling its placeholders; editing the deferred Job to execute; generating an age key; injecting a public recipient; creating a Kubernetes Secret/ConfigMap/Job; using B2 credentials; using a database connection; or transferring any object.
