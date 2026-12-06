# Deferred protected-staging deployment boundary

> **No protected-staging deployment is approved by this document.** The current Siswa Pos submission is the fictional-data minimum-data MVP on the feature branch. Keep PR #1 as Draft unless the project owner explicitly changes that decision.

## Current release status

The implemented workflow is ready for code/submission review after local fictional-data validation and passing GitHub Actions checks. It is not a live staging or production release.

The old demo Kubernetes/deployment configuration predates the minimum-data workflow and must not be used to deploy it.

## Required gates before a future protected-staging deployment

All of the following require separate explicit approval and a change window:

1. Review the final application image and compatibility of the current Prisma schema/migration path.
2. Complete the separately documented encrypted logical PostgreSQL backup path.
3. Build/scan/review the dedicated backup image, create the approved runtime-secret boundaries, and perform an isolated fictional-data restore drill.
4. Confirm Cloudflare Access remains enforced and separately approve any Tunnel/Traefik/rate-limit route change.
5. Review deferred Kubernetes resources and use an immutable application image reference.
6. Deploy only fictional staging records, run protected smoke checks, and retain a documented rollback owner/decision path.

See:

- [`staging-postgres-backup-and-rollback.md`](./staging-postgres-backup-and-rollback.md)
- [`staging-postgres-backup-job-implementation.md`](./staging-postgres-backup-job-implementation.md)
- [`staging-tunnel-through-traefik-plan.md`](./staging-tunnel-through-traefik-plan.md)
- [`staging-edge-rate-limits.md`](./staging-edge-rate-limits.md)

## Never use these shortcuts

- Do not deploy the old demo manifest for the minimum-data workflow.
- Do not reset, migrate, seed, back up, or restore protected staging without its approved change plan.
- Do not place B2/database/encryption credentials in Git, CI, screenshots, or a web Deployment.
- Do not weaken Cloudflare Access, Tunnel, or origin controls to meet a deadline.
- Do not use real operational data during academic prototype validation.
