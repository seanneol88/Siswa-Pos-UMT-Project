# PostgreSQL backup-image source-pinning evidence

> **Read-only evidence record — not a source pin.** This document records public metadata queries and public-release review results only. It does not modify the Dockerfile, build/pull/run/push an image, create encryption keys, access B2/PostgreSQL, create Kubernetes resources, or transfer any object.

## Scope and result

The protected-staging architecture preflight selected `linux/amd64`. An anonymous, public Docker Official Registry metadata query then resolved the current candidate `postgres:16.15-bookworm` references below.

| Evidence item | Observed value | Status |
| --- | --- | --- |
| Image-index digest | `sha256:5264710be20f409750ac6dc4e5706dcef929c87e241605463f0f9aefa932a8d9` | Observed; not inserted in source |
| `linux/amd64` manifest digest | `sha256:5983db9a9c6ad225a48a46cfe2e03e6680b1826662befd0465eb05b34cb1c64e` | Observed; not inserted in source |
| Image config digest | `sha256:cadebe7c08430c896edac883fa92f8de2c36e330805e770fbee8a7eae13f144f` | Observed; not inserted in source |
| PostgreSQL major from config | `16` | Matches the required client major |
| PostgreSQL package version from config | `16.15-1.pgdg12+2` | Consistent with the planned PostgreSQL 16.15 client target |
| Config default user | root/default | Expected; the derived backup image explicitly changes to numeric user/group 999 |
| Config history account evidence | PostgreSQL UID and GID `999` provisioning records both present | Supports the source image's numeric non-root runtime design |

The query requested only the image index, selected platform manifest and small config metadata. It did not request image layers, create a local image, execute a container, or use registry credentials belonging to the project owner.

## Tool-candidate evidence

### age

```text
Release: v1.2.1
Selected archive: age-v1.2.1-linux-amd64.tar.gz
Candidate SHA-256: 7df45a6cc87d4da11cc03a539a7470c15b1041ab2b396af088fe9990f7c79d50
```

A public release archive was downloaded into a disposable local temporary directory solely to calculate this candidate SHA-256; it was not extracted, installed, executed or retained. The release is a documented security-fix release. Before source pinning, the archive and upstream proof must still be independently verified according to the age project's trusted verification guidance.

### s5cmd

```text
Release: v2.3.0
Selected archive: s5cmd_2.3.0_Linux-64bit.tar.gz
Candidate SHA-256: de0fdbfa3aceae55e069ba81a0fc17b2026567637603734a387b2fca06c299b4
```

The candidate SHA-256 is from the release's published checksum manifest. Before source pinning, independently download the exact archive and checksum manifest over HTTPS, verify the archive hash, inspect its contents and review release provenance.

## Public advisory-query evidence

Public OSV queries for the precise Go module/version pairs returned zero matching vulnerability records at query time:

```text
filippo.io/age v1.2.1
github.com/peak/s5cmd v2.3.0
```

This is limited evidence only. It does **not** prove an absence of vulnerabilities and does not replace an image scan, SBOM analysis, upstream advisory review or the application dependency review already tracked elsewhere.

## Remaining blockers before any Dockerfile source pin

All items below remain required. Until every item is reviewed and the owner explicitly authorises source pinning, leave every `REPLACE_WITH_REVIEWED_*` placeholder unchanged.

- [ ] Re-query the official registry at the actual approved pinning time and confirm the image-index and `linux/amd64` manifest digests above still resolve for `postgres:16.15-bookworm`.
- [ ] Capture private, non-secret evidence of that query and independently review the selected image's official provenance.
- [ ] Produce and review an image scan and SBOM for the selected immutable base/image recipe.
- [ ] Independently verify age release provenance/proof and the selected archive SHA-256.
- [ ] Independently verify the s5cmd release checksum manifest, provenance and selected archive SHA-256.
- [ ] Review current upstream and distribution-specific security advisories immediately before source pinning.
- [ ] Review a narrow Dockerfile-only patch that keeps the Job suspended and its execution gate `not-approved`.
- [ ] Obtain separate explicit approval for source pinning; image build/push and all runtime actions remain separately gated.

## Explicit non-goals

This record does not authorise changing a Dockerfile argument; copying a recipient/key/credential into any file; generating a key; downloading a container image; building/scanning/publishing an image; creating a Secret; accessing a database; contacting B2; or applying/running Kubernetes resources.

## Public sources

- Docker Official Image registry metadata for `library/postgres`
- age v1.2.1 release: <https://github.com/FiloSottile/age/releases/tag/v1.2.1>
- s5cmd v2.3.0 release: <https://github.com/peak/s5cmd/releases/tag/v2.3.0>
- OSV API: <https://osv.dev>

The sources above provide review evidence, not runtime configuration. They must be retrieved and verified afresh at the approved source-pinning change.
