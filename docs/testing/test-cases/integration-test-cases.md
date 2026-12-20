# Integration Test Cases — Software Engineering Internship Management System (SEIMS)

| Metadata Field | Details |
| :--- | :--- |
| **Document ID** | `SEIMS-ITC-001` |
| **Parent Plan** | `docs/testing/test-plan.md` (`SEIMS-STP-001`) |
| **Related Docs** | `docs/testing/test-cases/functional-test-cases.md` (`SEIMS-FTC-001`), `docs/FUNCTIONAL_REQUIREMENTS.md`, `docs/ARCHITECTURE.md` |
| **Issue Reference** | `#694` — Prepare Integration Test Cases for SEIMS |
| **Authors / QA Leads** | Ruhama Nigusu, Nigist Zewdu |
| **Project Lead / PM** | Yishak |
| **Version** | `1.1.0` |
| **Status** | Ready for Review & Execution |
| **Target Deliverable** | `docs/testing/test-cases/integration-test-cases.md` |
| **Baseline Branch** | `develop` (`88ed835`) |
| **Last Updated** | 2026-12-20 |

---

## 1. Purpose & Integration Testing Scope

This document defines the cross-module integration test scenarios for SEIMS. While `functional-test-cases.md` verifies individual endpoints and UI screens per module, integration testing verifies:
1. **Cross-Module Data Exchange & Consistency:** State created in one module (`users`, `auth`, `companies`, `department-head`, `student`, `mentor`, `supervisor`, `defense-committee`, `grading`) persists in PostgreSQL (`schema.prisma`) and propagates accurately to dependent modules and actor dashboards.
2. **Middleware & Contract Pipeline:** `Express Routes -> Better Auth (authenticateSession) -> Account Status (requireActiveAccount) -> Portal/RBAC Guards (requirePortal / requireRole) -> Zod (validate) -> Service / Prisma -> ApiResponse / AppError`.
3. **Authorization Boundaries Across Modules:** Roles interacting with shared entities (`Placement`, `CompanyCapacity`, `Task`, `Report`, `Attendance`, `SupervisionVisit`, `DefenseSchedule`, `DepartmentalGrade`, `Appeal`, `Notification`) can only view or mutate fields permitted to their role and ownership scope.

---

## 2. Integration Workflow Coverage Matrix

| ID | Workflow Category | Interacting Modules (`develop`) | Shared Entities | Readiness on `develop` (`88ed835`) |
| :--- | :--- | :--- | :--- | :--- |
| **TC-INT-001** | Authentication, Provisioning & Role Redirect | `users` ↔ `auth` ↔ `department-head` ↔ role portals | `User`, `Session`, `Account`, `StudentProfile`, `MentorProfile` | Available (`auth`/`users` integration suites + manual E2E) |
| **TC-INT-002** | Company Onboarding, Capacity Publish & DH Review | `department-head` ↔ `companies` ↔ `student` | `Company`, `CompanyCapacity`, `CompanyCapacityCriteria`, `CompanyCapacityHistory` | Available |
| **TC-INT-003** | Application Cycle, Student Application & DH Placement Run | `department-head` ↔ `student` ↔ `companies` | `ApplicationCycle`, `PlacementApplication`, `Placement`, `CompanyCapacity` | Available |
| **TC-INT-004** | Placement Visibility & Company Rep Supervisor Assignment | `department-head` ↔ `companies` ↔ `supervisor` ↔ `student` | `Placement`, `User`, `SupervisorAssignmentHistory`, `Notification` | Available |
| **TC-INT-005** | DH Mentor Assignment, Capacity Guard & Reassignment | `department-head` ↔ `mentor` ↔ `student` | `StudentMentorAssignment`, `MentorProfile`, `Placement` | Available |
| **TC-INT-006** | Workplace Task Assignment, Submission, Review & Advisor Visibility | `supervisor` ↔ `student` ↔ `mentor` | `Task`, `TaskSubmission`, `TaskEvaluation`, `TaskAttachment` | Available |
| **TC-INT-007** | Student Report Submission, Mentor/Supervisor Feedback & Final Approval | `student` ↔ `mentor` ↔ `supervisor` ↔ `department-head` | `Report`, `ReportComment`, `Notification` | Available |
| **TC-INT-008** | Daily Attendance Recording, 5-Day Absence Alert & DH/Mentor Monitoring | `supervisor` ↔ `mentor` ↔ `department-head` ↔ `student` | `Attendance`, `Notification`, `Placement` | Available |
| **TC-INT-009** | Supervision Visit Scheduling, Supervisor Response & Advisor–Supervisor Chat | `department-head` ↔ `mentor` ↔ `supervisor` | `SupervisionVisit`, `Conversation`, `Message`, `Notification` | Available |
| **TC-INT-010** | Defense Room/Schedule Setup, Student Visibility & Committee Evaluation | `department-head` ↔ `defense-committee` ↔ `mentor` ↔ `student` | `DefenseRoom`, `DefenseRoomMember`, `DefenseSchedule`, `DefenseEvaluation`, `RubricCriterion` | Available |
| **TC-INT-011** | Evaluation Finalization, Weight Consolidation (`25/25/50`) & Student Grade Visibility | `supervisor` ↔ `mentor` ↔ `defense-committee` ↔ `grading` ↔ `student` | `SupervisorEvaluation`, `MentorEvaluation`, `DefenseEvaluation`, `GradingWeightConfig`, `DepartmentalGrade` | Available |
| **TC-INT-012** | Student Appeal Filing, DH Resolution & Edit Lock | `student` ↔ `department-head` | `Appeal`, `Notification` | Available |
| **TC-INT-013** | Cross-Module Event Notifications (DB Feed vs. Pending Real-Time Socket.io) | `companies` / `department-head` / `supervisor` / `mentor` ↔ `student` | `Notification` | Partial (DB/REST feeds available; `socket.io` push unavailable) |
| **TC-INT-014** | Cross-Module & Cross-Portal Authorization Boundaries (Negative Integration) | `auth` ↔ all role modules | `User`, `Placement`, `Company`, `Appeal`, `DepartmentalGrade` | Available (flags `/partner/login` & `portalType` gap) |

---

## 3. Detailed Cross-Module Integration Test Cases

### TC-INT-001: Delegated Provisioning, First-Time Password Setup, Role Redirect & Deactivation Revocation
- **Requirement Traceability:** `FR-AUTH-01`, `FR-DH-03`, `FR-DH-10`, `AUTH-FR-03`, `AUTH-FR-05`, `AUTH-FR-06`
- **Interacting Modules:** `users` ↔ `auth` ↔ `department-head` ↔ `student` / `mentor`
- **Shared Entities:** `User`, `Account`, `Session`, `StudentProfile`, `MentorProfile`
- **Actors & Roles:** `DEPARTMENT_HEAD` (`ACTIVE`), newly provisioned `STUDENT` (`PENDING_PASSWORD_CHANGE`)
- **Preconditions:** Seeded `DEPARTMENT_HEAD` (`head.se@dbu.edu.et`) is logged in; PostgreSQL DB is clean of test email.
- **Test Data:** Student payload (`DBU1601321`, `stu.int01@dbu.edu.et`), new password `"IntPass@2026"`.
- **Execution Steps:**
  1. As `DEPARTMENT_HEAD`, provision a student via `POST /api/users/students`.
  2. Log in as the new student via `POST /api/portal-auth/login` (or `/insider/login`) using the temporary password.
  3. While status is `PENDING_PASSWORD_CHANGE`, attempt to access `/student` and `GET /api/student/eligibility`.
  4. Complete `POST /api/portal-auth/change-password` with `"IntPass@2026"`.
  5. Access `GET /api/student/eligibility` and `/student`.
  6. As `DEPARTMENT_HEAD`, deactivate the student via `PATCH /api/department-head/students/:studentId/status` (`{ status: "INACTIVE" }`), then replay the student's active session on `GET /api/student/eligibility`.
- **Expected Cross-Module Outcomes:**
  1. Step 1 creates `User` (`status: PENDING_PASSWORD_CHANGE`, `createdById: DH.id`) + `StudentProfile`.
  2. Step 2 returns `redirectTo: "/change-password"`; Step 3 blocks dashboard/student APIs (`requireActiveAccount` rejects non-`ACTIVE` account).
  3. Step 4 transitions `User.status` to `ACTIVE`, enabling Step 5 (`200 OK` on `/api/student/eligibility`).
  4. Step 6 revokes/blocks the active student session immediately (`401`/`403` on replay) without deleting historical profile rows.
- **Readiness:** Available on `develop`.

---

### TC-INT-002: Company Registration, Profile Verification, Capacity Publishing & Student Discovery
- **Requirement Traceability:** `FR-DH-11`, `FR-CR-03`, `FR-ST-03`, `Company Rep FR-01..03`
- **Interacting Modules:** `users` ↔ `department-head` ↔ `companies` ↔ `student`
- **Shared Entities:** `Company`, `User`, `CompanyCapacity`, `CompanyCapacityCriteria`, `CompanyCapacityHistory`
- **Actors & Roles:** `DEPARTMENT_HEAD`, `COMPANY_REP`, `STUDENT` (`isEligible = true`)
- **Preconditions:** `ApplicationCycle` is open; student has completed first-time password change (`ACTIVE`).
- **Test Data:** Company `"TechBridge ET"`, capacity `{ academicYear: "2026/27", semester: "FIRST", totalCapacity: 2 }`, `minCgpa: 2.8`, `workModality: "HYBRID"`.
- **Execution Steps:**
  1. As `DEPARTMENT_HEAD`, register company & rep via `POST /api/users/companies`.
  2. As `COMPANY_REP`, complete profile (`POST /api/companies/me/complete-profile`) and verify `GET /api/companies/me/internship-access` before DH verification.
  3. As `DEPARTMENT_HEAD`, verify partnership (`PATCH /api/companies/:companyId/partnership` -> `VERIFIED` / `ACTIVE`).
  4. As `COMPANY_REP`, create capacity draft (`POST /api/companies/me/capacities`), add criteria, and check `GET /api/student/companies` as `STUDENT` (expect hidden while `DRAFT`).
  5. As `COMPANY_REP`, publish capacity (`POST /api/companies/me/capacities/:id/submit`).
  6. As `STUDENT`, query `GET /api/companies/approved-capacities` and `GET /api/student/companies`.
  7. *(Exceptional path)* As `DEPARTMENT_HEAD`, return capacity for revision (`PATCH /api/companies/capacities/:id/review` -> `REVISION_REQUESTED`), then verify student discovery hides it until `COMPANY_REP` resubmits.
- **Expected Cross-Module Outcomes:**
  - Unverified company is blocked (`403`) until DH verifies partnership.
  - Draft capacity is hidden from students; publishing transitions status to `APPROVED` and exposes the opportunity + criteria to students.
  - Returning for revision hides the opportunity from students until resubmitted.
- **Readiness:** Available on `develop`.

---

### TC-INT-003: Application Cycle Gating, Student Applications & DH Placement Run / Manual Assignment
- **Requirement Traceability:** `FR-DH-04`, `FR-ST-03`, `ST-FR-02`
- **Interacting Modules:** `department-head` ↔ `student` ↔ `companies`
- **Shared Entities:** `ApplicationCycle`, `CompanyCapacity`, `PlacementApplication`, `Placement`
- **Actors & Roles:** `DEPARTMENT_HEAD`, `STUDENT 1` (`isEligible = true`), `STUDENT 2` (`isEligible = true`)
- **Preconditions:** Verified company has `APPROVED` capacity with `totalSlots = 1`, `remainingSlots = 1`.
- **Test Data:** Cycle dates, student applications for `capacityId`.
- **Execution Steps:**
  1. As `DEPARTMENT_HEAD`, close `ApplicationCycle` (`PUT /api/department-head/application-cycle`); as `STUDENT 1`, attempt `POST /api/student/applications` (expect blocked).
  2. Re-open cycle; `STUDENT 1` and `STUDENT 2` submit applications to the `1`-slot capacity (`POST /api/student/applications`).
  3. As `DEPARTMENT_HEAD`, view applications (`GET /api/department-head/placements/applications`), create/execute/finalize placement run (or manually assign `STUDENT 1` via `POST /api/department-head/students/:studentId/placement`).
  4. Re-query `GET /api/student/companies` as `STUDENT 2`, and `GET /api/student/placement` + `GET /api/student/placement/assignment-letter` as `STUDENT 1`.
- **Expected Cross-Module Outcomes:**
  - Closed application cycle rejects applications cleanly.
  - Placing `STUDENT 1` decrements `remainingSlots` from `1` to `0`, removing the full capacity from `STUDENT 2`'s available opportunities.
  - `STUDENT 1` immediately sees `ACTIVE` placement details and can download the assignment letter; `STUDENT 1` cannot submit new applications.
- **Readiness:** Available on `develop`.

---

### TC-INT-004: Placement Visibility in Company Rep Portal & Supervisor Assignment / Reassignment
- **Requirement Traceability:** `FR-CR-04`, `FR-CR-06`, `FR-ST-06`, `FR-SP-04`, `Company Rep FR-04..06`
- **Interacting Modules:** `department-head` ↔ `companies` ↔ `supervisor` ↔ `student`
- **Shared Entities:** `Placement`, `User` (`SUPERVISOR`), `SupervisorAssignmentHistory`, `Notification`
- **Actors & Roles:** `COMPANY_REP` (Company A), `SUPERVISOR 1`, `SUPERVISOR 2` (Company A), `SUPERVISOR 3` (Company B), `STUDENT 1`
- **Preconditions:** `STUDENT 1` is officially placed at Company A by DH.
- **Test Data:** Supervisor provisioning payloads and placement assignment requests.
- **Execution Steps:**
  1. As `COMPANY_REP`, confirm `STUDENT 1` appears in `GET /api/companies/me/placements` and attempt to modify placement directly (must not be allowed).
  2. Provision `SUPERVISOR 1` and `SUPERVISOR 2` via `POST /api/companies/me/supervisors` (both activate passwords).
  3. Assign `STUDENT 1` to `SUPERVISOR 1` via `POST /api/companies/me/assignments`.
  4. Verify `STUDENT 1` appears in `GET /api/supervisor/students` for `SUPERVISOR 1`, and `SUPERVISOR 1`'s details appear in `GET /api/student/placement/supervisor` for `STUDENT 1`.
  5. Reassign `STUDENT 1` to `SUPERVISOR 2` (`PATCH /api/companies/me/assignments/:placementId/reassign`) and check `GET /api/companies/me/assignments/history`, `SUPERVISOR 1` students list, `SUPERVISOR 2` students list, and `STUDENT 1` supervisor view.
  6. *(Exceptional path)* Attempt assigning `SUPERVISOR 3` (Company B) to Company A's placement.
- **Expected Cross-Module Outcomes:**
  - `STUDENT 1` placement reflects `SUPERVISOR 1`, then updates to `SUPERVISOR 2` upon reassignment.
  - `SUPERVISOR 1` loses access to `STUDENT 1`; `SUPERVISOR 2` gains access; assignment history preserves `SUPERVISOR 1` -> `SUPERVISOR 2`.
  - Cross-company supervisor assignment is rejected (`403`/`400`/`404`).
- **Readiness:** Available on `develop`.

---

### TC-INT-005: Academic Mentor Assignment, Workload Limit & Reassignment Visibility
- **Requirement Traceability:** `FR-DH-05`, `FR-DH-08`, `FR-MN-03`, `FR-ST-07`
- **Interacting Modules:** `department-head` ↔ `mentor` ↔ `student`
- **Shared Entities:** `StudentMentorAssignment`, `MentorProfile`, `User`
- **Actors & Roles:** `DEPARTMENT_HEAD`, `MENTOR A` (`maximumStudents: 1`), `MENTOR B`, `STUDENT 1`, `STUDENT 2`
- **Preconditions:** `STUDENT 1` and `STUDENT 2` have no assigned mentor; `MENTOR A` has `capacityEnabled: true, maximumStudents: 1`.
- **Execution Steps:**
  1. As `DEPARTMENT_HEAD`, assign `MENTOR A` to `STUDENT 1` (`POST /api/department-head/students/:id/mentor-assignment`).
  2. Attempt assigning `MENTOR A` to `STUDENT 2` (expect capacity error).
  3. Check `GET /api/mentor/progress` as `MENTOR A` and `GET /api/student/placement/mentor` as `STUDENT 1`.
  4. Reassign `STUDENT 1` to `MENTOR B` (`POST .../mentor-assignment/reassign`), then re-check `MENTOR A` and `MENTOR B` `/api/mentor/progress` and `STUDENT 1` mentor details.
- **Expected Cross-Module Outcomes:**
  - `MENTOR A` workload enforces `1/1` limit.
  - After reassignment, `MENTOR A`'s prior assignment ends (`ENDED`), `STUDENT 1` disappears from `MENTOR A`'s active progress list and appears under `MENTOR B`, and `STUDENT 1` sees `MENTOR B`'s contact info.
- **Readiness:** Available on `develop`.

---

### TC-INT-006: Workplace Task Assignment, Student Submission, Revision Loop & Mentor Visibility
- **Requirement Traceability:** `FR-SP-03`, `FR-ST-05`, `Supervisor FR-3`, `Supervisor FR-7.1`
- **Interacting Modules:** `supervisor` ↔ `student` ↔ `mentor`
- **Shared Entities:** `Task`, `TaskSubmission`, `TaskEvaluation`, `TaskAttachment`
- **Actors & Roles:** `SUPERVISOR`, `STUDENT`, `MENTOR` (all linked to same `Placement`)
- **Preconditions:** `STUDENT` has `ACTIVE` placement with both `SUPERVISOR` and `MENTOR` assigned.
- **Test Data:** Task `{ title: "Build Auth API", maxScore: 25 }` + `.pdf` brief; submission `{ submissionText, repositoryUrl: "https://github.com/org/repo" }`.
- **Execution Steps:**
  1. As `SUPERVISOR`, upload `.pdf` attachment and create task (`POST /api/supervisor/tasks`).
  2. As `STUDENT`, view task (`GET /api/supervisor/student/tasks`), download attachment (`GET /api/supervisor/attachments/:attachmentId`), and submit (`POST /api/supervisor/student/tasks/:taskId/submissions`).
  3. As `SUPERVISOR`, return task (`PATCH /api/supervisor/tasks/:taskId/review`, `decision: "RETURNED"`).
  4. As `STUDENT`, resubmit task, then `SUPERVISOR` reviews (`decision: "REVIEWED"`, `awardedScore: 22`).
  5. As `MENTOR`, view `GET /api/mentor/progress/:studentId` and `GET /api/supervisor/mentor/students/:studentId/progress`.
- **Expected Cross-Module Outcomes:**
  - Task transitions `ASSIGNED -> SUBMITTED -> RETURNED -> SUBMITTED -> REVIEWED` cleanly without double-counting evaluations on resubmission.
  - `MENTOR` read-only progress view accurately shows the task status and score (`22/25`).
- **Readiness:** Available on `develop`.

---

### TC-INT-007: Student Report Upload, Mentor/Supervisor Feedback, Revision Loop & Defense Eligibility
- **Requirement Traceability:** `FR-ST-04`, `FR-MN-04..06`, `FR-SP-05`, `Advisor FR-4.1..4.8`
- **Interacting Modules:** `student` ↔ `mentor` ↔ `supervisor` ↔ `department-head`
- **Shared Entities:** `Report`, `ReportComment`, `Notification`
- **Actors & Roles:** `STUDENT`, `MENTOR`, `SUPERVISOR`, `DEPARTMENT_HEAD`
- **Preconditions:** `STUDENT` has `ACTIVE` placement.
- **Test Data:** Valid `WEEKLY` and `FINAL` `.pdf` reports (`<= limit`).
- **Execution Steps:**
  1. As `STUDENT`, upload file (`POST /api/student/report-files`) and submit `WEEKLY` report (`POST /api/student/reports`).
  2. As `MENTOR`, view report (`GET /api/mentor/reports`), add comment (`POST /api/mentor/reports/:id/comments`), and request revision (`PATCH .../review` -> `REVISION_REQUESTED`).
  3. Verify `STUDENT` sees comment in `GET /api/student/feedback` and resubmits (`PATCH /api/student/reports/:id/resubmit`).
  4. As `MENTOR`, approve `WEEKLY` report and later approve/sign-off `FINAL` report (`PATCH /api/mentor/reports/:id/final-action`).
  5. As `STUDENT`, attempt editing the `APPROVED` report (expect locked); as `DEPARTMENT_HEAD`, verify submission appears in `GET /api/department-head/reports/submissions`.
- **Expected Cross-Module Outcomes:**
  - Comments, status transitions, and file versions sync across `student`, `mentor`, and `department-head`.
  - `APPROVED` reports cannot be modified by the student (`403`/`409`).
- **Readiness:** Available on `develop`.

---

### TC-INT-008: Daily Attendance Recording, 5-Day `ABSENT` Escalation & DH/Mentor Monitoring
- **Requirement Traceability:** `FR-SP-07`, `FR-DH-09`, `Supervisor FR-5.4..5.5`, `Advisor FR-5`
- **Interacting Modules:** `supervisor` ↔ `mentor` ↔ `department-head` ↔ `student`
- **Shared Entities:** `Attendance`, `Notification`, `Placement`
- **Actors & Roles:** `SUPERVISOR`, `MENTOR`, `DEPARTMENT_HEAD`, `STUDENT`
- **Preconditions:** Student has `4` `ABSENT`, `2` `LATE`, and `1` `EXCUSED` attendance entries on distinct dates.
- **Execution Steps:**
  1. Check `GET /api/supervisor/department-head/attendance/flagged` as `DEPARTMENT_HEAD` (verify student is NOT yet flagged at 4 absences).
  2. As `SUPERVISOR`, record a **5th `ABSENT`** day (`POST /api/supervisor/attendance`).
  3. Inspect `GET /api/supervisor/dashboard/absence-warnings` (`SUPERVISOR`), `GET /api/supervisor/department-head/attendance/flagged` + `GET /api/department-head/attendance/students/:studentId/summary` (`DEPARTMENT_HEAD`), `GET /api/mentor/attendance` (`MENTOR`), and `GET /api/supervisor/student/attendance` (`STUDENT`), plus notifications for DH/Mentor/Student.
- **Expected Cross-Module Outcomes:**
  - `LATE` and `EXCUSED` do not count toward the 5-day threshold.
  - On the 5th `ABSENT`, student appears in Supervisor warnings and DH flagged list, Mentor/Student attendance views update immediately, and threshold warning notifications are emitted.
- **Readiness:** Available on `develop`.

---

### TC-INT-009: Supervision Visit Scheduling, Supervisor Response & Advisor–Supervisor Messaging
- **Requirement Traceability:** `Proposal §4.9`, `Advisor FR-6..8`, `Supervisor FR-8..9`
- **Interacting Modules:** `department-head` ↔ `mentor` ↔ `supervisor`
- **Shared Entities:** `SupervisionVisit`, `Conversation`, `Message`, `Notification`
- **Actors & Roles:** `DEPARTMENT_HEAD`, `MENTOR`, `SUPERVISOR`
- **Preconditions:** Active placement with assigned `MENTOR` and `SUPERVISOR`.
- **Execution Steps:**
  1. As `MENTOR` (or `DEPARTMENT_HEAD`), schedule a future supervision visit (`POST /api/mentor/visits` or `POST /api/department-head/visits`).
  2. As `SUPERVISOR`, view visit (`GET /api/supervisor/visits`) and respond (`PATCH /api/supervisor/visits/:visitId/respond` -> `RESCHEDULE_REQUESTED` or `CONFIRMED`).
  3. As `MENTOR`, verify response appears on `/api/mentor/visits`, complete the visit (`PATCH /api/mentor/visits/:visitId/complete`), and send a direct message to `SUPERVISOR` via `/api/mentor/messages/*`.
  4. As `SUPERVISOR`, read and reply via `/api/supervisor/messages/*`.
- **Expected Cross-Module Outcomes:**
  - Visit status changes and completion notes synchronize across Mentor, Supervisor, and DH views; direct messages persist bidirectionally.
- **Readiness:** Available on `develop`.

---

### TC-INT-010: Defense Scheduling, Student Timetable Visibility & Committee Rubric Evaluation
- **Requirement Traceability:** `FR-DH-06..07`, `FR-ST-11`, `FR-DC-01..04`, `DC-FR-01..06`
- **Interacting Modules:** `department-head` ↔ `defense-committee` ↔ `mentor` ↔ `student`
- **Shared Entities:** `DefenseRoom`, `DefenseRoomMember`, `DefenseSchedule`, `RubricCriterion`, `DefenseEvaluation`
- **Actors & Roles:** `DEPARTMENT_HEAD`, `DEFENSE_COMMITTEE`, `MENTOR`, `STUDENT`
- **Preconditions:** Student A has `FINAL` report `APPROVED` by mentor; Student B does NOT have mentor-approved final report.
- **Execution Steps:**
  1. As `DEPARTMENT_HEAD`, create `DefenseRoom`, assign `DEFENSE_COMMITTEE` (+ optional `MENTOR` panelist), ensure active `RubricCriterion` items exist, and schedule Student A (`POST /api/department-head/defense-schedules`).
  2. As `STUDENT A`, verify schedule appears in `GET /api/student/schedule`.
  3. As `DEFENSE_COMMITTEE`, mark Student A `PRESENT` (`PATCH /api/defense-committee/schedules/:id/attendance`), inspect deliverables, save Draft evaluation (`isFinalized: false`), then verify Student A does NOT see draft score in `GET /api/student/grades/evaluations`.
  4. Submit Final evaluation (`isFinalized: true`).
  5. Verify Student A sees finalized score in `GET /api/student/grades/evaluations`, Committee cannot edit post-finalization (`403`/`409`), and DH can unlock (`PATCH /api/department-head/defense-scores/:evalId/unlock`) if authorized.
  6. *(Exceptional path)* Attempt final defense evaluation for Student B without mentor-approved final report (expect blocked).
- **Expected Cross-Module Outcomes:**
  - Schedule, attendance, and finalized evaluation sync across DH, Committee, and Student; drafts remain concealed; immutability and mentor-approval prerequisite are enforced.
- **Readiness:** Available on `develop`.

---

### TC-INT-011: Multi-Source Evaluation Consolidation (`25/25/50` Weights) & Departmental Grade Publishing
- **Requirement Traceability:** `FR-ST-10`, `ST-FR-07`, `Supervisor FR-4`, `grading/ARCHITECTURE.md`
- **Interacting Modules:** `supervisor` ↔ `mentor` ↔ `defense-committee` ↔ `grading` ↔ `student`
- **Shared Entities:** `SupervisorEvaluation`, `MentorEvaluation`, `DefenseEvaluation`, `GradingWeightConfig`, `DepartmentalGrade`
- **Actors & Roles:** `SUPERVISOR`, `MENTOR`, `DEFENSE_COMMITTEE` (2 panel members), `DEPARTMENT_HEAD`, `STUDENT`
- **Preconditions:** Student has `ACTIVE`/`COMPLETED` placement with scored tasks, finalized defense schedules for 2 panel members, and no published `DepartmentalGrade` yet.
- **Execution Steps:**
  1. As `SUPERVISOR`, submit `SupervisorEvaluation` (`POST /api/supervisor/evaluations/:studentId/submit`, e.g., `80%`).
  2. As `MENTOR`, submit `MentorEvaluation` (`PUT /api/grading/mentor/evaluations/:placementId`, e.g., `20/25` = `80%`).
  3. Ensure 2 panel members finalized `DefenseEvaluation` (e.g., `70/100` and `90/100`, avg `80%`).
  4. As `DEPARTMENT_HEAD`, confirm weights (`GET /api/grading/weights` = `25/25/50`), trigger calculation (`POST /api/grading/departmental/:placementId/calculate`), and verify `STUDENT` still cannot see unpublished result (`GET /api/student/grades/departmental`).
  5. As `DEPARTMENT_HEAD`, publish (`PATCH /api/grading/departmental/:gradeId/publish`).
  6. As `STUDENT`, fetch `GET /api/student/grades/departmental` and verify normalized scores (`supervisorScore: 40`, `mentorScore: 20`, `defenseScore: 20`, `totalScore: 80`, matching `letterGrade`).
- **Expected Cross-Module Outcomes:**
  - Multi-module scores normalize accurately against `GradingWeightConfig` without manual calculation; unpublished results stay hidden; publishing exposes full breakdown to student.
- **Readiness:** Available on `develop`.

---

### TC-INT-012: Student Appeal Filing, DH Review & Notification / Edit-Lock Propagation
- **Requirement Traceability:** `FR-ST-09`, `ST-FR-08`
- **Interacting Modules:** `student` ↔ `department-head`
- **Shared Entities:** `Appeal`, `Notification`
- **Actors & Roles:** `STUDENT`, `DEPARTMENT_HEAD`
- **Preconditions:** `STUDENT` has an active placement or published grade.
- **Execution Steps:**
  1. As `STUDENT`, upload `.pdf` evidence and submit appeal (`POST /api/student/appeals`).
  2. As `DEPARTMENT_HEAD`, view appeal (`GET /api/department-head/appeals`), download evidence, and transition status to `UNDER_REVIEW` (`PATCH .../review`).
  3. As `STUDENT`, attempt editing/deleting the appeal while `UNDER_REVIEW` (expect blocked).
  4. As `DEPARTMENT_HEAD`, resolve appeal (`RESOLVED` + `resolutionNote`), then verify student sees resolution note and notification.
- **Expected Cross-Module Outcomes:**
  - Status, evidence, and resolution note synchronize across `student` and `department-head`; edit/delete lock enforced once reviewed.
- **Readiness:** Available on `develop`.

---

### TC-INT-013: Cross-Module Notifications (DB-Backed REST Feeds vs. Pending Real-Time Socket.io)
- **Requirement Traceability:** `FR-ST-08`, `FR-MN-07`, `FR-CR-07`, `FR-SP-06`, `TECH_STACK.md`
- **Interacting Modules:** `department-head` / `companies` / `supervisor` / `mentor` ↔ `student`
- **Shared Entities:** `Notification`
- **Actors & Roles:** `STUDENT`, `MENTOR`, `COMPANY_REP`, `SUPERVISOR`, `DEPARTMENT_HEAD`
- **Execution Steps:**
  1. Trigger cross-module events: placement assignment, supervisor assignment, task creation/review, visit schedule, 5th absence, appeal resolution, grade publish.
  2. Verify target recipients receive scoped `Notification` entries via REST (`GET /api/{student,mentor,supervisor,department-head}/notifications`, `GET /api/companies/me/notifications`) and mark-read decrements unread counts.
  3. *(Pending Socket.io check)* Verify whether real-time WebSocket push updates UI badge without reload.
- **Expected Cross-Module Outcomes:**
  - DB-backed notification feeds create accurate recipient-scoped alerts (`recipientId === user.id`).
  - **Unavailable Dependency Note:** Real-time WebSocket push via `socket.io` is currently **Blocked** (`socket.io` is not installed in `server/package.json` on `develop`).
- **Readiness:** Partial (`REST` feeds Available; `Socket.io` push Blocked).

---

### TC-INT-014: Cross-Module & Dual-Portal Authorization Boundaries (Negative Integration Suite)
- **Requirement Traceability:** `FR-AUTH-04`, `AUTH-FR-01`, `AUTH-FR-08`, `QA_GUIDELINES` §2.B
- **Interacting Modules:** `auth` ↔ `users` ↔ `department-head` ↔ `companies` ↔ `student` ↔ `mentor` ↔ `supervisor` ↔ `defense-committee` ↔ `grading`
- **Actors & Roles:** All 6 roles + Unauthenticated caller
- **Execution Steps:**
  1. Attempt unauthenticated calls across all module prefixes (`/api/users/*`, `/api/department-head/*`, `/api/companies/me/*`, `/api/student/*`, `/api/mentor/*`, `/api/supervisor/*`, `/api/defense-committee/*`, `/api/grading/*`).
  2. Attempt cross-portal & cross-role calls (`STUDENT` -> `/api/supervisor/tasks`, `/api/department-head/students`, `/api/grading/departmental`; `SUPERVISOR` -> `/api/student/applications`, `/api/mentor/dashboard`, `/api/companies/me/supervisors`; `MENTOR` -> `/api/grading/weights` PUT).
  3. Attempt cross-tenant access (`COMPANY_REP A` -> Company B placements/supervisors; `STUDENT A` -> Student B appeals/grades/reports; `MENTOR A` -> unassigned student progress).
  4. Attempt dual-portal login mismatch (`OUTSIDER` credentials on `/insider/login` and `INSIDER` on `/partner/login`).
- **Expected Cross-Module Outcomes:**
  - Unauthenticated calls return `401 UNAUTHENTICATED`.
  - Cross-role, cross-portal, and cross-tenant calls return `403 FORBIDDEN` (or `404` where resource lookup is owner-scoped).
  - **Unavailable / Known Gap Note:** Step 4 currently flags a known gap on `develop` (`/partner/login` missing in `client/app/(auth)/` and `auth.service.ts` `login()` not validating `portalType`).
- **Readiness:** Available (Step 4 flagged for defect tracking).

---

## 4. Unavailable Integration Dependencies Summary

| Dependency | Affected Scenarios | Current Status on `develop` (`88ed835`) |
| :--- | :--- | :--- |
| **`socket.io` Server & Client** | `TC-INT-013` (real-time push notifications) | Not yet installed in `server/package.json`; DB-backed REST notification endpoints work via polling/fetch. |
| **Dual-Portal `/partner/login` & Server `portalType` Guard** | `TC-INT-014` Step 4 | `client/app/(auth)/partner/login` is absent and `auth.service.ts` `login()` does not validate `portalType` against the originating portal. |
| **PostgreSQL `.env` & `node_modules`** | All live E2E & DB integration runs | Required in test environment (`server/.env` + `npm install` + `npx prisma migrate dev`) before executing runtime tests. |
