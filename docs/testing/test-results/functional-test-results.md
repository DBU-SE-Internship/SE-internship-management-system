# Functional Test Execution Report — Software Engineering Internship Management System (SEIMS)

| Metadata Field | Details |
| :--- | :--- |
| **Document ID** | `SEIMS-FTR-001` |
| **Parent Plan** | `docs/testing/test-plan.md` (`SEIMS-STP-001`) |
| **Test Case Baseline** | `docs/testing/test-cases/functional-test-cases.md` (`SEIMS-FTC-001`) |
| **Issue Reference** | `#695` — Execute Functional Testing for SEIMS |
| **Authors / QA Leads** | Ruhama Nigusu, Nigist Zewdu |
| **Project Lead / PM** | Yishak |
| **Baseline Branch & Commit** | `develop` (`88ed835`) |
| **Execution Date** | `2026-12-20` |
| **Target Deliverable** | `docs/testing/test-results/functional-test-results.md` |

---

## 1. Execution Summary & Environment Status

In accordance with Issue `#695` (*"No test case is marked as passed without successful verification"*), **zero** test cases are marked `Pass` until executed against a running application and PostgreSQL database.

### 1.1 Environment Readiness Check (Observed `2026-12-20`)

| Check | Observed Status | Details / Impact |
| :--- | :--- | :--- |
| **Node.js & npm** | Available | `Node.js v23.6.1`, `npm 10.9.2` installed. |
| **Server Dependencies (`server/node_modules`)** | Missing (`False`) | `npm install` has not been run in `server/`; automated `tsx --test` suites cannot execute yet. |
| **Client Dependencies (`client/node_modules`)** | Missing (`False`) | `npm install` has not been run in `client/`; `next dev` / `next build` / `eslint` cannot execute yet. |
| **Server Env (`server/.env`)** | Missing (`False`) | Only `server/.env.example` exists; `DATABASE_URL`, `BETTER_AUTH_SECRET`, `BETTER_AUTH_URL`, and `CLIENT_URL` must be configured with an active PostgreSQL instance. |
| **Client Env (`client/.env` / `.env.local`)** | Missing (`False`) | Frontend runtime environment variables are not configured yet. |
| **Static Code & Route Inspection** | Completed | Performed directly against `develop` (`88ed835`) source files, revealing concrete route/auth discrepancies documented in §2. |

### 1.2 Overall Status Counts

| Status | Count | Scope / Explanation |
| :--- | :---: | :--- |
| **`Pass`** | **0** | No runtime tests executed yet due to missing `node_modules` and PostgreSQL `.env` configuration. |
| **`Fail`** | **1** *(Static Verification)* | `TC-FUNC-AUTH-009` (`TC-FUNC-UNAV-002`): Dual-portal login separation (`/partner/login` missing; `auth.service.ts` `login()` does not enforce `portalType`; `student-auth.integration.test.ts` calls `/api/portal-auth/{insider,partner}/login` which do not exist in `auth.routes.ts`). |
| **`Blocked`** | **2** *(Architecture / Env)* | `TC-FUNC-UNAV-001` (`socket.io` real-time notification push not installed in `server/package.json`); plus runtime execution of all implemented test suites pending `npm install` + PostgreSQL setup. |
| **`Not Executed`** | **93** *(91 functional + 1 placeholder tracker)* | All remaining implemented module cases (`TC-FUNC-AUTH-001..008, 010..012`, `TC-FUNC-USER-001..007`, `TC-FUNC-DH-001..016`, `TC-FUNC-CR-001..011`, `TC-FUNC-STU-001..015`, `TC-FUNC-MEN-001..011`, `TC-FUNC-SUP-001..014`, `TC-FUNC-DEF-001..007`, `TC-FUNC-GRD-001..006`, `TC-FUNC-UNAV-003`) are authored and ready to run once the local environment is provisioned. |

---

## 2. Confirmed Findings & Defects Identified (Static Inspection)

| Finding / Defect Ref | Related Test Case & Req | Severity | Module / File Evidence (`develop` `88ed835`) | Expected vs. Observed Behavior | GitHub Issue Status |
| :--- | :--- | :---: | :--- | :--- | :--- |
| **DEF-AUTH-001** | `TC-FUNC-AUTH-009`, `TC-FUNC-UNAV-002`, `FR-AUTH-04`, `AUTH-FR-01` | `P0` (Critical) | `client/app/(auth)/`, `server/src/modules/auth/auth.routes.ts`, `auth.validation.ts`, `auth.service.ts` | **Expected:** Separate `/insider/login` and `/partner/login` entry points enforcing `portalType` (`INSIDER` vs. `OUTSIDER`) on login.<br>**Actual:** `client/app/(auth)/` has `insider/login/page.tsx` and `client/app/login/page.tsx` but no `/partner/login` page; `portalLoginSchema` and `auth.service.ts` `login()` do not accept or verify `portalType`. | Pending GitHub Bug Issue Creation (not yet filed online) |
| **DEF-TEST-001** | `TC-FUNC-AUTH-009`, `AUTH-FR-01` | `P1` (Major) | `server/src/modules/student/test/student-auth.integration.test.ts` vs. `server/src/modules/auth/auth.routes.ts` | **Expected:** Integration tests target the mounted auth login route(s).<br>**Actual:** `student-auth.integration.test.ts` calls `/api/portal-auth/insider/login` and `/api/portal-auth/partner/login`, while `auth.routes.ts` only mounts `POST /api/portal-auth/login`. | Pending GitHub Bug Issue Creation |
| **GAP-NOTIF-001** | `TC-FUNC-UNAV-001`, `FR-ST-08`, `TECH_STACK.md` | `P2` (Minor / Unimplemented) | `server/package.json`, `server/src/routes.ts` | **Expected:** Real-time Socket.io notification push.<br>**Actual:** `socket.io` is not installed in `server/package.json`; DB-backed REST notification endpoints exist per actor module, and mentor chat uses SSE (`/api/mentor/messages/stream`). | Tracked as Unavailable Dependency |

---

## 3. Module-by-Module Functional Test Execution Log

### 3.1 `auth` — Authentication, Portal Access & Password Management

| Test Case ID | Req ID | Priority | Status | Actual Result / Observation | Evidence / Notes | Defect Ref | Retest Status |
| :--- | :--- | :---: | :--- | :--- | :--- | :--- | :--- |
| `TC-FUNC-AUTH-001` | `FR-AUTH-01`, `FR-DH-01`, `AUTH-FR-01` | `P0` | `Not Executed` | Runtime blocked: `server/node_modules`, `client/node_modules`, and `server/.env` (PostgreSQL) not configured. | Seeded DH user verified in `server/prisma/seed.ts`. | — | — |
| `TC-FUNC-AUTH-002` | `AUTH-FR-01` | `P0` | `Not Executed` | Runtime blocked by missing dependencies and DB env. | — | — | — |
| `TC-FUNC-AUTH-003` | `AUTH-FR-01`, `FR-DH-10` | `P0` | `Not Executed` | Runtime blocked by missing dependencies and DB env. | — | — | — |
| `TC-FUNC-AUTH-004` | `AUTH-FR-06` | `P0` | `Not Executed` | Runtime blocked by missing dependencies and DB env. | — | — | — |
| `TC-FUNC-AUTH-005` | `AUTH-FR-06` | `P0` | `Not Executed` | Runtime blocked by missing dependencies and DB env. | Password regex rules verified in `auth.validation.ts`. | — | — |
| `TC-FUNC-AUTH-006` | `FR-AUTH-01`, `AUTH-FR-02` | `P0` | `Not Executed` | Runtime blocked by missing dependencies and DB env. | — | — | — |
| `TC-FUNC-AUTH-007` | `AUTH-FR-08` | `P0` | `Not Executed` | Runtime blocked by missing dependencies and DB env. | — | — | — |
| `TC-FUNC-AUTH-008` | `AUTH-FR-01` §4.2 | `P1` | `Not Executed` | Runtime blocked by missing dependencies and DB env. | `loginRateLimiter` wired in `auth.routes.ts`. | — | — |
| `TC-FUNC-AUTH-009` | `FR-AUTH-04`, `AUTH-FR-01`, `ST-FR-01` | `P0` | `Fail` | Static inspection confirms `/partner/login` is missing in `client/app/(auth)/`, `auth.service.ts` `login()` does not validate `portalType`, and `student-auth.integration.test.ts` calls unmounted `/api/portal-auth/{insider,partner}/login`. | Inspected `client/app/(auth)/`, `auth.routes.ts`, `auth.service.ts`, `student-auth.integration.test.ts`. | `DEF-AUTH-001`, `DEF-TEST-001` | Pending Fix |
| `TC-FUNC-AUTH-010` | `AGENTS.md` §1.5, `AUTH-FR-01` | `P0` | `Not Executed` | Runtime blocked by missing dependencies and DB env. | — | — | — |
| `TC-FUNC-AUTH-011` | `FR-AUTH-03`, `AUTH-FR-07` | `P1` | `Not Executed` | Runtime blocked by missing dependencies and DB env. | `forgot-password` and `reset-password` routes verified in `auth.routes.ts`. | — | — |
| `TC-FUNC-AUTH-012` | `AUTH-FR-08`, `DC-FR-01` | `P0` | `Not Executed` | Runtime blocked by missing dependencies and DB env. | `accessExpiresAt` check verified in `auth.service.ts`. | — | — |

### 3.2 `users` — Delegated Stakeholder Provisioning

| Test Case ID | Req ID | Priority | Status | Actual Result / Observation | Evidence / Notes | Defect Ref | Retest Status |
| :--- | :--- | :---: | :--- | :--- | :--- | :--- | :--- |
| `TC-FUNC-USER-001` – `007` | `FR-DH-03`, `FR-DH-11`, `AUTH-FR-03` | `P0`–`P1` | `Not Executed` | Runtime blocked by missing `server/node_modules` and PostgreSQL `server/.env`. | Endpoints `/api/users/{students,mentors,companies}` and `requireRole([ROLES.DEPARTMENT_HEAD])` verified in `users.routes.ts`. | — | — |

### 3.3 `department-head` — Management, Placements, Defense, Attendance & Appeals

| Test Case ID | Req ID | Priority | Status | Actual Result / Observation | Evidence / Notes | Defect Ref | Retest Status |
| :--- | :--- | :---: | :--- | :--- | :--- | :--- | :--- |
| `TC-FUNC-DH-001` – `016` | `FR-DH-03..11`, `FR-ST-09`, `FR-DC-04` | `P0`–`P1` | `Not Executed` | Runtime blocked by missing `server/node_modules`, `client/node_modules`, and PostgreSQL `server/.env`. | Routes verified in `department-head.routes.ts`, `placement-management.routes.ts`, and `visits.routes.ts`. | — | — |

### 3.4 `companies` — Company Representative Portal & Supervisors

| Test Case ID | Req ID | Priority | Status | Actual Result / Observation | Evidence / Notes | Defect Ref | Retest Status |
| :--- | :--- | :---: | :--- | :--- | :--- | :--- | :--- |
| `TC-FUNC-CR-001` – `011` | `FR-CR-01..07`, `FR-DH-11`, `AUTH-FR-04..05` | `P0`–`P1` | `Not Executed` | Runtime blocked by missing `server/node_modules`, `client/node_modules`, and PostgreSQL `server/.env`. | Pre-approved `DRAFT -> APPROVED` publish flow verified in `capacity.service.ts`; routes verified in `companies.routes.ts`. | — | — |

### 3.5 `student` — Eligibility, Applications, Placements, Tasks, Reports, Appeals & Grades

| Test Case ID | Req ID | Priority | Status | Actual Result / Observation | Evidence / Notes | Defect Ref | Retest Status |
| :--- | :--- | :---: | :--- | :--- | :--- | :--- | :--- |
| `TC-FUNC-STU-001` – `015` | `FR-ST-01..11`, `ST-FR-01..09` | `P0`–`P1` | `Not Executed` | Runtime blocked by missing `server/node_modules`, `client/node_modules`, and PostgreSQL `server/.env`. | All sub-routers (`company-application`, `placement`, `task`, `report`, `dashboard-schedule`, `appeal`, `grades`, `messages`, `notification`) verified in `student.routes.ts`. | — | — |

### 3.6 `mentor` — Academic Advisor Dashboard, Progress, Visits, Reports & Chat

| Test Case ID | Req ID | Priority | Status | Actual Result / Observation | Evidence / Notes | Defect Ref | Retest Status |
| :--- | :--- | :---: | :--- | :--- | :--- | :--- | :--- |
| `TC-FUNC-MEN-001` – `011` | `FR-MN-01..08`, `Advisor FR-1..9` | `P0`–`P1` | `Not Executed` | Runtime blocked by missing `server/node_modules`, `client/node_modules`, and PostgreSQL `server/.env`. | All routes verified in `mentor.routes.ts`. | — | — |

### 3.7 `supervisor` — Tasks, Attendance, Evaluations, Final Reports, Visits & Chat

| Test Case ID | Req ID | Priority | Status | Actual Result / Observation | Evidence / Notes | Defect Ref | Retest Status |
| :--- | :--- | :---: | :--- | :--- | :--- | :--- | :--- |
| `TC-FUNC-SUP-001` – `014` | `FR-SP-01..08`, `Supervisor FR-1..10` | `P0`–`P1` | `Not Executed` | Runtime blocked by missing `server/node_modules`, `client/node_modules`, and PostgreSQL `server/.env`. | All sub-routers (`dashboard`, `students`, `tasks`, `evaluations`, `attendance`, `visits`, `messages`, `final-reports`, `notifications`, `student`) verified in `supervisor.routes.ts`. | — | — |

### 3.8 `defense-committee` — Rooms, Schedules, Deliverables & Scoring

| Test Case ID | Req ID | Priority | Status | Actual Result / Observation | Evidence / Notes | Defect Ref | Retest Status |
| :--- | :--- | :---: | :--- | :--- | :--- | :--- | :--- |
| `TC-FUNC-DEF-001` – `007` | `FR-DC-01..04`, `DC-FR-01..06` | `P0`–`P1` | `Not Executed` | Runtime blocked by missing `server/node_modules`, `client/node_modules`, and PostgreSQL `server/.env`. | Routes verified in `defense-committee.routes.ts`. | — | — |

### 3.9 `grading` — Weight Policy, Mentor Scoring & Departmental Consolidation

| Test Case ID | Req ID | Priority | Status | Actual Result / Observation | Evidence / Notes | Defect Ref | Retest Status |
| :--- | :--- | :---: | :--- | :--- | :--- | :--- | :--- |
| `TC-FUNC-GRD-001` – `006` | `FR-ST-10`, `grading/ARCHITECTURE.md` | `P0` | `Not Executed` | Runtime blocked by missing `server/node_modules`, `client/node_modules`, and PostgreSQL `server/.env`. | Routes verified in `grading.routes.ts`. | — | — |

### 3.10 Unavailable / Blocked Capabilities

| Test Case ID | Req ID | Priority | Status | Reason Untested / Blocked | Notes |
| :--- | :--- | :---: | :--- | :--- | :--- |
| `TC-FUNC-UNAV-001` | `FR-ST-08`, `TECH_STACK.md` | `P2` | `Blocked` | `socket.io` is not installed in `server/package.json` and `server/src/config/socket.ts` does not exist. | Real-time WebSocket delivery cannot be tested until Socket.io is implemented. |
| `TC-FUNC-UNAV-002` | `FR-AUTH-04`, `AUTH-FR-01` | `P0` | `Fail` | `/partner/login` UI page is missing and `auth.service.ts` `login()` lacks `portalType` check. | Covered by `DEF-AUTH-001` and `DEF-TEST-001`. |
| `TC-FUNC-UNAV-003` | `ARCHITECTURE.md` §2–3 | `P2` | `Not Executed` | Standalone domain folders `server/src/modules/{appeals,attendance,notifications,placements,reports,tasks}/` are `.gitkeep` placeholders. | Equivalent functionalities are implemented inside actor modules (`student`, `supervisor`, `mentor`, `department-head`). |

---

## 4. Next Steps to Complete Runtime Execution (Issue `#695` Runbook)

Once a local PostgreSQL database and dependencies are set up, execute these commands and update the tables in §1 and §3 with actual outcomes, screenshots, and GitHub issue links:

1. **Install Dependencies & Configure Environment:**
   ```bash
   cd server && npm install
   cp .env.example .env   # Configure PostgreSQL DATABASE_URL and BETTER_AUTH_SECRET
   npx prisma migrate dev
   npm run prisma:seed
   cd ../client && npm install
   ```
2. **Run Static & Build Gates:**
   ```bash
   cd server && npm run type-check && npm run lint && npm run build
   cd ../client && npm run lint && npm run build
   ```
3. **Run Automated Server Test Suites:**
   ```bash
   cd server
   npm test                 # auth, users, and 8 companies integration suites
   npm run test:student     # 10 student integration suites
   npx tsx --test src/modules/grading/grading.integration.test.ts
   npx tsx --test src/modules/defense-committee/defense-committee.integration.test.ts
   npx tsx --test src/modules/mentor/mentor.test.ts
   ```
4. **Run Manual UI / API / RBAC Verification:**
   - Start backend (`cd server && npm run dev`) and frontend (`cd client && npm run dev`).
   - Execute `TC-FUNC-*` cases per module using Postman/Bruno/Thunder Client + Chrome/Edge/Firefox DevTools.
   - File GitHub Bug Issues (`.github/ISSUE_TEMPLATE/bug_report.md`) for `DEF-AUTH-001`, `DEF-TEST-001`, and any runtime failures discovered; record GitHub issue URLs and retest outcomes in this report.
