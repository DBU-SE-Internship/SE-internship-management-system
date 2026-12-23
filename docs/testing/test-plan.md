# System Test Plan — Software Engineering Internship Management System (SEIMS)

| Metadata Field | Details |
| :--- | :--- |
| **Document ID** | `SEIMS-STP-001` |
| **Project** | Software Engineering Internship Management System (SEIMS) |
| **Institution** | Debre Birhan University — College of Computing, Department of Software Engineering |
| **Course / Group** | Component Design — Group 3 |
| **Authors / QA Leads** | Ruhama Nigusu, Nigist Zewdu |
| **Project Lead / PM** | Yishak |
| **Version** | `1.2.0` |
| **Status** | Ready for Project Lead Review & Approval |
| **Target Deliverable** | `docs/testing/test-plan.md` |
| **Baseline Branch** | `develop` (`88ed835`) |
| **Last Updated** | 2026-12-20 |

---

## Table of Contents

1. [Introduction & Purpose](#1-introduction--purpose)
2. [Reference Documents & Traceability Baseline](#2-reference-documents--traceability-baseline)
3. [Testing Objectives & Scope](#3-testing-objectives--scope)
4. [System Modules, Implementation Readiness & Functional Coverage](#4-system-modules-implementation-readiness--functional-coverage)
5. [Testing Levels & Testing Types](#5-testing-levels--testing-types)
6. [Testing Strategy & Execution Approach](#6-testing-strategy--execution-approach)
7. [Test Environment, Testing Software, Tools & Test Data Requirements](#7-test-environment-testing-software-tools--test-data-requirements)
8. [Roles, Responsibilities & Coordination Procedures](#8-roles-responsibilities--coordination-procedures)
9. [Test Entry & Exit Criteria](#9-test-entry--exit-criteria)
10. [Defect Reporting, Classification & Tracking Process](#10-defect-reporting-classification--tracking-process)
11. [Test Execution Documentation & Reporting Procedures](#11-test-execution-documentation--reporting-procedures)
12. [Assumptions, Limitations & Risks](#12-assumptions-limitations--risks)
13. [Document Review & Approval](#13-document-review--approval)

---

## 1. Introduction & Purpose

### 1.1 Background
The **Software Engineering Internship Management System (SEIMS)** is a centralized, web-based platform for Debre Birhan University (DBU) designed to automate and coordinate the complete software engineering internship lifecycle—from industry partnership and capacity verification to student placement, advisor/supervisor assignment, workplace task tracking, weekly/interim/final report monitoring, daily attendance tracking, mid-internship supervision, defense evaluation, departmental grade consolidation, appeals/grievances, and accreditation record management.

### 1.2 Purpose of This Document
This System Test Plan establishes the formal testing foundation and verification strategy for SEIMS. It serves as the primary reference for all Quality Assurance (QA), integration, and verification activities performed by the project team. Specifically, it defines:
- What will and will not be tested (scope boundaries and out-of-scope exclusions).
- Which testing levels and testing types apply across functional and non-functional requirements.
- How modules are verified individually (against actual implemented routes and UI pages on `develop`) and end-to-end across interconnected modules.
- The required test environment, testing software and tools, test data, roles, entry/exit gates, defect management rules, and reporting standards.

### 1.3 Testing Foundation Roadmap
Testing artifacts and execution follow the approved sequential order:
1. **System Test Plan (`docs/testing/test-plan.md`)** — *This document*; establishes strategy, scope, tooling, criteria, and governance.
2. **Functional Test Cases (`docs/testing/test-cases/functional-test-cases.md`)** — Detailed module-by-module positive, negative, boundary, and RBAC test cases mapped to `FR-*` and module FRS IDs.
3. **Integration Test Cases (`docs/testing/test-cases/integration-test-cases.md`)** — End-to-end cross-module workflow test cases covering shared entities, state transitions, and authorization boundaries.
4. **Functional Test Execution & Results (`docs/testing/test-results/functional-test-results.md`)** — Execution records, evidence, GitHub bug issue references, and retest outcomes as modules and test environments are verified.

---

## 2. Reference Documents & Traceability Baseline

This test plan is derived from and aligned with the approved project baselines and specifications on `develop`:

| Document | Path | Role in Test Baseline |
| :--- | :--- | :--- |
| **Project Proposal** | `docs/formal-documents/proposal.pdf` | General/specific objectives, scope boundaries, 10 functional areas, NFRs, 3-phase rollout strategy. |
| **System SRS (Functional Requirements)** | `docs/FUNCTIONAL_REQUIREMENTS.md` | Master functional requirements (`FR-DH-*`, `FR-ST-*`, `FR-MN-*`, `FR-CR-*`, `FR-SP-*`, `FR-DC-*`, `FR-AUTH-*`). |
| **System Architecture** | `docs/ARCHITECTURE.md` | Conceptual 10 vertical feature slices, dual-portal security pipeline, Next.js + Express modular monolith structure. |
| **Technology Stack** | `docs/TECH_STACK.md` | Approved frameworks, libraries, database, real-time, file upload, and PDF generation stack. |
| **REST API Conventions** | `docs/API_CONVENTIONS.md` | Standard URLs, HTTP status codes, JSON success/pagination/error envelopes, Zod error formats, upload limits. |
| **Database Schema Plan** | `docs/DATABASE_SCHEMA_PLAN.md` | Planned relational model, enums, unique constraints, and cascade/restrict integrity rules. |
| **Active Prisma Schema & Migrations** | `server/prisma/schema.prisma`, `server/prisma/migrations/` | Implemented PostgreSQL models and migrations on `develop`. |
| **QA Guidelines** | `docs/QA_GUIDELINES.md` | PR review workflow, RBAC negative testing, file upload boundaries, bug severity (`P0`–`P3`), release DoD. |
| **Contribution Guidelines** | `CONTRIBUTING.md` | GitFlow hybrid (`feature/*` -> `develop` -> `main`), PR sign-off rules, Conventional Commits. |
| **AI & Engineering Guardrails** | `AGENTS.md` | Module isolation rules, strict TypeScript, no public self-registration, approved dependencies only. |
| **Module-Level FRS & Architecture Docs** | `docs/modules/*` | `auth/FUNCTIONAL_REQUIREMENTS.md`, `student/FUNCTIONAL_REQUIREMENTS.md`, `supervisor/FUNCTIONAL_REQUIREMENTS.md`, `defense-committee/FUNCTIONAL_REQUIREMENTS.md`, `Company -Representative/functional_requirement.md`, `grading/ARCHITECTURE.md`, `grading/IMPLEMENTATION_PLAN.md`, `Advisor(Mentor)/FunctionalRequirments.md` *(draft)*, `Head Department/Head Department FR.docx`. |

> **Baseline Reconciliation Notes:**
> 1. **Actors & Authentication:** The initial proposal lists 10 conceptual stakeholder roles and references JWT/email notifications. In the implemented architecture (`docs/ARCHITECTURE.md`, `server/prisma/schema.prisma`), authenticated access is consolidated into **6 primary `Role` enums** (`DEPARTMENT_HEAD`, `STUDENT`, `MENTOR`, `COMPANY_REP`, `SUPERVISOR`, `DEFENSE_COMMITTEE`) partitioned across **2 portals** (`INSIDER` and `OUTSIDER`) using **Better Auth** session cookies. Conceptual proposal roles (System Administrator, Internship Coordinator/Committee, Accreditation/QA Coordinator) map to `DEPARTMENT_HEAD` and `DEFENSE_COMMITTEE` capabilities for Release 1.
> 2. **Domain vs. Actor Module Layout:** While `docs/ARCHITECTURE.md` names 10 domain slices (`auth`, `users`, `companies`, `placements`, `reports`, `tasks`, `attendance`, `defense`, `appeals`, `notifications`), the codebase on `develop` (`server/src/routes.ts`) organizes implemented endpoints primarily into **actor-aligned and domain modules**: `auth`, `users`, `department-head`, `companies`, `student`, `mentor`, `supervisor`, `defense-committee`, and `grading` (with `appeals`, `attendance`, `notifications`, `placements`, `reports`, and `tasks` implemented inside those actor routers rather than separate standalone module folders). Section 4 maps both so test cases target the real endpoints accurately.
> 3. **Company Capacity Approval Rule:** Per `docs/modules/Company -Representative/functional_requirement.md` (§FR-02) and `server/src/modules/companies/capacity.service.ts`, publishing a capacity announcement from a verified, active company transitions it directly to `APPROVED` based on the company's prior partnership approval (`reviewCapacityHandler` also exists for DH review/revision workflows).

---

## 3. Testing Objectives & Scope

### 3.1 Testing Objectives
1. **Requirement Verification:** Confirm that every in-scope functional requirement (`FR-*` and module FRS acceptance criteria) behaves as specified across valid and invalid scenarios.
2. **Security & Access Control Enforcement:** Verify strict Role-Based Access Control (RBAC), dual-portal segregation (`INSIDER` vs. `OUTSIDER`), closed delegated onboarding (no public sign-up), and session integrity.
3. **API & Data Integrity Compliance:** Validate that all backend endpoints enforce Zod schemas, conform to `docs/API_CONVENTIONS.md` envelopes and status codes, and preserve Prisma referential integrity.
4. **Cross-Module Workflow Continuity:** Verify that data and notifications flow accurately across interconnected modules throughout the full internship lifecycle.
5. **Non-Functional Quality Assurance:** Verify usability, reliability, performance, compatibility, error handling, static code quality/security gates, and auditability under realistic departmental usage conditions.
6. **Defect Prevention Before Integration:** Catch `P0`/`P1` defects on feature/testing branches before PRs merge into `develop` or `main`.

### 3.2 In-Scope (Release 1 System Testing)
Testing covers all major modules and non-functional attributes defined for SEIMS Release 1 (Proposal §5.1, §10, §11 and `docs/FUNCTIONAL_REQUIREMENTS.md`):
- **Authentication, Dual-Portal Segregation & User Provisioning:** Login, logout, forced first-time password change (`PENDING_PASSWORD_CHANGE`), forgot/reset password, active session listing/revocation, delegated provisioning by Department Head and Company Representative, account activation/deactivation (`ACTIVE` / `INACTIVE`), external evaluator expiry (`accessExpiresAt`), and login/reset rate limiting.
- **Industry Partnership, Company Rep & Capacity Management:** Company registration, partnership verification, company profile completion, internship capacity draft/publish/resubmit/review lifecycle, selection criteria (academic CGPA, technical skills, certifications, prerequisite courses, work modality, allocation preferences), and recommendation letters.
- **Student Placement & Assignment:** Application cycle open/close gating, student eligibility verification, browsing approved capacities, application submission/withdrawal, automated/assisted placement runs & manual adjustments, official assignment letter download, and mentor/supervisor assignment & reassignment.
- **Task Management:** Workplace tasks (by Supervisor with scoring and attachments) and academic review/follow-up tasks, student task tracking and submissions/resubmissions, and review/return flows.
- **Internship Monitoring & Reporting:** Weekly, interim, and final report submission, revision request/resubmission loop, Mentor/Supervisor comments, Mentor final report approval, Supervisor monthly/final reports to Department Head, and DH mentor report ZIP archives.
- **Attendance & Mid-Internship Supervision:** Daily attendance recording (`PRESENT`, `ABSENT`, `LATE`, `EXCUSED`), cumulative `ABSENT` threshold flagging (`>= 5` days), monthly roster/summaries, supervision visit scheduling, confirmation/rescheduling/cancellation, visit completion observations, and Advisor–Supervisor/Student direct messaging.
- **Defense Management, Evaluation & Grade Consolidation:** Defense room creation, committee panel assignment, defense scheduling, candidate attendance status, rubric criteria management, rubric-based numerical scoring, draft vs. finalized immutable score locking (and DH unlock), Supervisor evaluation (`DRAFT`/`SUBMITTED`), Mentor evaluation (`0–25`), configurable `GradingWeightConfig` (`25/25/50`), and `DepartmentalGrade` calculation & publishing.
- **Appeals / Complaint & Grievance Management:** Student appeal submission (`PLACEMENT`, `EVALUATION`, `ATTENDANCE`, `OTHER`), supporting evidence upload, Department Head review, status tracking, and edit locks.
- **Notifications & Dashboards:** In-app notification feeds, unread counts, mark-read/clear actions, role-based dashboard analytics, and downloadable PDF reports/templates (plus real-time SSE/Socket.io delivery where implemented).
- **Non-Functional Requirements:** Security, usability, reliability, performance, maintainability (`tsc`, ESLint, Knip, jscpd, Prisma validation), compatibility, data integrity, and auditability (`createdById`, timestamps, status locks).

### 3.3 Out-of-Scope (Initial Release Exclusions)
Per Proposal §5.2–5.3 and `AGENTS.md` Prime Directives, the following are **excluded** from Release 1 testing:
- Public self-registration / open sign-up pages or endpoints (explicitly prohibited by architecture).
- Advanced AI/ML industry–student matching algorithms beyond implemented placement run rules.
- SMS gateway integration and delivery testing.
- Live integration with external university systems (SIS, LMS, Examination System, HRMS).
- Advanced predictive analytics and automated accreditation narrative generation.
- Multi-university tenancy runtime testing (Release 1 targets DBU only).

---

## 4. System Modules, Implementation Readiness & Functional Coverage

Testing is tracked across all 10 conceptual domains (`docs/ARCHITECTURE.md`) and all mounted backend/frontend modules on `develop` (`server/src/routes.ts`, `client/app/`):

| # | Conceptual Domain (`ARCHITECTURE.md`) | Mounted Codebase Module(s) (`server/src/modules/` & `client/features/`) | Mounted API Prefix (`server/src/routes.ts` / `app.ts`) | Primary Actors | Requirement Traceability | Readiness on `develop` (`88ed835`) |
| :-: | :--- | :--- | :--- | :--- | :--- | :--- |
| 1 | **`auth`** | `auth` (BE & FE) | `/api/auth/*` (Better Auth), `/api/portal-auth/*` | All 6 Roles | `FR-AUTH-01..04`, `AUTH-FR-01..08`, `ST-FR-01` | Implemented (`auth.integration.test.ts`; note `/partner/login` & `portalType` gap flagged for verification) |
| 2 | **`users`** | `users` (BE) + `department-head` (BE/FE) + `companies` (supervisors) | `/api/users/*`, `/api/department-head/{students,mentors,defense-committee}`, `/api/companies/me/supervisors` | `DEPARTMENT_HEAD`, `COMPANY_REP` | `FR-DH-03`, `FR-DH-08`, `FR-DH-10`, `FR-CR-05`, `AUTH-FR-03..05` | Implemented (`users.integration.test.ts`, `students.integration.test.ts`, `mentors.integration.test.ts`) |
| 3 | **`companies`** | `companies` (BE & FE) + `department-head` | `/api/companies/*`, `/api/department-head/companies*` | `COMPANY_REP`, `DEPARTMENT_HEAD`, `STUDENT` | `FR-DH-11`, `FR-CR-01..03`, `FR-ST-03`, `Company Rep FR-01..07` | Implemented (8 `companies/*.integration.test.ts` suites) |
| 4 | **`placements`** | `department-head` + `companies` + `student` (`modules/placements` is `.gitkeep`) | `/api/department-head/placements/*`, `/api/department-head/application-cycle`, `/api/student/{eligibility,applications,placement}`, `/api/companies/me/{placements,assignments}` | `DEPARTMENT_HEAD`, `STUDENT`, `COMPANY_REP`, `MENTOR`, `SUPERVISOR` | `FR-DH-04..05`, `FR-ST-03`, `FR-ST-06..07`, `FR-CR-04`, `FR-CR-06`, `ST-FR-02..03` | Implemented (`placement-*.test.ts`, `placements.integration.test.ts`, `assignments.integration.test.ts`, `student-placement*.test.ts`) |
| 5 | **`reports`** | `student` + `mentor` + `supervisor` + `department-head` (`modules/reports` is `.gitkeep`) | `/api/student/reports*`, `/api/mentor/reports*`, `/api/supervisor/final-reports*`, `/api/department-head/reports*` | `STUDENT`, `MENTOR`, `SUPERVISOR`, `DEPARTMENT_HEAD` | `FR-ST-04`, `FR-MN-04..06`, `FR-SP-05`, `FR-SP-08`, `ST-FR-05`, Supervisor `FR-6`, Advisor `FR-4` | Implemented (`student-reports.integration.test.ts`, `report-submissions.test.ts`, `final-report.test.ts`) |
| 6 | **`tasks`** | `supervisor` + `student` (`modules/tasks` is `.gitkeep`) | `/api/supervisor/tasks*`, `/api/supervisor/student/tasks*`, `/api/student/tasks*` | `SUPERVISOR`, `MENTOR`, `STUDENT` | `FR-ST-05`, `FR-MN-08`, `FR-SP-03`, `ST-FR-04`, Supervisor `FR-3`, `FR-7` | Implemented (`task.state.test.ts`, `student-tasks.integration.test.ts`, `student-placement-tasks.integration.test.ts`) |
| 7 | **`attendance`** & Supervision | `supervisor` + `mentor` + `department-head` + `student` (`modules/attendance` is `.gitkeep`) | `/api/supervisor/{attendance,visits,messages}*`, `/api/mentor/{attendance,visits,messages}*`, `/api/department-head/{attendance,visits}*` | `SUPERVISOR`, `DEPARTMENT_HEAD`, `MENTOR`, `STUDENT` | `FR-DH-09`, `FR-SP-07`, Supervisor `FR-5`, `FR-8`, `FR-9`, Advisor `FR-5`, `FR-7`, `FR-8` | Implemented (`attendance-management.integration.test.ts`, `attendance.policy.test.ts`, `visit.state.test.ts`, `mentor.test.ts`) |
| 8 | **`defense`** | `defense-committee` + `department-head` + `student` + `mentor` (`modules/defense` is `.gitkeep`) | `/api/defense-committee/*`, `/api/department-head/defense-*`, `/api/student/schedule*`, `/api/mentor/defense-schedule` | `DEPARTMENT_HEAD`, `DEFENSE_COMMITTEE`, `MENTOR`, `STUDENT` | `FR-DH-06..07`, `FR-ST-11`, `FR-DC-01..04`, `DC-FR-01..06`, `ST-FR-06` | Implemented (`defense-committee.integration.test.ts`, `student-schedule.integration.test.ts`) |
| 9 | **`grading`** *(Evaluations & Consolidation)* | `grading` + `supervisor` + `mentor` + `student` + `defense-committee` | `/api/grading/*`, `/api/supervisor/evaluations*`, `/api/mentor/evaluations*`, `/api/student/grades*` | `DEPARTMENT_HEAD`, `MENTOR`, `SUPERVISOR`, `DEFENSE_COMMITTEE`, `STUDENT` | `FR-ST-10`, `ST-FR-07`, `DC-FR-05..06`, Supervisor `FR-4`, `grading/ARCHITECTURE.md` | Implemented (`grading.integration.test.ts`, `student-grades.integration.test.ts`, `dbu-evaluation.test.ts`) |
| 10 | **`appeals`** & **`notifications`** | `student` + `department-head` + `supervisor` + `mentor` + `companies` (`modules/{appeals,notifications}` are `.gitkeep`) | `/api/student/{appeals,notifications}*`, `/api/department-head/{appeals,notifications}*`, `/api/supervisor/notifications*`, `/api/mentor/notifications*`, `/api/companies/me/notifications*` | All 6 Roles | `FR-ST-08..09`, `FR-MN-07`, `FR-CR-07`, `FR-SP-06`, `ST-FR-08..09` | DB-backed REST endpoints implemented (`student-appeals`, `student-notifications`, `appeals.validation`, `notifications.test.ts`); `socket.io` real-time push pending |

---

## 5. Testing Levels & Testing Types

### 5.1 Testing Levels and Their Purposes

| Testing Level | Purpose | Scope & Focus | Owner |
| :--- | :--- | :--- | :--- |
| **1. Unit & Static Verification** | Verify isolated validation logic, state machines, pure calculations, TypeScript types, lint rules, and dead/duplicate code before integration. | Zod schemas, task/visit/attendance state rules, company-access middleware, `tsc --noEmit`, ESLint, `next build`, Knip, jscpd. | Vertical Feature & Platform Developers |
| **2. Integration & API Contract Testing** | Verify interaction between Express routes, Better Auth middleware, RBAC guards, Zod validators, Prisma/PostgreSQL, and frontend `apiClient` hooks—plus cross-module data flows. | Automated `tsx --test` (`node:test`) suites + REST envelope compliance, HTTP status codes, database constraints, and multi-module journeys. | Developers & QA Team |
| **3. System Testing (End-to-End)** | Verify the complete, integrated SEIMS web application against all functional and non-functional requirements in a local/staging environment. | Full browser + API + PostgreSQL workflows across all 6 actor portals, file attachments, PDF/ZIP outputs, and end-to-end role handoffs. | QA Lead & QA Team |
| **4. Acceptance Testing (UAT / Milestone Review)** | Validate that the integrated release satisfies stakeholder expectations, academic workflow policies, and course evaluation standards. | End-to-end walkthroughs with Project Lead, DBU faculty/mentor, and representative actor scenarios. | Project Lead (PM) & QA Lead |

### 5.2 Testing Types & Approaches

All eight required testing types are incorporated into the SEIMS verification lifecycle:

1. **Functional Testing:**
   - Black-box and specification-based verification of every `FR-*` and module FRS item using positive, negative, equivalence-partitioned, and boundary-value inputs.
   - Explicit verification of business rules: unique `(studentId, capacityId)` applications, `remainingSlots > 0` checks, mentor capacity limits, immediate `APPROVED` capacity publish for verified companies, `5` cumulative `ABSENT` days flagging, immutable `APPROVED` reports and `isFinalized = true` defense evaluations, `0 <= awardedScore <= maxScore` bounds, and `25/25/50` grading weight normalization (`sum === 100`).
2. **Integration Testing:**
   - **Automated Server Integration Suites:** Execute existing `*.test.ts` suites via Node's built-in test runner (`tsx --test`).
   - **API Contract Testing:** Verify every endpoint adheres to `docs/API_CONVENTIONS.md` (`{ success: true, data, pagination? }` and `{ success: false, error: { code, message, details } }`).
   - **Cross-Module Flow Testing:** Verify end-to-end journeys spanning interconnected modules (`auth`/`users` -> `companies` -> `department-head` -> `student` -> `mentor` -> `supervisor` -> `defense-committee` -> `grading`).
3. **System Testing:**
   - Full-stack verification from Next.js App Router UI (`client/`) through Express middleware (`server/`) to PostgreSQL (`prisma`).
   - Covers complete internship lifecycle scenarios across all 6 roles without mocking backend or database layers.
4. **Regression Testing:**
   - Executed prior to every milestone merge from `develop` to `main` and after `P0`/`P1` bug fixes.
   - Re-runs all `server/src/**/*.test.ts` automated suites, the shared API collection, and core smoke journeys.
5. **Security Testing:**
   - **Authentication & Portal Segregation:** Verify `INSIDER` credentials are rejected on partner portal login, `OUTSIDER` credentials are rejected on insider login, public sign-up (`/api/auth/sign-up/email`) is blocked/disabled, and `PENDING_PASSWORD_CHANGE` users are forced to `/change-password`.
   - **Negative RBAC Matrix:** Test every protected endpoint with unauthorized roles (`403 Forbidden`), missing/expired sessions (`401 Unauthorized`), expired `accessExpiresAt` external evaluators (`403 Forbidden`), and cross-company/cross-student access.
   - **Session & Password Hardening:** Verify immediate session invalidation upon logout, `INACTIVE` status rejection, rate limiting (`loginRateLimiter`, `passwordResetRateLimiter`), password complexity rules, and `HttpOnly` cookie flags.
   - **File Upload & Input Security:** Verify rejection of disallowed MIME/extensions, oversized payloads (`> 5 MB` / endpoint cap), `0-byte`/corrupt files returning clean `4xx` errors (no `500` crash), and URL protocol validation (`http://`/`https://`).
   - **Automated Security Scans:** Verify `npm audit --audit-level=high`, TruffleHog secret scan, and GitHub CodeQL pass cleanly.
6. **Usability Testing:**
   - Verify role-tailored navigation (`AppSidebar`, `AppNavbar`) exposes only authorized menu items.
   - Verify every list/table displays a loading state (`LoadingSpinner` / skeleton) and a clear `<EmptyState />` when empty.
   - Verify React Hook Form + Zod renders visible field-level validation errors, clear toast/alert feedback on mutations, readable status badges, and zero React hydration warnings or console errors.
7. **Performance Testing:**
   - Verify paginated list endpoints (`page`, `limit <= 100`, `sortBy`, `order`, `search`) execute cleanly without unbounded queries.
   - Baseline response targets under local/staging test load: standard CRUD API responses `<= 500 ms` (p95), dashboard analytics & PDF/ZIP generation `<= 3 s`, and initial page load `<= 3 s`.
   - Verify DB/API consistency under concurrent actions (e.g., concurrent student applications on limited `remainingSlots`, concurrent Defense Committee evaluations).
8. **Compatibility Testing:**
   - **Browser Matrix:** Latest stable versions of Google Chrome, Microsoft Edge, and Mozilla Firefox.
   - **Responsive Viewports:** Desktop (`1440x900`, `1280x720`), Tablet (`768x1024`), and Mobile (`375x812`) layouts—ensuring tables, modals, and sidebars remain usable without horizontal overflow or clipped actions.
   - **Runtime Compatibility:** Verify consistent behavior across Windows/macOS/Linux developer environments using Node.js v20+ and PostgreSQL 15/16.

---

## 6. Testing Strategy & Execution Approach

### 6.1 Phased Testing Strategy
Testing is executed in structured waves aligned with module availability on `develop`:
- **Wave 1 — Core Identity, Companies & Placement Pipeline:**
  - `auth`, `users`, `companies`, `department-head` (students, mentors, companies, application cycle, placement runs), and `student` (eligibility, applications, placements).
- **Wave 2 — Active Internship Monitoring, Supervision & Reports:**
  - `supervisor` (tasks, submissions, attendance, visits, messages, monthly/final reports), `mentor` (progress, reports, visits, chat, attendance), `student` (tasks, reports, feedback), and `department-head` (attendance monitoring, visits, report archives).
- **Wave 3 — Evaluation, Defense, Grading, Appeals & Regression:**
  - `defense-committee`, `department-head` defense management, `grading` (weights, mentor evaluation, departmental consolidation & publish), `student` grades & appeals, `department-head` appeals, notifications across all portals, and full system regression prior to `main` release.

### 6.2 Pull Request (PR) & Branch Verification Gate
In accordance with `docs/QA_GUIDELINES.md` and `CONTRIBUTING.md`:
1. Developer runs `npm run lint`, `npm run type-check`, `npm run build`, and module `tsx --test` suites locally, then documents **QA Verification Steps** and test roles in `.github/PULL_REQUEST_TEMPLATE.md`.
2. QA verifies modules on the PR branch or `develop`/`testing`, inspects Prisma migrations on a clean test DB, runs automated `tsx --test` suites plus manual API/UI/RBAC/boundary checks, and logs any defects for the owning developer to fix.

### 6.3 Test Prioritization (Risk-Based)
- **Priority `P0` (Execute First):** Authentication, dual-portal enforcement, RBAC negative checks, delegated provisioning, capacity/placement constraints, report/evaluation immutability, score bounds & weight calculations, and file upload security boundaries.
- **Priority `P1` (Execute Second):** Task workflows, attendance tracking & 5-day warnings, supervision visits, defense timetables, appeals, notifications, and PDF/ZIP downloads.
- **Priority `P2` (Execute Third):** Search/sort/pagination edge cases, dashboard analytics, UI responsiveness, and browser compatibility polish.

---

## 7. Test Environment, Testing Software, Tools & Test Data Requirements

### 7.1 Hardware & Software Test Environment

| Component | Configuration on `develop` (`88ed835`) | Notes |
| :--- | :--- | :--- |
| **Frontend Runtime** | Next.js `16.4.6` (App Router), React `19.3.0`, TypeScript `^5`, Tailwind CSS `4.3.3` | Served locally at `http://localhost:3000`. |
| **Backend Runtime** | Node.js `v20.x+`, Express `^5.3.0` (`tsx ^4.19.2` / `tsc`), TypeScript `^5.7.0`, Zod `^3.24.0` | Served locally at `http://localhost:5000/api` (health check: `GET /api/health`). |
| **Database & ORM** | PostgreSQL `15+` / `16` with Prisma ORM `^6.0.0` | Dedicated isolated test database (`DATABASE_URL` in `server/.env`, never production data). |
| **Authentication** | Better Auth `^1.1.0` (`server/src/lib/auth.ts`) | Mounted at `/api/auth/*` + custom `/api/portal-auth/*`; HTTP-only session cookies. |
| **File Storage & Exports** | Local disk adapters (`node:fs/promises`) + `express.raw(...)` parsers in `student`, `supervisor`, `mentor` | `multer`, `pdfkit`, and `@react-pdf/renderer` are not installed in `server/package.json`; custom buffer/stream generators are used where implemented. |
| **Real-Time** | SSE stream (`/api/mentor/messages/stream`) & polling/DB-backed notifications | `socket.io` is planned in `docs/TECH_STACK.md` but not yet installed in `server/package.json`. |

### 7.2 Testing Software, Frameworks & Verification Tools

#### A. Built-In Automated Test & Build Tools (Zero unapproved dependencies per `AGENTS.md`)

| Tool / Software | Purpose | Exact Command / Location |
| :--- | :--- | :--- |
| **Node.js Test Runner (`node:test`) via `tsx --test`** | Executes backend unit & integration test suites (**48** `*.test.ts` files exist across `server/src/`) | `cd server`: `npm test` (10 suites: `auth`, `users`, 8 `companies` suites), `npm run test:student` (10 `student` suites), or `npx tsx --test <path-to-test-file>` for `department-head`, `defense-committee`, `grading`, `mentor`, `supervisor`, and `shared/middleware` suites |
| **TypeScript Compiler (`tsc`)** | Static type-checking (`strict: true`) | `server/`: `npm run type-check` \| `client/`: `npx tsc --noEmit` |
| **ESLint (`eslint`)** | Static code analysis & Next.js / TypeScript rule enforcement | `server/`: `npm run lint` \| `client/`: `npm run lint` |
| **Production Build** | Verifies Express compilation and Next.js App Router bundle | `server/`: `npm run build` \| `client/`: `npm run build` |
| **Prisma CLI (`prisma`)** | Validates schema syntax, applies migrations, and seeds baseline data | `cd server`: `npx prisma validate`, `npm run prisma:generate`, `npm run prisma:migrate`, `npm run prisma:seed` (+ `prisma:seed:company-rep`, `prisma:seed:supervisor`) |

#### B. CI Quality & Security Scanners (`.github/workflows/`)
- **Knip (`knip@6`):** Dead-code and unused export detection (`npx --yes knip@6 --no-progress`).
- **jscpd (`jscpd@5`):** Duplicate code detection (`npx --yes jscpd@5 . --config .jscpd.json`).
- **npm audit:** Dependency vulnerability scanning (`npm audit --audit-level=high`).
- **TruffleHog & GitHub CodeQL:** Secret scanning (`.github/workflows/security.yml`) and security static analysis (`.github/workflows/codeql.yml`).

#### C. External Testing Software (Manual, API, Browser & DB Verification)
- **Postman / Bruno / Thunder Client:** REST API contract testing, envelope validation, negative RBAC matrices, and regression suites against `http://localhost:5000/api`.
- **`curl` / PowerShell `Invoke-RestMethod`:** Health checks, header/cookie inspection, and latency spot checks.
- **Google Chrome, Microsoft Edge, Mozilla Firefox + DevTools:** Cross-browser UI functional testing (separate incognito/private profiles per role), network status/cookie inspection, console error checks, and responsive viewports (`375px`, `768px`, `1280px`, `1440px`).
- **Prisma Studio / `psql` / pgAdmin:** Database inspection for `createdById`, session revocation, cascade/restrict integrity, and audit history.
- **GitHub Issues & Pull Requests:** Defect tracking via `.github/ISSUE_TEMPLATE/bug_report.md` and PR QA sign-off.

### 7.3 Test Data Requirements
1. **Seeded Accounts (`server/prisma/seed*.ts`):**
   - `DEPARTMENT_HEAD`: `head.se@dbu.edu.et` (`STAFF/DBU/SE/001`, `INSIDER`, `ACTIVE`), plus company rep (`prisma:seed:company-rep`) and supervisor (`prisma:seed:supervisor`) seed scripts.
2. **Provisioned Role & Status Matrix:**
   - At least **2 `STUDENT` accounts** (1 eligible `isEligible = true`, 1 ineligible `isEligible = false`), **2 `MENTOR` accounts**, **2 `COMPANY_REP` accounts** (from **2 distinct companies** for cross-tenant isolation), **2 `SUPERVISOR` accounts** (1 per company), and **2 `DEFENSE_COMMITTEE` accounts** (including an external evaluator with `accessExpiresAt`).
   - At least **1 `PENDING_PASSWORD_CHANGE`** user and **1 `INACTIVE`** user.
3. **Domain Fixtures:**
   - **Companies & Capacities:** Verified `ACTIVE` company with `APPROVED` capacity (`remainingSlots > 0`), capacity with `remainingSlots = 0`, `DRAFT`/`REVISION_REQUESTED` capacity, and `SUSPENDED`/`EXPIRED` company.
   - **Placements, Tasks, Reports & Visits:** Open vs. closed `ApplicationCycle`, unplaced vs. `ACTIVE` vs. `COMPLETED` placements, workplace tasks with scores, weekly/interim/final reports (`SUBMITTED`, `REVISION_REQUESTED`, `APPROVED`), and scheduled supervision visits.
   - **Attendance Fixtures:** Daily entries (`PRESENT`, `LATE`, `EXCUSED`, `ABSENT`), including a student transitioning from **4 to 5 `ABSENT` days** (plus `LATE`/`EXCUSED` days confirming they do not trigger the 5-day absence flag).
   - **Defense, Grading & Appeal Fixtures:** Active `RubricCriterion` items, `DefenseRoom` & non-overlapping/conflicting `DefenseSchedule` slots, draft vs. finalized `DefenseEvaluation`, `SupervisorEvaluation` (`SUBMITTED`), `MentorEvaluation` (`0–25`), `GradingWeightConfig` (`25/25/50`), and `Appeal` records across statuses.
4. **File Upload Boundary Fixtures:**
   - Valid `.pdf` (`~200 KB`) and valid `.docx` (`~1 MB`).
   - Oversized `.pdf` exceeding limit (`6 MB` / `> 10 MB` depending on endpoint cap) -> `FILE_TOO_LARGE`.
   - Disallowed types (`.exe`, `.sh`, `.png` on document-only inputs) -> `INVALID_FILE_TYPE`.
   - Empty `0-byte` `.pdf` and corrupt payload -> clean `4xx` without `500` crash.

---

## 8. Roles, Responsibilities & Coordination Procedures

| Role | Responsibilities |
| :--- | :--- |
| **Project Lead / PM (Yishak)** | Reviews and approves this System Test Plan, Functional/Integration Test Cases, and Test Results; manages milestone priorities; authorizes merges from `develop` to `main`. |
| **QA Leads (Ruhama Nigusu, Nigist Zewdu)** | Own `docs/testing/*` deliverables; coordinate functional and integration test execution; maintain shared API test collections; log and verify defects; compile test summary reports. |
| **QA Team Members** | Execute PR verification checklists and test cycles; run `tsx --test` suites plus manual API/UI/RBAC/boundary tests; document reproducible defects; re-test fixes. |
| **Vertical Feature Developers** | Deliver isolated modules with Zod validation, strict TypeScript, and RBAC middleware; run lint, type-check, build, and module tests; fix all defects reported by QA (`fix(<module>): ...`). |
| **Core / Platform Developers** | Maintain shared infrastructure (`schema.prisma`, Better Auth, middleware, `apiResponse.ts`, `client/components/ui/`); verify migrations across modules. |

**Coordination Rules:**
- QA prepares test cases from approved FRS documents without waiting for all modules to finish; developers remain responsible for fixing reported defects.
- Any `prisma/schema.prisma` update must be announced before PR submission (`CONTRIBUTING.md` §7) so QA can migrate/re-seed cleanly.

---

## 9. Test Entry & Exit Criteria

### 9.1 Feature / Module Functional Testing
- **Entry:** Module FRS exists; branch synced with `develop`; `lint`, `type-check`, and `build` pass; `prisma validate` / migrations apply cleanly; test accounts & fixtures prepared.
- **Exit:** 100% of applicable functional test cases executed (`Pass`, `Fail`, `Blocked`, or `Not Executed` recorded accurately); all `P0` and `P1` defects fixed and re-verified; positive and negative RBAC checks pass; API responses follow `docs/API_CONVENTIONS.md`; zero unhandled server/hydration errors.

### 9.2 Cross-Module Integration & System Testing
- **Entry:** Dependent modules merged on `develop`; clean PostgreSQL test DB migrated and seeded; Integration Test Cases ready.
- **Exit:** 100% of available integration test cases executed with `>= 95%` pass rate and **100% pass rate on critical lifecycle journeys**; zero open `P0` or `P1` defects; security, boundary, usability, compatibility, and CI quality gates pass.

### 9.3 Milestone / Release Acceptance Testing (`develop` -> `main`)
- **Entry:** All milestone features complete on `develop`; system testing exit criteria met.
- **Exit:** All `server/src/**/*.test.ts` automated suites, shared API collection, and E2E smoke tests pass with 0 failures; all 6 roles pass RBAC verification; PDF/ZIP exports verified; Test Results Report reviewed and accepted by Project Lead.

---

## 10. Defect Reporting, Classification & Tracking Process

All defects are logged in **GitHub Issues** using `.github/ISSUE_TEMPLATE/bug_report.md` (with `docs/QA_GUIDELINES.md` fields: Module, Severity `P0`–`P3`, Branch/Commit SHA, User Role, Reproducible Steps, Expected vs. Actual Behavior, Test Case ID `TC-*`, Requirement ID `FR-*`, and Evidence/Logs).

| Severity | Priority | Definition | Merge / Release Impact |
| :--- | :---: | :--- | :--- |
| **Critical** | **P0** | Crash, data loss/corruption, unhandled `500`, or security/RBAC/portal-isolation bypass. | **Immediate Blocker.** Blocks PR merge and release. |
| **Major** | **P1** | Core functional requirement fails or produces wrong state/calculations; no workaround. | **Blocker.** Blocks PR merge to `develop` and release to `main`. |
| **Minor** | **P2** | Non-critical edge case or partial failure with a workaround. | Merge only with Project Lead approval and follow-up issue. |
| **Cosmetic** | **P3** | Minor UI alignment, typo, or styling inconsistency. | Non-blocking; scheduled in backlog. |

**Lifecycle:** `New -> Triaged -> In Progress (Dev Fix) -> Fixed / PR Updated -> QA Retest -> Closed/Verified (or Reopened)`. All `P0`/`P1` fixes require retesting the failed case plus adjacent regression cases.

---

## 11. Test Execution Documentation & Reporting Procedures

### 11.1 Deliverables Structure (`docs/testing/`)
- `docs/testing/test-plan.md` — Formal System Test Plan *(Issue #692)*.
- `docs/testing/test-cases/functional-test-cases.md` — Module-level functional test cases `TC-FUNC-<MODULE>-<NNN>` *(Issue #693)*.
- `docs/testing/test-cases/integration-test-cases.md` — Cross-module integration test cases `TC-INT-<NNN>` *(Issue #694)*.
- `docs/testing/test-results/functional-test-results.md` — Functional test execution results, evidence, and defect tracking *(Issue #695)*.

### 11.2 Execution Status Definitions
Statuses must be recorded consistently as: **`Pass`**, **`Fail`**, **`Blocked`**, or **`Not Executed`** (never mark a test case `Pass` without successful execution and verification).

### 11.3 Reporting Cadence
- **Per-PR QA Summary:** Pass/fail summary, `tsx --test` results, negative RBAC verification, and blocking issues.
- **Sprint / Weekly QA Status:** Executed vs. remaining cases, defect counts by severity, and blocked items.
- **Milestone Test Summary Report:** Full RTM coverage, execution metrics, open/resolved defects, and Go/No-Go release recommendation.

---

## 12. Assumptions, Limitations & Risks

### 12.1 Assumptions
1. Approved requirements in `docs/FUNCTIONAL_REQUIREMENTS.md` and module FRS documents represent the functional baseline; draft `Advisor(Mentor)/FunctionalRequirments.md` requires final team ratification for disputed items.
2. Developers follow `AGENTS.md` and `CONTRIBUTING.md`, fixing QA-reported defects promptly via PRs.
3. A dedicated local PostgreSQL instance with `.env` configuration is available during test execution.

### 12.2 Limitations
1. **Unwired Automated Test Suites:** `server/src/` contains **48** `*.test.ts` files, while `server/package.json` `npm test` runs 10 suites (`auth`, `users`, `companies`) and `npm run test:student` runs 10 `student` suites; tests for `department-head`, `defense-committee`, `grading`, `mentor`, and `supervisor` must be invoked explicitly via `npx tsx --test <path>`.
2. **Manual UI & Cross-Browser Testing:** No Playwright/Cypress/Vitest/Jest runner is configured in `client/package.json`; UI and compatibility tests are executed manually unless test frameworks are approved by the team.
3. **Environment & External Service Stubs:** `socket.io`, `multer`, and `pdfkit`/`@react-pdf/renderer` are not installed in `server/package.json`; email notifications and file uploads use local dev adapters rather than production SMTP or S3.
4. **Placeholder Specs & Folders:** `docs/modules/auth/ARCHITECTURAL_PLAN.md` and `IMPLEMENTATION_PLAN.md` are empty placeholders; `docs/modules/Head Department/Head Department FR.docx` is binary `.docx`; and `server/src/modules/{appeals,attendance,notifications,placements,reports,tasks}/` contain `.gitkeep` because their functionality lives inside actor modules.

### 12.3 Risks & Mitigation Plan

| Risk ID | Risk Description | Likelihood | Impact | Mitigation Strategy |
| :--- | :--- | :---: | :---: | :--- |
| **RISK-01** | Spec drift between `proposal.pdf`, `QA_GUIDELINES.md`, `ARCHITECTURE.md`, and implemented actor-sliced routes on `develop`. | High | High | Use `schema.prisma`, `routes.ts`, and `FUNCTIONAL_REQUIREMENTS.md` as technical baseline; map both in §4 and test cases. |
| **RISK-02** | Auth portal route/check mismatch (`/partner/login` missing in `client/app/(auth)/`, `auth.service.ts` `login()` not validating `portalType`, `student-auth.integration.test.ts` targeting `/api/portal-auth/{insider,partner}/login`). | High | Critical | Flag as high-priority defect verification in `TC-FUNC-AUTH-*` and test execution report. |
| **RISK-03** | Uncoordinated `prisma/schema.prisma` changes break existing modules or seeds. | Medium | High | Enforce `CONTRIBUTING.md` §7 announcement rule; run `npx prisma validate` and migrations on a clean QA DB. |
| **RISK-04** | RBAC or cross-tenant bypasses across newly merged endpoints. | Medium | Critical | Enforce mandatory `401`/`403` and cross-company/cross-student negative tests on every module. |
| **RISK-05** | Unhandled exceptions on oversized, empty, or disallowed file uploads. | Medium | High | Run standardized upload boundary fixtures (`> limit`, `.exe`/`.png`, `0-byte`) on all upload routes. |

---

## 13. Document Review & Approval

| Role | Name | Status | Signature / Approval Date |
| :--- | :--- | :--- | :--- |
| **Authors / QA Leads** | Ruhama Nigusu, Nigist Zewdu | Submitted for Review | `2026-12-20` |
| **Project Lead / PM** | Yishak | Pending Review | `____-__-__` |
| **Course Instructor / Mentor** | Kiros Shiferaw *(Proposal Reviewer)* | Optional / Reference Review | `____-__-__` |
