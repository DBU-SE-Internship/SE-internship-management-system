# Defense Committee Module — Phased Implementation Plan

> **Module:** `defense-committee`  
> **Architecture:** Hybrid Faculty Model (`DEFENSE_COMMITTEE` dedicated accounts for external/non-mentor evaluators + assignment-gated access for existing `MENTOR` users) with a dedicated `/defense-committee` workspace.  
> **Onboarding Location:** Department Head's **Defense Committee** tab (keeping `/department-head/register` limited to Student, Academic Mentor, and Company).  
> **Requirements Reference:** [`FUNCTIONAL_REQUIREMENTS.md`](./FUNCTIONAL_REQUIREMENTS.md) (`DC-FR-01` – `DC-FR-06`)

---

## Phase 1: Database Schema & Lifecycle Support

**Goal:** Establish the Prisma data models for defense scheduling, panel membership, rubric scoring, and optional access lifecycle expiration.

### Tasks
1. **Prisma Schema (`server/prisma/schema.prisma`)**
   - Add optional `accessExpiresAt DateTime?` on `User` (used for time-bound external `DEFENSE_COMMITTEE` accounts).
   - Add enums:
     - `DefenseScheduleStatus`: `SCHEDULED`, `IN_PROGRESS`, `EVALUATED`, `ABSENT`, `RESCHEDULED`
     - `DefensePanelRole`: `CHAIR`, `MEMBER`, `SECRETARY`
   - Add models:
     - `DefenseRoom` (`id`, `name`, `buildingLocation`, `date`, `sessionWindow`, `createdById`, `createdAt`, `updatedAt`)
     - `DefensePanelMember` (`id`, `roomId`, `userId`, `panelRole`, `accessExpiresAt DateTime?`, `assignedAt`; unique `[roomId, userId]`)
     - `DefenseSchedule` (`id`, `roomId`, `studentId`, `projectTitle`, `scheduledStartTime`, `scheduledEndTime`, `status`, `createdAt`, `updatedAt`)
     - `DefenseRubricCriterion` (`id`, `name`, `description`, `maxScore`, `displayOrder`, `isActive`, `createdAt`, `updatedAt`)
     - `DefenseEvaluation` (`id`, `scheduleId`, `evaluatorId`, `totalScore`, `remarks`, `isFinalized`, `submittedAt`, `createdAt`, `updatedAt`; unique `[scheduleId, evaluatorId]`)
     - `DefenseEvaluationScore` (`id`, `evaluationId`, `criterionId`, `score`; unique `[evaluationId, criterionId]`)
   - Run `npx prisma migrate dev --name add_defense_committee_models` and regenerate Prisma Client.
2. **Automatic Lifecycle Enforcement (`auth.service.ts` & `auth.middleware.ts`)**
   - Enforce `user.accessExpiresAt` in `login` and `authenticateSession`: if `accessExpiresAt` is in the past, automatically reject with `403 FORBIDDEN` (`Defense evaluation access period has expired`) and transition/treat the account as inactive.

### Verification
- Migration applies cleanly and `cd server && npm test` passes (`auth.integration.test.ts` and `users.integration.test.ts`).

---

## Phase 2: Department Head Defense Committee Tab (Rooms, Panel Assignment, External Members & Scheduling)

**Goal:** Build the Department Head **Defense Committee** management APIs and UI (leaving `/department-head/register` untouched).

### Tasks
1. **Backend Endpoints (`server/src/modules/department-head/`)**
   - **External Evaluator Provisioning (`POST /api/department-head/defense-committee/members`):**
     - Provisions a `DEFENSE_COMMITTEE` user (`Title`, `First/Middle/Last Name`, `Email`, optional Ethiopian `Phone Number`, optional `accessExpiresAt`) and returns the one-time temporary password.
     - Supports `PATCH /api/department-head/defense-committee/members/:userId/status` to manually deactivate/reactivate or extend `accessExpiresAt`.
   - **Defense Rooms & Panels (`GET/POST /api/department-head/defense-rooms`, `PUT /api/department-head/defense-rooms/:roomId/panel`):**
     - Lists eligible faculty (`MENTOR` + active `DEFENSE_COMMITTEE` users).
     - Assigns panel members with optional `accessExpiresAt`.
     - **Conflict-of-Interest Rule (Hard Block):** Rejects assigning a `MENTOR` to a room if any student already scheduled in that room is their assigned mentee (`422` / `409`).
   - **Candidate Scheduling (`POST /api/department-head/defense-schedules`):**
     - Assigns students to a room/time slot, validating **no overlapping time slots** within the same room (`DC-FR-02`).
     - **Conflict-of-Interest Rule (Hard Block):** Rejects scheduling a student into a room where their assigned `MENTOR` is on the defense panel.
   - **Rubric & Score Consolidation (`GET/POST/PATCH /api/department-head/defense-rubric`, `GET /api/department-head/defense-scores`):**
     - Configure active rubric criteria and `maxScore` weights, view consolidated marks, and unlock finalized evaluations if needed (`DC-FR-06`).
2. **Frontend UI (`client/features/department-head/` & `/department-head/defense-committee`)**
   - **Defense Committee Tab** under Department Head sidebar:
     - **Rooms & Panels:** Create rooms, pick panelists from existing `MENTOR` + `DEFENSE_COMMITTEE` users, or click **"+ Add External Member"** (with optional lifecycle end date) and immediately view/copy the generated temporary password.
     - **Schedules:** Assign students to rooms/time slots (disabling or flagging rooms containing the student's mentor).
     - **Rubric & Consolidated Scores:** Manage criteria and inspect submitted defense marks.

### Verification
- Integration tests verify overlapping room slots are rejected, external member lifecycle expiry blocks access, and mentor–mentee conflict-of-interest assignments are blocked.

---

## Phase 3: Defense Committee Backend APIs & Panel-Scoped RBAC

**Goal:** Build the `server/src/modules/defense-committee/` vertical slice covering `DC-FR-01` through `DC-FR-06` with strict room/panel isolation.

### Tasks
1. **Module Structure (`server/src/modules/defense-committee/`)**
   - `defense-committee.types.ts`, `defense-committee.validation.ts`, `defense-committee.service.ts`, `defense-committee.controller.ts`, `defense-committee.routes.ts`.
2. **Hybrid Access & Isolation Guard**
   - Protect routes with `authenticateSession`, `requireActiveAccount`, `requirePortal(PORTAL_TYPES.INSIDER)`, and `requireRole([ROLES.DEFENSE_COMMITTEE, ROLES.MENTOR])`.
   - Enforce `DefensePanelMember` verification (including `accessExpiresAt === null || accessExpiresAt > now`) on all room/schedule operations so evaluators can **only** view and grade candidates in their currently active assigned rooms.
   - Double-check on evaluation submission that `evaluatorId` is not the candidate's assigned mentor.
3. **Endpoints**
   - `GET /api/defense-committee/access`: Returns whether the current user has active (non-expired) defense panel assignments (used to conditionally show the Defense Committee link to `MENTOR`s).
   - `GET /api/defense-committee/rooms` (`DC-FR-01`): Assigned rooms, building/virtual location, session windows, and fellow panel members.
   - `GET /api/defense-committee/schedules` (`DC-FR-02`): Candidate timetable with `date`, `status`, and `search` filters.
   - `GET /api/defense-committee/schedules/:scheduleId/deliverables` (`DC-FR-03`): Final report PDF URL, presentation deck, external repo URL (`http://`/`https://` validated), mentor/supervisor approval status, or `Deliverables Incomplete` flag.
   - `PATCH /api/defense-committee/schedules/:scheduleId/attendance` (`DC-FR-04`): Mark `PRESENT`, `ABSENT`, or `RESCHEDULED`.
   - `GET /api/defense-committee/rubric` & `PUT /api/defense-committee/schedules/:scheduleId/evaluation` (`DC-FR-05`, `DC-FR-06`):
     - Require candidate status `IN_PROGRESS` / `PRESENT` before scoring.
     - Validate every criterion score is within `[0, criterion.maxScore]`.
     - Support `isFinalized: false` (Save as Draft) and `isFinalized: true` (Final Submission — locks evaluation against further edits).

### Verification
- `tsc --noEmit` passes with 0 errors in `defense-committee` module.

---

## Phase 4: Defense Committee Frontend Workspace (`/defense-committee/*`)

**Goal:** Build the dedicated Defense Committee UI under `client/features/defense-committee/` and `client/app/(dashboard)/defense-committee/`.

### Tasks
1. **Feature Slice (`client/features/defense-committee/`)**
   - `types/defense-committee.types.ts`, `schemas/evaluation.schema.ts` (Zod + `react-hook-form`), `api/defense-committee.api.ts`, `hooks/useDefenseCommittee.ts`.
2. **Pages & Components (`client/app/(dashboard)/defense-committee/`)**
   - **Overview (`/defense-committee`)**: Assigned rooms, today's defense count, pending evaluations, and quick actions.
   - **Schedule & Rooms (`/defense-committee/schedule`, `/defense-committee/rooms`)**: Room details, panel roster, and filterable candidate timetable (`date`, `status`, `search`).
   - **Candidate Deliverables & Evaluation (`/defense-committee/evaluations`, `/defense-committee/evaluations/[scheduleId]`)**:
     - Deliverables panel (embedded PDF preview / download, slides download, `http://`/`https://` validated repo link, `Deliverables Incomplete` badge when missing).
     - Attendance status selector (`Present`, `Absent`, `Rescheduled`).
     - Dynamic rubric scoring form with `[0, maxScore]` validation, real-time total score calculation, remarks textarea, **Save Draft**, and **Submit Final Evaluation** (with confirmation dialog and read-only locked state after submission).
3. **Hybrid Navigation & Route Guarding**
   - Update `client/proxy.ts` / `DashboardShell` / `Sidebar` so `DEFENSE_COMMITTEE` users land on `/defense-committee`, and `MENTOR` users with active (non-expired) panel assignments see a **Defense Committee** navigation item and can access `/defense-committee/*`.

### Verification
- `cd client && npx next typegen && npx tsc --noEmit && npm run lint` passes with 0 errors.

---

## Phase 5: Integration Testing & Security Audit

**Goal:** Verify all functional requirements, authorization boundaries, lifecycle rules, and conflict-of-interest checks end-to-end.

### Tasks
1. **Integration Tests (`server/src/modules/defense-committee/defense-committee.integration.test.ts`)**
   - Unauthenticated / `STUDENT` / `COMPANY_REP` / `OUTSIDER` requests return `401`/`403`.
   - Unassigned `MENTOR` or expired `DefensePanelMember` / expired `DEFENSE_COMMITTEE` account is blocked (`403 FORBIDDEN`).
   - Mentor cannot be assigned to a room containing their own mentee, and mentee cannot be scheduled into a room with their mentor on the panel.
   - Assigned `MENTOR` or `DEFENSE_COMMITTEE` member can view only their assigned room's candidates (`DC-FR-01`, `DC-FR-02`).
   - Attendance marking (`PRESENT`, `ABSENT`, `RESCHEDULED`) updates schedule status (`DC-FR-04`).
   - Evaluation rejects scores `< 0` or `> criterion.maxScore` with `422 VALIDATION_ERROR` (`DC-FR-05`).
   - Finalized evaluations (`isFinalized: true`) cannot be modified (`403 FORBIDDEN` or `409 CONFLICT`) (`DC-FR-06`).
2. **Full Regression Check**
   - Run `cd server && npm test` and `cd client && npx tsc --noEmit && npm run lint`.
