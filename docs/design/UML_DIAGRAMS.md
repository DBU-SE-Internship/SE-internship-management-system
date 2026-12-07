# UML Diagrams

## Software Engineering Internship Management System (SEIMS)

**Deliverable:** `docs/design/UML_DIAGRAMS.md` (Issue #683, parent #681)
**Companion documents:** [`SDD.md`](./SDD.md) (#682), [`ARCHITECTURE_DIAGRAMS.md`](./ARCHITECTURE_DIAGRAMS.md) (#684), [`../requirements/SRS.md`](../requirements/SRS.md) (#678)
**Design baseline:** `develop` branch, commit `ecb0296` (2026-12-07)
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

The system use cases are shown in three views, one per group of actors. Solid boxes are implemented; dashed grey boxes are planned. UC-01 (log in / log out / change password) applies to every actor.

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
        UC04c["UC-04c Assign placement"]
        UC08a["UC-08a Set up defense rooms,<br/>panels, rubric, schedule"]
        UC08c["UC-08c Review / unlock<br/>defense scores"]
        UC11["UC-11 View flagged attendance"]
        UC02b["UC-02b Provision supervisors &<br/>assign students to them"]
    end
    DH --- UC01
    DH --- UC02
    DH --- UC03
    DH --- UC04b
    DH --- UC04c
    DH --- UC08a
    DH --- UC08c
    DH --- UC11
    CR --- UC01
    CR --- UC03
    CR --- UC02b
    classDef planned fill:#f3f3f3,stroke:#999,stroke-dasharray: 5 5,color:#666
    class UC04c,UC02b planned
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
        UC05d["UC-05d Submit weighted<br/>final evaluation"]
        UC07r["UC-07 Respond to<br/>supervision visit"]
        UC07b["UC-07b Direct messaging"]
        UC05b["UC-05b Submit task work"]
        UC04a["UC-04a Browse & apply<br/>for opportunities"]
        UC04d["UC-04d View placement &<br/>assignment letter"]
        UC06["UC-06 Submit weekly /<br/>final reports"]
        UC09["UC-09 Submit & track appeals"]
        UC10["UC-10 Receive notifications"]
    end
    SP --- UC05a
    SP --- UC05c
    SP --- UC05d
    SP --- UC07r
    SP --- UC07b
    ST --- UC05b
    ST --- UC04a
    ST --- UC04d
    ST --- UC06
    ST --- UC09
    ST -.- UC10
    classDef planned fill:#f3f3f3,stroke:#999,stroke-dasharray: 5 5,color:#666
    class UC06,UC09,UC10 planned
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
        UC06r["UC-06 Review student reports"]
        UC08b["UC-08b Mark candidate attendance<br/>& score defense rubric"]
        UC08d["UC-08d View assigned rooms<br/>& candidate deliverables"]
    end
    MN --- UC07c
    MN --- UC07
    MN --- UC07b
    MN --- UC06r
    MN -- "if assigned to a panel" --- UC08b
    MN -- "if assigned to a panel" --- UC08d
    DC --- UC08b
    DC --- UC08d
    classDef planned fill:#f3f3f3,stroke:#999,stroke-dasharray: 5 5,color:#666
    class UC06r planned
```

### 1.2 Use Case Summary

| ID | Use case | Primary actor(s) | Backend module | Status |
| :--- | :--- | :--- | :--- | :--- |
| UC-01 | Log in / log out / change password | All | `auth` | Implemented |
| UC-02 | Provision students, mentors, companies | DH | `users` | Implemented |
| UC-02b | Provision supervisors & assign students | CR | — | Planned |
| UC-03 | Publish & approve opportunities | CR, DH | `department-head` (capacities) | Implemented (DH UI; CR via API) |
| UC-04a | Browse & apply | ST | `student` | Partial (in-memory) |
| UC-04b | Assign mentor | DH | `department-head` | Implemented |
| UC-04c | Assign placement | DH | — | Planned |
| UC-04d | View placement & letter | ST | `student` | Partial |
| UC-05a–d | Tasks, submissions, attendance, evaluation | SP, ST | `supervisor` | Implemented |
| UC-06 | Weekly/final reports | ST, MN, SP | — | Planned |
| UC-07 | Supervision visits | MN, SP | `mentor`, `supervisor` | Implemented |
| UC-07b | Direct messaging | MN, SP | `mentor`, `supervisor` | Implemented |
| UC-07c | Monitor progress | MN | `mentor`, `supervisor` | Partial |
| UC-08a–d | Defense setup, scoring, unlock, panel view | DH, DC, MN | `department-head`, `defense-committee` | Implemented |
| UC-09 | Appeals | ST | — | Planned |
| UC-10 | Notifications | All | `notifications` | Planned |
| UC-11 | View flagged attendance | DH | `supervisor` (DH route) | Implemented |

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
```

Other enums in `schema.prisma`: `PartnershipStatus`, `Gender`, `Department`, `Program`, `EnrollmentStatus`, `InternshipType`, `AcademicTitle`, `StudentMentorAssignmentStatus`, `SupervisorTaskType`, `SubmissionReviewStatus`, `EvaluationStatus`, `FinalReportStatus`.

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
        +updateTaskScore(supervisorId, taskId, dto)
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
    class NotificationsModule {
        <<planned subscriber>>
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
    NotificationsModule ..> SupervisorAttendanceEventBus : subscribe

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
    participant SUB as Notifications (planned subscriber)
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
        BUS-->>SUB: notify listeners (none registered yet)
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

---

## 4. State Machine Diagrams

### 4.1 User Account (`UserStatus`)

```mermaid
stateDiagram-v2
    [*] --> PENDING_PASSWORD_CHANGE : provisioned by DH (or CR, planned)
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
    DRAFT --> SUBMITTED : status change
    SUBMITTED --> APPROVED : DH approves
    SUBMITTED --> REVISION_REQUESTED : DH requests revision
    REVISION_REQUESTED --> SUBMITTED : resubmitted
    APPROVED --> CLOSED : DH closes
    note right of APPROVED
        Visible to students (FR-ST-05)
        approvedById / approvedAt recorded
    end note
```

*As built:* the status endpoint (DH only) accepts any of the five values with an optimistic-lock check; the transition rules above are the intended policy and are not yet enforced in code (SDD §17, item 8).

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

---

## 5. Activity Diagrams

### 5.1 End-to-End Internship Lifecycle (with swimlanes)

```mermaid
flowchart TB
    subgraph DH["Department Head"]
        A1["Register company + Company Rep"]
        A3["Review opportunity"]
        A4{"Approve?"}
        A6["Assign mentor to student"]
        A7["Assign placement (planned)"]
        A12["Create defense rooms, panel,<br/>rubric, schedules"]
        A15["Consolidate & publish grade (planned)"]
    end
    subgraph CR["Company Representative"]
        B1["Create opportunity (draft / publish)"]
        B2["Provision supervisor &<br/>assign student (planned)"]
    end
    subgraph ST["Student"]
        C1["Change first-login password"]
        C2["Browse approved opportunities & apply"]
        C3["Submit task work"]
        C4["Submit reports (planned)"]
    end
    subgraph SP["Supervisor"]
        D1["Create tasks / projects"]
        D2["Review & score submissions"]
        D3["Record daily attendance"]
        D4["Respond to visit"]
        D5["Submit weighted final evaluation"]
    end
    subgraph MN["Mentor"]
        E1["Schedule supervision visit"]
        E2["Monitor progress, chat with supervisor"]
        E3["Complete visit with observations"]
    end
    subgraph DC["Defense Panel"]
        F1["Mark attendance"]
        F2["Score rubric & finalize"]
    end

    A1 --> B1 --> A3 --> A4
    A4 -- "revision" --> B1
    A4 -- "approved" --> C2
    C1 --> C2 --> A6 --> A7 --> B2 --> D1
    D1 --> C3 --> D2
    D2 -- "returned" --> C3
    D2 -- "reviewed" --> D3
    D3 --> E1 --> D4 --> E3
    E2 --> E3
    D3 --> D5
    C4 -.-> D5
    D5 --> A12 --> F1 --> F2 --> A15

    classDef planned fill:#f3f3f3,stroke:#999,stroke-dasharray: 5 5,color:#666
    class A7,A15,B2,C4 planned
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

---

## 6. Entity-Relationship Diagram

Physical model from `server/prisma/schema.prisma` (26 tables). Only keys and the main columns are shown.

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
```

Composite unique keys: `attendances(placementId, date)`, `task_submissions(taskId, version)`, `supervisor_evaluations(placementId, supervisorId)`, `defense_evaluations(scheduleId, evaluatorId)`, `defense_evaluation_scores(evaluationId, criterionId)`, `defense_panel_members(roomId, userId)`, `conversations(participantOneId, participantTwoId, placementId)`, `supervisor_projects(supervisorId, title)`.
