# Security Test Results — Software Engineering Internship Management System (SEIMS)

| Metadata Field | Details |
| :--- | :--- |
| **Document ID** | `SEIMS-SEC-001` |
| **GitHub Issue** | `#699` — Perform Security Testing for SEIMS (Parent: `#696`) |
| **Parent Plan** | `docs/testing/test-plan.md` (`SEIMS-STP-001`) |
| **Reference Docs** | `docs/QA_GUIDELINES.md` §2.B & §2.D, `docs/requirements/SRS.md` §3.3.3 |
| **Environment** | Local (`server/` Express + Better Auth + PostgreSQL `seims_test`, `client/` Next.js 16) |
| **Execution Date** | 2026-12-22 |
| **Overall Status** | **Executed — Remediations Identified** *(1 Critical npm advisory, 1 High npm advisory, 1 Missing `helmet` header control, 1 Rate-limit bypass gap)* |

---

## 1. Executive Summary

| Security Area | Status | Key Result |
| :--- | :---: | :--- |
| **Closed Onboarding (No Public Sign-Up)** | `PASS` | `POST /api/auth/sign-up/email` explicitly blocked (`FORBIDDEN`) in Better Auth `before` hook |
| **Session & Cookie Hardening** | `PASS` | `HttpOnly`, `SameSite=Lax`, `Secure` (in production), 7-day expiry, password reset token 30 min + revokes sessions |
| **Account Status Enforcement (`INACTIVE` / `PENDING_PASSWORD_CHANGE`)** | `PASS` | Verified in `auth.integration.test.ts` and `auth.middleware.ts` |
| **Rate Limiting & Anti-Enumeration** | `PARTIAL` | `/api/portal-auth/login` enforces `429 TOO_MANY_REQUESTS` + `Retry-After`; direct `/api/auth/sign-in/email` bypasses Express limiter |
| **Negative RBAC & Portal Isolation (UI)** | `PASS` | **8 / 8** cross-portal / cross-role UI navigation attempts blocked & redirected during E2E (`#697`) |
| **Security Headers (`helmet`) & CORS** | `FAIL` | `cors` restricts origin to `env.CLIENT_URL` with credentials, but **`helmet` is NOT installed or mounted** in `server/src/app.ts` |
| **XSS Sink Static Scan (`client/`)** | `PASS` | **0** occurrences of `dangerouslySetInnerHTML`, `eval()`, or `innerHTML` in `client/features`, `client/app`, `client/components` |
| **File Upload Type Restrictions** | `PASS` | Allowlist enforced in `server/src/shared/constants/fileTypes.ts` (`.pdf`, `.pptx`, `.doc`, `.docx`, `.png`, `.jpg`, `.jpeg`) |
| **Dependency Vulnerabilities (`npm audit`)** | `FAIL` | `server/`: **1 High** (`zod <4.6.6`); `client/`: **1 Critical** (`cross-spawn`) + **1 Low** (`minimatch`) |
| **Automated Auth & Users Security Suites** | `PARTIAL` | **6 / 7** `auth.integration.test.ts` passed; DH email mismatch (`head.se@example.com` vs. test fixture) caused `401` in 1 auth test and `users.integration.test.ts` `before` hook |

---

## 2. Automated Security Test Execution (`tsx --test`)

Command: `cd server; npx tsx --test src/modules/auth/auth.integration.test.ts src/modules/users/users.integration.test.ts`

| Test Case | Suite | Result | Notes |
| :--- | :--- | :---: | :--- |
| Blocks public HTTP self-registration via `/api/auth/sign-up/email` | `auth` | `PASS` | Blocked with `403 FORBIDDEN` |
| Returns `422 VALIDATION_ERROR` envelope on malformed login input | `auth` | `PASS` | Zod validation verified |
| Authenticates Industry Partner via unified `/login` and redirects to `/company-rep` | `auth` | `PASS` | `OUTSIDER` login verified |
| Enforces Account Status Verification (`INACTIVE` and `PENDING_PASSWORD_CHANGE`) | `auth` | `PASS` | Immediate denial / forced change |
| Enforces rate limiting (`429 TOO_MANY_REQUESTS` + `Retry-After`) | `auth` | `PASS` | On `/api/portal-auth/login` |
| Forgot-password (anti-enumeration) and reset-password with token | `auth` | `PASS` | Single-use 30-min token + session revoke |
| Authenticates Department Head via `/login` | `auth` | `FAIL` | `401 !== 200` — test fixture email mismatch vs. `seed.ts` (`head.se@example.com`) |
| Stakeholder Provisioning Security (`/api/users`) | `users` | `BLOCKED` | Cancelled in `before` hook due to same DH login `401` |

---

## 3. Dependency Vulnerability Audit (`npm audit --audit-level=high`)

| Package / App | Severity | Advisory | Vulnerability Summary | Fix |
| :--- | :---: | :--- | :--- | :--- |
| **`server/` — `zod <4.6.6`** | **High** | `GHSA-mrhx-c7xc-m3w5` | Memory exhaustion validating oversized constrained collections | Upgrade to `zod@4.6.7` *(breaking change; coordinate before applying)* |
| **`client/` — `cross-spawn 7.0.0–7.1.0`** | **Critical** | `GHSA-ghv9-86vm-4v8m`, `GHSA-m6qr-m48x-3xhh`, `GHSA-w3gc-668g-rf8f` | Command / argument injection on Windows | `npm audit fix` |
| **`client/` — `minimatch 11.0.6–11.0.9`** | **Low** | `GHSA-3924-r96c-gp9w` | Prototype key bypass in matcher cache | `npm audit fix` |

---

## 4. Security Findings & Remediation Recommendations

| ID | Severity | Location | Finding | Recommended Fix |
| :--- | :---: | :--- | :--- | :--- |
| **SEC-001** | **Critical (P0)** | `client/package-lock.json` (`cross-spawn`) | Critical advisory on Windows command/argument injection (`npm audit`). | Run `npm audit fix` in `client/` and re-run build/lint tests. |
| **SEC-002** | **High (P1)** | `server/package.json` (`zod <4.6.6`) | High memory-exhaustion advisory on oversized collections. | Plan upgrade to `zod@4.6.7` and re-run server test suite. |
| **SEC-003** | **Major (P1)** | `server/src/app.ts` | Missing `helmet` HTTP security headers (required by SRS §3.3.3). | Install and mount `helmet()` (with team approval per `AGENTS.md` §1.2). |
| **SEC-004** | **Medium (P2)** | `server/src/app.ts` & `rateLimiter.ts` | Direct Better Auth `/api/auth/sign-in/email` is mounted before `loginRateLimiter`, allowing bypass of the Express rate limit. In-memory store also resets on restart. | Apply rate limiting to `/api/auth/sign-in/email` or restrict direct sign-in; document Redis/persistent store for production. |
| **SEC-005** | **Low (P3)** | `server/src/lib/auth.ts` | Duplicate `trustedOrigins` key (lines 12 & 119); `additionalFields` sets `input: true` on `role`, `portalType`, `status`, `companyId`, `accessExpiresAt`. | Remove duplicate key and set `input: false` on privileged fields as defense-in-depth. |
| **SEC-006** | **Low (P3)** | `auth.integration.test.ts` / `users.integration.test.ts` | DH test fixture login returns `401` against default `seed.ts` (`head.se@example.com`). | Align test fixture env/email with `seed.ts` so all 18 auth/users security tests run green. |

---

## 5. Remote Branch Security Review: `system-admin` (`origin/feature/system-admin`)
- **RBAC Enforcement (`PASS`):** `router.use(authenticateSession, requireRole([ROLES.SYSTEM_ADMIN]))` mounted globally on all 10 `/api/admin/*` routes.
- **Audit Log Sanitization (`PASS`):** `server/src/shared/utils/auditLogger.ts` strips keys matching `/password|token|secret|cookie|authorization/i`, normalizes IPv4/IPv6, caps `userAgent` to 512 chars, and swallows persistence errors so logging cannot crash user flows.
- **Destructive Action Guard (`PASS`):** `executeRolloverSchema` requires `confirmText` to match `closingBatch` or `academicYear` before rollover execution.
- **Live Execution Status:** `BLOCKED` *(Not yet merged into `origin/develop` — re-run `system-admin.integration.test.ts` after merge).*

---

## 6. Sign-Off Checklist (Issue #699)
- [x] Auth, session, cookie, and closed-onboarding controls audited
- [x] Negative RBAC & dual-portal isolation verified (8/8 UI checks)
- [x] XSS sink static scan completed across `client/` (0 findings)
- [x] `npm audit --audit-level=high` executed on both `server/` and `client/`
- [x] Automated auth & users security suites executed
- [x] Security findings documented in `docs/testing/test-results/security-test-results.md`
- [x] Findings classified by module in `docs/testing/test-results/final-system-testing-report.md` for developer remediation
