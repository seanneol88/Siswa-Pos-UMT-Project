# Protected-staging edge-rate-limit runbook

> **Prepared configuration only.** Nothing in this document has been applied to Cloudflare, Traefik, Kubernetes, the staging database or the public application.

This runbook prepares the approved Cloudflare-primary and Traefik-fallback rate limits for `https://staging.siswapos.app`. It does not authorise an application deployment, a database migration, or the use of real receiver/parcel information.

## Security boundary

- Cloudflare Access remains the identity gate for staging.
- Cloudflare rate limits are the public-edge control.
- Traefik rate limits are a defence-in-depth fallback at the Kubernetes origin.
- The Traefik configuration trusts `CF-Connecting-IP` only from host loopback after the Cloudflare Tunnel is explicitly changed to target Traefik through the documented local NodePort path.
- Never add an unauthenticated origin route or expose PostgreSQL publicly.

## Current routing observation

At planning time, `staging.siswapos.app` reaches the older demo workload through a Cloudflare Tunnel route that targets the internal Kubernetes Service directly. It does **not** traverse Traefik, so the deferred Traefik middlewares in this repository are not active for the current route.

Do not apply `siswa-pos-staging-edge-hardening.yaml` until the separately prepared [tunnel-through-Traefik plan](./staging-tunnel-through-traefik-plan.md) has passed its pre-flight checks and a staging change window explicitly approves the route update.

## Intended limits

| Request | Cloudflare primary limit | Traefik fallback limit |
| --- | --- | --- |
| `POST /api/auth/login` | 5 requests per client IP / 10 minutes; block or managed challenge for 10 minutes | 5 / 10 minutes, burst 2 |
| `/api/staff/parcels*` | 120 requests per client IP / minute | 120 / minute, burst 20 |
| `POST /api/staff/collections/verify` | 30 requests per client IP / minute | 30 / minute, burst 5 |
| Other `/api/staff/*` | 60 requests per client IP / minute | 60 / minute, burst 10 |

The UI/static route is not rate limited by this configuration. The limits above protect operational APIs while retaining normal staff workflows.

## 1. Read-only prerequisites — required before any staging change

Do not make configuration changes until all items below are evidenced in the staging change record.

1. Confirm `staging.siswapos.app` is Cloudflare proxied and still protected by Cloudflare Access.
2. Confirm the only path to the staging IngressRoute is the Cloudflare Tunnel. The existing `siswa-pos-cloudflared-origin-only` middleware must be present and rejecting direct traffic.
3. Confirm Cloudflare Tunnel requests reach Traefik with a non-empty `CF-Connecting-IP` header. Do not log, publish or paste real client IP addresses; a redacted request-header check is sufficient.
4. Confirm the installed Traefik CRDs accept `Middleware.spec.rateLimit.sourceCriterion.requestHeaderName`.
5. Confirm the `siswa-pos` namespace and `siswa-pos-web` Service exist, and record the exact currently deployed image digest/tag.
6. Record the staging database backup and restore plan. Do not migrate or reset staging while this runbook is only in the preparation phase.

## 2. Configure Cloudflare rate limiting

In the Cloudflare dashboard for the `siswapos.app` zone, create four rules using the **Rate limiting rules** interface. Scope every rule to the staging hostname only and use the client IP characteristic. Prefer a managed challenge or block action according to the organisation's staging policy.

Suggested match expressions:

```text
(http.host eq "staging.siswapos.app" and http.request.method eq "POST" and http.request.uri.path eq "/api/auth/login")
```

```text
(http.host eq "staging.siswapos.app" and starts_with(http.request.uri.path, "/api/staff/parcels"))
```

```text
(http.host eq "staging.siswapos.app" and http.request.method eq "POST" and http.request.uri.path eq "/api/staff/collections/verify")
```

```text
(http.host eq "staging.siswapos.app" and starts_with(http.request.uri.path, "/api/staff/") and not starts_with(http.request.uri.path, "/api/staff/parcels") and http.request.uri.path ne "/api/staff/collections/verify")
```

Set the thresholds and periods from the table above. The final generic staff rule excludes the two specialised routes so their limits are not accidentally compounded.

## 3. Traefik fallback configuration — do not apply during preparation

`k8s/deferred/siswa-pos-staging-edge-hardening.yaml` contains the matching Traefik middlewares and an update to the deferred `siswa-pos-staging` IngressRoute. It is deliberately not referenced by `k8s/base/kustomization.yaml`. `k8s/deferred/traefik-cloudflared-loopback-forwarded-headers.yaml` prepares the K3s Traefik forwarded-header trust boundary required before rate limits can use `CF-Connecting-IP` safely.

After explicit staging-change approval and completion of the prerequisites, an authorised operator can validate the manifests against the live cluster before considering an apply:

```powershell
kubectl apply --dry-run=server -f .\k8s\deferred\traefik-cloudflared-loopback-forwarded-headers.yaml
kubectl apply --dry-run=server -f .\k8s\deferred\siswa-pos-traefik-ingressroute.yaml
kubectl apply --dry-run=server -f .\k8s\deferred\siswa-pos-staging-edge-hardening.yaml
```

A dry-run is not a deployment. Do not run `kubectl apply` without a separate approved change window.

## 4. Required non-destructive validation after approved application

Use a staff test account and fictional test data only.

1. Verify unauthenticated `POST /api/auth/login` attempts are throttled at the configured limit (expect HTTP `429` or the configured Cloudflare challenge/block response).
2. Verify a normal staff scanner lookup and collection-attestation request remain usable below the thresholds.
3. Verify the request is attributed to the Cloudflare client IP, not the shared tunnel/Traefik address, using redacted logs or a safe dashboard event view.
4. Verify direct-origin access remains rejected.
5. Verify the API response headers remain private/no-store and the local OCR image still produces no upload request.
6. Record only aggregate results and fictional tracking values; never store screenshots containing actual label details, receiver information, client IPs, credentials, or session values.

## Rollback

- Disable the new Cloudflare rate-limit rules first if they interrupt authorised staff work.
- Restore the prior `siswa-pos-staging` IngressRoute from `k8s/deferred/siswa-pos-traefik-ingressroute.yaml` if the Traefik manifest was approved and applied.
- Do not roll back by exposing a direct origin or by removing Cloudflare Access.
