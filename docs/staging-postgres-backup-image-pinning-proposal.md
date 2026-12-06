# PostgreSQL backup-image source-pinning proposal

> **Proposal only — no values are inserted into the Dockerfile.** This document does not build, scan, publish or run an image; create a key, Secret, ConfigMap, Job or object-store resource; access PostgreSQL; or send/receive an object. The Dockerfile stays intentionally non-buildable and the deferred Job remains suspended with `BACKUP_EXECUTION_APPROVED=not-approved`.

## Purpose

This proposal converts the completed candidate review and read-only `amd64` architecture preflight into a future source-pinning checklist. The resulting public registry/config and tool-review observations are recorded in [staging-postgres-backup-image-pinning-evidence.md](./staging-postgres-backup-image-pinning-evidence.md). It identifies the non-secret values that a separate, approved Dockerfile-pinning change would need, but it intentionally leaves the PostgreSQL image digest unresolved until it can be read afresh from the official registry at the time of that change.

A source pinning change is more consequential than this proposal: it can make the dedicated image recipe buildable. It must not be combined with an image build, image push, Secret creation, key generation, B2 request, database operation or Kubernetes apply.

## Confirmed input

| Item | Status |
| --- | --- |
| Protected-staging node architecture | Read-only preflight confirmed `amd64` |
| PostgreSQL client compatibility target | Major 16, aligned with the documented staging PostgreSQL 16.15 client tools |
| Backup image runtime | Dedicated non-root image; only `pg_dump`, age, s5cmd, checksum tooling and the reviewed entrypoint |
| Deployment gate | Deferred Job remains suspended and has a second `not-approved` execution gate |

## Proposed immutable inputs

### PostgreSQL base image — unresolved until the pinning change

```text
Candidate repository/tag: postgres:16.15-bookworm
Required future form: postgres:16.15-bookworm@sha256:<officially-verified-index-digest>
Platform: linux/amd64
```

The full multi-platform index digest and the matching `linux/amd64` platform manifest digest must be retrieved directly from the official Docker registry during the future approved source-pinning review. Do not trust a cached tag, a shortened digest, or a registry result whose timestamp cannot be reconciled with the review date. The reviewer must retain private, non-secret evidence of the registry query, selected platform, image scan and SBOM.

This unresolved digest is the only blocker to an apply-ready Dockerfile pin. It is intentionally **not** replaced with a guess in source.

### age v1.2.1 — amd64 candidate

```text
Release tag: v1.2.1
Release archive: age-v1.2.1-linux-amd64.tar.gz
Archive URL: https://github.com/FiloSottile/age/releases/download/v1.2.1/age-v1.2.1-linux-amd64.tar.gz
SHA-256: 7df45a6cc87d4da11cc03a539a7470c15b1041ab2b396af088fe9990f7c79d50
```

Before insertion, the reviewer must fetch the release asset and upstream proof through independently verified project guidance, compare the archive SHA-256, inspect the archive contents, and check current age advisories. This review must not generate an age identity or public recipient.

### s5cmd v2.3.0 — amd64 candidate

```text
Release tag: v2.3.0
Release archive: s5cmd_2.3.0_Linux-64bit.tar.gz
Archive URL: https://github.com/peak/s5cmd/releases/download/v2.3.0/s5cmd_2.3.0_Linux-64bit.tar.gz
SHA-256: de0fdbfa3aceae55e069ba81a0fc17b2026567637603734a387b2fca06c299b4
```

Before insertion, independently obtain the archive and the release's checksum manifest over HTTPS, compare the SHA-256, inspect the archive contents, and review current advisories/release notes. The planned backup entrypoint remains direct-file `cp` only; no version of s5cmd authorises `sync`, list, delete, read, bucket creation or administration.

## Future patch boundary

Only after the unresolved PostgreSQL digest and all verification gates are approved, a narrowly scoped source-pinning patch may replace these Dockerfile placeholders:

| Dockerfile argument | Future value source |
| --- | --- |
| `POSTGRES_16_BASE_IMAGE` | Official `postgres:16.15-bookworm` immutable digest for `linux/amd64` |
| `AGE_VERSION` | `1.2.1` |
| `AGE_TARBALL_SHA256` | Verified age amd64 archive SHA-256 |
| `AGE_LINUX_ARCH` | `amd64` |
| `S5CMD_RELEASE_URL` | Verified s5cmd amd64 release-archive URL |
| `S5CMD_TARBALL_SHA256` | Verified s5cmd amd64 archive SHA-256 |

The patch must change no Kubernetes manifest other than documentation/checklist evidence. In particular, it must leave all of these unchanged:

```text
Job spec.suspend: true
BACKUP_EXECUTION_APPROVED: not-approved
no public recipient value
no database URL
no B2 endpoint, bucket or credential
no decryption private key
```

## Required approval gate before source pinning

- [ ] Official registry query retrieves both the current PostgreSQL image-index digest and the chosen `linux/amd64` manifest digest.
- [ ] PostgreSQL 16 client version and expected non-root user/group are verified from the selected immutable image metadata.
- [ ] Current image, age and s5cmd CVE/advisory review is recorded and accepted.
- [ ] age archive provenance/proof and SHA-256 are independently verified.
- [ ] s5cmd release checksum manifest and archive SHA-256 are independently verified.
- [ ] The proposed Dockerfile diff has a human review for supply-chain, architecture and no-secret requirements.
- [ ] The project owner explicitly authorises source pinning only, separately from image build/push and any runtime operation.

## Explicit non-goals

This proposal does not authorise resolving the PostgreSQL digest in source, changing a Dockerfile placeholder, installing or executing age/s5cmd, pulling/building/scanning/publishing an image, generating or using an encryption key, creating a Secret, contacting B2, accessing a database, or applying/running Kubernetes resources.
