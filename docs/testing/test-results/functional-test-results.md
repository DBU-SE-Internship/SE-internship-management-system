# Functional Test Execution Report — Software Engineering Internship Management System (SEIMS)

| Metadata Field | Details |
| :--- | :--- |
| **Document ID** | `SEIMS-FUNC-EXEC-001` |
| **Parent Plan** | `docs/testing/test-plan.md` (`SEIMS-STP-001`) |
| **Test Case Baseline** | `docs/testing/test-cases/functional-test-cases.md` (`SEIMS-FTC-001`) |
| **Issue Reference** | `#695` — Execute Functional Testing for SEIMS |
| **Branch & Commit** | `local-latest` (`origin/main` @ `c2fb799`, includes `system-admin` PR #755 & `feature/authentication`) |
| **Execution Date** | `2026-12-23` |
| **Environment** | Windows, Node.js `v24.12.0`, PostgreSQL `16` (`seims_test`), Prisma `6.12.0`, Next.js `16`, Google Chrome |
| **Target Deliverable** | `docs/testing/test-results/functional-test-results.md` |

---

## 1. Execution Summary

| Metric | Result | Notes |
| :--- | :---: | :--- |
| **Backend Automated Functional/Integration Tests** | **263 / 287 PASS (91.6%)** | All **48 test files** executed against PostgreSQL `seims_test` (**19 FAIL**, **5 CANCELLED**) |
| **TypeScript Compilation (`tsc --noEmit`)** | **2 / 2 PASS** | `server/` **0 errors**, `client/` **0 errors** |
| **Live Browser Portal Verification** | **7 / 7 PASS** | All 7 portals (`DEPARTMENT_HEAD`, `STUDENT`, `COMPANY_REP`, `SUPERVISOR`, `MENTOR`, `DEFENSE_COMMITTEE`, `SYSTEM_ADMIN`) verified in Chrome |
| **Negative RBAC UI Checks** | **8 / 8 PASS** | Every unauthorized cross-portal navigation attempt blocked and redirected |

---

## 2. Module-by-Module Functional Execution Results

### 2.1 `auth` — Authentication, Portal Access & Password Management
- **Automated Suite (`auth.integration.test.ts`):** **7 / 7 PASS** *(with `SEED_DH_EMAIL=head.se@example.com`)*
  - `PASS` Blocks public self-registration (`/api/auth/sign-up/email` → `403 FORBIDDEN`)
  - `PASS` Malformed login returns `422 VALIDATION_ERROR` envelope
  - `PASS` Department Head & Industry Partner login, `HttpOnly` cookie, role redirect
  - `PASS` `INACTIVE` & `PENDING_PASSWORD_CHANGE` enforcement
  - `PASS` Rate limiting (`429 TOO_MANY_REQUESTS` + `Retry-After`)
  - `PASS` Forgot-password anti-enumeration & reset-password single-use token
- **Defects:**
  - **DEF-AUTH-001 (P0 Static / FRS Gap):** `/partner/login` page absent; `auth.service.ts` uses unified `/login` without checking `portalType`.
  - **REG-001 (P2):** `auth.integration.test.ts` defaults to `head.se@dbu.edu.et` vs. `seed.ts` default `head.se@example.com`.
  - **SEC-004 (P2):** Direct `/api/auth/sign-in/email` bypasses Express `loginRateLimiter`.

### 2.2 `users` — Delegated Stakeholder Provisioning
- **Automated Suite (`users.integration.test.ts`):** **11 / 11 PASS** *(with `SEED_DH_EMAIL=head.se@example.com`)*
  - `PASS` Rejects unauthenticated (`401`), invalid student ID (`422`), duplicate email/name/TIN (`409`), missing TIN/address, `javascript:` URLs & oversized payloads (`422`).
  - `PASS` Provisions Student, Mentor, and Company + Company Rep atomically (`201 Created`).
  - `PASS` Strips mass-assignment fields (`role`, `status`, `portalType`).
- **Defects:** None.

### 2.3 `system-admin` — System Administration & Cycle Rollover
- **Automated Suite (`system-admin.integration.test.ts`):** **6 / 6 PASS**
  - `PASS` Rejects unauthenticated (`401`) & non-`SYSTEM_ADMIN` (`403`)
  - `PASS` Returns live health & platform analytics
  - `PASS` Provisions Department Head, rejects duplicates, records audit trail
  - `PASS` Self-deactivation guard & session revocation on deactivation
  - `PASS` Paginated audit logs (`limit <= 100`) & transactional cycle rollover preserving history
- **Live Browser (`sysadmin@example.com`):** **5 / 5 routes PASS** (`/admin`, `/admin/audit-logs`, `/admin/users`, `/admin/sessions`, `/admin/cycle-rollover` + mobile `375×812`).
- **Defects:**
  - **DB-001 (P1):** Migration `20261221070452_add_system_admin_role_and_audit_logs` fails on shadow DB (`externalVisitorEmail` already exists on `supervision_visits`; `db push` works).

### 2.4 `department-head` — Management, Placements, Defense, Attendance & Appeals
- **Unit & Validation Suites (12 files):** **78 / 78 PASS** (25 suites, 0 failures)
- **Integration Suites (5 files):** **24 / 27 PASS, 3 FAIL**
- **Live Browser (`head.se@example.com`):** Dashboard, companies, placements (`Run Placement` disabled while cycle `OPEN`), reports (`Export CSV`, `Print / Save PDF`), attendance, defense (11 rooms) verified.
- **Defects:**
  - **DH-001 (P1):** `students.integration.test.ts` — concurrent manual internship switching returned **`500 Internal Server Error`** instead of `409 Conflict`.
  - **DEF-001 (P1):** `/department-head/students/DBU1601311` shows `"No internship placement record is linked to this student yet."` despite table showing placed.
  - **DH-002 (P2):** `mentor-assignment-overview.integration.test.ts` — 2 failures (`422 !== 200` filtered list; `16 !== 12` dashboard totals).
  - **DEF-002 (P2):** `/department-head/students` shows `"No matching students"` until `Clear filters` clicked.

### 2.5 `companies` — Company Representative Portal & Supervisors
- **Automated Suites (8 files):** **49 / 57 PASS, 3 FAIL, 5 CANCELLED**
  - `PASS` (100%): `companies`, `capacity`, `supervisors`, `reports-settings` (2/2), `recommendations` (7/7).
- **Live Browser (`company-rep@example.com`):** **8 / 8 routes PASS** (0 runtime JS/API errors).
- **Defects:**
  - **CMP-001 (P1):** `criteria.integration.test.ts` — 2 failures (`403 !== 200` managing approved criteria & allocation policy).
  - **CMP-002 (P2):** `placements.integration.test.ts` — 1 failure (`422 !== 200` assignment notifications mark-read).
  - **CMP-003 (P2):** `assignments.integration.test.ts` — 5 cancelled (`401 !== 200` in `registerAndActivateSupervisor` `before()` hook).

### 2.6 `student` — Eligibility, Applications, Placements, Tasks, Reports, Appeals & Grades
- **Automated Suites (11 files):** **31 / 40 PASS, 9 FAIL**
- **Live Browser (`student@example.com`):** **9 / 9 routes PASS** (0 JS/console errors).
- **Defects:**
  - **STU-001 (P1 Security):** `student-reports.integration.test.ts` — disallowed file type upload returned **`201 Created`** instead of **`415 INVALID_FILE_TYPE`**.
  - **STU-002 (P2):** `student-auth.integration.test.ts` — 5 failures (`404 !== 200` calling unmounted `/api/portal-auth/{insider,partner}/login`).
  - **STU-003 (P2):** 3 failures across `student-appeals` (`#272` evidence upload/ownership), `student-placement` (`403 !== 201`), `student.integration` (`/api/companies/approved-capacities` `404 !== 403`).
  - **OBS-006 (P3):** Unplaced demo student (`student@example.com`) has a scheduled defense (`Deliverables Incomplete`).

### 2.7 `mentor` — Academic Advisor Dashboard, Progress, Visits, Reports & Chat
- **Automated Suite (`mentor.test.ts`):** Included in batch with `defense-committee` + `grading` (**23 / 27 PASS, 4 FAIL** — all 4 failures in `mentor.test.ts`).
- **Live Browser (`mentor@example.com`):** **9 / 9 routes PASS** (live PDF preview, review history, attendance summaries, confirmed visit, chat).
- **Defects:**
  - **MEN-001 (P1):** `server/src/shared/middleware/rbac.middleware.ts:22` — `req.socket.remoteAddress` throws `TypeError` when `req.socket` is undefined in mock calls.
  - **MEN-002 (P2):** Notification FK constraint (`notifications_recipientId_fkey`) on feedback test; weekly/final report tests returned 0 rows.

### 2.8 `supervisor` — Tasks, Attendance, Evaluations, Final Reports, Visits & Chat
- **Automated Domain Suites (6 files):** **34 / 34 PASS (100%)**
- **Live Browser (`supervisor@example.com`):** **10 / 10 routes PASS** (0 console errors; attendance lock after submitted eval verified).
- **Defects:**
  - **DEF-003 (P2):** `/supervisor/evaluations` summary table shows `0.00` sub-scores while Total shows `82.00%`.

### 2.9 `defense-committee` — Rooms, Schedules, Deliverables & Scoring
- **Automated Suite (`defense-committee.integration.test.ts`):** **PASS (100%)**
- **Live Browser (`defense-committee@example.com`):** Attendance gate & finalized read-only lock (`82.00 / 100`) verified.
- **Defects:**
  - **DEF-004 (P2):** `SE Defense Room 10` afternoon window (`13:30–17:30`) vs. student slot (`09:00–09:45`).
  - **UX-002 / UX-003 (P2):** Redundant timetable UI across `/candidates`, `/schedule`, `/evaluations`; duplicate form field `id` (`count: 6`).

### 2.10 `grading` — Weight Policy, Mentor Scoring & Departmental Consolidation
- **Automated Suite (`grading.integration.test.ts`):** **PASS (100%)**
- **Defects:** None.

---

## 3. Unavailable / Deferred Capabilities
- **`GAP-NOTIF-001` (P2):** `socket.io` real-time push is not installed in `server/package.json`; REST-backed notifications and mentor SSE chat are active instead.
