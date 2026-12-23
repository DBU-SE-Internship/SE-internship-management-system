# Regression Test Results — Software Engineering Internship Management System (SEIMS)

| Metadata Field | Details |
| :--- | :--- |
| **Document ID** | `SEIMS-REG-001` |
| **GitHub Issue** | `#698` — Perform Regression Testing for SEIMS (Parent: `#696`) |
| **Branch Tested** | `local-latest` (`origin/main` @ `c2fb799`, includes PR #755 `feature/system-admin` & `feature/authentication`) |
| **Execution Date** | 2026-12-23 |
| **Overall Status** | **Executed — 263 / 287 Backend Tests Passed (91.6%)** across **all 48 test files** *(Type checks 100% green)* |

---

## 1. Static Type-Check Regression (`tsc --noEmit`)

| Workspace | Command | Status | Result |
| :--- | :--- | :---: | :--- |
| **`server/`** | `npm run type-check` | `PASS` | **0 TypeScript errors** *(all 3 previous errors fixed on `origin/main`)* |
| **`client/`** | `npm run type-check` | `PASS` | **0 TypeScript errors** |

---

## 2. Full Backend Automated Test Results (All 48 Test Files — Module by Module)

| Module | Passed | Failed | Cancelled | Total | Key Failing / Cancelled Items |
| :--- | :---: | :---: | :---: | :---: | :--- |
| **`system-admin`** | **6** | 0 | 0 | 6 | — *(100% PASS)* |
| **`auth`** *(with `SEED_DH_EMAIL`)* | **7** | 0 | 0 | 7 | — *(100% PASS)* |
| **`users`** *(with `SEED_DH_EMAIL`)* | **11** | 0 | 0 | 11 | — *(100% PASS)* |
| **`supervisor` (domain)** | **34** | 0 | 0 | 34 | — *(100% PASS)* |
| **`department-head` (unit/val)** | **78** | 0 | 0 | 78 | — *(100% PASS)* |
| **`department-head` (integration)** | **24** | 3 | 0 | 27 | `mentor-assignment-overview`: 2 fail (`422 !== 200`, `16 !== 12`); `students`: **concurrent manual switch returned `500` instead of `409`** |
| **`companies`** | **49** | 3 | 5 | 57 | `criteria`: 2 fail (`403 !== 200`); `placements`: 1 fail (`422 !== 200` mark-read); `assignments`: 5 cancelled (`401` in `before()`) |
| **`defense-committee` + `grading` + `mentor`** | **23** | 4 | 0 | 27 | `defense-committee` & `grading` **PASS**; 4 failures in `mentor.test.ts` (including `rbac.middleware.ts:22` `req.socket.remoteAddress` TypeError on undefined socket, notification FK violation, weekly/final report assertions) |
| **`student` (all 11 suites)** | **31** | 9 | 0 | 40 | `student-auth` (5 fail: `404 !== 200` on login path); `student-reports` (**`201 !== 415` disallowed file type accepted**); `student-appeals` (1 fail: evidence upload/ownership); `student-placement` (1 fail: `403 !== 201`); `student.integration` (1 fail: `/api/companies/approved-capacities` `404 !== 403`) |
| **TOTAL** | **263** | **19** | **5** | **287** | **91.6% Passed** |

---

## 3. Database Migration Regression (`npx prisma migrate dev`)
- **`FAIL` (P1 — `system-admin` / DB):** Migration `20261221070452_add_system_admin_role_and_audit_logs` fails on shadow database with:
  `ERROR: column "externalVisitorEmail" of relation "supervision_visits" already exists`.
  *(Workaround: `npx prisma db push` syncs cleanly.)*
