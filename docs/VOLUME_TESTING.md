End-to-end volume testing for the SimTest API: seed a large pool of dummy users and drive the full exam flow with [k6](https://k6.io). Everything runs against a **dedicated, throwaway MongoDB instance** — never a shared or production database.

- Seeder: [`api/scripts/seed-volumeUsers.mjs`](../api/scripts/seed-volumeUsers.mjs) (`npm run seed:volume-users`)
- Eligible-exam generator: [`loadtest/gen-exam-slugs.mjs`](../loadtest/gen-exam-slugs.mjs)
- k6 scenario: [`loadtest/k6/exam-flow.js`](../loadtest/k6/exam-flow.js)
- Slug pool (generated): [`loadtest/data/exam-slugs.json`](../loadtest/data/exam-slugs.json)

---

## 1. What gets tested

Each k6 iteration runs, as a **unique** volume user, the complete flow:

1. **Login** — `POST /auth/login`
2. **Start mock exam** — `POST /exam/start`
3. **Fetch questions** — `GET /exam/:id/questions?page&limit` (paginated)
4. **Answer the entire set** — `POST /exam/:id/answer-bulk` (≤500 per request, type-valid answers)
5. **Submit** — `POST /exam/:id/submit`
6. **Review** — `GET /exam/:id/review` (then client-side navigation over every question)
7. **View stats** — `GET /stats/overview`
8. **Logout** — client-side (the JWT is discarded; there is no `/auth/logout` endpoint)

Exam scope is passed on every request via the `X-Exam-Slug` header. Auth uses `Authorization: Bearer <token>` from the login response.

---

## 2. Prerequisites

- **Node.js** (same version used for the app) and repo dependencies installed (`npm ci`).
- **k6** installed:
  - Windows: `winget install k6` or `choco install k6`
  - macOS: `brew install k6`
  - Linux / other: `https://grafana.com/docs/k6/latest/set-up/install-k6/`
- A **fresh MongoDB instance** reachable via `MONGODB_URI` in `api/.env`.
- The target exam(s) must have **published questions assigned to an active set**, otherwise `POST /exam/start` returns `503`. Seed content first (see below).

---

## 3. One-time setup on the fresh instance

Point `api/.env` `MONGODB_URI` at the new instance, then from the **`api/`** folder:

```bash
``bash
# 1) Indexes + baseline content (users, exams, gamification, etc.)
npm run setup-indexes
npm run seed               # core + per-exam DBs
```

# 2) Question content per exam under test
#    Import questions (admin Import/Export or your import pipeline), then create/activate a
#    question set and assign published questions to it so /exam/start has questions to serve.
```

> Only exams that end up with published, set-assigned questions are load-testable. Unassigned or legacy `set-default` questions are intentionally excluded from mock exams.

---

## 4. Generate the eligible-exam pool

Produces `loadtest/data/exam-slugs.json` containing only exams that can actually start an exam (published + set-assigned questions). Run from the **`api/`** folder (so `.env` is picked up):

```bash
``bash
node ../loadtest/gen-exam-slugs.mjs
``

Skip this if you always pass a single `-e EXAM_SLUG=<slug>` or an explicit `-e EXAM_SLUGS=a,b`.

---

## 5. Seed the volume users

From the **`api/`** folder:

```bash
``bash
# 50k users, premium (bypasses the free mock-exam limit)
npm run seed:volume-users -- -count 50000 --premium
``

Users are created as `test_00001@simtest.uk ... test_50000@simtest.uk`, all sharing one password.

### Seeder flags

| Flag                  | Default        | Description              |
|-----------------------|---------------|-------------------------|
| `--count <n>`        | `50000`      | Number of users to create |
| `--prefix <str>`      | `test_`      | Email local-part prefix |
| `--domain <str>`      | `simtest.uk`  | Email domain             |
| `--pad <n>`          | `5`          | Zero-padding width of the index |
| `--password <str>`    | `VolumeTest#1` | Shared password (hashed once, reused) |
| `--batch <n>`         | `2000`        | Bulk upsert batch size       |
| `--premium`          | off          | Seed a lifetime-premium subscription     |
| `--clean`            | off          | Delete matching volume users before seeding |

The seeder is **idempotent** (upsert by email) and writes to the core database (`users`).

> ▷ The `--prefix`/`--domain`/`--pad`/`--password`/`--count` you seed with **must match** the corresponding k6 env vars, since k6 derives credentials from the same pattern.
## 6. Run the load test

### Smoke test (validate the flow first)

```bash
k6 run \
  -e BASE_URL=http://localhost:3001/api \
  -e EXAM_SLUG=aws-ai-practitioner \
  -e VUS=5 -e DURATION=30s \
  loadtest/k6/exam-flow.js
```

### Full run – random exam per iteration

```bash
k6 run \
  -e BASE_URL=http://localhost:3001/api \
  -e EXAM_SLUG=random \
  -e COUNT=50000 \
  -e VUS=200 -e DURATION=10m \
  loadtest/k6/exam-flow.js
```

### k6 environment variables

| Var        | Default | Description |
|-----------|---------|-------------|
| `BASE_URL` | `http://localhost:3001/api` | API base **including** the `/api` prefix |
| `EXAM_SLUG` | `random` | A specific slug, or `random` to pick per iteration |
| `EXAM_SLUGS` | (unset) | Comma list overriding the generated pool in random mode |
| `PREFIX`    | `test`  | Must match the seeder |
| `DOMAIN`    | `simtest.uk` | Must match the seeder |
| `PAD`       | `5`        | Must match the seeder |
| `COUNT`     | `50000` | User-pool size (must match the seeder) |
| `PW`        | `VolumeTest#1` | Must match the seeder password |
| `VUS`        | `10`        | Peak virtual users |
| `DURATION`   | `1m`       | Steady-state duration (a 30s ramp is added on each side) |
| `PAGE_LIMIT` | `50`       | Questions page size when fetching |
| `THINK`      | `0`        | Optional per-step think-time (seconds) |

Unique users are selected per iteration via k6's global iteration counter, so no two concurrent iterations reuse the same account (which would trip the "one active exam" `409`).

## 7. Reading the results

k6 prints a summary at the end. Pay attention to:

- **`checks`** - should be `'> 99%'` (each step asserts its expected status code).
- **`flow_completed`** - custom rate; `'> 99%'` means whole flows finished cleanly.
- **`http_req_failed`** - should be `'< 1%'`.
- **`http_req_duration`** - overall latency; `p(95) < 2s` threshold by default.
- **Per-step trends** - `step_login`, `step_start`, `step_questions`, `step_answer`, `step_submit`, `step_review`, `step_stats` - to locate the slowest stage.

Thresholds are defined in [`exam-flow.js`](../loadtest/k6/exam-flow.js); tune them to your SLOs. For dashboards/history, export results, e.g.:

```bash
k6 run --out json=loadtest/results.json ... loadtest/k6/exam-flow.js
```

## 8. Troubleshooting

| Symptom               | Likely cause / fix |
|----------------------|---------------------|
| `start` returns `503` | Exam has no published, set-assigned questions. Seed content + activate a set; re-run `gen-exam-slugs.mjs`. |
| `start` returns `409` | User already has an in-progress session. Ensure `COUNT` ≥ total iterations, or `--clean` re-seed. |
| `login` returns `401` | Seeder params don't match k6 env (`PREFIX/DOMAIN/PAD/PW`), or users not seeded. |
| `start` returns `403/429` | Free-tier `mock_exam_access` limit. Re-seed with `--premium`. |
| High `http_req_failed` early | Single-origin IP rate limiting / security middleware. Allowlist the load source or run distributed (k6 Cloud / multiple agents). |
| `No exam slugs available` | Run `gen-exam-slugs.mjs`, or pass `-e EXAM_SLUGS=slug1,slug2`. |

## 9. Cleanup

```bash
bash
# remove the seeded volume users from the core DB
cd api
node scripts/seed-volume-users.mjs --clean --count 0
```

Or simply drop/recycle the throwaway MongoDB instance.

## Safety

- Run against a **dedicated, disposable** database only. **Never** point `MONGODB_URI` at a shared or production instance.
- Seeded accounts are unverified-safe (`isVerified: true`) but use a well-known password – keep the instance isolated and tear it down after testing.