# System Administration — Academic Cycle Rollover Implementation Plan

> **Traceable To:** [`SA-FR-08` in `FUNCTIONAL_REQUIREMENTS.md`](./FUNCTIONAL_REQUIREMENTS.md)  
> **Module:** `server/src/modules/system-admin/` & `client/features/system-admin/`

---

## Phase 1 — Schema Verification & Rollover Audit Support

1. **Check Non-Active Enum Values (`server/prisma/schema.prisma`)**:
   - Confirm `StudentMentorAssignmentStatus` and `StudentSupervisorAssignmentStatus` include a terminal/completed status (e.g., `COMPLETED` or `ENDED`), and `CapacityStatus` includes `CLOSED` or `ARCHIVED`. Add any missing non-destructive enum value if needed and run `npx prisma migrate dev`.
2. **Audit Action (`server/src/shared/utils/auditLogger.ts`)**:
   - Add `'ACADEMIC_CYCLE_ROLLED_OVER'` to `SystemAuditAction`.

---

## Phase 2 — Backend Rollover Preview & Execution (`server/src/modules/system-admin/`)

1. **Validation (`system-admin.validation.ts`)**:
   - `rolloverPreviewQuerySchema`: `closingBatch` (4-digit year), `academicYear` (e.g., `2025/2026`).
   - `executeRolloverSchema`: `closingBatch`, `academicYear`, `nextBatch` (4-digit year), `confirmText` (must match `closingBatch` or `academicYear`), and `deactivateGraduatedStudents` (`boolean`, default `false` to preserve read-only grade/letter access).
2. **Service (`system-admin.service.ts`)**:
   - `getCycleRolloverPreview(dto)`: Computes exact counts of placements, mentor/supervisor assignments, students in `closingBatch`, open capacities, temporary `DEFENSE_COMMITTEE` users, and warnings (e.g., unfinalized `DepartmentalGrade` records or pending appeals).
   - `executeCycleRollover(adminId, dto, headers, ipAddress)`: Executes all archival transitions inside a single `prisma.$transaction`, updates `InternshipApplicationCycleSetting` (`isOpen: false`, `eligibleBatches: [dto.nextBatch]`), and records `ACADEMIC_CYCLE_ROLLED_OVER` in `SystemAuditLog`.
3. **Controller & Routes (`system-admin.controller.ts`, `system-admin.routes.ts`)**:
   - `GET /api/admin/cycle-rollover/preview`
   - `POST /api/admin/cycle-rollover/execute`

---

## Phase 3 — Frontend Rollover Workspace (`/admin/cycle-rollover`)

1. **API & Schema (`client/features/system-admin/`)**:
   - Add `getCycleRolloverPreview()` and `executeCycleRollover()` in `system-admin.api.ts`.
   - Add `rolloverSchema` in `system-admin.schema.ts`.
2. **UI (`CycleRolloverWorkspace.tsx` & `client/app/(dashboard)/admin/cycle-rollover/page.tsx`)**:
   - Form to enter `closingBatch`, `academicYear`, and `nextBatch`.
   - **"Preview Impact"** step showing live counts + readiness warnings (unpublished grades / pending appeals).
   - Explicit confirmation input + **"Execute Academic Cycle Rollover"** button (`<RoleGuard allowedRoles={['SYSTEM_ADMIN']}>`).
   - Add **Cycle Rollover** link to `SYSTEM_ADMIN` navigation in `nav-config.ts`, `sidebar.tsx`, and `dashboard-shell.tsx`.

---

## Phase 4 — Batch History Filtering & Verification

1. **Historical Filtering Audit**:
   - Verify `department-head` historical views (`Students`, `Placements`, `Reports`, `Grades`) support filtering by `batch` / `academicYear` while defaulting to active records.
2. **Testing & Verification**:
   - Add integration tests in `system-admin.integration.test.ts` verifying dry-run preview, transaction atomicity, historical preservation (reports/grades intact), assignment detachment, and `ACADEMIC_CYCLE_ROLLED_OVER` audit logging.
   - Run `npx tsc --noEmit`, `npx eslint`, and `npm run build`.
