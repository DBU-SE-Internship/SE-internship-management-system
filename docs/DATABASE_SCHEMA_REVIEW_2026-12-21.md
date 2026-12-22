# Database Schema Review & Module Recommendations

> **Target File:** [`server/prisma/schema.prisma`](../server/prisma/schema.prisma)  
> **Review Date:** 2026-12-21  
> **Scope:** Read-only audit of all 58 Prisma models for unused tables, normalization gaps, data-drift risks, indexing, and tooling readiness.

---

## 1. Executive Summary

- **Total Models Audited:** 58
- **Unused Models:** **0** — 53 models are queried directly via `prisma.<model>`, and the remaining 5 (`CompanyCapacitySkill`, `CompanyCapacityCertification`, `CompanyCapacityPrerequisiteCourse`, `CompanyCapacityCriteriaHistory`, `ReportVersion`) are actively used via nested Prisma relations (`include` / `create`).
- **Overall Health:** Relations, cascade rules, and unique constraints are generally solid. However, several modules contain **denormalized duplicate columns** (creating sync-drift risk) and **unstructured `Json` blobs** where relational columns or strict schema validation are important.

> **Important (`AGENTS.md` Rule):** Do **not** run destructive column removals or renames without coordinating across the owning module's backend services, Zod schemas, and frontend DTOs.

---

## 2. Suggested Modifications by Module

### A. Auth & Users (`server/src/modules/auth/`, `server/src/modules/users/`)
- **Owned Models:** `User`, `Session`, `Account`, `Verification`, `StudentProfile`, `MentorProfile`, `CompanyRepProfile`
- **Observation:**
  - `StudentProfile.studentId` duplicates `User.identifier`.
  - `StudentProfile`, `MentorProfile`, and `CompanyRepProfile` store `firstName` / `middleName` / `lastName` while `User.name` stores the concatenated full name.
- **Suggested Modifications:**
  1. Treat `User.identifier` and `User.name` as derived/synchronized fields: any service updating `studentId` or name parts must update both `User` and the profile table inside a single `prisma.$transaction`.
  2. In a future cleanup sprint, consider dropping `StudentProfile.studentId` and reading `user.identifier` directly via relation.

---

### B. Companies & Industry Supervisors (`server/src/modules/companies/`)
- **Owned Models:** `Company`, `CompanyCapacity`, `CompanyAuditLog`, `CompanyCapacityHistory`, `CompanyCapacityCriteria`, `CompanyCapacitySkill`, `CompanyCapacityCertification`, `CompanyCapacityPrerequisiteCourse`, `CompanyCapacityCriteriaHistory`, `IndustrySupervisorProfile`, `StudentSupervisorAssignment`, `SupervisorAssignmentNotification`, `CompanyRecommendationTemplate`, `IssuedRecommendationLetter`
- **Observation:**
  - `IndustrySupervisorProfile` duplicates `fullName` (also on `User.name`), `corporateEmail` (also on `User.email`), and `companyId` (also on `User.companyId`).
- **Suggested Modifications:**
  1. Ensure `supervisors.service.ts` updates `User` and `IndustrySupervisorProfile` atomically in a transaction whenever a supervisor's name, email, or company changes.
  2. Long-term, read `name`, `email`, and `companyId` from the `User` relation and drop the duplicate columns from `IndustrySupervisorProfile`.

---

### C. Student (`server/src/modules/student/`)
- **Owned Models:** `InternshipApplication`, `Report`, `ReportVersion`, `ReportComment`, `ReportFile`, `Task`, `Appeal`, `AppealEvidenceFile`, `StudentDismissedNotification`
- **Observation:**
  - `Report` and `ReportVersion` duplicate **14 identical content columns** (`title`, `summary`, `fileUrl`, `fileName`, `mimeType`, `sizeBytes`, `weekStartDate`, `weekEndDate`, `mondayActivity`–`sundayActivity`).
  - `StudentProfile.batch` is stored as `String` (4-digit year).
- **Suggested Modifications:**
  1. **Report Normalization:** Keep workflow metadata on `Report` (`status`, `currentVersion`, `mentorSignature`, `departmentComments`) and reference the active `ReportVersion` (`currentVersionId`) instead of duplicating all 14 content fields on every submission/update.
  2. Keep strict 4-digit year validation (`^\d{4}$`) on `batch` across backend and frontend so sorting/filtering remains reliable.

---

### D. Supervisor (`server/src/modules/supervisor/`)
- **Owned Models:** `SupervisorProject`, `SupervisorTask`, `TaskSubmission`, `TaskEvaluation`, `Attendance`, `SupervisorEvaluation`, `SupervisorFinalReport`, `SupervisorMonthlyReport`, `SupervisionVisit`
- **Observation:**
  - `SupervisorMonthlyReport` stores `scores`, `digitalSignature`, and `attendanceSnapshot` as `Json`; `SupervisorFinalReport` stores `dbuAssessment` as `Json?`.
- **Suggested Modifications:**
  1. Ensure every `Json` column is strictly parsed through Zod schemas on write (and typed safely on read) so malformed payloads cannot enter the database.
  2. If monthly or final assessment sub-scores ever need SQL-level aggregation or range constraints, extract them into dedicated numeric columns or a child score table.

---

### E. Department Head & Placements (`server/src/modules/department-head/`)
- **Owned Models:** `StudentMentorAssignment`, `InternshipApplicationCycleSetting`, `Placement`, `PlacementRun`, `PlacementHistory`, `CompanyPlacementNotification`, `DefenseRoom`, `DefensePanelMember`, `DefenseSchedule`, `DefenseRubricCriterion`
- **Observation:**
  - `PlacementRun.provisionalResults` and `finalizedResults` are `Json?` blobs.
- **Suggested Modifications:**
  1. If `provisionalResults` / `finalizedResults` are only used as immutable audit snapshots, keep them as `Json?` with Zod validation. If per-student querying or partial reversals become frequent, normalize them into a `PlacementRunItem` child table.

---

### F. System Administration (`server/src/modules/system-admin/`)
- **Owned Models:** `SystemAuditLog`
- **Observation:**
  - `SystemAuditLog` has indexes on `[action, createdAt]`, `[outcome, createdAt]`, `[actorId]`, and `[createdAt]`, but lacks an index on `targetUserId`.
  - Omitting foreign keys on `actorId` and `targetUserId` is intentional so failed anonymous logins and deleted users do not break immutable audit logs.
- **Suggested Modifications:**
  1. Add `@@index([targetUserId])` to `SystemAuditLog` in a future non-breaking migration to optimize per-user audit history queries.

---

### G. Cross-Cutting Tooling (`server/package.json`)
- **Observation:** Prisma 6.19.3 logs a deprecation warning on CLI runs for `package.json#prisma`, which will be removed in Prisma 7.
- **Suggested Modification:** Migrate the Prisma seed/schema configuration from `package.json#prisma` to `server/prisma.config.ts` prior to any Prisma 7 upgrade.
