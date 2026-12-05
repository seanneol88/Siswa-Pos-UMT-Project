# Protected-staging PostgreSQL backup, restore and rollback plan

> **Planning only.** This document does not create a Kubernetes Job, database backup, S3 bucket, secret, Cloudflare rule, migration or deployment. Never commit a backup object URL, endpoint, access key, secret key, encryption private key, database URL, tracking number, receiver name or production-derived dump.

## Decision

Before any Siswa Pos staging schema migration or operational deployment, create a logical PostgreSQL backup and restore drill using an **encrypted S3-compatible off-cluster destination**.

Current planning evidence:

- PostgreSQL backup tooling is available in the staging database workload: `pg_dump` and `pg_restore` are PostgreSQL 16.15.
- The database uses a `local-path` persistent volume.
- Kubernetes CSI `VolumeSnapshot` resources are not installed.
- No Siswa Pos backup Job or CronJob currently exists.

A K3s control-plane snapshot is not a substitute for this database backup. Copying files from a live PostgreSQL data directory is also not an acceptable backup method.

## Required security properties

The eventual backup design must meet all of the following conditions:

1. **Logical database backup:** use `pg_dump` in custom format, not a filesystem/PVC copy.
2. **Off-cluster destination:** upload to a dedicated S3-compatible bucket/prefix that is not hosted only on the same Kubernetes node.
3. **Encryption in transit and at rest:** use HTTPS to the object store; require provider-side encryption and application-side encryption of the dump with an approved recovery key.
4. **Least privilege:** the S3 credential can write/list only the Siswa Pos staging backup prefix. It must not administer the bucket, the Cloudflare zone, Kubernetes, or other systems.
5. **Separate recovery material:** keep the application-side decryption private key outside the cluster and outside the backup bucket. Do not place it in the Siswa Pos runtime secret. See the selected two-copy custody design in [backup-encryption-key-custody.md](./backup-encryption-key-custody.md).
6. **No secrets in source or logs:** database/S3/encryption credentials are injected from dedicated Kubernetes Secrets at runtime. Commands must not echo them. Do not use shell tracing.
7. **Integrity proof:** calculate a SHA-256 checksum of the encrypted object and retain a small non-sensitive manifest with timestamp, tool versions, checksum, object key and success/failure status.
8. **Restore drill:** restore into a disposable, isolated PostgreSQL database before relying on a backup for migration approval.
9. **Retention and deletion:** define approved retention, object versioning/lifecycle and deletion ownership before operational data is accepted. Do not assume the old demo-data retention text is approved for real operations.

## Proposed secret separation

These names are planning placeholders only; no Secret manifest should contain values in Git.

| Secret purpose | Holds | Must not hold |
| --- | --- | --- |
| `siswa-pos-runtime` | Existing runtime database connection configuration | S3 credentials or decryption private key |
| `siswa-pos-backup-writer` | Write-only S3 credential, endpoint/region/bucket configuration | Database credentials, Cloudflare credentials, recovery private key |
| `siswa-pos-backup-encryption` | Application-side backup encryption public key only | Decryption private key |
| Offline recovery custody | Decryption private key and documented recovery procedure | Stored Kubernetes Secret, source repository, screenshots |

The exact names may change during an approved implementation. The separation must remain.

## Future backup job design

The detailed source-only secret contract, backup algorithm and deferred suspended Job template are in [staging-postgres-backup-job-implementation.md](./staging-postgres-backup-job-implementation.md). The deliberately non-buildable source image design and its required future supply-chain review are in [staging-postgres-backup-image-build.md](./staging-postgres-backup-image-build.md). They are not deployable until a separately reviewed immutable backup image and runtime secrets exist.

An authorised future implementation should use a purpose-built, pinned, reviewed backup image containing:

- PostgreSQL 16 client tools;
- a pinned S3-compatible client;
- an approved application-side encryption tool; and
- checksum tooling.

The backup process must:

```text
read database connection only at runtime
→ pg_dump --format=custom --no-owner --no-privileges
→ application-side encrypt the dump without printing it to stdout
→ calculate SHA-256 of encrypted artifact
→ upload over HTTPS to unique S3 object key
→ write non-sensitive manifest/checksum
→ verify object availability without downloading/displaying dump data
→ delete local ephemeral artifacts before Job exit
```

Use a unique immutable-style object key, for example:

```text
siswa-pos/staging/postgres/YYYY/MM/DD/<UTC timestamp>-pre-migration.dump.age
```

The object key must not include receiver names, tracking numbers, database URLs, node names or staff details.

## Restore drill — mandatory before a migration

The restore drill is a controlled operational change and requires a separate approved change window.

1. Create a **disposable** isolated PostgreSQL target. It must not share the live staging PVC or Service.
2. Retrieve the selected encrypted backup through the authorised recovery process. Do not expose the decryption key in Kubernetes manifests, shell history or CI logs.
3. Decrypt and run `pg_restore` into the disposable target.
4. Verify only non-sensitive facts:
   - `pg_restore` completed without errors;
   - the schema can be queried;
   - expected Prisma migration IDs are present;
   - the restored application can pass approved fictional-data smoke checks.
5. Record the timestamp, backup object key, checksum, dump/restore tool versions and outcome in the change record. Do not attach database rows or label images.
6. Destroy the disposable restore target and its temporary artifacts after the evidence is recorded.

A restore drill must be repeated after meaningful PostgreSQL-major-version, storage, encryption or backup-image changes.

## Migration gate and rollback decision tree

Before a future migration/deployment is approved, all items below must be true:

- [ ] Cloudflare Access and tunnel/origin routing have been reviewed without exposing tunnel credentials.
- [ ] Cloudflare and Traefik rate-limit changes have their own approved change window.
- [ ] A new immutable application image is built from the reviewed PR commit.
- [ ] The pre-change logical backup upload completed and checksum/object availability were verified.
- [ ] The restore drill passed using the intended backup process.
- [ ] Current and proposed database migration plans were reviewed for destructive/incompatible behavior.
- [ ] Staging has only approved fictional records for the initial release validation.
- [ ] A rollback owner and explicit stop/rollback criteria are assigned.

If a migration fails or application validation fails:

```text
Stop writes and do not retry blindly
→ capture non-sensitive error/timestamp evidence
→ assess schema compatibility with the prior immutable image
→ if safely compatible, roll back only the application image
→ if incompatible or integrity is uncertain, restore the verified logical backup to the intended recovery target
→ validate using fictional-data smoke checks
→ document outcome before any further deployment attempt
```

Do not rely on an image rollback alone after a destructive or incompatible schema migration.

## Explicit non-goals during planning

This planning phase does not:

- create an object-store bucket or credential;
- create Kubernetes Secrets or Jobs;
- run `pg_dump`, `pg_restore`, Prisma migration, reset or seed command;
- alter Cloudflare Access, tunnel, DNS or rate-limit rules;
- apply Traefik/Kubernetes manifests;
- use, display or upload real parcel/receiver/label data.
