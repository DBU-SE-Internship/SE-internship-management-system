# Student Module — Functional Requirements Specification

> **Module Name:** Student (`student`)  
> **Target System:** Software Engineering Internship Management System (SEIMS)  
> **Primary Actor:** Student (`STUDENT`, University Insider Portal)  
> **Document Status:** Detailed Specification  

---

## 1. Module Overview

The **Student Module** provides Debre Birhan University Software Engineering students with a centralized workspace across the entire internship lifecycle—from browsing approved industry capacities and submitting placement requests, to tracking assigned tasks, uploading interim and final reports, viewing schedules, submitting appeals, and checking final evaluation marks.

### 1.1 Module Stakeholders & Interactions
- **Student (Primary User):** Applies to companies, tracks tasks, submits reports, views schedules/grades, and files appeals.
- **Department Head:** Provisions student accounts, approves company capacities, finalizes placements, assigns mentors, schedules defenses, and reviews appeals.
- **Academic Mentor:** Reviews student reports, adds feedback comments, and assigns academic review tasks.
- **Industry Supervisor:** Assigns workplace tasks, records attendance, and comments on student reports.
- **Defense Committee:** Evaluates final deliverables and submits numerical defense scores.

---

## 2. Detailed Functional Requirements

### ST-FR-01: Student Authentication (Login & Logout)
*Traceable to: `FR-ST-01`, `FR-ST-02`, `FR-AUTH-01`, `FR-AUTH-04`*

- **User Story:** As a Student, I want to securely log in through the University Portal and log out when finished so that my internship records and submissions remain protected.
- **Detailed Description:**
  - Students authenticate via the **University Portal (Insiders)** (`/insider/login`) using their university email/credentials managed by Better Auth.
  - Newly provisioned students with `status = PENDING_PASSWORD_CHANGE` are redirected to set their private password before accessing the student dashboard.
  - Students can log out from any screen, terminating their active session in `sessions` and returning to `/insider/login`.
- **Acceptance Criteria (QA):**
  - [ ] Student cannot log in via `/partner/login` (Outsider portal).
  - [ ] Deactivated (`INACTIVE`) student accounts are denied access.
  - [ ] Logging out invalidates the session cookie and blocks subsequent protected API calls.

---

### ST-FR-02: View Available Companies & Submit Internship Request / Application
*Traceable to: `FR-ST-03`*

- **User Story:** As a Student, I want to browse approved partner companies and their published internship criteria so that I can submit an internship placement request.
- **Detailed Description:**
  - Displays a searchable, filterable list of companies with active partnerships (`partnershipStatus = ACTIVE`) and approved capacities (`CompanyCapacity.status = APPROVED`, `remainingSlots > 0`).
  - Each listing shows: Company Name, Industry Sector, Address, Remaining Slots, Academic Year, and Qualification Criteria (`criteria`).
  - **Application Submission (`PlacementApplication`):**
    - Eligible students (`StudentProfile.isEligible === true`) can select a company capacity and submit a placement request with an optional cover note.
    - Students can view the live status of their submitted applications (`PENDING`, `APPROVED`, `REJECTED`, `WITHDRAWN`) and withdraw a `PENDING` application if needed.
- **Pre-conditions:** Student is `ACTIVE` and marked eligible (`isEligible = true`).
- **Acceptance Criteria (QA):**
  - [ ] Only `APPROVED` company capacities with `remainingSlots > 0` are selectable for new applications.
  - [ ] Duplicate applications to the same capacity post are rejected (`409 Conflict`).
  - [ ] Students who already have an `ACTIVE` placement cannot submit new applications.

---

### ST-FR-03: View Assigned Company, Industry Supervisor & Academic Mentor
*Traceable to: `FR-ST-06`, `FR-ST-07`*

- **User Story:** As a Student, I want to view my assigned hosting company, industry supervisor, and academic mentor details so that I know who to report to and collaborate with during my internship.
- **Detailed Description:**
  - Once a `Placement` is created by the Department Head:
    - **Company Details:** Company Name, Sector, Office Address, Contact Email/Phone, Placement Start/End Dates, Placement Status, and downloadable Official Assignment Letter (`assignmentLetterUrl`).
    - **Industry Supervisor Details:** Supervisor Full Name, Email, Phone Number (shown once assigned by the Company Representative; otherwise displays *"Pending Supervisor Assignment"*).
    - **Academic Mentor Details:** Mentor Full Name, Staff ID (`identifier`), Email, Phone Number (shown once assigned by the Department Head; otherwise displays *"Pending Mentor Assignment"*).
- **Acceptance Criteria (QA):**
  - [ ] Students without a placement see a clear empty state explaining placement is pending.
  - [ ] Students can only view their own placement, mentor, and supervisor details.

---

### ST-FR-04: View Assigned Tasks
*Traceable to: `FR-ST-05`*

- **User Story:** As a Student, I want to view tasks assigned to me by my industry supervisor and academic mentor so that I can complete my work on schedule.
- **Detailed Description:**
  - Displays all `Task` records linked to the student's active `Placement`, filterable by `taskType` (`WORKPLACE` vs. `ACADEMIC_REVIEW`) and `status` (`PENDING`, `IN_PROGRESS`, `SUBMITTED`, `COMPLETED`).
  - Each task displays: Title, Description, Assigned By (Supervisor or Mentor name & role), Task Type, Due Date, and Current Status.
  - Students can update task progress status (e.g., `IN_PROGRESS` / `SUBMITTED`) and attach a completion note or artifact URL if required.
- **Acceptance Criteria (QA):**
  - [ ] Both `WORKPLACE` (Supervisor) and `ACADEMIC_REVIEW` (Mentor) tasks appear with clear source labels.
  - [ ] A student cannot view or modify tasks belonging to another student.

---

### ST-FR-05: Upload Reports (Weekly, Interim & Final) & View Feedback
*Traceable to: `FR-ST-04`, `FR-MN-04`, `FR-MN-06`, `FR-SP-05`*

- **User Story:** As a Student, I want to upload my weekly, interim, and final internship reports and view comments from my supervisor and mentor so that I can revise and get them approved.
- **Detailed Description:**
  - **Report Submission (`Report`):**
    - Students select `reportType` (`WEEKLY`, `INTERIM`, or `FINAL`), provide `weekNumber` (for weekly reports), `title`, `summary`, and upload a PDF/DOCX document (`fileUrl`, max 5MB).
    - Submitted reports become visible to both the assigned **Academic Mentor** and **Industry Supervisor**.
  - **Review Status & Revision Loop:**
    - Displays report status: `SUBMITTED`, `REVISION_REQUESTED`, or `APPROVED`.
    - Displays all `ReportComment` feedback left by the Mentor or Supervisor chronologically.
    - If marked `REVISION_REQUESTED`, the student can upload a revised document and resubmit.
- **Pre-conditions:** Student has an `ACTIVE` placement.
- **Acceptance Criteria (QA):**
  - [ ] Rejects unsupported file types or files exceeding 5MB (`INVALID_FILE_TYPE` / `FILE_TOO_LARGE`).
  - [ ] `APPROVED` reports are locked from further edits.
  - [ ] Mentor and Supervisor comments are clearly attributed by author name and role.

---

### ST-FR-06: View Academic & Defense Schedules
*Traceable to: `FR-ST-11`*

- **User Story:** As a Student, I want to view my academic internship timeline and my scheduled defense details so that I never miss deadlines or my defense session.
- **Detailed Description:**
  - **Academic Schedule:** Displays key departmental milestones (internship start/end dates, interim report deadline, final report submission deadline).
  - **Defense Schedule (`DefenseSchedule`):** Once scheduled by the Department Head, displays:
    - Defense Date, Start Time, and End Time.
    - Assigned Defense Room (`DefenseRoom.name`, `buildingLocation`, or `meetingLink`).
    - Project Title and Defense Status (`SCHEDULED`, `PRESENT`, `ABSENT`, `RESCHEDULED`, `EVALUATED`).
- **Acceptance Criteria (QA):**
  - [ ] Only the logged-in student's defense schedule is displayed.
  - [ ] Schedule updates (e.g., `RESCHEDULED`) reflect immediately.

---

### ST-FR-07: View Evaluations, Grades & Marks
*Traceable to: `FR-ST-10`*

- **User Story:** As a Student, I want to view my finalized internship evaluation scores and marks so that I know my performance results.
- **Detailed Description:**
  - Displays finalized numerical evaluation results once released/consolidated:
    - Defense Committee numerical evaluation scores (`DefenseEvaluation.totalScore` where `isFinalized = true`) and evaluator remarks.
    - Consolidated departmental mark breakdown (once approved/published by the Department Head).
  - Draft (`isFinalized = false`) evaluations are hidden from the student.
- **Acceptance Criteria (QA):**
  - [ ] Unfinalized / draft committee scores are never exposed to the student.
  - [ ] Student can only view their own grades/marks (`403 Forbidden` for any other student's ID).

---

### ST-FR-08: Appeal Against Decisions
*Traceable to: `FR-ST-09`*

- **User Story:** As a Student, I want to submit an appeal against a placement, attendance, or evaluation decision so that my concern is formally reviewed by the department.
- **Detailed Description:**
  - Students can submit an `Appeal` specifying:
    - `category`: `PLACEMENT`, `EVALUATION`, `ATTENDANCE`, or `OTHER`.
    - `subject` and detailed `description`.
    - Optional supporting evidence attachment (`evidenceUrl`, PDF/DOCX).
  - **Tracking:** Students can track appeal status (`OPEN`, `UNDER_REVIEW`, `RESOLVED`, `DISMISSED`) and read the Department Head's `resolutionNote` once reviewed.
- **Acceptance Criteria (QA):**
  - [ ] Appeal submission validates non-empty subject and description via Zod.
  - [ ] Students cannot edit or delete an appeal once it is `UNDER_REVIEW`, `RESOLVED`, or `DISMISSED`.

---

### ST-FR-09: Receive System Notifications
*Traceable to: `FR-ST-08`*

- **User Story:** As a Student, I want to receive real-time and in-app notifications for placement updates, report comments, task assignments, and defense schedules so that I stay informed.
- **Detailed Description:**
  - Displays an unread badge counter and notification drawer (`Notification`) for events targeting the student:
    - Placement application approved/rejected & official company assignment.
    - Mentor or Supervisor assigned.
    - New task assigned (`WORKPLACE` / `ACADEMIC_REVIEW`).
    - New comment or status change (`REVISION_REQUESTED` / `APPROVED`) on a submitted report.
    - Defense room/time scheduled or updated.
    - Appeal status updated.
  - Students can mark individual notifications or all notifications as read (`isRead = true`, `readAt`).
- **Acceptance Criteria (QA):**
  - [ ] Notifications are strictly scoped to `recipientId === currentUser.id`.
  - [ ] Marking as read updates the unread count immediately.

---

## 3. Data Entities Accessed (`docs/DATABASE_SCHEMA_PLAN.md`)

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

---

## 4. Module Requirements Traceability Matrix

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
