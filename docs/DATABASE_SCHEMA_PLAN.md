# SEIMS Database Schema Plan

> **Database Engine:** PostgreSQL  
> **ORM:** Prisma  
> **ID Strategy:** `cuid()` (for all primary keys)  
> **Auth Integration:** Better Auth Prisma Adapter  

---

## 1. Overview & Table Count

To support every functional requirement across all 6 system roles while keeping module boundaries clean, the SEIMS database consists of **30 tables** organized into **9 domain groups**:

| Domain / Module | Table Count | Tables |
| :--- | :---: | :--- |
| **1. Auth & Identity** *(Initialized in `schema.prisma`)* | 4 | `users`, `sessions`, `accounts`, `verifications` |
| **2. Profile Extensions** *(Initialized in `schema.prisma`)* | 2 | `student_profiles`, `mentor_profiles` |
| **3. Companies & Partnerships** *(Initialized in `schema.prisma`)* | 2 | `companies`, `company_capacities` |
| **4. Placements & Applications** | 2 | `placement_applications`, `placements` |
| **5. Projects, Tasks & Submissions** | 5 | `supervisor_projects`, `supervisor_tasks`, `task_submissions`, `task_evaluations`, `tasks` |
| **6. Reports & Feedback** | 4 | `reports`, `report_comments`, `supervisor_final_reports`, `supervisor_monthly_reports` |
| **7. Attendance** | 1 | `attendances` |
| **8. Supervision, Defense & Evaluation** | 8 | `supervision_visits`, `supervisor_evaluations`, `defense_rooms`, `defense_room_members`, `defense_schedules`, `rubric_criteria`, `defense_evaluations`, `criterion_scores` |
| **9. Messaging, Appeals & Notifications** | 4 | `conversations`, `direct_messages`, `appeals`, `notifications` |
| **Total** | **32** | |

---

## 2. High-Level Entity-Relationship Diagram

```mermaid
erDiagram
    User ||--o| StudentProfile : "has (if STUDENT)"
    User ||--o| MentorProfile : "has (if MENTOR)"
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

    User ||--o{ SupervisorProject : "defines"
    Placement ||--o{ SupervisorTask : "tracks"
    SupervisorTask ||--o{ TaskSubmission : "receives"
    SupervisorTask ||--o| TaskEvaluation : "scored by"
    Placement ||--o{ Task : "tracks"
    Placement ||--o{ Report : "collects"
    Report ||--o{ ReportComment : "receives"
    Placement ||--o| SupervisorFinalReport : "generates"
    Placement ||--o{ SupervisorMonthlyReport : "tracks monthly"
    Placement ||--o{ Attendance : "records"
    Placement ||--o{ SupervisionVisit : "schedules"
    Placement ||--o| SupervisorEvaluation : "evaluated by supervisor"
    Conversation ||--o{ DirectMessage : "contains"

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

### 3.2 Profile Extensions *(Already initialized in `prisma/schema.prisma`)*

5. **`student_profiles`** (`StudentProfile`)
   - *Why separate?* Keeps `users` clean; only students need academic metadata.
   - **Columns (in `schema.prisma`):**
     - `id` (PK, cuid)
     - `userId` (FK -> `users.id`, Unique, `onDelete: Cascade`)
     - `studentId` (String, Unique — e.g., `"DBU1601321"`)
     - `firstName` (String), `middleName` (String, nullable), `lastName` (String)
     - `gender` (Enum `Gender`: `MALE`, `FEMALE`, nullable — exposed as `sex`/`studentSex` in Supervisor module)
     - `department` (Enum `Department`: `SE`, `CS`, `DS`, `IS`, `IT`)
     - `program` (Enum `Program`: `REGULAR`, `EXTENSION`)
     - `batch` (String, e.g., `"2015"`, `"2016"`)
     - `enrollmentStatus` (Enum `EnrollmentStatus`: `ACTIVE`, `INACTIVE`, `GRADUATED`, `SUSPENDED`, `WITHDRAWN`)
     - `createdAt`, `updatedAt`

6. **`mentor_profiles`** (`MentorProfile`)
   - *Why separate?* Stores academic titles and structured names for `MENTOR` users.
   - **Columns (in `schema.prisma`):**
     - `id` (PK, cuid)
     - `userId` (FK -> `users.id`, Unique, `onDelete: Cascade`)
     - `title` (Enum `AcademicTitle`: `Dr`, `Prof`, `Mr`, `Ms`, `Mrs`)
     - `firstName` (String), `middleName` (String, nullable), `lastName` (String)
     - `createdAt`, `updatedAt`

---

### 3.3 Companies & Partnerships *(Already initialized in `prisma/schema.prisma`)*

7. **`companies`** (`Company`)
   - **Columns:**
     - `id` (PK, cuid)
     - `name` (String, Unique)
     - `industrySector` (String)
     - `address` (String)
     - `tinNumber` (String, Unique, nullable)
     - `city` (String, nullable), `region` (String, nullable)
     - `website` (String, nullable)
     - `contactEmail` (String, nullable)
     - `contactPhone` (String, nullable)
     - `partnershipStatus` (Enum `PartnershipStatus`: `PENDING`, `ACTIVE`, `SUSPENDED`, `EXPIRED`)
     - `registeredById` (FK -> `users.id`, nullable — Department Head)
     - `createdAt`, `updatedAt`
   - **Relations:** One-to-many with `users` (Company Reps & Supervisors), `company_capacities`, `placements`.

8. **`company_capacities`** (`CompanyCapacity`)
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

9. **`placement_applications`** (`PlacementApplication`)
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

10. **`placements`** (`Placement`)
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

### 3.5 Projects, Tasks & Submissions

11. **`supervisor_projects`** (`SupervisorProject`) *(Initialized in `schema.prisma`)*
    - *Parent project catalog maintained by Supervisors (`Sprint 3` unified Project/Task creation).*
    - **Columns:**
      - `id` (PK, cuid)
      - `supervisorId` (FK -> `users.id`)
      - `title` (String)
      - `description` (Text, nullable)
      - `createdAt`, `updatedAt`
    - **Constraints:** `@@unique([supervisorId, title])`.

12. **`supervisor_tasks`** (`SupervisorTask`) *(Initialized in `schema.prisma`)*
    - *Supports Supervisor `FR-3` (`Sprint 3`): assigns `TASK` or `PROJECT` deliverables to interns with scoring weight and optional brief attachment.*
    - **Columns:**
      - `id` (PK, cuid)
      - `placementId` (FK -> `placements.id`, `onDelete: Cascade`)
      - `supervisorId` (FK -> `users.id`)
      - `studentId` (FK -> `users.id`)
      - `taskType` (Enum `SupervisorTaskType`: `TASK`, `PROJECT`)
      - `projectName` (String, nullable)
      - `title` (String)
      - `instructions` (Text)
      - `maxScore` (Float)
      - `dueDate` (DateTime, nullable)
      - `attachmentName`, `attachmentUrl`, `attachmentMimeType` (String, nullable), `attachmentSizeBytes` (Int, nullable)
      - `status` (Enum `SupervisorTaskStatus`: `ASSIGNED`, `SUBMITTED`, `REVIEWED`, `RETURNED`, `CANCELLED`)
      - `cancelledAt` (DateTime, nullable), `cancelReason` (String, nullable)
      - `createdAt`, `updatedAt`
    - **Indexes:** `[supervisorId, status]`, `[placementId]`, `[studentId]`.

13. **`task_submissions`** (`TaskSubmission`) *(Initialized in `schema.prisma`)*
    - *Versioned student deliverables for `SupervisorTask` (supports GitHub repo URL, live demo URL, brief notes, document attachment, and supervisor review feedback).*
    - **Columns:**
      - `id` (PK, cuid)
      - `taskId` (FK -> `supervisor_tasks.id`, `onDelete: Cascade`)
      - `studentId` (FK -> `users.id`)
      - `version` (Int)
      - `submissionText` (Text)
      - `attachmentName`, `attachmentUrl`, `attachmentMimeType` (String, nullable), `attachmentSizeBytes` (Int, nullable)
      - `repositoryUrl` (String, nullable)
      - `liveDemoUrl` (String, nullable)
      - `status` (Enum `SubmissionReviewStatus`: `PENDING_REVIEW`, `APPROVED`, `RETURNED`)
      - `supervisorFeedback` (Text, nullable)
      - `reviewedById` (FK -> `users.id`, nullable)
      - `reviewedAt` (DateTime, nullable)
      - `submittedAt` (DateTime, default `now()`)
    - **Constraints:** `@@unique([taskId, version])`.

14. **`task_evaluations`** (`TaskEvaluation`) *(Initialized in `schema.prisma`)*
    - *Single authoritative score per `SupervisorTask` (prevents double-counting across resubmissions).*
    - **Columns:**
      - `id` (PK, cuid)
      - `taskId` (FK -> `supervisor_tasks.id`, Unique, `onDelete: Cascade`)
      - `placementId` (FK -> `placements.id`, `onDelete: Cascade`)
      - `supervisorId` (FK -> `users.id`)
      - `studentId` (FK -> `users.id`)
      - `awardedScore` (Float)
      - `feedback` (Text)
      - `evaluatedAt` (DateTime, default `now()`)
      - `updatedAt` (DateTime)

15. **`tasks`** (`Task`) *(Shared academic/general task model placeholder)*
    - *Supports `FR-MN-08` (Mentor assigns review task) and `FR-ST-05`.*
    - **Columns:** `id`, `placementId`, `assignedById`, `taskType` (`WORKPLACE`, `ACADEMIC_REVIEW`), `title`, `description`, `dueDate`, `status`, `studentNote`, `attachmentUrl`, `createdAt`, `updatedAt`.

---

### 3.6 Reports & Feedback

16. **`reports`** (`Report`)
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

17. **`report_comments`** (`ReportComment`)
    - *Supports `FR-MN-06` and `FR-SP-05` (Mentor and Supervisor add comments to reports).*
    - **Columns:**
      - `id` (PK, cuid)
      - `reportId` (FK -> `reports.id`, `onDelete: Cascade`)
      - `authorId` (FK -> `users.id`)
      - `comment` (Text)
      - `createdAt`, `updatedAt`
    - **Indexes:** `reportId`.

18. **`supervisor_final_reports`** (`SupervisorFinalReport`) *(Initialized in `schema.prisma`)*
    - *Supports `FR-SP-06` & `FR-SP-08` (Supervisor submits final/assessment reports directly to Department Head).*
    - **Columns:**
      - `id` (PK, cuid)
      - `placementId` (FK -> `placements.id`, Unique per placement, `onDelete: Cascade`)
      - `supervisorId` (FK -> `users.id`)
      - `studentId` (FK -> `users.id`)
      - `completionSummary` (Text)
      - `tasksOverview` (Text, nullable), `attendanceOverview` (Text, nullable), `strengths` (Text, nullable), `areasForImprovement` (Text, nullable), `recommendation` (Text, nullable)
      - `dbuAssessment` (Json, nullable — structured DBU 7-question final assessment)
      - `pdfFileName` (String, nullable), `pdfContent` (Bytes, nullable — generated 2-page Final Internship Report PDF stored in PostgreSQL)
      - `status` (Enum `FinalReportStatus`: `DRAFT`, `SUBMITTED` — UI shows `NOT_STARTED` when no row exists yet)
      - `submittedAt` (DateTime, nullable)
      - `createdAt`, `updatedAt`
    - **Indexes:** `supervisorId`, `status` (plus unique `placementId`).

18b. **`supervisor_monthly_reports`** (`SupervisorMonthlyReport`) *(Initialized in `schema.prisma`)*
    - *Stores DBU monthly evaluation scores, attendance snapshot, digital sign-off, and generated combined monthly PDF per placement month (Month 1–4).*
    - **Columns:**
      - `id` (PK, cuid)
      - `placementId` (FK -> `placements.id`, `onDelete: Cascade`)
      - `supervisorId` (FK -> `users.id`)
      - `studentId` (FK -> `users.id`)
      - `monthNumber` (Int — `1..4`), `monthLabel` (String)
      - `status` (String, default `"DRAFT"`)
      - `scores` (Json — DBU 14-criterion monthly scores)
      - `generalSubtotal` (Float), `personalSubtotal` (Float), `professionalSubtotal` (Float), `totalPercentage` (Float)
      - `remark` (Text, nullable)
      - `submittedToHead` (Boolean, default `false`)
      - `digitalSignature` (Json, nullable), `attendanceSnapshot` (Json, nullable)
      - `pdfFileName` (String, nullable), `pdfContent` (Bytes, nullable — generated combined Monthly Report PDF stored in PostgreSQL)
      - `submittedAt` (DateTime, nullable)
      - `createdAt`, `updatedAt`
    - **Constraints & Indexes:** `@@unique([placementId, monthNumber])`; indexes on `supervisorId`, `[studentId, monthNumber]`, `status`.

---

### 3.7 Attendance

19. **`attendances`** (`Attendance`) *(Initialized in `schema.prisma`)*
    - *Supports `FR-SP-07` (Supervisor takes attendance) and `FR-DH-09` (Dept Head attendance management).*
    - **Columns:**
      - `id` (PK, cuid)
      - `placementId` (FK -> `placements.id`, `onDelete: Cascade`)
      - `supervisorId` (FK -> `users.id` — Supervisor)
      - `studentId` (FK -> `users.id`)
      - `date` (DateTime `@db.Date`)
      - `status` (Enum `AttendanceStatus`: `PRESENT`, `ABSENT`, `LATE`, `EXCUSED`)
      - `remark` (String, nullable)
      - `createdAt`, `updatedAt`
    - **Constraints:** `@@unique([placementId, date])` (one attendance record per student placement per day).

---

### 3.8 Supervision, Defense & Evaluation

20. **`supervision_visits`** (`SupervisionVisit`) *(Initialized in `schema.prisma`)*
    - *Supports Mentor visit scheduling (`FR-MN` `#68`) and Supervisor visit overview/response (`FR-SP-01` `#92`, `FR-SP-08`).*
    - **Columns:**
      - `id` (PK, cuid)
      - `placementId` (FK -> `placements.id`, `onDelete: Cascade`)
      - `studentId` (FK -> `users.id`)
      - `mentorId` (FK -> `users.id` — Academic Mentor)
      - `supervisorId` (FK -> `users.id` — Workplace Supervisor)
      - `scheduledAt` (DateTime)
      - `purpose` (String)
      - `location` (String)
      - `status` (Enum `SupervisionVisitStatus`: `SCHEDULED`, `CONFIRMED`, `RESCHEDULE_REQUESTED`, `COMPLETED`, `CANCELLED`)
      - `supervisorNote` (String, nullable)
      - `proposedRescheduleAt` (DateTime, nullable)
      - `respondedAt` (DateTime, nullable)
      - `observations` (Text, nullable)
      - `recommendations` (Text, nullable)
      - `externalVisitorName` (String, nullable), `externalVisitorEmail` (String, nullable)
      - `createdAt`, `updatedAt`
    - **Indexes:** `placementId`, `[supervisorId, status]`, `[mentorId, scheduledAt]`, `studentId`.

21. **`supervisor_evaluations`** (`SupervisorEvaluation`) *(Initialized in `schema.prisma`)*
    - *Supports Supervisor final workplace evaluation (`FR-SP-04` & Sprint 2 student evaluation status summary).*
    - **Columns:**
      - `id` (PK, cuid)
      - `placementId` (FK -> `placements.id`, `onDelete: Cascade`)
      - `supervisorId` (FK -> `users.id`)
      - `studentId` (FK -> `users.id`)
      - `finalProjectWeight` (Float, default `50`), `dailyContributionsWeight` (Float, default `40`), `attendanceWeight` (Float, default `10`)
      - `finalProjectScore` (Float, nullable), `dailyContributionsScore` (Float, nullable), `attendanceScore` (Float, nullable)
      - `totalMaxScore` (Float)
      - `totalAwardedScore` (Float)
      - `percentage` (Float, nullable — `0.00` to `100.00`)
      - `comment` (Text, nullable)
      - `status` (Enum `EvaluationStatus`: `DRAFT`, `SUBMITTED`)
      - `submittedAt` (DateTime, nullable)
      - `createdAt`, `updatedAt`
    - **Constraints & Indexes:** `@@unique([placementId, supervisorId])`; indexes on `placementId`, `studentId`, `supervisorId`.

22. **`defense_rooms`** (`DefenseRoom`)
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

23. **`defense_room_members`** (`DefenseRoomMember`)
    - *Supports `FR-DH-06` (Assign Defense Committee to rooms).*
    - **Columns:**
      - `id` (PK, cuid)
      - `roomId` (FK -> `defense_rooms.id`, `onDelete: Cascade`)
      - `evaluatorId` (FK -> `users.id` — `DEFENSE_COMMITTEE` role)
      - `assignedAt` (DateTime, default `now()`)
    - **Constraints:** `@@unique([roomId, evaluatorId])`.

24. **`defense_schedules`** (`DefenseSchedule`)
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

25. **`rubric_criteria`** (`RubricCriterion`)
    - *Dynamic evaluation criteria configured by the department (no hardcoded weights).*
    - **Columns:**
      - `id` (PK, cuid)
      - `name` (String)
      - `description` (Text, nullable)
      - `maxScore` (Float)
      - `orderIndex` (Int)
      - `isActive` (Boolean, default `true`)
      - `createdAt`, `updatedAt`

26. **`defense_evaluations`** (`DefenseEvaluation`)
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

27. **`criterion_scores`** (`CriterionScore`)
    - *Itemized numerical mark per department rubric criterion.*
    - **Columns:**
      - `id` (PK, cuid)
      - `evaluationId` (FK -> `defense_evaluations.id`, `onDelete: Cascade`)
      - `criterionId` (FK -> `rubric_criteria.id`)
      - `scoreAwarded` (Float)
      - `maxScoreSnapshot` (Float — preserves max score at time of grading)
    - **Constraints:** `@@unique([evaluationId, criterionId])`.

---

### 3.9 Messaging, Appeals & Notifications

28. **`conversations`** (`Conversation`) *(Initialized in `schema.prisma`)*
    - *Direct messaging threads between Academic Mentor and Workplace Supervisor.*
    - **Columns:** `id` (PK, cuid), `placementId` (FK -> `placements.id`, nullable), `participantOneId` (FK -> `users.id`), `participantTwoId` (FK -> `users.id`), `lastMessageAt` (DateTime, nullable), `createdAt`, `updatedAt`.
    - **Constraints:** `@@unique([participantOneId, participantTwoId, placementId])`.

29. **`direct_messages`** (`DirectMessage`) *(Initialized in `schema.prisma`)*
    - *Messages inside `Conversation`, tracking unread counts via `isRead`.*
    - **Columns:** `id` (PK, cuid), `conversationId` (FK -> `conversations.id`, `onDelete: Cascade`), `senderId` (FK -> `users.id`), `content` (Text), `isRead` (Boolean, default `false`), `readAt` (DateTime, nullable), `createdAt`.

30. **`appeals`** (`Appeal`)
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

31. **`notifications`** (`Notification`)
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
