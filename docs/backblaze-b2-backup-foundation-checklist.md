# Backblaze B2 foundation checklist for protected Siswa Pos staging backups

> **Preparation only.** This checklist does not create a Backblaze account, bucket, application key, Kubernetes Secret, database dump, or restore environment. Never record an account email, bucket identifier, key ID, application key, endpoint, database URL, receiver data, tracking number, or encryption private key in Git, chat, screenshots, shell history, or CI logs.

## Objective

Prepare an off-cluster, S3-compatible destination for future encrypted PostgreSQL logical backups. The destination must support an approved restore drill before any staging schema migration or operational deployment.

Use the related [PostgreSQL backup and rollback plan](./staging-postgres-backup-and-rollback.md) for the database, encryption, validation and rollback gates.

## Scope and ownership

Before creating any external resource, record privately with the project owner:

- the owner of the Backblaze billing/account-recovery process;
- a recovery contact separate from the day-to-day backup operator;
- the intended data classification and approved retention period;
- who may run a restore drill; and
- the change record location for backup, restore and rotation evidence.

For the current stage, backups must contain fictional staging data only. An operational-data decision requires a separate privacy, retention and institutional approval process.

## Future account hardening

When separately approved to create the account:

- use a dedicated account or a clearly separated backup administration boundary;
- enable multi-factor authentication;
- store recovery methods outside the K3s node and source repository;
- use a unique password stored in an approved password manager;
- review active sessions and account-recovery contacts; and
- do not use a shared personal account as the only recovery path.

Do not create or paste credentials while this checklist remains in preparation mode.

## Future bucket controls

Create one **private** bucket dedicated to Siswa Pos staging database backups. Before writing any dump:

- keep public access disabled;
- choose a neutral bucket name that does not include receiver names, tracking values, credentials, or server addresses;
- use a prefix structure such as `siswa-pos/staging/postgres/`;
- enable/version the retention behavior only after the stakeholder-approved retention period is known;
- configure lifecycle handling so expired backup versions are deleted according to the approved policy, not ad hoc operator action;
- ensure object access is available only through restricted application keys; and
- record the bucket purpose and retention decision privately, without publishing identifiers.

The bucket is an off-cluster backup destination. It is not a public download location, static website, file-sharing space, or application asset bucket.

## Application-key separation

Create separate restricted application keys only after the bucket exists and the key policy is reviewed.

| Key role | Allowed purpose | Must not be allowed |
| --- | --- | --- |
| Backup writer | Write new encrypted backup objects and non-sensitive checksum/manifest objects within the dedicated staging prefix | Bucket administration, public access changes, Cloudflare administration, Kubernetes access, reading unrelated buckets, deleting recovery history |
| Restore reader | Read/list only the selected staging backup prefix during an approved restore drill | General runtime use, bucket administration, Cloudflare administration, Kubernetes access, writing/deleting unrelated data |

Do not use a Backblaze master application key in Kubernetes. Do not reuse a writer key for the restore process. Never put a restore-reader credential into the Siswa Pos web Deployment.

## Encryption and object format

Before upload, the future backup Job must encrypt the custom-format PostgreSQL dump using an approved application-side encryption public key.

```text
pg_dump custom format
→ application-side encryption
→ SHA-256 checksum of encrypted object
→ private B2 upload over HTTPS
→ non-sensitive manifest
```

The offline recovery custodian retains the decryption private key outside the Kubernetes cluster and outside the B2 bucket. The backup Job may receive only a public encryption key. A public key is not a substitute for access control; B2 bucket/key restrictions remain mandatory.

Example object-path shape only:

```text
siswa-pos/staging/postgres/YYYY/MM/DD/<UTC timestamp>-pre-migration.dump.age
siswa-pos/staging/postgres/YYYY/MM/DD/<UTC timestamp>-pre-migration.dump.age.sha256
siswa-pos/staging/postgres/YYYY/MM/DD/<UTC timestamp>-pre-migration.manifest.json
```

The manifest must include only non-sensitive metadata: UTC timestamp, encrypted object key, checksum, dump/restore tool version, database major version, release image digest, and outcome status. It must not include database rows, label images, raw OCR text, credentials, client IPs, or connection strings.

## Future Kubernetes injection boundary

After separately approved implementation, create the required credentials directly in Kubernetes, outside Git. The final Secret naming may differ, but the separation must remain:

| Runtime input | Intended destination | Rule |
| --- | --- | --- |
| Backup-writer key ID and application key | Dedicated backup Job only | Never the web Deployment or Git repository |
| Bucket/region/endpoint configuration | Dedicated backup Job only | Not logged; no account identifiers in public documentation |
| Encryption public key | Dedicated backup Job only | Private recovery key stays offline |
| Restore-reader key | One-time approved restore environment only | Never mounted in routine backup or web workloads |

The eventual Job image must be pinned by immutable digest, contain PostgreSQL 16 client tools, encryption tooling and an S3-compatible client, and be reviewed for supply-chain exposure before use.

## Required empty-bucket checks

Before a real database dump is permitted, perform and record these checks with a harmless fictional test object only:

- [ ] Bucket is private and unauthenticated object access fails.
- [ ] Backup-writer key can write only inside the intended prefix.
- [ ] Backup-writer key cannot administer the bucket or delete retained recovery objects.
- [ ] Restore-reader key cannot write objects or administer the bucket.
- [ ] Encrypted fictional test object uploads over HTTPS and its checksum matches.
- [ ] Access to the object is visible only to the designated roles.
- [ ] Lifecycle/versioning behavior matches the approved retention decision.

Delete the harmless test object only if its removal conforms to the selected version/retention controls.

## Go/no-go for the first database backup

Do not run `pg_dump` until every item is true:

- [ ] Backblaze account recovery/MFA controls are complete.
- [ ] Private bucket and restricted keys are configured and independently checked.
- [ ] Application-side encryption recovery process is documented and held offline.
- [ ] Empty-bucket checks passed with fictional data.
- [ ] Backup Job image, manifest, Secret-injection method and logging behavior were reviewed.
- [ ] Restore target design is isolated from the live staging PVC.
- [ ] The staging change window explicitly authorises backup creation and restore drill.

## Explicit non-goals

This checklist does not authorise:

- creating an external account, bucket or application key;
- generating or sharing any credential;
- creating Kubernetes Secrets/Jobs;
- dumping/restoring the database;
- changing Cloudflare, the Tunnel, Traefik, or staging traffic routing;
- migrating/deploying the application; or
- using real parcel, receiver, identity-document, label or OCR data.
