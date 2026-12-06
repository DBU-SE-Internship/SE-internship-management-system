## 2.2 Student (FR-ST)

The student is a primary actor in SEIMS responsible for participating in the internship process, requesting available internship opportunities, completing assigned tasks, submitting internship reports, and fulfilling academic internship requirements.

### 2.2.1 Student Functional Requirements

| ID | Requirement | Description |
| --- | --- | --- |
| FR-ST-01 | Student Registration | The system shall allow only the Head of Department to register students by providing their required academic and personal information. |
| FR-ST-02 | Login | The student shall be able to securely log in using registered account credentials. |
| FR-ST-03 | Manage Profile and Account Settings | The student shall be able to view and update permitted personal information and change their account password. |
| FR-ST-04 | Logout | The Student shall be able to securely terminate their active session. |
| FR-ST-05 | View Available Internship Opportunities | The student shall be able to view internship opportunities announced by industry representatives and approved and published by the Head of Department. The information shall include industry details, available positions, eligibility criteria, requirements, and application deadlines. |
| FR-ST-06 | Request Internship Placement | The student shall be able to submit an internship placement request to the Head of Department based on their interests, qualifications, and the published internship requirements. |
| FR-ST-07 | View Placement Request Status | The student shall be able to track the status and decisions of submitted internship placement requests. |
| FR-ST-08 | View Assigned Internship Placement | The student shall be able to view the officially assigned internship industry and placement details determined by the Head of Department. |
| FR-ST-09 | View Assigned Academic Advisor | The student shall be able to view information about their assigned academic advisor. |
| FR-ST-10 | View Assigned Industry Supervisor | The student shall be able to view information about their assigned industry supervisor. |
| FR-ST-11 | View Assigned Tasks | The student shall be able to view tasks assigned by the industry supervisor, including descriptions, instructions, deadlines, and task status. |
| FR-ST-12 | Submit Weekly Internship Reports | The student shall be able to prepare and electronically submit weekly internship reports describing completed activities, assigned tasks, challenges, and progress for independent review by the academic advisor and industry supervisor. |
| FR-ST-13 | Submit Final Internship Documents | The student shall be able to upload and submit required final internship documents to the assigned academic advisor for review and approval before the defense. |
| FR-ST-14 | View Industry Supervisor Feedback | The student shall be able to view feedback, comments, corrections, and recommendations independently provided by the industry supervisor regarding assigned tasks, reports, and workplace performance. |
| FR-ST-15 | View Academic Advisor Feedback | The student shall be able to view feedback, comments, corrections, and recommendations independently provided by the academic advisor regarding academic progress, weekly reports, and final documents. |
| FR-ST-16 | View Official Grades and Evaluation Results | The student shall be able to view all evaluation results, marks, and final grades submitted by the industry supervisor, academic advisor, and defense committee only after official publication by authorized department personnel. |
| FR-ST-17 | Submit Appeals | The student shall be able to submit appeals against decisions concerning internship placement, evaluation, grades, or other internship-related determinations and track their resolution status. |
| FR-ST-18 | View Internship Schedules | The student shall be able to view internship-related schedules, including supervision visits, report submission deadlines, final document submission deadlines, and defense dates. |
| FR-ST-19 | Receive Notifications | The student shall receive system notifications regarding placement decisions, assignments, task updates, report feedback, document reviews, published grades, appeals, and important internship schedules. |

### 2.2.2 Student Dashboard

The system shall provide students with a centralized dashboard containing:

- Internship application and placement status.
- Assigned industry and industry supervisor information.
- Assigned academic advisor information.
- Assigned tasks and deadlines.
- Weekly report submission status.
- Academic advisor and industry supervisor feedback.
- Final document submission and review status.
- Officially published evaluation results and grades.
- Mid Internship supervision and defense schedules.
- Notifications and appeal status.

### 2.2.3 Student Access Restrictions

- Students shall only access their own internship records and academic information.
- Students shall not register their own accounts.
- Students shall not approve their own placement requests.
- Students shall not modify submitted evaluations or grades.
- Students shall only access grades after official publication.

## 1. Functional Module Classification

| No. | Functional Module | Requirement IDs | Number |
| --- | --- | --- | --- |
| 1 | User & Account Management | FR-ST-01 – FR-ST-04 | 4 |
| 2 | Internship Opportunity & Placement Management | FR-ST-05 – FR-ST-08 | 4 |
| 3 | Internship Supervision & Task Management | FR-ST-09 – FR-ST-11 | 3 |
| 4 | Internship Reporting & Progress Management | FR-ST-12 | 1 |
| 5 | Internship Document Management | FR-ST-13 | 1 |
| 6 | Feedback & Evaluation Management | FR-ST-14 – FR-ST-16 | 3 |
| 7 | Appeal & Grievance Management | FR-ST-17 | 1 |
| 8 | Schedule & Notification Management | FR-ST-18 – FR-ST-19 | 2 |
|  | Total | FR-ST-01 – FR-ST-19 | 19 |

## 2. Module Responsibilities

### Module 1: User & Account Management

Requirements: FR-ST-01 to FR-ST-04

Responsible for:

- Student registration by the Head of Department.
- Student authentication and login.
- Profile and account settings.
- Secure logout and session termination.

### Module 2: Internship Opportunity & Placement Management

Requirements: FR-ST-05 to FR-ST-08

Responsible for:

- Viewing approved internship opportunities.
- Submitting internship placement requests.
- Tracking placement request status.
- Viewing officially assigned internship placements.

Business rule: Industry Representatives announce opportunities, but the Head of Department approves and publishes them. The Head of Department makes the final student placement assignment.

### Module 3: Internship Supervision & Task Management

Requirements: FR-ST-09 to FR-ST-11

Responsible for:

- Viewing assigned academic advisors.
- Viewing assigned industry supervisors.
- Viewing assigned internship tasks and deadlines.

### Module 4: Internship Reporting & Progress Management

Requirement: FR-ST-12

Responsible for:

- Preparing weekly internship reports.
- Submitting reports electronically.
- Tracking report submission and review status.
- Supporting independent reviews by academic advisors and industry supervisors.

### Module 5: Internship Document Management

Requirement: FR-ST-13

Responsible for:

- Uploading final internship documents.
- Submitting documents to the academic advisor.
- Tracking document review and correction requests.
- Resubmitting corrected documents.
- Viewing final document approval status before defense.

### Module 6: Feedback & Evaluation Management

Requirements: FR-ST-14 to FR-ST-16

Responsible for:

- Viewing industry supervisor feedback.
- Viewing academic advisor feedback.
- Viewing officially published evaluation results and grades.

Business rule: Students can access grades only after authorized department personnel officially publish them.

### Module 7: Appeal & Grievance Management

Requirement: FR-ST-17

Responsible for:

- Submitting internship-related appeals.
- Providing appeal explanations and supporting documents.
- Tracking appeal status.
- Viewing appeal decisions and resolutions.

### Module 8: Schedule & Notification Management

Requirements: FR-ST-18 to FR-ST-19

Responsible for:

- Viewing supervision schedules.
- Viewing weekly report and final document deadlines.
- Viewing defense schedules.
- Receiving notifications about placement, assignments, reports, feedback, grades, appeals, and schedules.

Students shall only access information and operations authorized by their assigned system role.

## User story format

Each requirement follows this standard Agile format:

As a [user/actor], I want to [perform an action], so that [achieve a benefit].

Each story also includes acceptance criteria to make the expected system behavior clear and testable.

## 1. Student Registration and Account Management

### FR-ST-01 – Student Registration

#### User Story

As a Head of Department, I want to register eligible students by entering their required academic and personal information so that students can access the SEIMS platform and participate in the internship process.

#### Acceptance Criteria

- Only the Head of Department can register student accounts.
- The system shall require the necessary student information, including full name, student ID, department, email, and other required academic details.
- The system shall validate required fields before registration.
- The system shall prevent duplicate student accounts using unique identifiers such as student ID.
- The system shall create the student account after successful validation.
- The system shall notify the student when their account is successfully registered.

### FR-ST-02 – Login

#### User Story

As a registered student, I want to securely log in using my account credentials so that I can access my personal internship information and authorized system features.

#### Acceptance Criteria

- The student shall log in using registered credentials.
- The system shall validate the submitted credentials.
- The system shall deny access when credentials are invalid.
- The system shall provide access according to the student's assigned role.
- The system shall protect authenticated sessions against unauthorized access.

### FR-ST-03 – Manage Profile and Account Settings

#### User Story

As a student, I want to view and update my permitted personal information and change my password so that my account information remains accurate and secure.

#### Acceptance Criteria

- The student shall view their registered profile information.
- The student shall update only permitted personal information.
- The system shall validate updated information before saving.
- The student shall be able to change their password after providing the required verification.
- The system shall not allow students to modify restricted academic information, student IDs, or role assignments.
- The system shall save valid changes and display an update confirmation.

### FR-ST-04 – Logout

#### User Story

As a logged-in student, I want to securely log out of my account so that my personal and academic information cannot be accessed by another person using my session.

#### Acceptance Criteria

- The system shall provide a logout option to authenticated students.
- The system shall terminate the active session after logout.
- The system shall prevent access to protected pages after logout.
- The system shall redirect the student to the login page.

## 2. Internship Opportunities and Placement

### FR-ST-05 – View Available Internship Opportunities

#### User Story

As a student, I want to view approved and published internship opportunities so that I can identify suitable industries and available positions based on my interests and qualifications.

#### Acceptance Criteria

- The student shall view only opportunities approved and published by the Head of Department.
- The system shall display industry information and available internship positions.
- The system shall display eligibility criteria and application requirements.
- The system shall display application deadlines.
- The student shall be able to view opportunity details before submitting a placement request.
- The system shall not display unapproved or unpublished opportunities to students.

### FR-ST-06 – Request Internship Placement

#### User Story

As a student, I want to submit an internship placement request for an approved opportunity based on my interests, qualifications, and eligibility so that the Head of Department can review my request and determine my placement.

#### Acceptance Criteria

- The student shall select an available, approved internship opportunity.
- The system shall allow the student to submit a placement request with the required information.
- The system shall validate the student's eligibility against the published requirements.
- The system shall prevent submission for expired or unavailable opportunities.
- The system shall record the request with a pending status after successful submission.
- The system shall forward the request to the Head of Department for review.
- The student shall not approve or assign their own placement.

### FR-ST-07 – View Placement Request Status

#### User Story

As a student, I want to track the status and decisions of my submitted placement requests so that I can know whether my request is pending, approved, rejected, or otherwise updated by the Head of Department.

#### Acceptance Criteria

- The student shall view their submitted placement requests.
- The system shall display the current status of each request.
- The system shall display the decision made by the Head of Department.
- The system shall display relevant decision dates and comments when provided.
- The system shall update the displayed status when the Head of Department changes the request decision.
- The student shall only access their own placement request records.

### FR-ST-08 – View Assigned Internship Placement

#### User Story

As a student, I want to view my officially assigned internship industry and placement details so that I can understand where I am expected to complete my internship and the conditions of my assignment.

#### Acceptance Criteria

- The system shall display an internship placement only after it has been officially assigned by the Head of Department.
- The student shall view the assigned industry information.
- The system shall display the assigned position, placement period, and relevant internship details when available.
- The system shall display the official assignment status.
- The system shall prevent students from changing their official placement assignment.
- The system shall notify the student when an official placement is assigned or updated.

### FR-ST-09 – View Assigned Academic Advisor

#### User Story

As a student, I want to view information about my assigned academic advisor so that I know the academic staff member responsible for monitoring and guiding my internship progress.

#### Acceptance Criteria

- The system shall display the academic advisor assigned to the student.
- The system shall display available advisor information, such as name, email, and contact details.
- The system shall display the assignment status.
- The system shall update the information when an authorized department user changes the advisor assignment.
- The student shall not modify their academic advisor assignment.

### FR-ST-10 – View Assigned Industry Supervisor

#### User Story

As a student, I want to view information about my assigned industry supervisor so that I can identify and communicate with the person responsible for supervising my workplace activities.

#### Acceptance Criteria

- The system shall display the industry supervisor assigned to the student.
- The system shall display available supervisor information, such as name, position, email, and contact details.
- The system shall associate the supervisor with the student's officially assigned industry.
- The system shall update the information when an authorized user changes the supervisor assignment.
- The student shall not modify their industry supervisor assignment.

## 3. Internship Tasks and Reporting

### FR-ST-11 – View Assigned Tasks

#### User Story

As a student, I want to view tasks assigned by my industry supervisor, including their descriptions, instructions, deadlines, and statuses, so that I can understand my responsibilities and complete my internship activities on time.

#### Acceptance Criteria

- The student shall view tasks assigned by their industry supervisor.
- The system shall display each task's title, description, instructions, and deadline.
- The system shall display the current status of each task.
- The system shall allow the student to distinguish pending, in-progress, and completed tasks.
- The system shall update task information when the industry supervisor modifies or assigns tasks.
- The student shall only view tasks associated with their own internship placement.

### FR-ST-12 – Submit Weekly Internship Reports

#### User Story

As a student, I want to prepare and electronically submit weekly internship reports describing my completed activities, assigned tasks, challenges, and progress so that my academic advisor and industry supervisor can independently review my internship performance and provide feedback.

#### Acceptance Criteria

- The student shall prepare a weekly report containing internship activities, completed tasks, challenges, and progress.
- The system shall allow the student to submit the report electronically.
- The system shall validate required report information before submission.
- The system shall record the submission date and reporting period.
- The system shall make the submitted report available to both the assigned academic advisor and industry supervisor.
- The academic advisor and industry supervisor shall review the report independently.
- The system shall allow each reviewer to provide separate feedback and review status.
- The review process shall not require one reviewer to wait for the other.
- The student shall be able to track the report submission and review statuses.
- The system shall prevent unauthorized modification of submitted reports while preserving any authorized correction or resubmission process.

### FR-ST-13 – Submit Final Internship Documents

#### User Story

As a student, I want to upload and submit my required final internship documents to my assigned academic advisor so that the documents can be reviewed and approved before I proceed to the internship defense.

#### Acceptance Criteria

- The system shall allow the student to upload the required final internship documents.
- The system shall validate file types, sizes, and required document information.
- The student shall submit the documents to their assigned academic advisor.
- The system shall record the submission date and document status.
- The academic advisor shall be able to review the submitted documents.
- The system shall allow the academic advisor to provide feedback or request corrections.
- The student shall be able to view document review comments and status.
- The student shall be able to correct and resubmit documents when requested.
- The system shall indicate when the documents have been approved.
- The system shall ensure final document approval is completed before the student proceeds to defense.

## 4. Feedback and Evaluation Results

### FR-ST-14 – View Industry Supervisor Feedback

#### User Story

As a student, I want to view feedback, comments, corrections, and recommendations independently provided by my industry supervisor so that I can understand my workplace performance and improve my assigned tasks and internship activities.

#### Acceptance Criteria

- The student shall view feedback provided by their assigned industry supervisor.
- The system shall display feedback related to assigned tasks and weekly reports.
- The system shall display comments and recommendations regarding workplace performance.
- The system shall display the feedback date and related task or report when available.
- The system shall update feedback information when the industry supervisor submits new feedback.
- The student shall only access feedback related to their own internship.
- The student shall not modify feedback submitted by the industry supervisor.

### FR-ST-15 – View Academic Advisor Feedback

#### User Story

As a student, I want to view feedback, comments, corrections, and recommendations independently provided by my academic advisor so that I can improve my academic progress, weekly reports, and final internship documents.

#### Acceptance Criteria

- The student shall view feedback provided by their assigned academic advisor.
- The system shall display feedback related to weekly reports.
- The system shall display feedback related to final internship documents.
- The system shall display academic progress comments and recommendations.
- The system shall display the feedback date and associated report or document when available.
- The system shall update feedback when the academic advisor submits new comments.
- The student shall only access their own academic feedback.
- The student shall not modify feedback submitted by the academic advisor.

### FR-ST-16 – View Official Grades and Evaluation Results

#### User Story

As a student, I want to view my officially published evaluation results, marks, and final grades from the industry supervisor, academic advisor, and defense committee so that I can understand my internship performance and academic outcome.

#### Acceptance Criteria

- The student shall view evaluation results submitted by the industry supervisor, academic advisor, and defense committee when applicable.
- The system shall display evaluation marks and final grades.
- The system shall display the relevant evaluation category and evaluator information when available.
- The system shall make results visible only after authorized department personnel officially publish them.
- The system shall prevent students from viewing unpublished or draft evaluation results.
- The system shall prevent students from modifying submitted evaluation results or grades.
- The system shall display updated results when authorized personnel publish an official revision.
- The student shall only access their own evaluation results and grades.

## 5. Appeals, Schedules, and Notifications

### FR-ST-17 – Submit Appeals

#### User Story

As a student, I want to submit an appeal concerning internship placement decisions, evaluations, grades, or other internship-related determinations so that authorized department personnel can review my concerns and provide a resolution.

#### Acceptance Criteria

- The student shall be able to submit an appeal concerning an eligible internship-related decision.
- The system shall allow the student to specify the appeal category and provide a detailed explanation.
- The system shall allow supporting documents to be attached when required.
- The system shall record the appeal submission date and assign a unique reference.
- The system shall forward the appeal to the authorized personnel responsible for handling that appeal category.
- The system shall assign an initial status, such as Pending Review.
- The student shall be able to track the appeal status.
- The system shall display the resolution and authorized response when available.
- The student shall only view and track their own appeals.
- The student shall not directly change the appeal decision or resolution.

### FR-ST-18 – View Internship Schedules

#### User Story

As a student, I want to view my internship-related schedules, including supervision visits, weekly report deadlines, final document submission deadlines, and defense dates so that I can organize my internship activities and meet important academic requirements on time.

#### Acceptance Criteria

- The system shall display internship-related schedules assigned to the student.
- The system shall display supervision visit dates and relevant details.
- The system shall display weekly report submission deadlines.
- The system shall display final document submission deadlines.
- The system shall display the scheduled defense date and related information when available.
- The system shall update schedules when authorized personnel create or modify them.
- The system shall display schedule changes to the affected student.
- The student shall only view schedules relevant to their own internship activities.

### FR-ST-19 – Receive Notifications

#### User Story

As a student, I want to receive system notifications about important internship activities and decisions so that I can stay informed and respond to required actions on time.

#### Acceptance Criteria

- The system shall notify students about placement request decisions.
- The system shall notify students when official internship placements and advisor or supervisor assignments are made.
- The system shall notify students about newly assigned or updated tasks.
- The system shall notify students when feedback is provided on weekly reports.
- The system shall notify students about final document reviews, correction requests, and approval decisions.
- The system shall notify students when evaluation results and grades are officially published.
- The system shall notify students about appeal status changes and resolutions.
- The system shall notify students about important supervision schedules, report deadlines, document deadlines, and defense dates.
- The system shall provide notification details, including the notification date and related activity.
- The system shall allow students to view their notification history.
- The system shall ensure notifications are delivered only to their intended recipients.

## 6. Business Rule Alignment

These rules should guide implementation and acceptance testing across all 19 student requirements.

| Business rule | Related requirements | Expected system behavior |
| --- | --- | --- |
| Student registration is performed only by the HoD. | FR-ST-01 | Students cannot create their own accounts. |
| Industry Representatives announce opportunities; the HoD approves and publishes them. | FR-ST-05 | Students see only approved and published opportunities. |
| Students request placements; the HoD makes the final assignment. | FR-ST-06, FR-ST-07, FR-ST-08 | A student request does not automatically mean placement approval. |
| Academic Advisors and Industry Supervisors review weekly reports independently. | FR-ST-12, FR-ST-14, FR-ST-15 | Each reviewer can submit feedback without waiting for the other. |
| Final documents require academic advisor review and approval before defense. | FR-ST-13 | Defense progression depends on document approval. |
| Grades are visible only after official publication by authorized department personnel. | FR-ST-16 | Draft and unpublished grades remain inaccessible to students. |
| Students can access only their own records and authorized operations. | FR-ST-02 to FR-ST-19 | Backend authorization must enforce student-specific access. |

## 7. Important implementation guidance

For SEIMS, keep these distinctions clear:

- User Story: Explains what the actor wants and why.
- Acceptance Criteria: Defines the conditions that must be satisfied for the story to be considered complete.
- Functional Requirement: Defines what the system shall do.

---

## 8. Additional Specification Concepts (Not Covered Above)

The following concepts, technical details, data entities, and traceability mappings from the **Student Module — Functional Requirements Specification** (`student`) are not included in the sections above:

### 8.1 System Context, Portal & Stakeholder Additions

- **Target Institution & Portal:** Debre Birhan University Software Engineering students accessing the **University Insider Portal** (`STUDENT`).
- **Academic Mentor:** Corresponds to the academic advisor role and additionally assigns academic review tasks (`ACADEMIC_REVIEW`).
- **Industry Supervisor:** In addition to assigning workplace tasks and commenting on reports, records student **attendance**.
- **Defense Committee:** Evaluates final deliverables and submits **numerical defense scores**.

### 8.2 Additional Functional Details & Acceptance Criteria

#### ST-FR-01: Student Authentication (Portal, Password Change & Account Status)
*Traceable to: `FR-ST-01`, `FR-ST-02`, `FR-AUTH-01`, `FR-AUTH-04`*

- **University Insider Portal & Better Auth:** Students authenticate via `/insider/login` using university email/credentials managed by Better Auth and cannot log in via `/partner/login` (Outsider portal).
- **Mandatory First-Login Password Change:** Newly provisioned students with `status = PENDING_PASSWORD_CHANGE` are redirected to set their private password before accessing the student dashboard.
- **Account Status & Session Termination:** Deactivated (`INACTIVE`) student accounts are denied access. Logging out terminates the session in `sessions`, invalidates the session cookie, blocks subsequent protected API calls, and returns to `/insider/login`.

#### ST-FR-02: Company Capacity Browsing, Eligibility & Application Withdrawal
*Traceable to: `FR-ST-03`*

- **Company & Capacity Filtering:** Displays a searchable, filterable list of companies with active partnerships (`partnershipStatus = ACTIVE`) and approved capacities (`CompanyCapacity.status = APPROVED`, `remainingSlots > 0`), showing Company Name, Industry Sector, Address, Remaining Slots, Academic Year, and Qualification Criteria (`criteria`).
- **Pre-conditions & Constraints:** Student must be `ACTIVE` and eligible (`StudentProfile.isEligible === true`). Students who already have an `ACTIVE` placement cannot submit new applications, and duplicate applications to the same capacity post are rejected (`409 Conflict`).
- **Cover Note & Withdrawal (`PlacementApplication`):** Supports an optional cover note on submission, live statuses (`PENDING`, `APPROVED`, `REJECTED`, `WITHDRAWN`), and withdrawing a `PENDING` application.

#### ST-FR-03: Placement Letter, Dates & Pending Assignment States
*Traceable to: `FR-ST-06`, `FR-ST-07`*

- **Additional Placement Fields:** Displays Company Sector, Office Address, Contact Email/Phone, Placement Start/End Dates, Placement Status, downloadable **Official Assignment Letter** (`assignmentLetterUrl`), and Academic Mentor Staff ID (`identifier`).
- **Empty & Pending States:**
  - Students without a placement see a clear empty state explaining placement is pending.
  - Displays *"Pending Supervisor Assignment"* until assigned by the Company Representative.
  - Displays *"Pending Mentor Assignment"* until assigned by the Department Head.

#### ST-FR-04: Dual Task Sources & Student Progress Updates
*Traceable to: `FR-ST-05`*

- **Task Types & Filtering:** Displays all `Task` records linked to the active `Placement`, filterable by `taskType` (`WORKPLACE` from Industry Supervisor vs. `ACADEMIC_REVIEW` from Academic Mentor) and `status` (`PENDING`, `IN_PROGRESS`, `SUBMITTED`, `COMPLETED`), with clear source labels.
- **Progress Updates:** Students can update task progress status (e.g., `IN_PROGRESS` / `SUBMITTED`) and attach a completion note or artifact URL if required.

#### ST-FR-05: Interim Reports, File Limits & Approval Lock
*Traceable to: `FR-ST-04`, `FR-MN-04`, `FR-MN-06`, `FR-SP-05`*

- **Report Types & Metadata (`Report`):** Supports `reportType` values `WEEKLY`, `INTERIM`, and `FINAL`, with `weekNumber` (for weekly reports), `title`, `summary`, and `fileUrl`.
- **File Validation:** Accepts PDF/DOCX uploads up to **5MB** and rejects unsupported types or oversized files (`INVALID_FILE_TYPE` / `FILE_TOO_LARGE`).
- **Review Statuses & Lock:** Tracks `SUBMITTED`, `REVISION_REQUESTED`, and `APPROVED`; `APPROVED` reports are locked from further edits. `ReportComment` feedback is displayed chronologically with author name and role attribution.

#### ST-FR-06: Interim Deadline, Defense Room & Defense Statuses
*Traceable to: `FR-ST-11`*

- **Academic Schedule:** Includes the **interim report deadline** alongside start/end dates and the final report submission deadline.
- **Defense Schedule (`DefenseSchedule`):** Displays Defense Date, Start Time, End Time, Assigned Defense Room (`DefenseRoom.name`, `buildingLocation`, or online `meetingLink`), Project Title, and Defense Status (`SCHEDULED`, `PRESENT`, `ABSENT`, `RESCHEDULED`, `EVALUATED`).

#### ST-FR-07: Finalized Evaluation & Authorization Enforcement
*Traceable to: `FR-ST-10`*

- **Finalization Filter:** Exposes `DefenseEvaluation.totalScore` and evaluator remarks only where `isFinalized = true`; draft evaluations (`isFinalized = false`) remain hidden.
- **Access Enforcement:** Attempting to access any other student's grades/marks returns `403 Forbidden`.

#### ST-FR-08: Appeal Categories, Zod Validation & Immutability
*Traceable to: `FR-ST-09`*

- **Appeal Fields & Categories (`Appeal`):** Supports `category` (`PLACEMENT`, `EVALUATION`, `ATTENDANCE`, `OTHER`), `subject`, `description`, optional supporting attachment (`evidenceUrl`, PDF/DOCX), and `resolutionNote`.
- **Validation & Lifecycle:** Validates non-empty `subject` and `description` via Zod. Tracks statuses `OPEN`, `UNDER_REVIEW`, `RESOLVED`, and `DISMISSED`. Students cannot edit or delete an appeal once it is `UNDER_REVIEW`, `RESOLVED`, or `DISMISSED`.

#### ST-FR-09: Notification Drawer & Read-State Tracking
*Traceable to: `FR-ST-08`*

- **Real-Time UI & Scoping:** Provides an unread badge counter and notification drawer (`Notification`) strictly scoped to `recipientId === currentUser.id`.
- **Read Tracking:** Students can mark individual notifications or all notifications as read (`isRead = true`, `readAt`), updating the unread count immediately.

### 8.3 Data Entities Accessed (`docs/DATABASE_SCHEMA_PLAN.md`)

| Entity | Access Type | Purpose |
| :--- | :--- | :--- |
| `StudentProfile` | Read | Eligibility status, academic year, batch, CGPA. |
| `CompanyCapacity` & `Company` | Read | Browse approved companies and open slots. |
| `PlacementApplication` | Create, Read, Update (Withdraw) | Submit and track internship applications. |
| `Placement` | Read | View assigned company, mentor, supervisor, and assignment letter. |
| `Task` | Read, Update (Progress) | View assigned workplace/academic tasks. |
| `Report` & `ReportComment` | Create, Read, Update (Revise) | Upload interim/final/weekly reports and read feedback. |
| `DefenseSchedule` & `DefenseRoom` | Read | View defense date, time, and room/link. |
| `DefenseEvaluation` | Read (Finalized only) | View finalized numerical evaluation scores and remarks. |
| `Appeal` | Create, Read | Submit appeals and track resolution status. |
| `Notification` | Read, Update (`isRead`) | View and acknowledge system alerts. |

### 8.4 Module Requirements Traceability Matrix

| Module Requirement | Global Requirement ID | QA Priority |
| :--- | :--- | :--- |
| **ST-FR-01** (Login & Logout) | `FR-ST-01`, `FR-ST-02` | P0 (Critical) |
| **ST-FR-02** (View Companies & Apply) | `FR-ST-03` | P0 (Critical) |
| **ST-FR-03** (View Company, Supervisor & Mentor) | `FR-ST-06`, `FR-ST-07` | P0 (Critical) |
| **ST-FR-04** (View Assigned Tasks) | `FR-ST-05` | P1 (High) |
| **ST-FR-05** (Upload Reports & View Feedback) | `FR-ST-04` | P0 (Critical) |
| **ST-FR-06** (View Academic & Defense Schedules) | `FR-ST-11` | P1 (High) |
| **ST-FR-07** (View Grades / Marks) | `FR-ST-10` | P0 (Critical) |
| **ST-FR-08** (Appeal Against Decision) | `FR-ST-09` | P1 (High) |
| **ST-FR-09** (Get Notifications) | `FR-ST-08` | P1 (High) |
