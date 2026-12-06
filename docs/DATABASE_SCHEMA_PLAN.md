# SEIMS Database Schema Plan

> **Database Engine:** PostgreSQL  
> **ORM:** Prisma  
> **ID Strategy:** `cuid()` (for all primary keys)  
> **Auth Integration:** Better Auth Prisma Adapter  

---

## 1. Overview & Table Count

To support every functional requirement across all 6 system roles while keeping module boundaries clean, the SEIMS database consists of **22 tables** organized into **9 domain groups**:

| Domain / Module | Table Count | Tables |
| :--- | :---: | :--- |
| **1. Auth & Identity** *(Initialized)* | 4 | `users`, `sessions`, `accounts`, `verifications` |
| **2. Profile Extensions** | 1 | `student_profiles` |
| **3. Companies & Partnerships** | 2 | `companies`, `company_capacities` |
| **4. Placements & Applications** | 2 | `placement_applications`, `placements` |
| **5. Tasks** | 1 | `tasks` |
| **6. Reports & Feedback** | 3 | `reports`, `report_comments`, `supervisor_reports` |
| **7. Attendance** | 1 | `attendances` |
| **8. Defense & Evaluation** | 6 | `defense_rooms`, `defense_room_members`, `defense_schedules`, `rubric_criteria`, `defense_evaluations`, `criterion_scores` |
| **9. Appeals & Notifications** | 2 | `appeals`, `notifications` |
| **Total** | **22** | |

---

## 2. High-Level Entity-Relationship Diagram

```mermaid
erDiagram
    User ||--o| StudentProfile : "has (if STUDENT)"
    User }o--o| Company : "belongs to (if CR / SP)"
    User ||--o{ Session : "has"
    User ||--o{ Account : "has"

    Company ||--o{ CompanyCapacity : "publishes"
    CompanyCapacity ||--o{ PlacementApplication : "receives"
    User ||--o{ PlacementApplication : "submits (STUDENT)"

    User ||--o{ Placement : "student"
    User ||--o{ Placement : "mentor"
    User ||--o{ Placement : "supervisor"
    Company ||--o{ Placement : "hosts"

    Placement ||--o{ Task : "tracks"
    Placement ||--o{ Report : "collects"
    Report ||--o{ ReportComment : "receives"
    Placement ||--o{ SupervisorReport : "generates"
    Placement ||--o{ Attendance : "records"

    DefenseRoom ||--o{ DefenseRoomMember : "assigned panel"
    User ||--o{ DefenseRoomMember : "evaluates in"
    DefenseRoom ||--o{ DefenseSchedule : "hosts"
    Placement ||--o| DefenseSchedule : "scheduled for"

    DefenseSchedule ||--o{ DefenseEvaluation : "graded by"
    DefenseEvaluation ||--o{ CriterionScore : "itemized"
    RubricCriterion ||--o{ CriterionScore : "defines"

    User ||--o{ Appeal : "submits"
    User ||--o{ Notification : "receives"
```

---

## 3. Detailed Table Specifications

### 3.1 Auth & Identity *(Already initialized in `prisma/schema.prisma`)*

1. **`users`** (`User`)
   - **Columns:** `id` (PK, cuid), `name`, `email` (Unique), `emailVerified`, `image`, `identifier` (Unique — Student/Staff/Corporate ID), `role` (`Role` enum), `portalType` (`PortalType`: `INSIDER` | `OUTSIDER`), `status` (`UserStatus`: `ACTIVE` | `INACTIVE` | `PENDING_PASSWORD_CHANGE`), `phoneNumber`, `companyId` (FK -> `companies.id`), `createdById` (Self-FK -> `users.id`), `createdAt`, `updatedAt`.
   - **Indexes:** `role`, `portalType`, `status`, `companyId`.
2. **`sessions`** (`Session`) — Better Auth session tracking (`id`, `expiresAt`, `token` [Unique], `ipAddress`, `userAgent`, `userId` FK).
3. **`accounts`** (`Account`) — Better Auth credentials & password hash storage (`id`, `accountId`, `providerId`, `userId` FK, `password`, tokens).
4. **`verifications`** (`Verification`) — Better Auth password reset / verification tokens (`id`, `identifier`, `value`, `expiresAt`).

---

### 3.2 Profile Extensions

5. **`student_profiles`** (`StudentProfile`)
   - *Why separate?* Keeps `users` clean; only students need academic metadata.
   - **Columns:**
     - `id` (PK, cuid)
     - `userId` (FK -> `users.id`, Unique, `onDelete: Cascade`)
     - `academicYear` (String, e.g., `"2026/27"`)
     - `batch` (String, e.g., `"2015 E.C."`)
     - `cgpa` (Decimal/Float, nullable)
     - `skills` (String[], optional tags for placement matching)
     - `resumeUrl` (String, nullable)
     - `isEligible` (Boolean, default `true`)
     - `createdAt`, `updatedAt`

---

### 3.3 Companies & Partnerships

6. **`companies`** (`Company`)
   - **Columns:**
     - `id` (PK, cuid)
     - `name` (String, Unique)
     - `industrySector` (String)
     - `address` (String)
     - `website` (String, nullable)
     - `contactEmail` (String)
     - `contactPhone` (String)
     - `partnershipStatus` (Enum `PartnershipStatus`: `PENDING`, `ACTIVE`, `SUSPENDED`, `EXPIRED`)
     - `mouFileUrl` (String, nullable)
     - `mouStartDate` (DateTime, nullable)
     - `mouEndDate` (DateTime, nullable)
     - `registeredById` (FK -> `users.id` — Department Head)
     - `createdAt`, `updatedAt`
   - **Relations:** One-to-many with `users` (Company Reps & Supervisors), `company_capacities`, `placements`.

7. **`company_capacities`** (`CompanyCapacity`)
   - **Columns:**
     - `id` (PK, cuid)
     - `companyId` (FK -> `companies.id`, `onDelete: Restrict`)
     - `title`, `description`, `specialization`, `applicationDeadline`, `duration`, and `location` (internship opportunity details)
     - `academicYear` (String)
     - `totalSlots` (Int)
     - `remainingSlots` (Int)
     - `criteria` (Text — required skills, minimum CGPA, preferred stack)
     - `status` (Enum `CapacityStatus`: `DRAFT`, `SUBMITTED`, `APPROVED`, `REVISION_REQUESTED`, `CLOSED`)
     - `createdById` (FK -> `users.id`)
     - `publishedById` (FK -> `users.id` — Company Rep)
     - `approvedById` (FK -> `users.id`, nullable — Department Head)
     - `approvedAt` (DateTime, nullable)
     - `createdAt`, `updatedAt`
   - **Indexes:** `companyId`, `status`, `academicYear`.

---

### 3.4 Placements & Applications

8. **`placement_applications`** (`PlacementApplication`)
   - *Supports `FR-ST-03`: Student views available companies and submits internship requests.*
   - **Columns:**
     - `id` (PK, cuid)
     - `studentId` (FK -> `users.id`)
     - `capacityId` (FK -> `company_capacities.id`)
     - `coverNote` (Text, nullable)
     - `status` (Enum `ApplicationStatus`: `PENDING`, `APPROVED`, `REJECTED`, `WITHDRAWN`)
     - `reviewedById` (FK -> `users.id`, nullable — Department Head)
     - `reviewedAt` (DateTime, nullable)
     - `reviewNote` (String, nullable)
     - `createdAt`, `updatedAt`
   - **Constraints:** `@@unique([studentId, capacityId])` (prevents duplicate applications to the same capacity post).

9. **`placements`** (`Placement`)
   - *Core internship record linking Student, Company, Mentor, and Supervisor.*
   - **Columns:**
     - `id` (PK, cuid)
     - `studentId` (FK -> `users.id`, Unique per active cycle or indexed)
     - `companyId` (FK -> `companies.id`)
     - `mentorId` (FK -> `users.id`, nullable — assigned by Department Head)
     - `supervisorId` (FK -> `users.id`, nullable — assigned by Company Rep)
     - `academicYear` (String)
     - `startDate` (DateTime)
     - `endDate` (DateTime)
     - `status` (Enum `PlacementStatus`: `ASSIGNED`, `ACTIVE`, `COMPLETED`, `TERMINATED`)
     - `assignmentLetterUrl` (String, nullable)
     - `assignedById` (FK -> `users.id` — Department Head)
     - `createdAt`, `updatedAt`
   - **Indexes:** `studentId`, `companyId`, `mentorId`, `supervisorId`, `status`.
   - **Implementation:** The canonical `Placement` model and `placements` table are added by migration `20261205190000_add_placements`. Department Head assignment monitoring reads this relation; assignment creation and reassignment remain outside this API.
   - **Student academic data note:** The current `StudentProfile` model does not yet persist `academicYear` or `cgpa`. Assignment academic year is read from `Placement`; the overview API returns `cgpa: null` until a student-profile field is implemented and populated.

---

### 3.5 Tasks

10. **`tasks`** (`Task`)
    - *Supports `FR-SP-03` (Supervisor gives tasks), `FR-MN-08` (Mentor assigns review task), `FR-ST-05` (Student views tasks).*
    - **Columns:**
      - `id` (PK, cuid)
      - `placementId` (FK -> `placements.id`, `onDelete: Cascade`)
      - `assignedById` (FK -> `users.id` — Supervisor or Mentor)
      - `taskType` (Enum `TaskType`: `WORKPLACE`, `ACADEMIC_REVIEW`)
      - `title` (String)
      - `description` (Text)
      - `dueDate` (DateTime, nullable)
      - `status` (Enum `TaskStatus`: `PENDING`, `IN_PROGRESS`, `SUBMITTED`, `COMPLETED`)
      - `studentNote` (Text, nullable)
      - `attachmentUrl` (String, nullable)
      - `createdAt`, `updatedAt`
    - **Indexes:** `placementId`, `assignedById`, `status`.

---

### 3.6 Reports & Feedback

11. **`reports`** (`Report`)
    - *Supports `FR-ST-04` (Interim & Final), `FR-MN-04` (Weekly & Final).*
    - **Columns:**
      - `id` (PK, cuid)
      - `placementId` (FK -> `placements.id`, `onDelete: Cascade`)
      - `studentId` (FK -> `users.id`)
      - `reportType` (Enum `ReportType`: `WEEKLY`, `INTERIM`, `FINAL`)
      - `weekNumber` (Int, nullable — required when `reportType == WEEKLY`)
      - `title` (String)
      - `summary` (Text)
      - `fileUrl` (String — PDF/DOCX upload path)
      - `status` (Enum `ReportStatus`: `SUBMITTED`, `REVISION_REQUESTED`, `APPROVED`)
      - `submittedAt` (DateTime, default `now()`)
      - `updatedAt` (DateTime)
    - **Indexes:** `placementId`, `studentId`, `reportType`, `status`.

12. **`report_comments`** (`ReportComment`)
    - *Supports `FR-MN-06` and `FR-SP-05` (Mentor and Supervisor add comments to reports).*
    - **Columns:**
      - `id` (PK, cuid)
      - `reportId` (FK -> `reports.id`, `onDelete: Cascade`)
      - `authorId` (FK -> `users.id`)
      - `comment` (Text)
      - `createdAt`, `updatedAt`
    - **Indexes:** `reportId`.

13. **`supervisor_reports`** (`SupervisorReport`)
    - *Supports `FR-SP-08` (Supervisor sends progress/assessment reports directly to Department Head).*
    - **Columns:**
      - `id` (PK, cuid)
      - `placementId` (FK -> `placements.id`, `onDelete: Cascade`)
      - `supervisorId` (FK -> `users.id`)
      - `title` (String)
      - `summary` (Text)
      - `fileUrl` (String, nullable)
      - `submittedAt` (DateTime, default `now()`)
    - **Indexes:** `placementId`, `supervisorId`.

---

### 3.7 Attendance

14. **`attendances`** (`Attendance`)
    - *Supports `FR-SP-07` (Supervisor takes attendance) and `FR-DH-09` (Dept Head attendance management).*
    - **Columns:**
      - `id` (PK, cuid)
      - `placementId` (FK -> `placements.id`, `onDelete: Cascade`)
      - `recordedById` (FK -> `users.id` — Supervisor)
      - `date` (DateTime `@db.Date`)
      - `status` (Enum `AttendanceStatus`: `PRESENT`, `ABSENT`, `LATE`, `EXCUSED`)
      - `remarks` (String, nullable)
      - `createdAt`, `updatedAt`
    - **Constraints:** `@@unique([placementId, date])` (one attendance record per student placement per day).

---

### 3.8 Defense & Evaluation

15. **`defense_rooms`** (`DefenseRoom`)
    - *Supports `FR-DH-07` and `DC-FR-01`.*
    - **Columns:**
      - `id` (PK, cuid)
      - `name` (String, e.g., `"Lab 3"` or `"Hall B"`)
      - `buildingLocation` (String, nullable)
      - `meetingLink` (String, nullable — for virtual defenses)
      - `date` (DateTime)
      - `sessionWindow` (String, e.g., `"Morning 08:30 - 12:30"`)
      - `createdById` (FK -> `users.id` — Department Head)
      - `createdAt`, `updatedAt`

16. **`defense_room_members`** (`DefenseRoomMember`)
    - *Supports `FR-DH-06` (Assign Defense Committee to rooms).*
    - **Columns:**
      - `id` (PK, cuid)
      - `roomId` (FK -> `defense_rooms.id`, `onDelete: Cascade`)
      - `evaluatorId` (FK -> `users.id` — `DEFENSE_COMMITTEE` role)
      - `assignedAt` (DateTime, default `now()`)
    - **Constraints:** `@@unique([roomId, evaluatorId])`.

17. **`defense_schedules`** (`DefenseSchedule`)
    - *Supports `DC-FR-02`, `DC-FR-03`, `DC-FR-04`, `FR-ST-11`.*
    - **Columns:**
      - `id` (PK, cuid)
      - `roomId` (FK -> `defense_rooms.id`, `onDelete: Cascade`)
      - `placementId` (FK -> `placements.id`, Unique — one active defense per placement)
      - `projectTitle` (String)
      - `finalReportUrl` (String, nullable)
      - `presentationUrl` (String, nullable)
      - `repoUrl` (String, nullable)
      - `scheduledStartTime` (DateTime)
      - `scheduledEndTime` (DateTime)
      - `status` (Enum `DefenseStatus`: `SCHEDULED`, `PRESENT`, `ABSENT`, `RESCHEDULED`, `EVALUATED`)
      - `createdAt`, `updatedAt`

18. **`rubric_criteria`** (`RubricCriterion`)
    - *Dynamic evaluation criteria configured by the department (no hardcoded weights).*
    - **Columns:**
      - `id` (PK, cuid)
      - `name` (String)
      - `description` (Text, nullable)
      - `maxScore` (Float)
      - `orderIndex` (Int)
      - `isActive` (Boolean, default `true`)
      - `createdAt`, `updatedAt`

19. **`defense_evaluations`** (`DefenseEvaluation`)
    - *Supports `DC-FR-05` & `DC-FR-06`: Numerical scoring and finalization.*
    - **Columns:**
      - `id` (PK, cuid)
      - `scheduleId` (FK -> `defense_schedules.id`, `onDelete: Cascade`)
      - `evaluatorId` (FK -> `users.id`)
      - `totalScore` (Float — calculated sum of awarded criterion scores)
      - `remarks` (Text, nullable)
      - `isFinalized` (Boolean, default `false` — locks edits once `true`)
      - `submittedAt` (DateTime, nullable)
      - `createdAt`, `updatedAt`
    - **Constraints:** `@@unique([scheduleId, evaluatorId])` (each committee member submits one evaluation per candidate).

20. **`criterion_scores`** (`CriterionScore`)
    - *Itemized numerical mark per department rubric criterion.*
    - **Columns:**
      - `id` (PK, cuid)
      - `evaluationId` (FK -> `defense_evaluations.id`, `onDelete: Cascade`)
      - `criterionId` (FK -> `rubric_criteria.id`)
      - `scoreAwarded` (Float)
      - `maxScoreSnapshot` (Float — preserves max score at time of grading)
    - **Constraints:** `@@unique([evaluationId, criterionId])`.

---

### 3.9 Appeals & Notifications

21. **`appeals`** (`Appeal`)
    - *Supports `FR-ST-09` (Student appeals against decisions).*
    - **Columns:**
      - `id` (PK, cuid)
      - `studentId` (FK -> `users.id`)
      - `category` (Enum `AppealCategory`: `PLACEMENT`, `EVALUATION`, `ATTENDANCE`, `OTHER`)
      - `subject` (String)
      - `description` (Text)
      - `evidenceUrl` (String, nullable)
      - `status` (Enum `AppealStatus`: `OPEN`, `UNDER_REVIEW`, `RESOLVED`, `DISMISSED`)
      - `resolutionNote` (Text, nullable)
      - `reviewedById` (FK -> `users.id`, nullable — Department Head)
      - `resolvedAt` (DateTime, nullable)
      - `createdAt`, `updatedAt`

22. **`notifications`** (`Notification`)
    - *Supports `FR-ST-08`, `FR-MN-07`, `FR-CR-07`, `FR-SP-06`.*
    - **Columns:**
      - `id` (PK, cuid)
      - `recipientId` (FK -> `users.id`, `onDelete: Cascade`)
      - `title` (String)
      - `message` (Text)
      - `type` (Enum `NotificationType`: `PLACEMENT`, `REPORT`, `TASK`, `DEFENSE`, `APPEAL`, `SYSTEM`)
      - `entityType` (String, nullable — e.g. `"REPORT"`, `"PLACEMENT"`)
      - `entityId` (String, nullable — target record ID for deep-linking)
      - `isRead` (Boolean, default `false`)
      - `readAt` (DateTime, nullable)
      - `createdAt` (DateTime, default `now()`)
    - **Indexes:** `[recipientId, isRead]`.

---

## 4. Referential Integrity & Cascade Rules

| Relation | Delete Rule | Rationale |
| :--- | :--- | :--- |
| `User` $\rightarrow$ `Session` / `Account` | `Cascade` | Auth tokens have no meaning without the parent user. |
| `User` $\rightarrow$ `Placement` / `DefenseEvaluation` | `Restrict` | Never silently wipe academic or grading history if a user is deactivated; use `UserStatus.INACTIVE` instead. |
| `Placement` $\rightarrow$ `Report` / `Task` / `Attendance` | `Cascade` | Operational records belong strictly to that placement lifecycle. |
| `Report` $\rightarrow$ `ReportComment` | `Cascade` | Comments cannot exist without the parent report. |
| `DefenseEvaluation` $\rightarrow$ `CriterionScore` | `Cascade` | Itemized scores belong strictly to their parent evaluation sheet. |
| `RubricCriterion` $\rightarrow$ `CriterionScore` | `Restrict` | Prevents deleting an active rubric criterion that already has historical grades (`isActive = false` instead). |

---

## 5. Team Coordination Rules for `schema.prisma`

Because all 10 team members share `server/prisma/schema.prisma`:
1. **No Unannounced Edits:** Announce in the team channel before adding or altering models.
2. **Soft Deactivation Over Hard Deletes:** Never delete `User` or `RubricCriterion` records in production; use `status = INACTIVE` or `isActive = false` to preserve audit trails.
3. **Incremental Migrations:** Apply schema changes per module phase (`npx prisma migrate dev --name add_<module>_models`) and commit migration files alongside the PR.
