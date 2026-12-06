# Defense Committee Module — Phased Implementation Plan

> **Module:** `defense-committee`  
> **Architecture:** Hybrid Faculty Model (`DEFENSE_COMMITTEE` dedicated accounts for non-mentor evaluators + assignment-gated access for existing `MENTOR` users) with a dedicated `/defense-committee` workspace.  
> **Requirements Reference:** [`FUNCTIONAL_REQUIREMENTS.md`](./FUNCTIONAL_REQUIREMENTS.md) (`DC-FR-01` – `DC-FR-06`)

---

## Phase 1: Database Schema & Evaluator Provisioning

**Goal:** Establish the Prisma data models for defense scheduling/evaluation and enable Department Heads to provision non-mentor `DEFENSE_COMMITTEE` accounts.

### Tasks
1. **Prisma Schema (`server/prisma/schema.prisma`)**
   - Add enums:
     - `DefenseScheduleStatus`: `SCHEDULED`, `IN_PROGRESS`, `EVALUATED`, `ABSENT`, `RESCHEDULED`
     - `DefensePanelRole`: `CHAIR`, `MEMBER`, `SECRETARY`
   - Add models:
     - `DefenseRoom` (`id`, `name`, `buildingLocation`, `date`, `sessionWindow`, `createdById`, `createdAt`, `updatedAt`)
     - `DefensePanelMember` (`id`, `roomId`, `userId`, `panelRole`, `assignedAt`; unique `[roomId, userId]`)
     - `DefenseSchedule` (`id`, `roomId`, `studentId`, `projectTitle`, `scheduledStartTime`, `scheduledEndTime`, `status`, `createdAt`, `updatedAt`)
     - `DefenseRubricCriterion` (`id`, `name`, `description`, `maxScore`, `displayOrder`, `isActive`, `createdAt`, `updatedAt`)
     - `DefenseEvaluation` (`id`, `scheduleId`, `evaluatorId`, `totalScore`, `remarks`, `isFinalized`, `submittedAt`, `createdAt`, `updatedAt`; unique `[scheduleId, evaluatorId]`)
     - `DefenseEvaluationScore` (`id`, `evaluationId`, `criterionId`, `score`; unique `[evaluationId, criterionId]`)
   - Run `npx prisma migrate dev --name add_defense_committee_models` and regenerate Prisma Client.
2. **Backend Evaluator Provisioning (`server/src/modules/users/`)**
   - Add `registerDefenseCommitteeSchema` (Title, First Name, Middle Name, Last Name, Email, optional Ethiopian Phone Number) and `POST /api/users/defense-committee` (`DEPARTMENT_HEAD` only) creating a `User` with `role: DEFENSE_COMMITTEE`, `portalType: INSIDER`, `status: PENDING_PASSWORD_CHANGE`.
3. **Frontend Evaluator Provisioning (`client/features/department-head/`)**
   - Add `Defense Committee` as a 4th option in `StakeholderTypeSelector` so non-mentor lecturers/external examiners can be provisioned without cluttering the `MENTOR` roster.

### Verification
- Migration applies cleanly and `npm test` passes for `users.integration.test.ts` (including `POST /api/users/defense-committee`).
- `cd client && npx tsc --noEmit && npm run lint` passes with 0 errors.

---

## Phase 2: Department Head Defense Room, Panel & Schedule Management

**Goal:** Enable the Department Head to configure evaluation rubrics, create defense rooms, assign panel members (`MENTOR` + `DEFENSE_COMMITTEE` faculty), and schedule student defense slots.

### Tasks
1. **Backend Endpoints (`server/src/modules/department-head/`)**
   - `POST /api/department-head/defense-rooms` & `GET /api/department-head/defense-rooms`: Create/list rooms and assign panel members (`userId` must be `MENTOR` or `DEFENSE_COMMITTEE`).
   - `POST /api/department-head/defense-schedules`: Assign students to a room/time slot, validating **no overlapping time slots** within the same room (`DC-FR-02`).
   - `GET/POST/PATCH /api/department-head/defense-rubric`: Configure active rubric criteria and `maxScore` weights.
   - `GET /api/department-head/defense-scores`: View consolidated defense evaluations and unlock a finalized evaluation if Department Head override is needed (`DC-FR-06`).
2. **Frontend UI (`client/features/department-head/`)**
   - Defense management view for creating rooms, picking panel members from eligible faculty (`MENTOR` + `DEFENSE_COMMITTEE`), scheduling candidates, and reviewing consolidated scores.

### Verification
- Integration tests verify overlapping room time slots return `409 CONFLICT` or `422 VALIDATION_ERROR` and non-faculty users cannot be assigned to panels.

---

## Phase 3: Defense Committee Backend APIs & Panel-Scoped RBAC

**Goal:** Build the `server/src/modules/defense-committee/` vertical slice covering `DC-FR-01` through `DC-FR-06` with strict room/panel isolation.

### Tasks
1. **Module Structure (`server/src/modules/defense-committee/`)**
   - `defense-committee.types.ts`, `defense-committee.validation.ts`, `defense-committee.service.ts`, `defense-committee.controller.ts`, `defense-committee.routes.ts`.
2. **Hybrid Access & Isolation Guard**
   - Protect routes with `authenticateSession`, `requireActiveAccount`, `requirePortal(PORTAL_TYPES.INSIDER)`, and `requireRole([ROLES.DEFENSE_COMMITTEE, ROLES.MENTOR])`.
   - Enforce `DefensePanelMember` verification on room/schedule operations so evaluators (both `DEFENSE_COMMITTEE` and assigned `MENTOR`s) can **only** view and grade candidates in their assigned rooms.
3. **Endpoints**
   - `GET /api/defense-committee/access`: Returns whether the current user has active defense panel assignments (used to conditionally show the Defense Committee link to `MENTOR`s).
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
   - Update `client/proxy.ts` / `DashboardShell` / `Sidebar` so `DEFENSE_COMMITTEE` users land on `/defense-committee`, and `MENTOR` users with active panel assignments see a **Defense Committee** navigation item and can access `/defense-committee/*`.

### Verification
- `cd client && npx next typegen && npx tsc --noEmit && npm run lint` passes with 0 errors.

---

## Phase 5: Integration Testing & Security Audit

**Goal:** Verify all functional requirements, authorization boundaries, and data integrity rules end-to-end.

### Tasks
1. **Integration Tests (`server/src/modules/defense-committee/defense-committee.integration.test.ts`)**
   - Unauthenticated / `STUDENT` / `COMPANY_REP` / `OUTSIDER` requests return `401`/`403`.
   - Unassigned `MENTOR` cannot view or score defense schedules (`403 FORBIDDEN`).
   - Assigned `MENTOR` or `DEFENSE_COMMITTEE` member can view only their assigned room's candidates (`DC-FR-01`, `DC-FR-02`).
   - Attendance marking (`PRESENT`, `ABSENT`, `RESCHEDULED`) updates schedule status (`DC-FR-04`).
   - Evaluation rejects scores `< 0` or `> criterion.maxScore` with `422 VALIDATION_ERROR` (`DC-FR-05`).
   - Finalized evaluations (`isFinalized: true`) cannot be modified (`403 FORBIDDEN` or `409 CONFLICT`) (`DC-FR-06`).
2. **Full Regression Check**
   - Run `cd server && npm test` and `cd client && npx tsc --noEmit && npm run lint`.
