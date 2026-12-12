# Grading System Module — Phased Implementation Plan

> **Module:** `grading`  
> **Architecture Reference:** [`ARCHITECTURE.md`](./ARCHITECTURE.md)  
> **Status:** Planning Only (Not Implemented)

---

## Phase 1: Database Schema & Weight Configuration Foundation

**Goal:** Add the grading-specific Prisma models (`GradingWeightConfig` and `MentorEvaluation`) without modifying existing `DepartmentalGrade` columns.

### Tasks
1. Add `GradingWeightConfig` and `MentorEvaluation` models (plus inverse relations on `User` and `Placement`) in `server/prisma/schema.prisma`.
2. Run `npx prisma migrate dev --name add_grading_module_models` and regenerate Prisma Client.
3. Seed or auto-initialize the default `GradingWeightConfig` (`mentorWeight: 25`, `defenseWeight: 25`, `supervisorWeight: 50`).

### Verification
- Migration applies cleanly; `student-grades.integration.test.ts` continues to pass without regressions.

---

## Phase 2: Backend Weight Config & Mentor Evaluation APIs

**Goal:** Scaffold `server/src/modules/grading/` and implement weight configuration (`DEPARTMENT_HEAD`) and mentor scoring (`MENTOR`).

### Tasks
1. Scaffold `server/src/modules/grading/` (`types`, `validation`, `service`, `controller`, `routes`, `index.ts`) and mount at `/api/grading` in `server/src/routes.ts`.
2. **Weight Configuration Endpoints (`DEPARTMENT_HEAD` only):**
   - `GET /api/grading/weights`
   - `PUT /api/grading/weights` (Zod validates `mentorWeight + defenseWeight + supervisorWeight === 100`).
3. **Mentor Evaluation Endpoints (`MENTOR` only):**
   - `GET /api/grading/mentor/evaluations` (lists mentor's assigned placements and evaluation status).
   - `PUT /api/grading/mentor/evaluations/:placementId` (validates `0 <= awardedScore <= maxScore`, supports `DRAFT` and `SUBMITTED` lock).

### Verification
- `tsc --noEmit` passes with 0 errors in `grading` module.

---

## Phase 3: Grade Calculation, Consolidation & Publishing APIs

**Goal:** Aggregate Supervisor (50%), Mentor (25%), and Defense (25%) scores into `DepartmentalGrade` and expose Department Head review/publish endpoints.

### Tasks
1. Implement `calculateAndUpsertDepartmentalGrade(placementId)` in `grading.service.ts`:
   - Reads active `GradingWeightConfig` (default `25 / 25 / 50`).
   - Fetches submitted `SupervisorEvaluation`, submitted `MentorEvaluation`, and finalized `DefenseEvaluation`s for the student's `DefenseSchedule` + active `DefenseRubricCriterion` total max score.
   - Computes normalized `supervisorScore`, `mentorScore`, `defenseScore`, `totalScore`, and `letterGrade`, and upserts `DepartmentalGrade`.
2. **Department Head Consolidation Endpoints (`DEPARTMENT_HEAD` only):**
   - `GET /api/grading/departmental` (lists all placements with component readiness status: Supervisor ready, Mentor ready, Defense ready, and computed `DepartmentalGrade`).
   - `POST /api/grading/departmental/:placementId/calculate` (computes/recalculates `DepartmentalGrade`; blocks if required evaluations are missing unless partial/preview mode is requested).
   - `PATCH /api/grading/departmental/:gradeId/publish` (sets `isPublished: true`, `publishedAt`, `publishedById`, and creates a `Notification` for the student).
   - `PATCH /api/grading/departmental/:gradeId/unpublish` (sets `isPublished: false`).

### Verification
- Integration test confirms published grades immediately appear in `GET /api/student/grades/departmental`.

---

## Phase 4: Frontend Grading UI (`client/features/grading/`)

**Goal:** Build the Mentor evaluation UI and Department Head grade consolidation/publishing UI.

### Tasks
1. Create `client/features/grading/` (`types`, `schemas`, `api`, `hooks`, `components`).
2. **Mentor Evaluation UI** (accessible from Mentor workspace):
   - List assigned interns with status (`Not Started`, `Draft`, `Submitted`) and scoring form (`0`–`100` + remarks, Save Draft / Submit Final).
3. **Department Head Grading Workspace** (`/department-head/reports` or `/department-head/grading`):
   - **Weight Configuration Card:** View/edit Mentor (`25%`), Defense (`25%`), and Supervisor (`50%`) weights with live `= 100%` validation.
   - **Consolidation Table:** Shows each student's component scores (`Supervisor /50`, `Mentor /25`, `Defense /25`, `Total /100`, `Letter Grade`), **Calculate / Recalculate**, and **Publish / Unpublish** actions.

### Verification
- `cd client && npx next typegen && npx tsc --noEmit && npm run lint` passes with 0 errors.

---

## Phase 5: Integration Testing & Audit

**Goal:** Verify calculation accuracy, RBAC isolation, and publishing behavior end-to-end.

### Tasks
1. Create `server/src/modules/grading/grading.integration.test.ts`:
   - Rejects weight configs whose sum !== `100` (`422`).
   - Blocks non-mentors or mentors not assigned to the placement from submitting `MentorEvaluation` (`403`).
   - Blocks editing a `SUBMITTED` `MentorEvaluation` (`403`).
   - Verifies `25% / 25% / 50%` normalization (including averaging multiple finalized defense panel evaluations) and letter grade mapping.
   - Verifies unpublished `DepartmentalGrade` is hidden from `GET /api/student/grades/departmental`, and visible immediately after `publish`.
2. Run `cd server && npm test` and `cd client && npx tsc --noEmit && npm run lint`.
