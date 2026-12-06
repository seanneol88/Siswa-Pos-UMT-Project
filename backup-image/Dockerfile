# syntax=docker/dockerfile:1.7
# SOURCE-ONLY / INTENTIONALLY NOT BUILDABLE AS COMMITTED.
#
# The REPLACE values below must be replaced only through an approved change
# after release provenance, signatures/checksums, CVEs and PostgreSQL-major
# compatibility are reviewed. Do not build or push this file during planning.
# The build context must be this directory, never the repository root.

ARG POSTGRES_16_BASE_IMAGE=postgres:16.15-bookworm@sha256:REPLACE_WITH_REVIEWED_DIGEST
FROM ${POSTGRES_16_BASE_IMAGE}

ARG AGE_VERSION=REPLACE_WITH_REVIEWED_VERSION
ARG AGE_TARBALL_SHA256=REPLACE_WITH_REVIEWED_SHA256
ARG AGE_LINUX_ARCH=REPLACE_WITH_REVIEWED_ARCHITECTURE
ARG S5CMD_RELEASE_URL=REPLACE_WITH_REVIEWED_HTTPS_RELEASE_URL
ARG S5CMD_TARBALL_SHA256=REPLACE_WITH_REVIEWED_SHA256

# Fail closed if a future operator tries to build without completing the
# reviewed supply-chain record. Values are never secrets.
RUN test "${AGE_VERSION}" != "REPLACE_WITH_REVIEWED_VERSION" \
 && test "${AGE_TARBALL_SHA256}" != "REPLACE_WITH_REVIEWED_SHA256" \
 && test "${AGE_LINUX_ARCH}" != "REPLACE_WITH_REVIEWED_ARCHITECTURE" \
 && test "${S5CMD_RELEASE_URL}" != "REPLACE_WITH_REVIEWED_HTTPS_RELEASE_URL" \
 && test "${S5CMD_TARBALL_SHA256}" != "REPLACE_WITH_REVIEWED_SHA256"

# The downloaded release artifacts are checksum-verified before extraction.
# Remote ADD is intentionally constrained by a SHA-256 value reviewed during
# the future implementation change; no package manager is used at build time.
ADD --checksum=sha256:${AGE_TARBALL_SHA256} \
  https://github.com/FiloSottile/age/releases/download/v${AGE_VERSION}/age-v${AGE_VERSION}-linux-${AGE_LINUX_ARCH}.tar.gz \
  /tmp/age.tar.gz
ADD --checksum=sha256:${S5CMD_TARBALL_SHA256} \
  ${S5CMD_RELEASE_URL} \
  /tmp/s5cmd.tar.gz

RUN set -eu; \
    mkdir -p /tmp/age /tmp/s5cmd; \
    tar -xzf /tmp/age.tar.gz -C /tmp/age; \
    tar -xzf /tmp/s5cmd.tar.gz -C /tmp/s5cmd; \
    install -m 0555 /tmp/age/age/age /usr/local/bin/age; \
    install -m 0555 /tmp/s5cmd/s5cmd /usr/local/bin/s5cmd; \
    rm -rf /tmp/age /tmp/s5cmd /tmp/age.tar.gz /tmp/s5cmd.tar.gz; \
    age --version >/dev/null; \
    s5cmd version >/dev/null

COPY --chmod=0555 siswa-pos-postgres-backup /usr/local/bin/siswa-pos-postgres-backup

# `postgres` is the non-root account already present in the reviewed
# PostgreSQL base image. The deferred Job supplies an fsGroup-compatible
# ephemeral /work volume and a read-only root filesystem.
USER 999:999
WORKDIR /work
ENTRYPOINT ["/usr/local/bin/siswa-pos-postgres-backup"]
