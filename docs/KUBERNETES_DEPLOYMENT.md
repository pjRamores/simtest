# Kubernetes Deployment Guide

Deploy SimTest to any Kubernetes cluster as two workloads — the **API** (Node/Express serving the serverless handlers) and the **client** (Vite SPA served by nginx) — with scheduled maintenance handled by native **CronJobs**. MongoDB stays external (Atlas or self-managed).

All manifests and Dockerfiles live in [`infra/k8s/`](../infra/k8s).

## Architecture

```
Internet -> Ingress (TLS) -> /api, /sitemap.xml, /robots.txt, /ads.txt, /app-ads.txt -> Service simtest-api (Express :3001)
↳ /* ------------------------------------------ -> Service simtest-client (nginx :8080)
```

CronJobs -> POST /api/cron/* (Bearer SCHEDULED_FUNCTIONS_SECRET) --------------------> simtest-api
simtest-api -> MongoDB Atlas / external MongoDB
```

- The client image bundles the published static snapshots (`/data/exam-catalog.json`, `/data/ads-config.json`, help content) at build time.
- The client nginx also proxies `/api` and the SEO routes, so the app works same-origin even when the client service is reached directly (e.g. Docker Compose).
- The API image reuses `api/server.ts` (`node dist/server.js`), which serves every `/api/*`, SEO, and cron route — no application code changes are required.

## Prerequisites

- A Kubernetes cluster (1.27+) and `kubectl`.
- An ingress controller (`ingress-nginx`); for automatic TLS, `cert-manager` with a `ClusterIssuer` named `letsencrypt-prod` (or edit `ingress.yaml`).
- A container registry you can push to.
- A MongoDB connection string (Atlas M0 is enough to start).
- A Resend API key for transactional email.

## Files

```bash
| File                       | Purpose                   |
| ---------------------------- | ----------------------------- |
| `infra/k8s/api.Dockerfile`    | Multi-stage build for the Express API image |
| `infra/k8s/client.Dockerfile` | Multi-stage build for the nginx SPA image |
| `infra/k8s/nginx.conf`       | SPA fallback + `/api` and SEO proxying |
| `infra/k8s/namespace.yaml`    | `simtest` namespace         |
| `infra/k8s/configmap.yaml`    | Non-secret runtime config   |
| `infra/k8s/secret.example.yaml` | Template for the Secret (copy -> `secret.yaml`) |
| `infra/k8s/api.yaml`           | API Deployment + Service + HPA |
| `infra/k8s/client.yaml`        | Client Deployment + Service |
| `infra/k8s/ingress.yaml`        | Ingress + TLS routing        |
| `infra/k8s/cronjobs.yaml`         | 17 CronJobs mirroring the Vercel schedule |
| `infra/k8s/kustomization.yaml`   | Ties the manifests together |
| `infra/k8s/docker-compose.yaml`   | Local image smoke test      |
```

## 1. Build & push images

From the repository root:

```bash
``bash
REG=your-registry
TAG=$(git rev-wrap --short HEAD)

docker build -f infra/k8s/api.Dockerfile    -t $REG/simtest-api:$TAG .
docker build -f infra/k8s/client.Dockerfile -t $REG/simtest-client:$TAG .
```

docker push $REG/simtest-api:$TAG
docker push $REG/simtest-client:$TAG
```

Set the images in `infra/k8s/kustomization.yaml` (`newName`) or edit `api.yaml` and `client.yaml` directly.

### Private / mirrored registries

If Docker Hub is restricted in your environment, point the base images at your mirror via build args (no `FROM` edits needed):

```bash
docker build -f infra/k8s/api.Dockerfile \
  --build-arg NODE_IMAGE=my-registry/node:20-bookworm-slim \
  -t $REG/simtest-api:$TAG .
```

docker build -f infra/k8s/client.Dockerfile \
  --build-arg NODE_IMAGE=my-registry/node:20-bookworm-slim \
  --build-arg NGINX_IMAGE=my-registry/nginx-unprivileged:1.27-alpine \
  -t $REG/simtest-client:$TAG .
```

The `curlimages/curl` image used by the CronJobs (`infra/k8s/cronjobs.yaml`) may also need to be swapped for a mirrored equivalent.

## 2. Configure

Non-secret settings are in `infra/k8s/configmap.yaml`. Update at least `FRONTEND_URL`, `APP_URL`, `EMAIL_FROM`, and `MONGODB_DB_NAME`.

Create the Secret from the example (never commit the filled-in file):

```
``bash
kubectl apply -f infra/k8s/namespace.yaml
cp infra/k8s/secret.example.yaml infra/k8s/secret.yaml
# edit secret.yaml with real values, then:
kubectl apply -f infra/k8s/secret.yaml
```

`SCHEDULED_FUNCTIONS_SECRET` is **required in production** — the CronJobs send it as `Authorization: Bearer <secret>` and the API rejects unauthenticated cron calls when `NODE_ENV=production`.

## 3. Deploy

```bash
kubectl apply -k infra/k8s
kubectl -n simtest rollout status deploy/simtest-api
kubectl -n simtest rollout status deploy/simtest-client
```
## 4. One-time database bootstrap

The API image ships the seed scripts, so you can bootstrap indexes and seed content with a Job that reuses the API image, ConfigMap, and Secret. Example manifest:

```yaml
apiVersion: batch/v1
kind: Job
metadata:
  name: setup-indexes
  namespace: simtest
spec:
  backoffLimit: 1
  template:
    spec:
      restartPolicy: Never
      containers:
        - name: setup
          image: your-registry/simtest-api:TAG
          command: ['node', 'scripts/setup-indexes.js']
          envFrom:
            - configMapRef: { name: simtest-config }
            - secretRef: { name: simtest-secrets }
```

Apply it, then optionally run the same with ``command: ["node", "scripts/seed.js"]` to seed sample content and the admin user (``ADMIN_SEED_EMAIL` `/` `ADMIN_SEED_PASSWORD``}`).

## 5. Ingress & TLS

Point DNS at the ingress controller's external IP, set the host in `ingress.yaml`, and (with cert-manager) a certificate is issued into `simtest-tls`. Without cert-manager, pre-create the `simtest-tls` secret and remove the `cert-manager.io/cluster-issuer` annotation.

## 6. Scheduled jobs (CronJobs)

`cronjobs.yaml` mirrors the Vercel cron schedule: account deletions, export cleanup, ticket auto-close, inactivity checks, weekly-challenge assignment, study reminders, streak warnings, threat-score decay, security cleanup/report, IP-intelligence aggregation, monitoring health checks and alert rules, maintenance window auto start/end, sync-queue cleanup, and email-campaign dispatch. Each CronJob curls the matching `/api/cron/*` endpoint with the shared Bearer secret. `concurrencyPolicy: Forbid` prevents overlap on the minute-level jobs.

## 7. Scaling & health

- The API has an HPA (2-6 replicas at 70% CPU). Tune in `api.yaml`.
- Liveness/readiness probes hit `GET /api/health`.
- The client is stateless; scale replicas freely.

## 8. Updating

```bash
docker build -f infra/k8s/api.Dockerfile -t your-registry/simtest-api:NEWTAG .
docker push your-registry/simtest-api:NEWTAG
kubectl -n simtest set image deploy/simtest-api api=your-registry/simtest-api:NEWTAG
kubectl -n simtest rollout status deploy/simtest-api
# rollback if needed:
kubectl -n simtest rollout undo deploy/simtest-api
```

Rebuild the **client** image whenever you re-publish the exam-catalog/ads-config snapshots (they are baked into the image), then roll out `simtest-client`.

## 9. Local smoke test (Docker Compose)

```bash
bash
cd infra/k8s
docker compose up --build
# client: http://localhost:8080    api: http://localhost:3001/api/health
```

## Troubleshooting

- **API CrashLoopBackOff** - `kubectl -n simtest logs deploy/simtest-api`; usually a missing `MONGODB_URI`/`JWT_SECRET` or an unreachable database.
- **401 from CronJobs** - `SCHEDULED_FUNCTIONS_SECRET` in the Secret must match what the API expects; it is mandatory when `NODE_ENV=production`.
- **404 on refresh of app routes** - handled by the nginx SPA fallback (`try_files ... /index.html`); ensure the client image built correctly.
- **Wrong links in emails / CORS** - set `FRONTEND_URL`/`APP_URL` to the public HTTPS origin.
- **Native module errors (`@node-rs/bcrypt`)** - the images use Debian (glibc) `node:20-bookworm-slim`, which has prebuilt binaries; avoid switching the API base image to Alpine unless you verify musl support.