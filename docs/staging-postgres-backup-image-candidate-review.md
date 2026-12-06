# PostgreSQL backup-image candidate review

> **Planning-only candidate record — 2026-10-11.** This review does not fill the Dockerfile placeholders, build or publish an image, create an age key, create Kubernetes resources, access PostgreSQL, use a B2 credential, or transfer an object. It contains public software artifact references and checksums only; it contains no infrastructure identifiers, credentials, public recipient, private key, database URL, endpoint, bucket name, receiver data or parcel data.

## Decision status

The candidates below are suitable for a future **separate source-pinning review**. They are not approved runtime inputs today.

The following safeguards remain unchanged:

```text
backup-image/Dockerfile remains intentionally non-buildable
siswa-pos-postgres-backup Job remains suspended
BACKUP_EXECUTION_APPROVED remains not-approved
no Secrets, public recipient, image digest or object-store values exist in Git
```

## Architecture preflight result

A separately approved, read-only Kubernetes query on 2026-10-11 returned one unique protected-staging node architecture:

```text
amd64
```

This selects the `amd64` rows below as the only candidates eligible for a future source-pinning review. The check returned only architecture values; hostnames, IP addresses, tunnel details and credentials are intentionally not recorded. This result does **not** approve a Dockerfile edit, image build, image publication, Kubernetes change, B2 request or database operation.

## Candidate: PostgreSQL client base

| Field | Candidate | Review requirement before pinning |
| --- | --- | --- |
| Repository | Docker Official Image `postgres` | Confirm official publisher/provenance at the registry |
| Candidate tag | `postgres:16.15-bookworm` | Keep the PostgreSQL 16 client major aligned with the documented staging PostgreSQL 16.15 tools |
| Operating-system suite | Debian Bookworm | Preserve the suite-qualified tag rather than an unqualified `postgres:16` tag |
| Image digest | **Not selected** | Resolve the multi-platform index and the required platform digest in the approved pinning change; record both immutable SHA-256 values and an image scan/SBOM result |
| Runtime account | `postgres` numeric UID/GID 999 is expected by the current source design | Inspect the selected immutable image and confirm the account still exists before using the numeric Pod security context |

A tag is mutable. It is a candidate locator only, not a pin. The future approved source-pinning change must resolve the tag again from the official registry for the selected architecture and replace the Dockerfile placeholder with a verified immutable digest. Do not use a registry response dated after this review date.

## Candidate: age encryption utility

The candidate is **age v1.2.1**, a published security-fix release. The future key-ceremony plan still applies: the backup Job receives only an age public recipient; the private recovery key remains in the password-manager and encrypted removable-drive custody model.

| Target architecture | Public release archive | Candidate SHA-256 |
| --- | --- | --- |
| `amd64` | `age-v1.2.1-linux-amd64.tar.gz` | `7df45a6cc87d4da11cc03a539a7470c15b1041ab2b396af088fe9990f7c79d50` |
| `arm64` | `age-v1.2.1-linux-arm64.tar.gz` | `57fd79a7ece5fe501f351b9dd51a82fbee1ea8db65a8839db17f5c080245e99f` |

Future review requirements:

1. confirm that the selected archive is still the exact release asset for tag `v1.2.1` and has the candidate SHA-256 above;
2. verify the upstream age release provenance/proof using an independently obtained verification tool and trusted project instructions;
3. record the selected archive, its SHA-256, release tag/commit and verification outcome in the private change record; and
4. check for relevant age security advisories again immediately before building.

Do not substitute a `.proof` file for the binary archive in the Dockerfile, copy a public recipient into source, or generate a key while performing this candidate review.

## Candidate: S3-compatible upload utility

The candidate is **s5cmd v2.3.0**. Its direct local-file-to-object `cp` command matches the write-only backup-flow design; the entrypoint intentionally prohibits `sync`, listing, delete and bucket-administration commands.

| Target architecture | Public release archive | Candidate SHA-256 |
| --- | --- | --- |
| `amd64` | `s5cmd_2.3.0_Linux-64bit.tar.gz` | `de0fdbfa3aceae55e069ba81a0fc17b2026567637603734a387b2fca06c299b4` |
| `arm64` | `s5cmd_2.3.0_Linux-arm64.tar.gz` | `1439f0d00ecedcd2a2f1f2c6749bbb0152b2257bf5086f29646ec8ae38798e24` |

The candidate checksums come from the release's published `s5cmd_checksums.txt`. A future source-pinning review must independently retrieve that file and archive over HTTPS, verify the hash, inspect the selected archive contents, and check advisories/release notes before use. It must also confirm that the selected version still supports the planned custom HTTPS S3-compatible endpoint without requiring a list, delete, read or administrative credential.

## Pinning gate — future separate approval

Do not replace `REPLACE_WITH_REVIEWED_*` values until all items are approved:

- [ ] Protected-staging architecture is read-only confirmed and recorded without sensitive host details.
- [ ] PostgreSQL base index and platform-specific image digests are collected from the official registry for the review date.
- [ ] The selected immutable PostgreSQL image has been scanned and its PostgreSQL 16 client version/user account verified.
- [ ] The matching age and s5cmd archives have the exact hashes above and their upstream provenance has been reviewed.
- [ ] Current CVE/advisory review has no unresolved blocker or mitigation is accepted in the change record.
- [ ] A reviewer has compared the future Dockerfile values against this record and approved the source change.
- [ ] The result remains source-only: no `docker build`, registry push, key creation, Secret, B2 request, database connection, Job apply or object transfer.

## References used for this candidate review

- PostgreSQL official image source: <https://github.com/docker-library/postgres>
- PostgreSQL official image documentation: <https://hub.docker.com/_/postgres>
- age v1.2.1 release: <https://github.com/FiloSottile/age/releases/tag/v1.2.1>
- s5cmd v2.3.0 release and checksum manifest: <https://github.com/peak/s5cmd/releases/tag/v2.3.0>

These public references are evidence sources, not build instructions. Retrieve them afresh during the future approved pinning review rather than trusting cached browser data.
