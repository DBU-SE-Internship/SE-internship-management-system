# UML Diagrams

## Software Engineering Internship Management System (SEIMS)

**Deliverable:** `docs/design/UML_DIAGRAMS.md` (Issue #683, parent #681)
**Companion documents:** [`SDD.md`](./SDD.md) (#682), [`ARCHITECTURE_DIAGRAMS.md`](./ARCHITECTURE_DIAGRAMS.md) (#684), [`../requirements/SRS.md`](../requirements/SRS.md) (#678)
**Design baseline:** `develop` branch, commit `2dde0ca` (2026-12-13)
**Notation:** UML 2.5 drawn with Mermaid (renders on GitHub). Every diagram is drawn from the code on `develop`. Elements that the SRS requires but that are not built yet are marked *planned* (dashed lines or grey boxes).

---

## Table of Contents

1. [Use Case Diagrams](#1-use-case-diagrams)
2. [Class Diagrams](#2-class-diagrams)
3. [Sequence Diagrams](#3-sequence-diagrams)
4. [State Machine Diagrams](#4-state-machine-diagrams)
5. [Activity Diagrams](#5-activity-diagrams)
6. [Entity-Relationship Diagram](#6-entity-relationship-diagram)

---

## 1. Use Case Diagrams

### 1.1 System Use Case Diagrams

The system use cases are shown in three views, one per group of actors. All use cases shown are implemented on the baseline; remaining gaps (email delivery, the shared notifications module, a few in-memory stores) are listed in §1.2 and in SDD §16–17. UC-01 (log in / log out / change password) applies to every actor.

#### 1.1.1 Administration & Partnership (Department Head, Company Representative)

```mermaid
flowchart LR
    DH(["Department Head"])
    CR(["Company Representative"])
    subgraph SEIMS["SEIMS"]
        direction TB
        UC01["UC-01 Log in / log out /<br/>change password"]
        UC02["UC-02 Provision students,<br/>mentors, companies"]
        UC03["UC-03 Publish & approve<br/>internship opportunities"]
        UC04b["UC-04b Assign mentor to student"]
        UC04c["UC-04c Open application cycle,<br/>run placement matching,<br/>assign placement"]
        UC08a["UC-08a Set up defense rooms,<br/>panels, rubric, schedule"]
        UC08c["UC-08c Review / unlock<br/>defense scores"]
        UC11["UC-11 View & manage attendance"]
        UC06o["UC-06o Oversee report submissions"]
        UC09r["UC-09r Review appeals"]
        UC12["UC-12 Calculate & publish<br/>departmental grades"]
        UC02b["UC-02b Provision supervisors &<br/>assign students to them"]
        UC04e["UC-04e View placed students<br/>& assignment letters"]
        UC10["UC-10 Receive notifications"]
    end
    DH --- UC01
    DH --- UC02
    DH --- UC03
    DH --- UC04b
    DH --- UC04c
    DH --- UC08a
    DH --- UC08c
    DH --- UC11
    DH --- UC06o
    DH --- UC09r
    DH --- UC12
    DH --- UC10
    CR --- UC01
    CR --- UC03
    CR --- UC02b
    CR --- UC04e
    CR --- UC10
```

#### 1.1.2 Internship Execution (Workplace Supervisor, Student)

```mermaid
flowchart LR
    SP(["Workplace Supervisor"])
    ST(["Student"])
    subgraph SEIMS["SEIMS"]
        direction TB
        UC05a["UC-05a Assign, review &<br/>score workplace tasks"]
        UC05c["UC-05c Record daily attendance"]
        UC05d["UC-05d Submit weighted &<br/>monthly evaluation"]
        UC05e["UC-05e Submit final report"]
        UC07r["UC-07 Respond to<br/>supervision visit"]
        UC07b["UC-07b Direct messaging"]
        UC05b["UC-05b Submit task work"]
        UC04a["UC-04a Browse & apply<br/>for opportunities"]
        UC04d["UC-04d View placement &<br/>assignment letter"]
        UC06["UC-06 Submit, edit & resubmit<br/>weekly / final reports"]
        UC09["UC-09 Submit & track appeals"]
        UC12s["UC-12s View published grades"]
        UC10["UC-10 Receive notifications"]
    end
    SP --- UC05a
    SP --- UC05c
    SP --- UC05d
    SP --- UC05e
    SP --- UC07r
    SP --- UC07b
    SP --- UC10
    ST --- UC05b
    ST --- UC04a
    ST --- UC04d
    ST --- UC06
    ST --- UC09
    ST --- UC12s
    ST --- UC10
```

#### 1.1.3 Academic Supervision & Defense (Academic Mentor, Defense Committee)

```mermaid
flowchart LR
    MN(["Academic Mentor"])
    DC(["Defense Committee"])
    subgraph SEIMS["SEIMS"]
        direction TB
        UC07c["UC-07c Monitor student progress"]
        UC07["UC-07 Schedule, reschedule &<br/>complete supervision visits"]
        UC07b["UC-07b Direct messaging"]
        UC06r["UC-06r Review & comment on<br/>student reports"]
        UC12m["UC-12m Submit mentor evaluation"]
        UC10["UC-10 Receive notifications"]
        UC08b["UC-08b Mark candidate attendance<br/>& score defense rubric"]
        UC08d["UC-08d View assigned rooms<br/>& candidate deliverables"]
    end
    MN --- UC07c
    MN --- UC07
    MN --- UC07b
    MN --- UC06r
    MN --- UC12m
    MN --- UC10
    MN -- "if assigned to a panel" --- UC08b
    MN -- "if assigned to a panel" --- UC08d
    DC --- UC08b
    DC --- UC08d
```

### 1.2 Use Case Summary

| ID | Use case | Primary actor(s) | Backend module | Status |
| :--- | :--- | :--- | :--- | :--- |
| UC-01 | Log in / log out / change password | All | `auth` | Implemented |
| UC-02 | Provision students, mentors, companies | DH | `users` | Implemented |
| UC-02b | Provision supervisors & assign students | CR | `companies` (via `users`) | Implemented |
| UC-03 | Publish & approve opportunities (capacities, selection criteria) | CR, DH | `companies`, `department-head` (capacities) | Implemented |
| UC-04a | Browse & apply | ST | `student`, `companies` (approved capacities) | Implemented (résumé uploads in memory) |
| UC-04b | Assign mentor | DH | `department-head` | Implemented |
| UC-04c | Application cycle, placement runs, manual placement | DH | `department-head` | Implemented |
| UC-04d | View placement & letter | ST | `student` | Implemented |
| UC-04e | View placed students & letters | CR | `companies` | Implemented (placement history/notifications on finalization Partial, SDD D-16) |
| UC-05a–e | Tasks, submissions, attendance, evaluation, final report | SP, ST | `supervisor` | Implemented |
| UC-06 | Weekly/final reports: submit, edit, resubmit | ST | `student` | Implemented |
| UC-06r | Review and comment on reports | MN | `mentor` | Implemented |
| UC-06o | Report submission oversight & archive | DH | `department-head` | Implemented |
| UC-07 | Supervision visits | MN, SP | `mentor`, `supervisor` | Implemented |
| UC-07b | Direct messaging | MN, SP | `mentor`, `supervisor` | Implemented |
| UC-07c | Monitor progress | MN | `mentor`, `supervisor` | Partial (feedback and info requests in memory) |
| UC-08a–d | Defense setup, scoring, unlock, panel view | DH, DC, MN | `department-head`, `defense-committee` | Implemented |
| UC-09 | Submit & track appeals | ST | `student` | Implemented |
| UC-09r | Review appeals | DH | `department-head` | Implemented |
| UC-10 | In-app notifications | All except DC | `student`, `mentor`, `supervisor`, `department-head`, `companies` (per role) | Implemented (email and shared `notifications` module Planned) |
| UC-11 | View & manage attendance | DH | `supervisor` (DH route), `department-head` | Implemented |
| UC-12 | Calculate & publish departmental grades | DH | `grading` | Implemented |
| UC-12m | Submit mentor evaluation | MN | `grading` | Implemented |
| UC-12s | View published grades | ST | `student` | Implemented |

---

## 2. Class Diagrams

### 2.1 Domain Model — Identity, Organisation & Placement

```mermaid
classDiagram
    direction LR
    class User {
        +String id
        +String name
        +String email
        +String identifier
        +Role role
        +PortalType portalType
        +UserStatus status
        +String phoneNumber
        +String companyId
        +String createdById
        +DateTime accessExpiresAt
    }
    class Session {
        +String id
        +String token
        +DateTime expiresAt
        +String ipAddress
        +String userAgent
    }
    class Account {
        +String id
        +String providerId
        +String password
    }
    class Verification {
        +String identifier
        +String value
        +DateTime expiresAt
    }
    class StudentProfile {
        +String studentId
        +String firstName
        +String lastName
        +Gender gender
        +Department department
        +Program program
        +String batch
        +EnrollmentStatus enrollmentStatus
        +Float cgpa
    }
    class MentorProfile {
        +AcademicTitle title
        +String firstName
        +String lastName
        +Boolean capacityEnabled
        +Int maximumStudents
    }
    class StudentMentorAssignment {
        +StudentMentorAssignmentStatus status
        +DateTime assignedAt
        +DateTime endedAt
    }
    class Company {
        +String name
        +String industrySector
        +String address
        +String tinNumber
        +String website
        +PartnershipStatus partnershipStatus
    }
    class CompanyCapacity {
        +String title
        +String specialization
        +InternshipType internshipType
        +String academicYear
        +Int totalSlots
        +Int remainingSlots
        +Int maleCapacity
        +Int femaleCapacity
        +Float minimumGpa
        +String[] requiredSkills
        +DateTime applicationDeadline
        +CapacityStatus status
        +DateTime approvedAt
    }
    class Placement {
        +String academicYear
        +DateTime startDate
        +DateTime endDate
        +PlacementStatus status
        +String assignmentLetterUrl
    }
    class CompanyRepProfile {
        +String firstName
        +String lastName
        +String jobTitle
        +DateTime activatedAt
    }
    class IndustrySupervisorProfile {
        +String fullName
        +String corporateEmail
        +String technicalPosition
        +SupervisorServiceStatus serviceStatus
    }
    class InternshipApplication {
        +Int priority
        +String preferredLocation
        +String[] skills
        +Float cgpaSnapshot
        +InternshipApplicationStatus status
        +DateTime reviewedAt
    }
    class InternshipApplicationCycleSetting {
        +String id = global
        +Boolean isOpen
        +String[] eligibleBatches
    }
    class PlacementRun {
        +String academicYear
        +PlacementRunStatus status
        +Json provisionalResults
        +PlacementRunReviewStatus reviewStatus
        +Json finalizedResults
        +DateTime finalizedAt
    }
    class PlacementHistory {
        +String eventType
        +PlacementStatus previousStatus
        +PlacementStatus newStatus
    }
    class StudentSupervisorAssignment {
        +String academicYear
        +String technicalArea
        +StudentSupervisorAssignmentStatus status
        +String reassignmentReason
        +DateTime assignedAt
    }

    User "1" *-- "0..*" Session
    User "1" *-- "0..*" Account
    User "1" *-- "0..1" StudentProfile
    User "1" *-- "0..1" MentorProfile
    User "0..1" --> "0..*" User : provisioned (createdBy)
    Company "0..1" o-- "0..*" User : members (CR, SP)
    User "0..1" --> "0..*" Company : registered
    Company "1" *-- "0..*" CompanyCapacity : publishes
    User "1" --> "0..*" CompanyCapacity : created / published / approved
    StudentMentorAssignment "0..*" --> "1" User : student
    StudentMentorAssignment "0..*" --> "1" User : mentor
    StudentMentorAssignment "0..*" --> "1" User : assignedBy
    Placement "0..*" --> "1" User : student
    Placement "0..*" --> "0..1" User : mentor
    Placement "0..*" --> "0..1" User : supervisor
    Placement "0..*" --> "1" User : assignedBy
    Company "1" --> "0..*" Placement : hosts
    User "1" *-- "0..1" CompanyRepProfile
    User "1" *-- "0..1" IndustrySupervisorProfile
    Company "1" *-- "0..*" IndustrySupervisorProfile : provisions
    InternshipApplication "0..*" --> "1" User : student
    InternshipApplication "0..*" --> "1" CompanyCapacity : one per student
    Placement "0..1" --> "0..1" InternshipApplication : from
    Placement "0..*" --> "0..1" CompanyCapacity : fills
    PlacementRun "0..*" --> "1" User : createdBy / reviewedBy
    Placement "1" *-- "0..*" PlacementHistory
    Placement "1" *-- "0..*" StudentSupervisorAssignment
    StudentSupervisorAssignment "0..*" --> "0..1" IndustrySupervisorProfile
```

### 2.2 Domain Model — Internship Execution, Messaging & Defense

```mermaid
classDiagram
    direction LR
    class Placement
    class User
    class SupervisorProject {
        +String title
        +String description
    }
    class SupervisorTask {
        +SupervisorTaskType taskType
        +String projectName
        +String title
        +String instructions
        +Float maxScore
        +DateTime dueDate
        +String attachmentUrl
        +SupervisorTaskStatus status
        +String cancelReason
    }
    class TaskSubmission {
        +Int version
        +String submissionText
        +String attachmentUrl
        +String repositoryUrl
        +String liveDemoUrl
        +SubmissionReviewStatus status
        +String supervisorFeedback
        +DateTime submittedAt
    }
    class TaskEvaluation {
        +Float awardedScore
        +String feedback
    }
    class Attendance {
        +Date date
        +AttendanceStatus status
        +String remark
    }
    class SupervisorEvaluation {
        +Float finalProjectWeight
        +Float dailyContributionsWeight
        +Float attendanceWeight
        +Float finalProjectScore
        +Float dailyContributionsScore
        +Float attendanceScore
        +Float totalMaxScore
        +Float totalAwardedScore
        +Float percentage
        +EvaluationStatus status
    }
    class SupervisorFinalReport {
        +String completionSummary
        +String strengths
        +String recommendation
        +FinalReportStatus status
    }
    class SupervisionVisit {
        +DateTime scheduledAt
        +String purpose
        +String location
        +SupervisionVisitStatus status
        +DateTime proposedRescheduleAt
        +String observations
        +String recommendations
    }
    class Conversation {
        +DateTime lastMessageAt
    }
    class DirectMessage {
        +String content
        +Boolean isRead
        +DateTime editedAt
        +DateTime deletedForAllAt
        +String attachmentUrl
    }
    class DefenseRoom {
        +String name
        +String buildingLocation
        +DateTime date
        +String sessionWindow
    }
    class DefensePanelMember {
        +DefensePanelRole panelRole
        +DateTime accessExpiresAt
    }
    class DefenseSchedule {
        +String projectTitle
        +DateTime scheduledStartTime
        +DateTime scheduledEndTime
        +DefenseScheduleStatus status
    }
    class DefenseRubricCriterion {
        +String name
        +Float maxScore
        +Int displayOrder
        +Boolean isActive
    }
    class DefenseEvaluation {
        +Float totalScore
        +String remarks
        +Boolean isFinalized
        +DateTime submittedAt
    }
    class DefenseEvaluationScore {
        +Float score
    }

    User "1" *-- "0..*" SupervisorProject : owns
    Placement "1" *-- "0..*" SupervisorTask
    SupervisorTask "1" *-- "0..*" TaskSubmission : versions
    SupervisorTask "1" *-- "0..1" TaskEvaluation
    Placement "1" *-- "0..*" Attendance : one per date
    Placement "1" *-- "0..*" SupervisorEvaluation
    Placement "1" *-- "0..1" SupervisorFinalReport
    Placement "1" *-- "0..*" SupervisionVisit
    Placement "0..1" o-- "0..*" Conversation
    Conversation "0..*" --> "2" User : participants
    Conversation "1" *-- "0..*" DirectMessage
    DirectMessage "0..*" --> "0..1" DirectMessage : replyTo
    DefenseRoom "1" *-- "0..*" DefensePanelMember
    DefensePanelMember "0..*" --> "1" User
    DefenseRoom "1" *-- "0..*" DefenseSchedule
    DefenseSchedule "0..*" --> "1" User : student
    DefenseSchedule "1" *-- "0..*" DefenseEvaluation
    DefenseEvaluation "0..*" --> "1" User : evaluator
    DefenseEvaluation "1" *-- "0..*" DefenseEvaluationScore
    DefenseEvaluationScore "0..*" --> "1" DefenseRubricCriterion
```

### 2.3 Enumerations

```mermaid
classDiagram
    direction LR
    class Role {
        <<enumeration>>
        DEPARTMENT_HEAD
        STUDENT
        MENTOR
        COMPANY_REP
        SUPERVISOR
        DEFENSE_COMMITTEE
    }
    class PortalType {
        <<enumeration>>
        INSIDER
        OUTSIDER
    }
    class UserStatus {
        <<enumeration>>
        ACTIVE
        INACTIVE
        PENDING_PASSWORD_CHANGE
    }
    class CapacityStatus {
        <<enumeration>>
        DRAFT
        SUBMITTED
        APPROVED
        REVISION_REQUESTED
        CLOSED
    }
    class PlacementStatus {
        <<enumeration>>
        ASSIGNED
        ACTIVE
        COMPLETED
        TERMINATED
    }
    class SupervisorTaskStatus {
        <<enumeration>>
        ASSIGNED
        SUBMITTED
        REVIEWED
        RETURNED
        CANCELLED
    }
    class AttendanceStatus {
        <<enumeration>>
        PRESENT
        ABSENT
        LATE
        EXCUSED
    }
    class SupervisionVisitStatus {
        <<enumeration>>
        SCHEDULED
        CONFIRMED
        RESCHEDULE_REQUESTED
        COMPLETED
        CANCELLED
    }
    class DefenseScheduleStatus {
        <<enumeration>>
        SCHEDULED
        IN_PROGRESS
        EVALUATED
        ABSENT
        RESCHEDULED
    }
    class DefensePanelRole {
        <<enumeration>>
        CHAIR
        MEMBER
        SECRETARY
    }
    class InternshipApplicationStatus {
        <<enumeration>>
        PENDING
        APPROVED
        REJECTED
        WITHDRAWN
    }
    class PlacementRunStatus {
        <<enumeration>>
        PENDING
        RUNNING
        COMPLETED
        FAILED
        FINALIZED
    }
    class ReportType {
        <<enumeration>>
        WEEKLY
        FINAL
    }
    class ReportStatus {
        <<enumeration>>
        SUBMITTED
        REVISION_REQUESTED
        APPROVED
    }
    class AppealStatus {
        <<enumeration>>
        OPEN
        UNDER_REVIEW
        RESOLVED
        DISMISSED
    }
    class NotificationType {
        <<enumeration>>
        PLACEMENT
        REPORT
        TASK
        DEFENSE
        APPEAL
        SYSTEM
    }
```

Other enums in `schema.prisma` (45 in total): `PartnershipStatus`, `Gender`, `Department`, `Program`, `EnrollmentStatus`, `InternshipType`, `AcademicTitle`, `CompanyVerificationStatus`, `CompanyAuditAction`, `Semester`, `CapacityHistoryAction`, `CriteriaRequirementType`, `WorkModality`, `AllocationPreferenceType`, `PolicyAuthorizationStatus`, `CriteriaChangeSection`, `CriteriaChangeAction`, `PlacementRunReviewStatus`, `StudentMentorAssignmentStatus`, `SupervisorTaskType`, `SubmissionReviewStatus`, `SupervisorServiceStatus`, `StudentSupervisorAssignmentStatus`, `SupervisorAssignmentNotificationEvent`, `EvaluationStatus`, `FinalReportStatus`, `TaskType`, `TaskStatus`, `AppealCategory`.

### 2.4 Design Class Diagram — Backend Shared Kernel

```mermaid
classDiagram
    direction LR
    class AppError {
        +number statusCode
        +string code
        +ApiErrorDetail[] details
        +boolean isOperational
        +AppError(message, statusCode, code, details)
    }
    class Error
    Error <|-- AppError

    class ApiResponse {
        <<utility>>
        +success(res, data, message, statusCode)$ Response
        +created(res, data, message)$ Response
        +paginated(res, data, pagination, statusCode)$ Response
        +error(res, statusCode, code, message, details)$ Response
    }

    class AuthMiddleware {
        <<module>>
        +authenticateSession(req, res, next) Promise
        +requireActiveAccount(req, res, next) void
    }
    class RbacMiddleware {
        <<module>>
        +requireRole(allowedRoles) RequestHandler
        +requirePortal(portalType) RequestHandler
    }
    class CompanyAccessMiddleware {
        <<module>>
        +requireCompanyAccess(req, res, next) void
    }
    class ValidateMiddleware {
        <<module>>
        +validate(schemas) RequestHandler
    }
    class RateLimiter {
        <<module>>
        -Map store
        +createRateLimiter(options) RequestHandler
        +loginRateLimiter RequestHandler
    }
    class ErrorHandler {
        <<module>>
        +errorHandler(err, req, res, next) Response
        +notFoundHandler(req, res) Response
    }
    class BetterAuth {
        <<singleton>>
        +handler
        +api.getSession(headers)
        +api.signInEmail(body, headers)
        +api.signOut(headers)
        +api.changePassword(body, headers)
    }
    class PrismaClient {
        <<singleton>>
    }
    class NotificationsUtil {
        <<module shared/utils/notifications>>
        +NOTIFICATION_EVENT_ACTION_ROUTES
        +publishNotification(event) Promise
    }
    class Env {
        <<singleton>>
        +PORT
        +NODE_ENV
        +DATABASE_URL
        +BETTER_AUTH_SECRET
        +BETTER_AUTH_URL
        +CLIENT_URL
    }

    AuthMiddleware ..> BetterAuth : getSession
    AuthMiddleware ..> AppError : throws
    RbacMiddleware ..> AppError : throws
    CompanyAccessMiddleware ..> AppError : throws
    ErrorHandler ..> ApiResponse : formats
    ErrorHandler ..> AppError : maps
    RateLimiter ..> ApiResponse : 429
    BetterAuth ..> PrismaClient : prismaAdapter
    BetterAuth ..> Env
    NotificationsUtil ..> PrismaClient : notifications
```

### 2.5 Design Class Diagram — Supervisor Module (reference layering)

Shows Controller → Service → Repository with Dependency Inversion, plus the State, Strategy and Observer policy objects.

```mermaid
classDiagram
    direction TB
    class TasksController {
        <<controller>>
    }
    class SupervisorTasksService {
        -ISupervisorTaskRepository taskRepo
        +listSupervisorTasks(supervisorId, query)
        +createTask(supervisorId, dto)
        +updateTask(supervisorId, taskId, dto)
        +cancelTask(supervisorId, taskId, dto)
        +deleteTask(supervisorId, taskId)
        +reviewTaskSubmission(supervisorId, taskId, dto)
        +submitTaskByStudent(studentId, taskId, dto)
        +saveUploadedAttachment(input)
    }
    class ISupervisorTaskRepository {
        <<interface>>
        +findSubmissionsByTaskIds(ids)
        +findPlacementEvaluationSummary(placementId)
        +updateSubmissionReview(id, status, feedback, reviewerId)
        +upsertTaskEvaluation(input)
        +updateTask(id, data)
    }
    class PrismaSupervisorTaskRepository {
        <<repository>>
    }
    class TASK_STATE_POLICY {
        <<State>>
        +assertCanEditTask(task, evalSummary)
        +assertCanHardDeleteTask(count, evaluation, evalSummary)
        +assertCanCancelTask(task, evalSummary)
        +assertCanStudentSubmitTask(task)
        +assertCanReviewTask(task, count, evalSummary)
        +assertValidAwardedScore(score, maxScore)
    }

    class EvaluationsController {
        <<controller>>
    }
    class SupervisorEvaluationsService {
        -ISupervisorEvaluationRepository repo
        +listEvaluations(supervisorId, query)
        +getStudentEvaluationPreview(supervisorId, studentId)
        +saveEvaluationDraft(supervisorId, studentId, dto)
        +submitStudentEvaluation(supervisorId, studentId, dto)
        +getStudentVisibleEvaluation(studentId)
    }
    class ISupervisorEvaluationRepository {
        <<interface>>
    }
    class WEIGHTED_EVALUATION_POLICY {
        <<Strategy>>
        +resolveConfiguration(input, existing) ResolvedEvaluationConfig
        +calculate(tasks, attendance, config) ComputedWeightedEvaluation
        +getSubmitBlockReason(status, computed) string
        +assertCanSaveDraft(status)
        +assertCanSubmit(status, computed)
    }

    class AttendanceController {
        <<controller>>
    }
    class SupervisorAttendanceService {
        -IAttendanceRepository repo
        +getDailyRollCallSheet(supervisorId, query)
        +recordDailyAttendance(supervisorId, dto)
        +updateAttendanceRecord(supervisorId, id, dto)
        +getAttendanceSummaries(supervisorId)
        +getMentorStudentProgress(mentorId, studentId)
        +getDepartmentHeadFlaggedAttendance()
    }
    class IAttendanceRepository {
        <<interface>>
    }
    class ATTENDANCE_POLICY {
        <<policy>>
        +assertValidAttendanceDate(date)
        +assertMutable(placementStatus, evaluationStatus)
        +countStrictAbsentDays(records)
        +summarize(records)
    }
    class SupervisorAttendanceEventBus {
        <<Observer subject / singleton>>
        -Set listeners
        +subscribe(listener) unsubscribe
        +emit(event)
    }
    class SupervisorNotificationEventBus {
        <<Observer subscriber + subject / singleton>>
        +subscribe(listener) unsubscribe
        +emit(event)
        +getRecentEvents(supervisorId)
    }
    class NotificationSseClients {
        <<SSE clients>>
        +pushNotificationNewEvent()
    }

    class VisitsController {
        <<controller>>
    }
    class VISIT_STATE_POLICY {
        <<State>>
        +canRespond(status) boolean
        +assertRespondable(status)
        +validateDecision(input, now) ValidatedVisitDecision
    }

    class PrismaClient {
        <<singleton>>
    }

    TasksController --> SupervisorTasksService
    SupervisorTasksService --> ISupervisorTaskRepository
    ISupervisorTaskRepository <|.. PrismaSupervisorTaskRepository
    SupervisorTasksService ..> TASK_STATE_POLICY : uses
    PrismaSupervisorTaskRepository ..> PrismaClient

    EvaluationsController --> SupervisorEvaluationsService
    SupervisorEvaluationsService --> ISupervisorEvaluationRepository
    SupervisorEvaluationsService ..> WEIGHTED_EVALUATION_POLICY : uses

    AttendanceController --> SupervisorAttendanceService
    SupervisorAttendanceService --> IAttendanceRepository
    SupervisorAttendanceService ..> ATTENDANCE_POLICY
    SupervisorAttendanceService ..> SupervisorAttendanceEventBus : emit
    SupervisorNotificationEventBus ..> SupervisorAttendanceEventBus : subscribe
    SupervisorTasksService ..> SupervisorNotificationEventBus : emit
    SupervisorEvaluationsService ..> SupervisorNotificationEventBus : emit
    SupervisorNotificationEventBus ..> NotificationSseClients : push

    VisitsController ..> VISIT_STATE_POLICY
```

### 2.6 Design Class Diagram — Frontend Feature Slice

```mermaid
classDiagram
    direction LR
    class SupervisorTasksPage {
        <<page app/(dashboard)/supervisor/tasks>>
    }
    class TasksListTable {
        <<component>>
    }
    class useSupervisorTasks {
        <<hook>>
        +tasks
        +pagination
        +isLoading
        +error
        +refresh()
        +setSearch()
        +setStatusFilter()
        +setPage()
    }
    class supervisorApi {
        <<feature api>>
        +fetchSupervisorTasks(params)
        +createSupervisorTask(payload)
        +reviewSupervisorTask(id, payload)
        +submitSupervisorEvaluation(studentId, payload)
        +recordSupervisorAttendance(payload)
    }
    class apiClient {
        <<lib>>
        +apiClient(endpoint, options) Promise
    }
    class authClient {
        <<lib>>
        +useSession()
        +signIn
        +signOut
    }
    class RoleGuard {
        <<component>>
        +allowedRoles
        +fallback
    }
    class ApiResponse_T {
        <<type>>
        +success
        +data
        +pagination
    }
    SupervisorTasksPage --> TasksListTable
    TasksListTable --> useSupervisorTasks
    useSupervisorTasks --> supervisorApi
    supervisorApi --> apiClient
    apiClient ..> ApiResponse_T
    RoleGuard ..> authClient
```

### 2.7 Domain Model — Reports, Academic Tasks, Grading, Appeals & Notifications

Added since the previous baseline (`ecb0296`). File contents (`ReportFile`, `AppealEvidenceFile`) are stored as `Bytes` in PostgreSQL.

```mermaid
classDiagram
    direction LR
    class Placement
    class User
    class Report {
        +ReportType reportType
        +Int weekNumber
        +String title
        +String summary
        +DateTime weekStartDate
        +DateTime weekEndDate
        +ReportStatus status
        +Int currentVersion
        +DateTime submittedAt
    }
    class ReportVersion {
        +Int versionNumber
        +String title
        +String summary
        +DateTime submittedAt
    }
    class ReportComment {
        +String comment
        +DateTime createdAt
    }
    class ReportFile {
        +String originalName
        +String mimeType
        +Int sizeBytes
        +Bytes content
    }
    class Task {
        +TaskType taskType
        +String title
        +DateTime dueDate
        +TaskStatus status
        +Boolean requiresArtifact
        +String studentNote
    }
    class MentorEvaluation {
        +Float awardedScore
        +Float maxScore
        +String comment
        +EvaluationStatus status
        +DateTime submittedAt
    }
    class GradingWeightConfig {
        +String academicYear
        +Float supervisorWeight
        +Float mentorWeight
        +Float defenseWeight
        +Boolean isActive
    }
    class DepartmentalGrade {
        +Float supervisorScore
        +Float mentorScore
        +Float defenseScore
        +Float totalScore
        +String letterGrade
        +Boolean isPublished
        +DateTime publishedAt
    }
    class Appeal {
        +AppealCategory category
        +String subject
        +String description
        +AppealStatus status
        +String resolutionNote
        +DateTime resolvedAt
    }
    class AppealEvidenceFile {
        +String originalName
        +String mimeType
        +Int sizeBytes
        +Bytes content
    }
    class Notification {
        +String title
        +String message
        +NotificationType type
        +String entityType
        +String entityId
        +Boolean isRead
    }
    class StudentDismissedNotification {
        +String entityType
        +String entityId
        +DateTime dismissedAt
    }

    Placement "1" *-- "0..*" Report
    Report "0..*" --> "1" User : student
    Report "1" *-- "1..*" ReportVersion : versions
    Report "1" *-- "0..*" ReportComment
    ReportComment "0..*" --> "1" User : author
    ReportFile "0..*" --> "1" User : uploadedBy student
    Placement "1" *-- "0..*" Task
    Task "0..*" --> "1" User : assignedBy
    Placement "1" *-- "0..1" MentorEvaluation
    MentorEvaluation "0..*" --> "1" User : mentor
    Placement "1" *-- "0..1" DepartmentalGrade
    DepartmentalGrade "0..*" --> "0..1" User : publishedBy
    GradingWeightConfig "0..*" --> "0..1" User : updatedBy
    Appeal "0..*" --> "1" User : student
    Appeal "0..*" --> "0..1" User : reviewedBy
    Appeal "0..*" --> "0..1" AppealEvidenceFile
    Notification "0..*" --> "1" User : recipient
    StudentDismissedNotification "0..*" --> "1" User : recipient
```

---

## 3. Sequence Diagrams

### 3.1 Portal Login (AUTH-FR-01)

```mermaid
sequenceDiagram
    autonumber
    actor U as User
    participant UI as LoginForm (client)
    participant API as Express /api/portal-auth
    participant RL as loginRateLimiter
    participant V as validate(portalLoginSchema)
    participant S as auth.service
    participant DB as Prisma / PostgreSQL
    participant BA as Better Auth

    U->>UI: email + password
    UI->>API: POST /login (credentials include)
    API->>RL: check IP quota
    alt quota exceeded
        RL-->>UI: 429 TOO_MANY_REQUESTS
    end
    RL->>V: next()
    V->>S: login(dto, headers)
    S->>DB: findUnique user by email
    alt user not found
        S-->>UI: 401 Invalid email or password
    else accessExpiresAt passed
        S->>DB: update status = INACTIVE
        S-->>UI: 403 access period expired
    else status INACTIVE
        S-->>UI: 403 account inactive
    else
        S->>BA: signInEmail(email, password)
        BA->>DB: verify Account.password, create Session
        alt wrong password
            BA-->>S: not ok
            S-->>UI: 401 Invalid email or password
        else ok
            BA-->>S: Set-Cookie session_token
            S-->>API: user, redirectTo, cookies
            API-->>UI: 200 envelope + Set-Cookie
            UI->>U: redirect to /change-password (pending) or role dashboard
        end
    end
```

### 3.2 First-Login Password Change (AUTH-FR-06)

```mermaid
sequenceDiagram
    autonumber
    actor U as User (PENDING_PASSWORD_CHANGE)
    participant UI as ChangePasswordForm
    participant API as /api/portal-auth/change-password
    participant MW as authenticateSession
    participant S as auth.service
    participant BA as Better Auth
    participant DB as PostgreSQL

    U->>UI: current + new password
    UI->>API: POST (cookie)
    API->>MW: resolve session
    MW->>BA: getSession(headers)
    BA-->>MW: user, session
    MW->>S: changeUserPassword(userId, role, dto)
    S->>BA: changePassword(revokeOtherSessions = true)
    alt current password wrong
        S-->>UI: 400 VALIDATION_ERROR
    else ok
        S->>DB: user.status = ACTIVE
        S-->>UI: 200 redirectTo role dashboard + Set-Cookie
    end
```

### 3.3 Department Head Provisions a Student (AUTH-FR-03)

```mermaid
sequenceDiagram
    autonumber
    actor DH as Department Head
    participant UI as StudentRegistrationForm
    participant R as /api/users/students
    participant G as authenticateSession + requireRole(DH)
    participant V as validate(registerStudentSchema)
    participant S as users.service
    participant DB as PostgreSQL

    DH->>UI: student details
    UI->>R: POST /students
    R->>G: check session & role
    G->>V: validate body
    V->>S: provisionStudent(dto, dh.id)
    S->>DB: find user by email or studentId
    alt duplicate
        S-->>UI: 409 CONFLICT
    else unique
        S->>S: hashPassword(temporary password)
        S->>DB: BEGIN transaction
        S->>DB: create User (STUDENT, INSIDER, PENDING_PASSWORD_CHANGE, createdById)
        S->>DB: create Account (credential, password hash)
        S->>DB: create StudentProfile
        S->>DB: COMMIT
        S-->>UI: 201 provisioned account + temporary password
    end
    Note over S: Email delivery of credentials is planned (SDD D-14)
```

### 3.4 Publish & Approve an Internship Opportunity (UC-03)

```mermaid
sequenceDiagram
    autonumber
    actor CR as Company Rep
    actor DH as Department Head
    participant R as /api/companies/:companyId/opportunities
    participant G as authenticateSession + requireRole(DH, CR)
    participant CA as requireCompanyAccess
    participant S as company-capacities.service
    participant DB as PostgreSQL

    CR->>R: POST action = PUBLISH
    R->>G: session & role
    G->>CA: CR.companyId == :companyId ?
    alt other company
        CA-->>CR: 403 FORBIDDEN
    end
    CA->>S: createCompanyCapacity(companyId, user, dto)
    S->>DB: company.partnershipStatus == ACTIVE ?
    S->>DB: insert CompanyCapacity status = SUBMITTED, publishedById
    S-->>CR: 201 opportunity

    DH->>R: PATCH /:opportunityId/status { status APPROVED }
    R->>G: requireRole(DH) + requirePortal(INSIDER)
    G->>S: updateCompanyCapacityStatus(...)
    S->>DB: read current status
    S->>DB: updateMany where id and status = current (optimistic lock)
    alt count != 1
        S-->>DH: 409 status changed concurrently
    else updated
        S->>DB: set approvedById, approvedAt
        S-->>DH: 200 opportunity APPROVED
    end
```

Since the `companies` module was added, the CR portal uses its own routes for the same workflow: `POST /api/companies/me/capacities` (draft or submit, with selection criteria under `/me/capacities/:id/criteria/*`), `POST /me/capacities/:id/submit` or `/resubmit`, and the DH decides with `PATCH /api/companies/capacities/:id/review` (`APPROVED` or `REVISION_REQUESTED`). The transitions are shown in §4.2.

### 3.5 Student Submits Task Work and Supervisor Reviews It (FR-SP 3.x)

```mermaid
sequenceDiagram
    autonumber
    actor ST as Student
    actor SP as Supervisor
    participant SR as /api/supervisor/student/tasks
    participant TR as /api/supervisor/tasks
    participant SVC as SupervisorTasksService
    participant POL as TASK_STATE_POLICY
    participant REPO as TaskRepository
    participant FS as server/uploads/supervisor
    participant DB as PostgreSQL

    opt attach a file
        ST->>SR: POST /tasks/attachments (raw body, x-file-name)
        SR->>FS: save file (max 5 MB)
        SR-->>ST: attachment id
    end
    ST->>SR: POST /tasks/:taskId/submissions
    SR->>SVC: submitTaskByStudent(studentId, taskId, dto)
    SVC->>REPO: load task + evaluation summary
    SVC->>POL: assertEvaluationMutable, assertCanStudentSubmitTask
    SVC->>REPO: create TaskSubmission (version n+1, PENDING_REVIEW)
    SVC->>REPO: task.status = SUBMITTED
    REPO->>DB: write
    SVC-->>ST: 201

    SP->>TR: PATCH /:taskId/review { decision, awardedScore, feedback }
    TR->>SVC: reviewTaskSubmission(supervisorId, taskId, dto)
    SVC->>REPO: findSubmissionsByTaskIds, findPlacementEvaluationSummary
    SVC->>POL: assertCanReviewTask(task, submissions, summary)
    alt decision RETURNED
        SVC->>REPO: latest submission RETURNED + feedback
        SVC->>REPO: task.status = RETURNED
    else approve
        SVC->>POL: assertValidAwardedScore(score, maxScore)
        SVC->>REPO: latest submission APPROVED
        SVC->>REPO: upsert TaskEvaluation(awardedScore)
        SVC->>REPO: task.status = REVIEWED
    end
    REPO->>DB: write
    SVC-->>SP: 200 task detail
```

### 3.6 Supervisor Submits the Weighted Final Evaluation (FR-SP 4.x)

```mermaid
sequenceDiagram
    autonumber
    actor SP as Supervisor
    participant R as /api/supervisor/evaluations/:studentId/submit
    participant SVC as SupervisorEvaluationsService
    participant STRAT as WEIGHTED_EVALUATION_POLICY
    participant REPO as EvaluationRepository
    participant DB as PostgreSQL

    SP->>R: POST { weights?, direct scores?, comment }
    R->>SVC: submitStudentEvaluation(supervisorId, studentId, dto)
    SVC->>REPO: placement for (supervisor, student)
    SVC->>REPO: tasks, attendance, existing evaluation
    SVC->>STRAT: resolveConfiguration(dto, existing)
    alt weights invalid or sum != 100
        STRAT-->>SP: 422 VALIDATION_ERROR
    end
    SVC->>STRAT: calculate(tasks, attendance, config)
    STRAT-->>SVC: components + totalPercentage
    SVC->>STRAT: assertCanSubmit(status, computed)
    alt already SUBMITTED
        STRAT-->>SP: 409 CONFLICT locked
    else nothing to grade
        STRAT-->>SP: 422 VALIDATION_ERROR
    end
    SVC->>REPO: upsert SupervisorEvaluation status = SUBMITTED, percentage
    REPO->>DB: write
    SVC-->>SP: 200 evaluation (locked)
```

### 3.7 Attendance Recording and Absence Threshold (FR-SP 5.x) — Observer

```mermaid
sequenceDiagram
    autonumber
    actor SP as Supervisor
    participant R as /api/supervisor/attendance
    participant SVC as SupervisorAttendanceService
    participant REPO as AttendanceRepository
    participant POL as attendance.policy
    participant BUS as supervisorAttendanceEventBus
    participant SUB as supervisorNotificationEventBus
    actor DH as Department Head
    actor MN as Mentor

    SP->>R: POST { date, entries[] (studentId, status, remark) } or single entry
    R->>SVC: recordDailyAttendance(supervisorId, dto)
    SVC->>POL: assertValidAttendanceDate, assertMutable (placement / evaluation not locked)
    SVC->>REPO: read existing records (before)
    SVC->>REPO: upsertAttendanceBatch (unique placementId + date)
    loop each saved record
        SVC->>POL: countStrictAbsentDays(before), countStrictAbsentDays(after)
        SVC->>BUS: emit(event: ATTENDANCE_RECORDED or ATTENDANCE_WARNING_5_ABSENT)
        BUS-->>SUB: notify subscriber (absence warnings)
        SUB-->>SP: SSE notification:new on /api/supervisor/notifications/stream
    end
    SVC-->>SP: 201 saved records + triggered warnings
    DH->>R: GET /api/supervisor/department-head/attendance/flagged
    R-->>DH: students with >= 5 ABSENT days
    MN->>R: GET /api/supervisor/mentor/students/:id/progress
    R-->>MN: read-only attendance & task progress
```

### 3.8 Supervision Visit Scheduling and Response (FR-MN 7.x, FR-SP 8.x)

```mermaid
sequenceDiagram
    autonumber
    actor MN as Mentor
    actor SP as Supervisor
    participant MR as /api/mentor/visits
    participant MS as mentor.service
    participant SR as /api/supervisor/visits
    participant SS as SupervisorVisitsService
    participant VP as VISIT_STATE_POLICY
    participant DB as PostgreSQL

    MN->>MR: POST { studentId, scheduledAt, purpose, location }
    MR->>MS: createSupervisionVisit(mentorId, dto)
    MS->>DB: insert SupervisionVisit status = SCHEDULED
    MS-->>MN: 201

    SP->>SR: GET /
    SR-->>SP: visits for my placements
    SP->>SR: PATCH /:visitId/respond { decision, note, proposedRescheduleAt }
    SR->>SS: respondToVisit(supervisorId, visitId, dto)
    SS->>VP: assertRespondable(current status)
    SS->>VP: validateDecision(input, now)
    alt proposed time missing or in the past
        VP-->>SP: 400 / 422
    end
    SS->>DB: status = CONFIRMED or RESCHEDULE_REQUESTED, respondedAt
    SS-->>SP: 200

    alt reschedule needed
        MN->>MR: PATCH /:visitId { action RESCHEDULE, scheduledAt }
        MS->>DB: status = SCHEDULED, clear proposedRescheduleAt
    else cancel
        MN->>MR: PATCH /:visitId { action CANCEL }
        MS->>DB: status = CANCELLED
    else visit done
        MN->>MR: PATCH /:visitId/complete { observations, recommendations }
        MS->>DB: requires CONFIRMED, then status = COMPLETED
    end
```

### 3.9 Defense Evaluation by a Panel Member (DC-FR-04…06)

```mermaid
sequenceDiagram
    autonumber
    actor PM as Panel member (DC or Mentor)
    participant R as /api/defense-committee
    participant S as defense-committee.service
    participant DB as PostgreSQL
    actor DH as Department Head

    PM->>R: PATCH /schedules/:id/attendance { PRESENT }
    R->>S: updateCandidateAttendance
    S->>DB: assertRoomAccess (panel member of room)
    S->>DB: schedule.status = IN_PROGRESS
    PM->>R: GET /rubric
    R-->>PM: active criteria
    PM->>R: PUT /schedules/:id/evaluation { scores[], remarks, isFinalized }
    R->>S: submitDefenseEvaluation(userId, scheduleId, dto)
    S->>DB: assertRoomAccess
    S->>DB: active StudentMentorAssignment(student, evaluator)?
    alt evaluator is the student's mentor
        S-->>PM: 403 conflict of interest
    end
    alt schedule not IN_PROGRESS or EVALUATED
        S-->>PM: 422 mark Present first
    end
    S->>DB: existing evaluation finalized?
    alt finalized
        S-->>PM: 403 locked, ask DH to unlock
    end
    S->>S: validate each score in [0, criterion.maxScore], no duplicates
    alt isFinalized and not all criteria scored
        S-->>PM: 422
    end
    S->>DB: BEGIN transaction
    S->>DB: upsert DefenseEvaluation (totalScore, isFinalized, submittedAt)
    S->>DB: replace DefenseEvaluationScore rows
    opt isFinalized
        S->>DB: schedule.status = EVALUATED
    end
    S->>DB: COMMIT
    S-->>PM: 200 evaluation
    opt correction needed
        DH->>R: PATCH /api/department-head/defense-scores/:evaluationId/unlock
        Note over DH,DB: isFinalized = false
    end
```

### 3.10 Real-time Direct Messaging over SSE (FR-MN 8.x, FR-SP 9.x)

```mermaid
sequenceDiagram
    autonumber
    actor SP as Supervisor (browser)
    actor MN as Mentor (browser)
    participant SS as /api/supervisor/messages
    participant SH as supervisor chat.realtime (SSE hub)
    participant MS as /api/mentor/messages
    participant MH as mentor-chat.realtime (SSE hub)
    participant DB as PostgreSQL

    SP->>SS: GET /stream (EventSource)
    SS->>SH: registerSseClient(supervisorId, res)
    loop every 20 s
        SH-->>SP: event ping
    end
    MN->>MS: GET /stream (EventSource)
    MS->>MH: registerSseClient(mentorId, res)

    SP->>SS: POST /conversations/:id/messages { content }
    SS->>DB: insert DirectMessage, update lastMessageAt
    SS->>SH: emitSseEvent(recipientId, message:new)
    SS->>SH: emitSseEvent(supervisorId, message:new)
    SH-->>SP: message:new
    Note over SH,MH: The two hubs keep separate client maps (SDD D-13).<br/>The mentor sees the message on the next fetch of<br/>GET /api/mentor/messages/conversations/:id/messages.
    MN->>MS: GET /conversations/:id/messages
    MS->>DB: load messages, mark read
    MS->>MH: emitSseEvent(peerId, read)
    MS-->>MN: messages
```

### 3.11 Student Edits, Mentor Reviews and Student Resubmits a Report (FR-ST-12, 13, 15, FR-MN 4.x)

```mermaid
sequenceDiagram
    autonumber
    actor ST as Student
    participant SR as /api/student/reports
    participant RS as student report.service
    actor MN as Mentor
    participant MR as /api/mentor/reports
    participant MRS as mentor-reports.service
    participant DB as PostgreSQL

    ST->>SR: POST /reports (WEEKLY or FINAL, optional report-files)
    SR->>RS: submitStudentReport(user, dto)
    RS->>DB: insert reports (SUBMITTED, currentVersion 1) + report_versions v1
    RS-->>ST: 201 report
    ST->>SR: PATCH /reports/:id (edit)
    SR->>RS: updateStudentReport(user, id, dto)
    alt status is SUBMITTED and before edit deadline
        RS->>DB: transaction - update current report_versions row and reports
        RS-->>ST: 200 report (same version)
    else APPROVED, REVISION_REQUESTED or deadline passed
        RS-->>ST: 409 or 403 envelope
    end
    MN->>MR: POST /reports/:id/comments
    MR->>MRS: add comment
    MRS->>DB: insert report_comments
    MN->>MR: PATCH /reports/:id/review (action REQUEST_REVISION)
    MRS->>DB: reports.status = REVISION_REQUESTED
    ST->>SR: GET /feedback
    SR-->>ST: mentor comments and review status
    ST->>SR: PATCH /reports/:id/resubmit
    SR->>RS: resubmitStudentReport(user, id, dto)
    RS->>DB: transaction - insert report_versions v(n+1), status = SUBMITTED, currentVersion = n+1
    RS-->>ST: 200 report
    MN->>MR: PATCH /reports/:id/review (action APPROVE)
    MRS->>DB: reports.status = APPROVED
    MN->>MR: PATCH /reports/:id/final-action (SIGN or submit to department)
    MRS->>DB: reports.status = APPROVED, signature / department submission recorded
```

---

## 4. State Machine Diagrams

### 4.1 User Account (`UserStatus`)

```mermaid
stateDiagram-v2
    [*] --> PENDING_PASSWORD_CHANGE : provisioned by DH (or CR for supervisors)
    PENDING_PASSWORD_CHANGE --> ACTIVE : change-password succeeds
    ACTIVE --> INACTIVE : deactivated by manager
    PENDING_PASSWORD_CHANGE --> INACTIVE : deactivated by manager
    ACTIVE --> INACTIVE : accessExpiresAt passed (checked at login)
    INACTIVE --> ACTIVE : reactivated by manager
    note right of PENDING_PASSWORD_CHANGE
        Can log in, but domain routes
        with requireActiveAccount return 403
    end note
    note right of INACTIVE
        Blocked at login, at the Better Auth
        sign-in hook and in authenticateSession
    end note
```

### 4.2 Internship Opportunity (`CapacityStatus`)

```mermaid
stateDiagram-v2
    [*] --> DRAFT : SAVE_DRAFT (DH or CR)
    [*] --> SUBMITTED : PUBLISH by CR
    [*] --> APPROVED : PUBLISH by DH
    DRAFT --> SUBMITTED : CR submits (me/capacities/id/submit)
    SUBMITTED --> APPROVED : DH review decision APPROVED
    SUBMITTED --> REVISION_REQUESTED : DH review decision REVISION_REQUESTED
    REVISION_REQUESTED --> SUBMITTED : CR edits and resubmits
    APPROVED --> CLOSED : DH closes
    note right of APPROVED
        Visible to students (FR-ST-05)
        approvedById / approvedAt recorded
    end note
```

*As built:* the CR path in the `companies` module enforces these transitions. A CR may edit only in `DRAFT` or `REVISION_REQUESTED`, submit only from `DRAFT` and resubmit only from `REVISION_REQUESTED`; `PATCH /companies/capacities/:id/review` (DH) accepts only a `SUBMITTED` capacity and decides `APPROVED` or `REVISION_REQUESTED`. The older DH status endpoint `PATCH /companies/:companyId/opportunities/:id/status` still accepts any of the five values with an optimistic-lock check (SDD §17, item 6).

### 4.3 Workplace Task (`SupervisorTaskStatus`) — State pattern (`TASK_STATE_POLICY`)

```mermaid
stateDiagram-v2
    [*] --> ASSIGNED : supervisor creates task
    ASSIGNED --> SUBMITTED : student submits (version 1)
    SUBMITTED --> SUBMITTED : student resubmits (version n+1)
    SUBMITTED --> REVIEWED : supervisor approves with score
    SUBMITTED --> RETURNED : supervisor returns with feedback
    RETURNED --> SUBMITTED : student resubmits
    REVIEWED --> RETURNED : supervisor re-reviews
    ASSIGNED --> CANCELLED : supervisor cancels
    SUBMITTED --> CANCELLED : supervisor cancels
    RETURNED --> CANCELLED : supervisor cancels
    REVIEWED --> CANCELLED : supervisor cancels
    ASSIGNED --> [*] : hard delete (no submissions, no evaluation)
    CANCELLED --> [*]
    note right of REVIEWED
        Score editable while the final
        SupervisorEvaluation is DRAFT
    end note
    note left of CANCELLED
        Excluded from the weighted evaluation.
        All transitions are blocked once the final
        SupervisorEvaluation is SUBMITTED.
    end note
```

### 4.4 Task Submission (`SubmissionReviewStatus`)

```mermaid
stateDiagram-v2
    [*] --> PENDING_REVIEW : student submits
    PENDING_REVIEW --> APPROVED : supervisor approves
    PENDING_REVIEW --> RETURNED : supervisor returns
    APPROVED --> [*]
    RETURNED --> [*] : superseded by a new version
```

### 4.5 Supervisor Final Evaluation (`EvaluationStatus`) — Strategy lock

```mermaid
stateDiagram-v2
    [*] --> DRAFT : first save (PATCH draft)
    DRAFT --> DRAFT : edit weights or direct scores
    DRAFT --> SUBMITTED : submit (weights sum 100, something to grade)
    SUBMITTED --> [*]
    note right of SUBMITTED
        Locked. Draft save or resubmit returns 409.
        Tasks and scores of the placement are frozen.
    end note
```

### 4.6 Supervision Visit (`SupervisionVisitStatus`) — State pattern (`VISIT_STATE_POLICY`)

```mermaid
stateDiagram-v2
    [*] --> SCHEDULED : mentor schedules
    SCHEDULED --> CONFIRMED : supervisor confirms
    SCHEDULED --> RESCHEDULE_REQUESTED : supervisor proposes future time
    RESCHEDULE_REQUESTED --> CONFIRMED : supervisor confirms
    RESCHEDULE_REQUESTED --> RESCHEDULE_REQUESTED : supervisor proposes again
    RESCHEDULE_REQUESTED --> SCHEDULED : mentor reschedules
    CONFIRMED --> SCHEDULED : mentor reschedules
    SCHEDULED --> CANCELLED : mentor cancels
    RESCHEDULE_REQUESTED --> CANCELLED : mentor cancels
    CONFIRMED --> CANCELLED : mentor cancels
    CONFIRMED --> COMPLETED : mentor records observations
    COMPLETED --> [*]
    CANCELLED --> [*]
```

### 4.7 Defense Slot (`DefenseScheduleStatus`)

```mermaid
stateDiagram-v2
    [*] --> SCHEDULED : DH schedules (no overlap in room)
    SCHEDULED --> IN_PROGRESS : panel marks Present
    SCHEDULED --> ABSENT : panel marks Absent
    SCHEDULED --> RESCHEDULED : panel marks Rescheduled
    ABSENT --> IN_PROGRESS : marked Present
    RESCHEDULED --> IN_PROGRESS : marked Present
    IN_PROGRESS --> EVALUATED : a panel member finalizes evaluation
    EVALUATED --> EVALUATED : marked Present again (unchanged)
    EVALUATED --> [*]
```

### 4.8 Defense Evaluation (per evaluator)

```mermaid
stateDiagram-v2
    [*] --> Draft : save with isFinalized = false
    Draft --> Draft : update scores
    Draft --> Finalized : all active criteria scored, isFinalized = true
    [*] --> Finalized : first save already final
    Finalized --> Draft : DH unlocks (defense-scores/:id/unlock)
    note right of Finalized
        Read-only for the evaluator (403 on edit)
    end note
```

### 4.9 Student Report (`ReportStatus`)

```mermaid
stateDiagram-v2
    [*] --> SUBMITTED : student submits WEEKLY or FINAL (version 1)
    SUBMITTED --> SUBMITTED : student edits before edit deadline (current version updated)
    SUBMITTED --> REVISION_REQUESTED : mentor requests revision
    REVISION_REQUESTED --> SUBMITTED : student resubmits (new version)
    SUBMITTED --> APPROVED : mentor approves (or signs a final report)
    APPROVED --> SUBMITTED : mentor reopens (not after submission to department)
    APPROVED --> [*] : mentor submits to department
    note right of SUBMITTED
        Direct edit allowed only while SUBMITTED and
        before the end of the report week
        (or the placement end date for FINAL)
    end note
    note right of APPROVED
        Locked for the student (edit and resubmit refused)
    end note
```

### 4.10 Appeal (`AppealStatus`)

```mermaid
stateDiagram-v2
    [*] --> OPEN : student files appeal (optional evidence)
    OPEN --> OPEN : student edits
    OPEN --> [*] : student deletes
    OPEN --> UNDER_REVIEW : DH starts review
    OPEN --> RESOLVED : DH resolves
    OPEN --> DISMISSED : DH dismisses
    UNDER_REVIEW --> RESOLVED : DH resolves
    UNDER_REVIEW --> DISMISSED : DH dismisses
    RESOLVED --> [*]
    DISMISSED --> [*]
    note right of UNDER_REVIEW
        Student can no longer edit or delete,
        notified of every status change
    end note
```

### 4.11 Placement Run (`PlacementRunStatus` / `PlacementRunReviewStatus`)

```mermaid
stateDiagram-v2
    [*] --> PENDING : DH creates run
    PENDING --> RUNNING : match
    FAILED --> RUNNING : match again
    PENDING --> FAILED : status update
    RUNNING --> FAILED : matching fails
    RUNNING --> COMPLETED : provisional results stored (review PENDING)
    COMPLETED --> COMPLETED : DH rejects (review REJECTED)
    COMPLETED --> FINALIZED : DH approves (review APPROVED), placements created
    FINALIZED --> COMPLETED : DH reverses finalization (placements terminated, slots restored)
    PENDING --> [*] : delete
    RUNNING --> [*] : delete
    FAILED --> [*] : delete
    COMPLETED --> [*] : delete
```

---

## 5. Activity Diagrams

### 5.1 End-to-End Internship Lifecycle (with swimlanes)

```mermaid
flowchart TB
    subgraph DH["Department Head"]
        A1["Register company + Company Rep"]
        A3["Review opportunity"]
        A4{"Approve?"}
        A5["Open application cycle"]
        A6["Assign mentor to student"]
        A7["Run placement matching,<br/>review & finalize<br/>(or manual placement)"]
        A12["Create defense rooms, panel,<br/>rubric, schedules"]
        A15["Calculate & publish<br/>departmental grade"]
        A16["Review appeal"]
    end
    subgraph CR["Company Representative"]
        B1["Create capacity & criteria<br/>(draft / submit)"]
        B2["Provision supervisor &<br/>assign student"]
    end
    subgraph ST["Student"]
        C1["Change first-login password"]
        C2["Browse approved opportunities & apply"]
        C3["Submit task work"]
        C4["Submit / edit / resubmit<br/>weekly & final reports"]
        C5["View grade, file appeal<br/>if needed"]
    end
    subgraph SP["Supervisor"]
        D1["Create tasks / projects"]
        D2["Review & score submissions"]
        D3["Record daily attendance"]
        D4["Respond to visit"]
        D5["Submit weighted evaluation<br/>& final report"]
    end
    subgraph MN["Mentor"]
        E1["Schedule supervision visit"]
        E2["Monitor progress, review reports,<br/>chat with supervisor"]
        E3["Complete visit with observations"]
        E4["Submit mentor evaluation"]
    end
    subgraph DC["Defense Panel"]
        F1["Mark attendance"]
        F2["Score rubric & finalize"]
    end

    A1 --> B1 --> A3 --> A4
    A4 -- "revision" --> B1
    A4 -- "approved" --> A5 --> C2
    C1 --> C2 --> A7
    A6 --> A7 --> B2 --> D1
    A7 --> C4
    D1 --> C3 --> D2
    D2 -- "returned" --> C3
    D2 -- "reviewed" --> D3
    D3 --> E1 --> D4 --> E3
    C4 --> E2
    E2 --> E3
    D3 --> D5
    E2 --> E4
    D5 --> A12 --> F1 --> F2 --> A15
    E4 --> A15
    A15 --> C5
    C5 -- "appeal" --> A16
```

### 5.2 Supervisor Task Review Activity

```mermaid
flowchart TD
    S([Start]) --> L["Load task, submissions,<br/>placement evaluation summary"]
    L --> Q1{"Final evaluation<br/>SUBMITTED?"}
    Q1 -- yes --> X1["409 CONFLICT: locked"] --> E([End])
    Q1 -- no --> Q2{"Task CANCELLED?"}
    Q2 -- yes --> X2["409 CONFLICT"] --> E
    Q2 -- no --> Q3{"Any submission?"}
    Q3 -- no --> X3["409 cannot review before submission"] --> E
    Q3 -- yes --> Q4{"Decision"}
    Q4 -- RETURNED --> R1["Latest submission = RETURNED + feedback"] --> R2["Task = RETURNED"] --> OK["200 task detail"] --> E
    Q4 -- APPROVE --> Q5{"0 <= score <= maxScore?"}
    Q5 -- no --> X4["422 VALIDATION_ERROR"] --> E
    Q5 -- yes --> P1["Latest submission = APPROVED"] --> P2["Upsert TaskEvaluation"] --> P3["Task = REVIEWED"] --> OK
```

### 5.3 Weighted Evaluation Calculation (Strategy)

```mermaid
flowchart TD
    S([Start]) --> W["Resolve weights: input, existing, or defaults 50/40/10"]
    W --> W1{"Each 0..100 and sum = 100?"}
    W1 -- no --> X["422 VALIDATION_ERROR"]
    W1 -- yes --> T["Split tasks: CANCELLED excluded,<br/>PROJECT vs TASK"]
    T --> FP{"Direct final-project score?"}
    FP -- yes --> FP1["finalProject = direct (0..weight)"]
    FP -- no --> FP2["finalProject = awarded/max of reviewed PROJECT tasks x weight"]
    FP1 --> DCq{"Direct daily-contributions score?"}
    FP2 --> DCq
    DCq -- yes --> DC1["daily = direct"]
    DCq -- no --> DC2["daily = awarded/max of reviewed TASK tasks x weight"]
    DC1 --> ATq{"Direct attendance score?"}
    DC2 --> ATq
    ATq -- yes --> AT1["attendance = direct"]
    ATq -- no --> AT2["attendance = (present + excused + 0.5 late) / days x weight"]
    AT1 --> SUM["total % = min(100, sum of components)"]
    AT2 --> SUM
    SUM --> E([Return computed evaluation])
```

### 5.4 Departmental Grade Consolidation & Publication (`grading`)

```mermaid
flowchart TD
    S([DH: calculate grade for placement]) --> P{"Placement found?"}
    P -- no --> X0["404 NOT_FOUND"]
    P -- yes --> PUB{"Grade already published?"}
    PUB -- yes --> X1["409 CONFLICT: unpublish first"]
    PUB -- no --> W["Load weights: academic-year config,<br/>else global, else 50 / 25 / 25"]
    W --> IN["Load SUBMITTED supervisor evaluation,<br/>SUBMITTED mentor evaluation,<br/>finalized defense evaluations"]
    IN --> M{"Any input missing?"}
    M -- yes --> X2["422 VALIDATION_ERROR<br/>lists the missing inputs"]
    M -- no --> C["supervisor = awarded / max x supervisorWeight<br/>mentor = awarded / max x mentorWeight<br/>defense = mean defense ratio x defenseWeight"]
    C --> T["total = sum, letter grade from total"]
    T --> U["Upsert departmental_grades (unpublished)"]
    U --> D{"DH publishes?"}
    D -- yes --> PB["isPublished = true, publishedAt, publishedBy,<br/>notification to student"]
    PB --> V(["Student sees grade in /student/grades"])
    D -- no --> E([Draft grade kept])
    PB -.-> UN["DH may unpublish to recalculate"]
```

---

## 6. Entity-Relationship Diagram

Physical model from `server/prisma/schema.prisma` (54 tables). Only keys and the main columns are shown. The audit and history tables (`company_audit_logs`, `company_capacity_histories`, `company_capacity_criteria_histories`) and the capacity criteria detail tables (`company_capacity_skills`, `company_capacity_certifications`, `company_capacity_prerequisite_courses`) are shown as relationships only. `internship_application_cycle_settings` is a standalone single-row table.

```mermaid
erDiagram
    users ||--o{ sessions : has
    users ||--o{ accounts : has
    users ||--o| student_profiles : "has (STUDENT)"
    users ||--o| mentor_profiles : "has (MENTOR)"
    users }o--o| companies : "member of (CR, SP)"
    users |o--o{ users : provisions
    companies ||--o{ company_capacities : publishes
    users ||--o{ student_mentor_assignments : "student / mentor / assigner"
    users ||--o{ placements : "student / mentor / supervisor / assigner"
    companies ||--o{ placements : hosts
    users ||--o{ supervisor_projects : owns
    placements ||--o{ supervisor_tasks : contains
    supervisor_tasks ||--o{ task_submissions : receives
    supervisor_tasks ||--o| task_evaluations : "scored by"
    placements ||--o{ attendances : records
    placements ||--o{ supervisor_evaluations : "evaluated by"
    placements ||--o| supervisor_final_reports : produces
    placements ||--o{ supervision_visits : schedules
    placements |o--o{ conversations : "context of"
    conversations ||--o{ direct_messages : contains
    defense_rooms ||--o{ defense_panel_members : seats
    users ||--o{ defense_panel_members : "sits on"
    defense_rooms ||--o{ defense_schedules : hosts
    users ||--o{ defense_schedules : "defends in"
    defense_schedules ||--o{ defense_evaluations : "graded by"
    defense_evaluations ||--o{ defense_evaluation_scores : itemizes
    defense_rubric_criteria ||--o{ defense_evaluation_scores : "scored on"
    users ||--o| company_rep_profiles : "has (COMPANY_REP)"
    users ||--o| industry_supervisor_profiles : "has (SUPERVISOR)"
    companies ||--o{ industry_supervisor_profiles : employs
    companies ||--o{ company_audit_logs : audits
    company_capacities ||--o| company_capacity_criteria : "selection criteria"
    company_capacities ||--o{ company_capacity_skills : requires
    company_capacities ||--o{ company_capacity_certifications : requires
    company_capacities ||--o{ company_capacity_prerequisite_courses : requires
    company_capacities ||--o{ company_capacity_histories : history
    company_capacities ||--o{ company_capacity_criteria_histories : "criteria history"
    users ||--o{ internship_applications : applies
    company_capacities ||--o{ internship_applications : "applied to"
    internship_applications |o--o| placements : "results in"
    company_capacities |o--o{ placements : fills
    users ||--o{ placement_runs : "creates / reviews / finalizes"
    placements ||--o{ placement_histories : logs
    placements ||--o| company_placement_notifications : "notifies CR"
    placements ||--o{ student_supervisor_assignments : "supervisor assigned"
    industry_supervisor_profiles |o--o{ student_supervisor_assignments : "assigned in"
    student_supervisor_assignments ||--o{ supervisor_assignment_notifications : notifies
    placements ||--o{ reports : "reported in"
    reports ||--|{ report_versions : versions
    reports ||--o{ report_comments : "commented in"
    users ||--o{ report_files : uploads
    placements ||--o{ tasks : "academic tasks"
    placements ||--o| mentor_evaluations : "mentor evaluation"
    placements ||--o| departmental_grades : "graded in"
    users |o--o{ grading_weight_configs : updates
    users ||--o{ appeals : files
    appeal_evidence_files |o--o{ appeals : "evidence for"
    users ||--o{ notifications : receives
    users ||--o{ student_dismissed_notifications : dismisses

    users {
        string id PK
        string email UK
        string identifier UK
        enum role
        enum portalType
        enum status
        string companyId FK
        string createdById FK
        datetime accessExpiresAt
    }
    student_profiles {
        string id PK
        string userId FK,UK
        string studentId UK
        enum department
        string batch
        float cgpa
    }
    mentor_profiles {
        string id PK
        string userId FK,UK
        boolean capacityEnabled
        int maximumStudents
    }
    companies {
        string id PK
        string name UK
        string tinNumber UK
        enum partnershipStatus
        string registeredById FK
    }
    company_capacities {
        string id PK
        string companyId FK
        string academicYear
        int totalSlots
        int remainingSlots
        enum status
        string approvedById FK
    }
    placements {
        string id PK
        string studentId FK
        string companyId FK
        string mentorId FK
        string supervisorId FK
        enum status
        string assignedById FK
    }
    student_mentor_assignments {
        string id PK
        string studentId FK
        string mentorId FK
        enum status
    }
    supervisor_tasks {
        string id PK
        string placementId FK
        enum taskType
        float maxScore
        enum status
    }
    task_submissions {
        string id PK
        string taskId FK
        int version
        enum status
    }
    task_evaluations {
        string id PK
        string taskId FK,UK
        float awardedScore
    }
    attendances {
        string id PK
        string placementId FK
        date date
        enum status
    }
    supervisor_evaluations {
        string id PK
        string placementId FK
        string supervisorId FK
        float percentage
        enum status
    }
    supervision_visits {
        string id PK
        string placementId FK
        string mentorId FK
        string supervisorId FK
        datetime scheduledAt
        enum status
    }
    defense_schedules {
        string id PK
        string roomId FK
        string studentId FK
        datetime scheduledStartTime
        enum status
    }
    defense_evaluations {
        string id PK
        string scheduleId FK
        string evaluatorId FK
        float totalScore
        boolean isFinalized
    }
    industry_supervisor_profiles {
        string id PK
        string userId FK,UK
        string companyId FK
        enum serviceStatus
    }
    internship_applications {
        string id PK
        string studentId FK
        string capacityId FK
        int priority
        enum status
    }
    placement_runs {
        string id PK
        string academicYear
        enum status
        enum reviewStatus
        json provisionalResults
        json finalizedResults
    }
    student_supervisor_assignments {
        string id PK
        string placementId FK
        string supervisorId FK
        string supervisorProfileId FK
        enum status
    }
    reports {
        string id PK
        string placementId FK
        string studentId FK
        enum reportType
        int weekNumber
        enum status
        int currentVersion
    }
    report_versions {
        string id PK
        string reportId FK
        int versionNumber
    }
    appeals {
        string id PK
        string studentId FK
        string evidenceFileId FK
        enum category
        enum status
        string reviewedById FK
    }
    mentor_evaluations {
        string id PK
        string placementId FK,UK
        string mentorId FK
        float awardedScore
        enum status
    }
    departmental_grades {
        string id PK
        string placementId FK,UK
        float totalScore
        string letterGrade
        boolean isPublished
    }
    grading_weight_configs {
        string id PK
        string academicYear UK
        float supervisorWeight
        float mentorWeight
        float defenseWeight
    }
    notifications {
        string id PK
        string recipientId FK
        enum type
        string entityType
        string entityId
        boolean isRead
    }
```

Composite unique keys: `attendances(placementId, date)`, `task_submissions(taskId, version)`, `supervisor_evaluations(placementId, supervisorId)`, `defense_evaluations(scheduleId, evaluatorId)`, `defense_evaluation_scores(evaluationId, criterionId)`, `defense_panel_members(roomId, userId)`, `conversations(participantOneId, participantTwoId, placementId)`, `supervisor_projects(supervisorId, title)`, `internship_applications(studentId, capacityId)`, `report_versions(reportId, versionNumber)`, `company_capacity_skills(capacityId, skillName)`, `supervisor_assignment_notifications(assignmentId, supervisorId, eventType)`, `student_dismissed_notifications(recipientId, entityType, entityId)`.
