# Protected-staging tunnel-through-Traefik plan

> **Planning only.** This document does not change Cloudflare Tunnel routing, Cloudflare Access, rate limits, Traefik, Kubernetes, the Siswa Pos deployment, or the database. Do not include a Tunnel token, connector identifier, private address, node address, client IP, database URL, credential, receiver detail or backup object identifier in Git, screenshots or chat.

## Why this route change is planned

Planning evidence established the following:

- `staging.siswapos.app` is protected by Cloudflare Access.
- A system-level `cloudflared` service runs on the K3s host.
- The current published application route targets the internal `siswa-pos-web` Kubernetes Service directly.
- The current staging workload is an older fictional demo release, not the reviewed minimum-data/OCR implementation.
- No Siswa Pos Traefik `IngressRoute` or `Middleware` is currently active.
- Traefik is available through its K3s HTTP NodePort. A local request with a fictional hostname reached Traefik and correctly returned `404`.
- No Traefik forwarded-header trust setting is visible in the running Deployment.
- The K3s packaged Traefik HelmChart has no existing `HelmChartConfig` at planning time.

The direct route bypasses Traefik, so it cannot use the prepared Traefik origin restriction or API rate limits. The proposed future design sends only the Siswa Pos staging hostname through Traefik while retaining Cloudflare Access and Cloudflare edge rate limits.

## Intended request path

```text
browser
→ Cloudflare Access policy
→ Cloudflare public-edge rate-limit rules
→ Cloudflare Tunnel
→ cloudflared system service on the K3s host
→ 127.0.0.1:<recorded Traefik HTTP NodePort>
→ Traefik web entry point
→ loopback-only origin middleware
→ route-specific Traefik rate-limit middleware
→ siswa-pos-web Kubernetes Service
```

The exact NodePort is intentionally not recorded here. The authorised operator must query and record it in the private change record immediately before the approved change. It must be retested after a Traefik Service replacement or K3s upgrade.

## Required deferred repository artifacts

| Artifact | Purpose | Deployment state |
| --- | --- | --- |
| `k8s/deferred/traefik-cloudflared-loopback-forwarded-headers.yaml` | Trusts forwarded client headers only from IPv4/IPv6 host loopback on Traefik's `web` entry point | Deferred; not referenced by kustomize |
| `k8s/deferred/siswa-pos-traefik-ingressroute.yaml` | Restricts the staging route to loopback and routes the hostname to `siswa-pos-web` | Deferred; not referenced by kustomize |
| `k8s/deferred/siswa-pos-staging-edge-hardening.yaml` | Adds login/staff API rate-limit middlewares and ordered hostname routes | Deferred; not referenced by kustomize |
| `docs/staging-edge-rate-limits.md` | Cloudflare-primary and Traefik-fallback limits, validation and rollback | Planning document only |

The loopback source restriction must remain limited to `127.0.0.1/32` and `::1/128`. Do not trust the broad pod CIDR or LAN-originated connections for `CF-Connecting-IP` attribution.

## Pre-flight gate — all required before an approved route change

- [ ] PR remains reviewed, CI-passing, and approved according to the project review process.
- [ ] The intended immutable application image is available and its release/change record is identified.
- [ ] The S3-compatible logical-backup and restore-drill gates in `staging-postgres-backup-and-rollback.md` are complete.
- [ ] Cloudflare Access policy has a confirmed authorised operator and remains enforced for the staging hostname.
- [ ] The selected Cloudflare Tunnel is healthy. Only the `staging.siswapos.app` route is in scope; other published applications are out of scope.
- [ ] The current direct-service route, target, and rollback operator are recorded privately in the change record—not in Git.
- [ ] The current Traefik HTTP NodePort is queried on the host and a harmless local fake-host request reaches Traefik.
- [ ] Any HelmChartConfig created after this plan is reviewed and merged; do not overwrite unrelated Traefik settings.
- [ ] Cloudflare edge rate-limit rules are reviewed and ready to be enabled for the staging hostname only.
- [ ] Tests use fictional records only. No label images, raw OCR text, real receiver details or credentials are used.

## Future approved change order

This sequence is for a separately approved change window. It is not a command to execute now.

1. Confirm the database backup and restore drill evidence, current image, current Tunnel service target, and NodePort in the private change record.
2. Validate all three deferred Traefik manifests using server-side dry-run. Do not use a client-only dry-run as the only compatibility check.
3. Apply the loopback forwarded-header boundary, then the loopback-only Siswa Pos IngressRoute and rate-limit middlewares.
4. Test the new route locally from the K3s host with a fictional host/request. Confirm non-loopback/lateral access does not gain trusted `CF-Connecting-IP` attribution.
5. Update **only** the `staging.siswapos.app` published application service in the Cloudflare Tunnel to the private, recorded local Traefik HTTP NodePort. Do not modify other tunnel routes.
6. Verify the browser still reaches Cloudflare Access before the staging application.
7. Validate a normal authenticated fictional-data staff workflow below the rate thresholds.
8. Validate configured throttling with controlled, non-destructive requests. Record aggregate result/status only; do not publish headers, session values, IPs, credentials or parcel details.
9. Confirm the staging API uses no-store/security headers and that browser-only OCR still makes no image-upload request.

## Rate-limit header trust boundary

Cloudflare sets `CF-Connecting-IP` for requests that pass through its edge. Traefik must accept this header only when the immediate peer is the local cloudflared process reaching the recorded loopback NodePort.

The deferred HelmChartConfig therefore trusts the header only from loopback. The Siswa Pos Traefik route separately allows only loopback request sources. These two controls prevent a LAN client that reaches the NodePort from choosing a fake client address to avoid rate limits.

This assumption must be verified during the approved change: K3s network translation must preserve the loopback source as seen by Traefik. If it does not, stop the change and redesign the source-trust boundary; do not widen trusted IP ranges as a workaround.

## Rollback

If Cloudflare Access, staff workflows, health checks, routing, or rate limits fail after the approved Tunnel update:

1. Restore only the `staging.siswapos.app` Tunnel service target to the private, pre-change direct-service target recorded in the change record.
2. Confirm Cloudflare Access again protects the restored route.
3. Keep the failed Traefik artifacts for diagnosis only if they do not affect other hostnames. Otherwise roll back the three applied Traefik artifacts in reverse order, preserving any independently required cluster settings.
4. Do not remove Cloudflare Access, expose the database, weaken source restrictions, or use a raw node address as a public origin.
5. Record the non-sensitive failure point and stop. Do not retry blind changes.

A Tunnel route rollback restores traffic routing only. If an application release or database migration was part of the same approved window, follow the separate application/database rollback plan.

## Explicit non-goals during planning

This plan does not authorise:

- changing a Cloudflare Tunnel route;
- applying HelmChartConfig, IngressRoute or Middleware resources;
- changing Cloudflare Access, DNS or rate-limit rules;
- modifying the Traefik service or NodePort;
- building/deploying an image;
- creating a backup, restore target, migration, seed, reset or real record; or
- testing with real labels or personal information.
