# Performance Test Results — Software Engineering Internship Management System (SEIMS)

| Metadata Field | Details |
| :--- | :--- |
| **Document ID** | `SEIMS-PERF-001` |
| **GitHub Issue** | `#701` — Perform Performance Testing for SEIMS (Parent: `#696`) |
| **Parent Plan** | `docs/testing/test-plan.md` (`SEIMS-STP-001` §5.2.7) |
| **Reference Docs** | `docs/requirements/SRS.md` §3.3.1 |
| **Environment** | Local Dev — Next.js (`http://localhost:3000`) + Express (`http://localhost:5000/api`) + PostgreSQL (`seims_test`) |
| **Execution Date** | 2026-12-22 |
| **Overall Status** | **PASS** *(Baseline targets met on local environment)* |

---

## 1. Benchmark Targets (`test-plan.md` §5.2.7)
- **Standard API Response:** `<= 500 ms` (p95)
- **Initial Page Load:** `<= 3,000 ms` (3 s)
- **Pagination Guard:** `limit <= 100` enforced server-side via Zod schemas

---

## 2. Live HTTP & Concurrency Benchmark Results

| Target Endpoint / Route | Samples | Success | Avg (ms) | p50 (ms) | p95 (ms) | Max (ms) | Payload Size | Target | Status |
| :--- | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: |
| `GET http://localhost:5000/api/health` | 20 | 20 / 20 | 5.6 | 1.6 | 79.2 | 79.2 | 108 B | `<= 500 ms` | `PASS` |
| `GET http://localhost:5000/api/health` *(10 concurrent burst)* | 10 | 10 / 10 | — | — | — | 23.6 total | 108 B | 100% `200 OK` | `PASS` |
| `GET http://localhost:3000/` *(Next.js dev SSR)* | 5 | 5 / 5 | 214.8 | 198.8 | 369.4 | 369.4 | 57.1 KB | `<= 3,000 ms` | `PASS` |
| `GET http://localhost:3000/login` *(Next.js dev SSR)* | 5 | 5 / 5 | 123.6 | 97.0 | 240.3 | 240.3 | 24.3 KB | `<= 3,000 ms` | `PASS` |

> **Note:** Local dev-server measurements exclude production build optimizations (`next build` + `next start`), so production load times are expected to be faster.

---

## 3. Server-Side Pagination Audit (`limit <= 100`)

| Module / Validation File | Enforced Max `limit` | Default | Status |
| :--- | :---: | :---: | :---: |
| `companies/assignments.validation.ts` | `50` | `10` | `PASS` |
| `companies/capacity.validation.ts` | `100` | `10` | `PASS` |
| `companies/companies.validation.ts` | `100` | `10` | `PASS` |
| `companies/placements.validation.ts` | `50` | `10` | `PASS` |
| `companies/supervisors.validation.ts` | `50` | `10` | `PASS` |
| `department-head/validations/appeals.validation.ts` | `100` | `10` | `PASS` |
| `department-head/validations/attendance-management.validation.ts` | `100` | `20` | `PASS` |
| `department-head/validations/department-head.validation.ts` | `100` | `10` | `PASS` |

---

## 4. Observations & Recommendations
1. **API & Concurrency:** Backend responds in `< 2 ms` median (`79.2 ms` p95 including cold first request) and handled a 10-request concurrent burst in `23.6 ms` with 0 errors.
2. **Production Benchmark Follow-Up:** Before final deployment, re-run benchmarks against a production build (`npm run build && npm start`) with authenticated DB-heavy endpoints (`/api/department-head/reports`, `/api/department-head/students`) under higher concurrency (50–100 virtual users).
3. **Database Query Logging:** `prisma:query` console logging is enabled during development/tests; ensure verbose query logging is disabled in production to reduce I/O overhead.

---

## 5. Remote Branch Pagination Check: `system-admin` (`origin/feature/system-admin`)
- **`auditLogsQuerySchema`:** `limit` capped at `max(100)` (default `20`) — `PASS`
- **`usersQuerySchema`:** `limit` capped at `max(100)` (default `20`) — `PASS`
- **`sessionsQuerySchema`:** `limit` capped at `max(100)` (default `20`) — `PASS`
- **Live Latency Benchmark:** `PENDING_MERGE` *(Not yet merged into `origin/develop`).*

---

## 6. Sign-Off Checklist (Issue #701)
- [x] API latency benchmarked (`avg`, `p50`, `p95`, `max`)
- [x] Concurrent burst test executed (10/10 `200 OK`)
- [x] Frontend initial page load latency & payload sizes measured
- [x] Server-side pagination `limit <= 100` caps audited across modules
- [x] Results recorded in `docs/testing/test-results/performance-test-results.md`
