# Integration Test Plan & Test Cases — Software Engineering Internship Management System (SEIMS)

| Metadata Field | Details |
| :--- | :--- |
| **Document ID** | `SEIMS-ITC-001` |
| **Parent Plan** | `docs/testing/test-plan.md` (`SEIMS-STP-001`) |
| **Related Docs** | `docs/testing/functional-test-cases.md` (`SEIMS-FTC-001`), `docs/requirements/SRS.md` |
| **Version** | `1.0.0` |
| **Status** | Draft for Team Review |
| **Target Deliverable** | `docs/testing/integration-test-cases.md` |
| **Baseline Branch** | `testing` (`develop`) |
| **Last Updated** | 2026-12-11 |

---

## 1. Purpose & Integration Testing Scope

This document defines the **Integration Test Plan and Cross-Module Test Cases** for SEIMS. While `functional-test-cases.md` verifies individual modules in isolation, integration testing verifies:
1. **Cross-Module Data & State Flows:** Data created in one vertical slice (`auth`/`users`, `department-head`, `student`, `mentor`, `supervisor`, `companies`, `defense`, `reports`, `attendance`, `appeals`, `notifications`) is accurately consumed and enforced by downstream modules.
2. **API Contract & Middleware Pipeline:** Express routes -> Better Auth (`authenticateSession`) -> RBAC (`requireRole` / `requirePortal`) -> Zod (`validate`) -> Prisma/PostgreSQL -> standardized `ApiResponse` / `AppError` envelopes.
3. **Business Rule Enforcement Across Boundaries:** Closed provisioning, capacity slot decrementing, independent mentor/supervisor report review, 5-day `ABSENT` threshold escalation, defense prerequisite (mentor-approved final report), and score/grade immutability.

---

## 2. Integration Test Strategy & Execution Order

Integration tests are executed in two layers:
1. **Automated Server Integration Suites (`tsx --test`):** Run `npm test` in `server/` to verify route/middleware/service/Prisma integration for implemented modules.
2. **End-to-End Cross-Module Journeys (`TC-INT-*`):** Executed incrementally against the running full-stack environment (`client/` + `server/` + PostgreSQL) as modules become available on `testing`.

| Wave | Modules Covered | Test Case IDs | Current Readiness on `testing` |
| :-: | :--- | :--- | :--- |
| **Wave 1 (Immediate)** | `auth` + `users` + `department-head` + `student` + `mentor` + `supervisor` | `TC-INT-001` – `TC-INT-005` | **Executable Now** |
| **Wave 2 (Pending Merge)** | `companies` (`company-representative`) + `defense` (`defense-committee`) | `TC-INT-006` – `TC-INT-008` | **Blocked** *(pending feature branch merges)* |
| **Wave 3 (Full Lifecycle)** | `reports` + `attendance` + `appeals` + `notifications` | `TC-INT-009` – `TC-INT-012` | **Blocked** *(pending module implementation)* |

---

## 3. Cross-Module Integration Test Cases

| ID | SRS / UC Traceability | Modules Involved | Preconditions | Integration Steps | Expected Cross-Module Result | Status |
| :--- | :--- | :--- | :--- | :--- | :--- | :---: |
| **TC-INT-001** | `UC-01`, `UC-02`, `AUTH-FR-03`, `AUTH-FR-06`, `FR-DH-03` | `auth` ↔ `users` ↔ `department-head` | Seeded `DEPARTMENT_HEAD` (`ACTIVE`) logged in. | 1. DH provisions a new `STUDENT` via `POST /api/users/students`.<br>2. Student logs in via `/login` with temporary password.<br>3. Student attempts to access `/student` before changing password.<br>4. Student completes `/change-password`.<br>5. DH deactivates student (`INACTIVE`); student refreshes `/student`. | 1. `User` (`PENDING_PASSWORD_CHANGE`, `INSIDER`) + `StudentProfile` created.<br>2. Login redirects to `/change-password`; `/student` is blocked.<br>3. Password update transitions status to `ACTIVE` and grants `/student` access.<br>4. Deactivation immediately revokes active session (`401`/`403` on refresh). | `NOT_RUN` |
| **TC-INT-002** | `UC-03`, `UC-04`, `FR-DH-11`, `FR-ST-05..06`, `ST-FR-02` | `department-head` ↔ `student` | `ACTIVE` company and eligible `STUDENT` exist. | 1. DH creates capacity (`capacity: 1`, `status: SUBMITTED`) and approves it (`APPROVED`).<br>2. Student browses `/student/companies` and submits application.<br>3. DH assigns student to company (`Placement` created).<br>4. Second eligible student browses `/student/companies` and views `/student/placement` for Student 1. | 1. Capacity appears in student listing only after `APPROVED`.<br>2. Student 1 application persists (`PENDING`).<br>3. Placement decrements `remainingSlots` to `0`; capacity disappears from Student 2's available list.<br>4. Student 1 sees placement details and can download assignment letter. | `NOT_RUN` |
| **TC-INT-003** | `UC-04`, `FR-DH-05`, `FR-DH-08`, `FR-MN-03` | `department-head` ↔ `mentor` ↔ `student` | Placed `STUDENT`, `MENTOR` A (`maximumStudents: 1`), and `MENTOR` B exist. | 1. DH assigns Mentor A to Student.<br>2. Mentor A opens `/mentor/students` and `/mentor/students/[studentId]`.<br>3. Student opens `/student/placement`.<br>4. DH reassigns Student to Mentor B. | 1. Mentor A workload increments to `1/1`; Student appears on Mentor A's dashboard.<br>2. Student sees Mentor A's contact details.<br>3. After reassignment, Mentor A's assignment ends (`ENDED`), Student disappears from Mentor A's active list, and appears under Mentor B. | `NOT_RUN` |
| **TC-INT-004** | `UC-05`, `FR-SP-03`, `FR-ST-05`, `Supervisor FR-3` | `supervisor` ↔ `student` ↔ `mentor` | Student has `ACTIVE` placement with assigned `SUPERVISOR` and `MENTOR`. | 1. Supervisor creates workplace task (`maxScore: 25`) with `.pdf` attachment.<br>2. Student views task, downloads attachment, and submits `repositoryUrl`.<br>3. Supervisor reviews (`RETURNED` -> Student resubmits -> `REVIEWED`, `awardedScore: 22`).<br>4. Mentor views `/mentor/students/[studentId]`. | Task state transitions (`ASSIGNED` -> `SUBMITTED` -> `RETURNED` -> `SUBMITTED` -> `REVIEWED`) reflect consistently across Supervisor, Student, and Mentor progress views without double-counting scores. | `NOT_RUN` |
| **TC-INT-005** | `AUTH-FR-01`, `AUTH-FR-08`, `SRS §3.3.3` | `auth` ↔ `student` ↔ `supervisor` ↔ `department-head` | Active `STUDENT` (`INSIDER`) and `SUPERVISOR` (`OUTSIDER`) accounts exist. | 1. `STUDENT` calls `/api/supervisor/tasks` and `/api/department-head/students`.<br>2. `SUPERVISOR` calls `/api/student/applications` and `/api/mentor/dashboard`.<br>3. Unauthenticated caller hits `/api/portal-auth/me`. | All cross-role/cross-portal API calls return `403 FORBIDDEN` with standard error envelope; unauthenticated call returns `401 UNAUTHENTICATED`. | `NOT_RUN` |
| **TC-INT-006** | `UC-02`, `UC-03`, `FR-CR-01..06`, `AUTH-FR-04` | `department-head` ↔ `companies` (`company-rep`) ↔ `supervisor` ↔ `student` | DH provisioned `COMPANY_REP` for Company A. | 1. Company Rep logs in via `/partner/login`, completes company profile, and submits capacity.<br>2. DH approves capacity and places Student at Company A.<br>3. Company Rep provisions `SUPERVISOR` (Company A) and assigns placed Student to that Supervisor.<br>4. Supervisor logs in and views assigned Student. | Data flows end-to-end across portals: Company Rep cannot override `companyId` or alter official DH placements; Supervisor sees only Company A's assigned student. | `BLOCKED` |
| **TC-INT-007** | `UC-08`, `FR-DH-06..07`, `DC-FR-01..06`, `SRS §3.7 (5, 8)` | `department-head` ↔ `defense` ↔ `mentor` ↔ `student` | Placed Student has `FINAL` report `APPROVED` by `MENTOR` (and 1 Student without approved final report). | 1. DH creates `DefenseRoom`, assigns `DEFENSE_COMMITTEE` panel, and schedules Student.<br>2. Committee marks Student `PRESENT`, inspects deliverables, saves Draft, then submits Final Evaluation (`isFinalized = true`).<br>3. Student views `/student` grades; Committee attempts post-finalization edit. | Student without mentor-approved final report is blocked from final defense evaluation; finalized score is visible to Student and DH and locked (`403`/`409`) against silent edits. | `BLOCKED` |
| **TC-INT-008** | `Supervisor FR-4.1..4.6`, `DC-FR-06` | `supervisor` ↔ `defense` ↔ `department-head` | Student has scored `SupervisorTask` items and finalized `DefenseEvaluation`. | 1. Supervisor submits Final Supervisor Evaluation (percentage auto-calculated).<br>2. Defense Committee submits Final Defense Evaluation.<br>3. DH views consolidated grade record. | Supervisor evaluation percentage (`(totalAwardedScore / totalMaxScore) * 100`) and Defense rubric total consolidate accurately for DH without manual recalculation. | `BLOCKED` |
| **TC-INT-009** | `UC-06`, `FR-ST-04`, `FR-MN-04..06`, `FR-SP-05`, `SRS §3.7 (4)` | `student` ↔ `reports` ↔ `mentor` ↔ `supervisor` | Student has `ACTIVE` placement with Mentor and Supervisor. | 1. Student uploads `WEEKLY` report (`.pdf <= 5 MB`).<br>2. Supervisor adds comment without blocking Mentor.<br>3. Mentor requests revision (`REVISION_REQUESTED`), Student resubmits, Mentor marks `APPROVED`. | Independent review works without deadlock; `APPROVED` report locks against further student edits. | `BLOCKED` |
| **TC-INT-010** | `UC-05`, `FR-SP-07`, `FR-DH-09`, `Supervisor FR-5.4..5.5`, `SRS §3.7 (7)` | `supervisor` ↔ `attendance` ↔ `mentor` ↔ `department-head` ↔ `notifications` | Student has 4 `ABSENT` and 2 `LATE` records. | 1. Supervisor records 5th `ABSENT` day.<br>2. Check Mentor, DH, and Supervisor dashboards and notification drawers. | `totalAbsentDays` reaches `5` (excluding `LATE`); warning flag and notifications trigger across Supervisor, Mentor, and DH views. | `BLOCKED` |
| **TC-INT-011** | `UC-09`, `FR-ST-09`, `ST-FR-08` | `student` ↔ `appeals` ↔ `department-head` ↔ `notifications` | Student has `ACTIVE` placement or finalized evaluation. | 1. Student submits appeal (`EVALUATION`) with `.pdf` evidence.<br>2. DH moves status to `UNDER_REVIEW` -> `RESOLVED` with resolution notes.<br>3. Student attempts to edit appeal while `UNDER_REVIEW`. | Student receives status notifications; appeal is locked from edits once `UNDER_REVIEW`/`RESOLVED`. | `BLOCKED` |
| **TC-INT-012** | `SRS §2.1.4`, `§3.1.3` | `notifications` ↔ All 6 Portals | Socket.io / notification service active. | Trigger key events (placement assigned, task reviewed, visit scheduled, 5-day absence, grade published) while target user is logged in. | Real-time/in-app unread count increments and notification drawer displays accurate deep-link context per role. | `BLOCKED` |

---

## 4. Defect & Coordination Rules
- **Defect Ownership:** QA logs integration failures in GitHub Issues referencing `TC-INT-*` and affected modules; the owning module developers fix the defects.
- **Regression Gate:** After any P0/P1 integration fix, re-run `cd server && npm test` and the affected `TC-INT-*` journey before merging to `develop` or `main`.
