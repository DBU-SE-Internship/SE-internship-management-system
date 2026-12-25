# SEIMS Database Design Documentation

> **Project:** Software Engineering Internship Management System (SEIMS)  
> **Database Engine:** PostgreSQL (`seims_db`, schema `public`)  
> **ORM & Migration Tool:** Prisma (`@prisma/client` / `prisma` v6.x)  
> **Authentication Adapter:** Better Auth (`better-auth/adapters/prisma`)  
> **Canonical Schema Definition:** [`server/prisma/schema.prisma`](../../server/prisma/schema.prisma)

---

## 1. Overview

This document describes the **currently implemented** PostgreSQL database design for SEIMS, verified against [`server/prisma/schema.prisma`](../../server/prisma/schema.prisma) and the live `seims_db` PostgreSQL catalog.

At the current state of implementation, the database consists of **58 application tables** organized into **11 domain groups**, **45 PostgreSQL enum types**, and **131 foreign key relationships** (plus Prisma's internal `_prisma_migrations` table).

| # | Domain Group | Table Count | Tables |
| :---: | :--- | :---: | :--- |
| 1 | **Auth & Identity** | 4 | `users`, `sessions`, `accounts`, `verifications` |
| 2 | **User Profiles & Assignments** | 5 | `student_profiles`, `mentor_profiles`, `company_rep_profiles`, `industry_supervisor_profiles`, `student_mentor_assignments` |
| 3 | **Companies & Capacity Criteria** | 9 | `companies`, `company_capacities`, `company_audit_logs`, `company_capacity_histories`, `company_capacity_criteria`, `company_capacity_skills`, `company_capacity_certifications`, `company_capacity_prerequisite_courses`, `company_capacity_criteria_histories` |
| 4 | **Placements & Applications** | 6 | `placements`, `internship_applications`, `internship_application_cycle_settings`, `placement_runs`, `placement_histories`, `company_placement_notifications` |
| 5 | **Supervision, Tasks & Attendance** | 11 | `supervisor_projects`, `supervisor_tasks`, `task_submissions`, `task_evaluations`, `attendances`, `supervisor_evaluations`, `supervisor_final_reports`, `supervisor_monthly_reports`, `supervision_visits`, `student_supervisor_assignments`, `supervisor_assignment_notifications` |
| 6 | **Messaging** | 2 | `conversations`, `direct_messages` |
| 7 | **Defense & Evaluation** | 6 | `defense_rooms`, `defense_panel_members`, `defense_schedules`, `defense_rubric_criteria`, `defense_evaluations`, `defense_evaluation_scores` |
| 8 | **Reports & Student Tasks** | 5 | `reports`, `report_versions`, `report_comments`, `report_files`, `tasks` |
| 9 | **Appeals & Grading** | 5 | `appeals`, `appeal_evidence_files`, `departmental_grades`, `grading_weight_configs`, `mentor_evaluations` |
| 10 | **Notifications** | 2 | `notifications`, `student_dismissed_notifications` |
| 11 | **Recommendations & System Audit** | 3 | `company_recommendation_templates`, `issued_recommendation_letters`, `system_audit_logs` |
| | **Total Application Tables** | **58** | |

---

## 2. Database Architecture & Connection

- **Connection Configuration:** Configured via `DATABASE_URL` in `server/.env` (templated in `server/.env.example`), using the `postgresql` provider in [`server/prisma/schema.prisma`](../../server/prisma/schema.prisma).
- **Prisma Client Singleton:** Instantiated in [`server/src/config/prisma.ts`](../../server/src/config/prisma.ts) using a global singleton pattern to prevent connection pool exhaustion during development hot-reloads.
- **Better Auth Integration:** [`server/src/lib/auth.ts`](../../server/src/lib/auth.ts) configures `betterAuth` with `prismaAdapter(prisma, { provider: 'postgresql' })` and registers custom SEIMS user fields (`identifier`, `role`, `portalType`, `status`, `phoneNumber`, `companyId`, `accessExpiresAt`, `createdById`) as `additionalFields`.
- **Seeding:** [`server/prisma/seed.ts`](../../server/prisma/seed.ts) seeds demo accounts across all 7 roles (`DEPARTMENT_HEAD`, `STUDENT`, `MENTOR`, `COMPANY_REP`, `SUPERVISOR`, `DEFENSE_COMMITTEE`, `SYSTEM_ADMIN`) and sample domain data via Better Auth and Prisma.

---

## 3. Entity Relationship Diagram (ERD)

The complete system ERD covering all 58 tables and all 131 foreign key relationships is maintained at [`docs/technical/diagrams/ERD.md`](./diagrams/ERD.md).

### High-Level Domain Relationships

```mermaid
erDiagram
    users ||--o{ users : "provisions (createdById)"
    users ||--o{ sessions : "has"
    users ||--o{ accounts : "has"
    users ||--o| student_profiles : "has"
    users ||--o| mentor_profiles : "has"
    users ||--o| company_rep_profiles : "has"
    users ||--o| industry_supervisor_profiles : "has"
    companies ||--o{ users : "employs (companyId)"
    companies ||--o{ company_capacities : "publishes"
    company_capacities ||--o| company_capacity_criteria : "defines"
    company_capacities ||--o{ internship_applications : "receives"
    users ||--o{ internship_applications : "submits"
    placement_runs ||--o{ placements : "generates"
    companies ||--o{ placements : "hosts"
    users ||--o{ placements : "participates (student/mentor/supervisor)"
    placements ||--o{ supervisor_tasks : "tracks"
    placements ||--o{ attendances : "records"
    placements ||--o{ reports : "collects"
    placements ||--o{ tasks : "assigns"
    placements ||--o| defense_schedules : "scheduled for"
    defense_rooms ||--o{ defense_schedules : "hosts"
    defense_schedules ||--o{ defense_evaluations : "graded by"
    placements ||--o{ appeals : "subject of"
    placements ||--o| departmental_grades : "receives"
    users ||--o{ notifications : "receives"
```

---

## 4. Schema Reference & Data Dictionary

To keep [`server/prisma/schema.prisma`](../../server/prisma/schema.prisma) as the single source of truth for exact column definitions, types, defaults, and indexes without duplicating 1,700+ lines of schema syntax:

- **Full Model, Field, Type & Index Definitions:** See [`server/prisma/schema.prisma`](../../server/prisma/schema.prisma).
- **Complete Entity-Attribute Diagram & All 131 Foreign Key Constraints:** See [`docs/technical/diagrams/ERD.md`](./diagrams/ERD.md).
- **Prisma Internal Table:** `_prisma_migrations` is automatically managed by Prisma Migrate to track applied migrations and is not modeled in `schema.prisma`.

---

## 5. Enumerated Types (45 PostgreSQL `ENUM`s)

| Enum Name | Values |
| :--- | :--- |
| `Role` | `DEPARTMENT_HEAD`, `STUDENT`, `MENTOR`, `COMPANY_REP`, `SUPERVISOR`, `DEFENSE_COMMITTEE`, `SYSTEM_ADMIN` |
| `PortalType` | `INSIDER`, `OUTSIDER` |
| `UserStatus` | `ACTIVE`, `INACTIVE`, `PENDING_PASSWORD_CHANGE` |
| `PartnershipStatus` | `PENDING`, `ACTIVE`, `SUSPENDED`, `EXPIRED` |
| `Gender` | `MALE`, `FEMALE` |
| `Department` | `SE`, `CS`, `DS`, `IS`, `IT` |
| `Program` | `REGULAR`, `EXTENSION` |
| `EnrollmentStatus` | `ACTIVE`, `INACTIVE`, `GRADUATED`, `SUSPENDED`, `WITHDRAWN` |
| `CapacityStatus` | `DRAFT`, `SUBMITTED`, `APPROVED`, `REVISION_REQUESTED`, `CLOSED` |
| `InternshipType` | `ACADEMIC`, `PAID` |
| `AcademicTitle` | `Dr`, `Prof`, `Mr`, `Ms`, `Mrs` |
| `CompanyVerificationStatus` | `UNVERIFIED`, `PENDING_VERIFICATION`, `VERIFIED`, `REJECTED` |
| `CompanyAuditAction` | `PROFILE_COMPLETED`, `PROFILE_UPDATED`, `VERIFICATION_STATUS_CHANGED`, `PARTNERSHIP_STATUS_CHANGED`, `REP_INVITED`, `REP_ACTIVATED` |
| `Semester` | `FIRST`, `SECOND`, `SUMMER` |
| `CapacityHistoryAction` | `CREATED`, `DRAFT_UPDATED`, `SUBMITTED`, `APPROVED`, `REVISION_REQUESTED`, `RESUBMITTED` |
| `CriteriaRequirementType` | `MANDATORY`, `PREFERRED` |
| `WorkModality` | `ON_SITE`, `HYBRID`, `REMOTE` |
| `AllocationPreferenceType` | `NONE`, `FEMALE_RESERVED_SLOTS` |
| `PolicyAuthorizationStatus` | `NOT_APPLICABLE`, `PENDING_APPROVAL`, `APPROVED`, `REJECTED` |
| `CriteriaChangeSection` | `ACADEMIC_ELIGIBILITY`, `TECHNICAL_SKILLS`, `CERTIFICATIONS`, `PREREQUISITE_COURSES`, `WORK_MODALITY`, `ALLOCATION_PREFERENCE` |
| `CriteriaChangeAction` | `CREATED`, `UPDATED`, `REMOVED`, `POLICY_APPROVED`, `POLICY_REJECTED`, `PRESERVED_ON_RESUBMIT` |
| `PlacementStatus` | `ASSIGNED`, `ACTIVE`, `COMPLETED`, `TERMINATED` |
| `InternshipApplicationStatus` | `PENDING`, `APPROVED`, `REJECTED`, `WITHDRAWN` |
| `PlacementRunStatus` | `PENDING`, `RUNNING`, `COMPLETED`, `FAILED`, `FINALIZED` |
| `PlacementRunReviewStatus` | `PENDING`, `APPROVED`, `REJECTED` |
| `StudentMentorAssignmentStatus` | `ACTIVE`, `ENDED` |
| `SupervisorTaskType` | `TASK`, `PROJECT` |
| `SupervisorTaskStatus` | `ASSIGNED`, `SUBMITTED`, `REVIEWED`, `RETURNED`, `CANCELLED` |
| `SubmissionReviewStatus` | `PENDING_REVIEW`, `APPROVED`, `RETURNED` |
| `SupervisorServiceStatus` | `ACTIVE`, `INACTIVE` |
| `StudentSupervisorAssignmentStatus` | `ACTIVE`, `ENDED` |
| `SupervisorAssignmentNotificationEvent` | `STUDENT_ASSIGNED_TO_SUPERVISOR`, `STUDENT_REASSIGNED_TO_SUPERVISOR` |
| `EvaluationStatus` | `DRAFT`, `SUBMITTED` |
| `AttendanceStatus` | `PRESENT`, `ABSENT`, `LATE`, `EXCUSED` |
| `FinalReportStatus` | `DRAFT`, `SUBMITTED` |
| `SupervisionVisitStatus` | `SCHEDULED`, `CONFIRMED`, `RESCHEDULE_REQUESTED`, `COMPLETED`, `CANCELLED` |
| `DefenseScheduleStatus` | `SCHEDULED`, `IN_PROGRESS`, `EVALUATED`, `ABSENT`, `RESCHEDULED` |
| `DefensePanelRole` | `CHAIR`, `MEMBER`, `SECRETARY` |
| `ReportType` | `WEEKLY`, `FINAL` |
| `ReportStatus` | `SUBMITTED`, `REVISION_REQUESTED`, `APPROVED` |
| `TaskType` | `WORKPLACE`, `ACADEMIC_REVIEW` |
| `TaskStatus` | `PENDING`, `IN_PROGRESS`, `SUBMITTED`, `COMPLETED` |
| `AppealCategory` | `PLACEMENT`, `EVALUATION`, `ATTENDANCE`, `OTHER` |
| `AppealStatus` | `OPEN`, `UNDER_REVIEW`, `RESOLVED`, `DISMISSED` |
| `NotificationType` | `PLACEMENT`, `REPORT`, `TASK`, `DEFENSE`, `APPEAL`, `SYSTEM` |

---

## 6. Key Database Design Decisions

1. **String Primary Keys with `cuid()`:** All 58 application tables use `TEXT` primary keys generated via Prisma's `@default(cuid())`, avoiding sequential ID enumeration while remaining URL-safe and compatible with Better Auth.
2. **Consistent Table & Column Naming:** Physical PostgreSQL tables use `snake_case` plural names via `@@map(...)` (`users`, `student_profiles`, `company_capacities`, etc.), while columns use `camelCase` matching Prisma models and Better Auth's Prisma adapter.
3. **Database-Level Domain Integrity via Enums:** 45 native PostgreSQL `ENUM` types enforce valid domain states (roles, statuses, workflow transitions, evaluation categories) at the storage layer.
4. **Closed Onboarding & Provisioning Audit Trail:** `users.createdById` references `users.id` (`ON DELETE SET NULL`), preserving accountability for who provisioned each insider/outsider account without cascading deletions.
5. **Normalized Profile Extensions:** Role-specific metadata is separated into dedicated 1:1 profile tables (`student_profiles`, `mentor_profiles`, `company_rep_profiles`, `industry_supervisor_profiles`) rather than bloating `users` with nullable role-specific columns.
6. **Normalized Criteria & Evaluation Structures:** Company selection criteria (`company_capacity_criteria`, `company_capacity_skills`, `company_capacity_certifications`, `company_capacity_prerequisite_courses`) and defense grading (`defense_rubric_criteria`, `defense_evaluations`, `defense_evaluation_scores`) are normalized into child tables with `ON DELETE CASCADE`.
7. **Audit & History Tracking:** Critical workflows maintain dedicated audit/history tables (`company_audit_logs`, `company_capacity_histories`, `company_capacity_criteria_histories`, `placement_histories`, `report_versions`).
8. **Composite Unique Constraints for Business Rules:** Uniqueness constraints prevent duplicate records where domain rules require 1:1 or unique pair mappings (e.g., `student_mentor_assignments(studentId, mentorId)`, `internship_applications(studentId, companyId, capacityId)`, `defense_panel_members(roomId, committeeMemberId)`, `departmental_grades(placementId)`).
