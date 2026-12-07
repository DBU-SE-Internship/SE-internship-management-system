# Software Requirements Specification (SRS)
## Software Engineering Internship Management System (SEIMS)

> **Institution:** Debre Birhan University — College of Computing, Department of Software Engineering  
> **Course:** Component Design (Group 3)  
> **Document Deliverable:** `docs/requirements/SRS.md` (Issue #678)  
> **Status:** Consolidated Draft for Team Review  

---

## Table of Contents
1. [Introduction](#1-introduction)
2. [Overall Description](#2-overall-description)
3. [System Actors and User Roles](#3-system-actors-and-user-roles)
4. [Functional Requirements by Module](#4-functional-requirements-by-module)
   - 4.1 [Authentication & Access Control Module (`auth`)](#41-authentication--access-control-module-auth)
   - 4.2 [Department Head Operations (`FR-DH`)](#42-department-head-operations-fr-dh)
   - 4.3 [Company Representative Module (`company-rep`)](#43-company-representative-module-company-rep)
   - 4.4 [Student Module (`student`)](#44-student-module-student)
   - 4.5 [Academic Advisor / Mentor Module (`mentor`)](#45-academic-advisor--mentor-module-mentor)
   - 4.6 [Workplace Supervisor Module (`supervisor`)](#46-workplace-supervisor-module-supervisor)
   - 4.7 [Defense Committee Module (`defense-committee`)](#47-defense-committee-module-defense-committee)
5. [Non-Functional Requirements (NFR)](#5-non-functional-requirements-nfr)
6. [External Interface Requirements](#6-external-interface-requirements)
7. [System Constraints, Assumptions, and Dependencies](#7-system-constraints-assumptions-and-dependencies)
8. [Requirements Traceability Matrix](#8-requirements-traceability-matrix)
9. [Ambiguities, Conflicts, and Open Questions for Team Clarification](#9-ambiguities-conflicts-and-open-questions-for-team-clarification)

---

## 1. Introduction

### 1.1 Purpose
This Software Requirements Specification (SRS) defines the consolidated system-level functional, non-functional, and interface requirements for the **Software Engineering Internship Management System (SEIMS)**. It unifies the baseline system specifications and module-level Functional Requirements Specifications (FRS) into a single reference for developers, QA engineers, and project leads.

### 1.2 Scope
SEIMS is a centralized, web-based platform designed to automate, coordinate, monitor, and evaluate the software engineering internship lifecycle at **Debre Birhan University (DBU)**. It replaces manual paper forms, spreadsheets, phone calls, and emails with role-based workflows covering:
- Closed, delegated user onboarding and dual-portal access control.
- Industry partnership, MoU, and internship capacity management.
- Student placement requests, approvals, and advisor/supervisor assignments.
- Workplace/academic task tracking, daily attendance recording, and weekly/interim/final reporting.
- Mid-internship supervision visits, direct messaging, and real-time/in-app notifications.
- Oral defense scheduling, rubric-based numerical evaluation, grade visibility, and student appeals.

#### Scope Boundaries & Exclusions (Initial Release)
Per the project proposal (`docs/formal-documents/proposal.pdf`), SEIMS:
- Focuses specifically on Software Engineering internship management at DBU (while maintaining an extensible architecture for future institutional expansion).
- Does **not** replace the university's existing Student Information System (SIS), Learning Management System (LMS), General Examination Management System, or HR system.
- Excludes from the initial release:
  - Advanced algorithmic auto-matching of students to companies.
  - SMS gateway integration.
  - Complex automated scheduling algorithms.
  - Direct external university information system integration.
  - Advanced predictive analytics and automated accreditation document generation.

### 1.3 Definitions, Acronyms, and Abbreviations

| Term / Acronym | Definition |
| :--- | :--- |
| **SEIMS** | Software Engineering Internship Management System |
| **DBU** | Debre Birhan University |
| **DH / HoD** | Department Head (Head of Department) |
| **ST** | Student |
| **MN** | Mentor (Academic Advisor) |
| **CR** | Company Representative (Industry Representative) |
| **SP** | Supervisor (Industry / Workplace Supervisor) |
| **DC** | Defense Committee |
| **RBAC** | Role-Based Access Control |
| **MoU** | Memorandum of Understanding |
| **FRS** | Functional Requirements Specification |
| **Insider Portal** | Authentication and workspace entry for DBU members (`DEPARTMENT_HEAD`, `STUDENT`, `MENTOR`, `DEFENSE_COMMITTEE`) |
| **Outsider Portal** | Authentication and workspace entry for external industry partners (`COMPANY_REP`, `SUPERVISOR`) |

### 1.4 Reference Documents
This SRS consolidates requirements from the following repository artifacts without altering their intended meaning:
- `docs/formal-documents/proposal.pdf` — Group 3 Project Proposal
- `docs/FUNCTIONAL_REQUIREMENTS.md` — Baseline System-Wide Functional Requirements
- `docs/ARCHITECTURE.md` — System Architecture & Unified Folder Structure
- `docs/TECH_STACK.md` — Approved Technology Stack
- `docs/API_CONVENTIONS.md` — REST API Conventions & Standards
- `docs/DATABASE_SCHEMA_PLAN.md` — Database Schema Plan
- `docs/QA_GUIDELINES.md` — Quality Assurance Guidelines & Testing Standards
- `docs/modules/auth/FUNCTIONAL_REQUIREMENTS.md`
- `docs/modules/student/FUNCTIONAL_REQUIREMENTS.md`
- `docs/modules/Advisor(Mentor)/FunctionalRequirments.md` *(Draft — Pending Team Approval)*
- `docs/modules/Company -Representative/functional_requirement.md`
- `docs/modules/defense-committee/FUNCTIONAL_REQUIREMENTS.md` *(Baseline Draft)*
- `docs/modules/supervisor/FUNCTIONAL_REQUIREMENTS.md` *(Active Specification)*

---

## 2. Overall Description

### 2.1 Product Perspective
SEIMS follows a **Decoupled Modular Monolith** architecture organized into 1:1 vertical feature slices across a Next.js frontend (`client/`) and an Express.js REST backend (`server/`) backed by PostgreSQL via Prisma ORM. Real-time notifications are delivered via Socket.io, and file uploads (reports, slides, evidence) are handled via Multer.

### 2.2 High-Level Product Functions
1. **Identity & Access Management:** Delegated user provisioning (no public self-registration), forced first-login password setup, password recovery, account activation/deactivation, and dual-portal RBAC.
2. **Industry & Capacity Management:** Company registration, partnership tracking, capacity announcements (`DRAFT`, `SUBMITTED`, `APPROVED`, `REVISION_REQUESTED`), and selection criteria definition.
3. **Placement & Assignment:** Student placement requests, DH approval and company assignment, assignment letter access, and mentor/supervisor assignment.
4. **Monitoring, Tasks & Attendance:** Supervisor/mentor task assignment and scoring, daily attendance tracking (`PRESENT`, `ABSENT`, `LATE`, `EXCUSED`) with 5-day absence alerts, and weekly/interim/final report submission and review.
5. **Supervision & Communication:** Supervision visit scheduling and confirmation/rescheduling, direct messaging between Academic Advisors and Workplace Supervisors/Students, and in-app notifications.
6. **Defense, Evaluation & Appeals:** Defense room creation, candidate timetabling, rubric-based numerical scoring, final grade publication, and student appeals/grievances.

### 2.3 Operating Environment
- **Client:** Modern web browsers running Next.js 16 (App Router) / React 19 / TypeScript / Tailwind CSS v4.
- **Server:** Node.js (v20.x LTS+) running Express.js v4.x + TypeScript v5.x.
- **Database:** PostgreSQL v15+/v16 managed via Prisma ORM.

---

## 3. System Actors and User Roles

Per `docs/FUNCTIONAL_REQUIREMENTS.md`, `docs/ARCHITECTURE.md`, and `docs/modules/auth/FUNCTIONAL_REQUIREMENTS.md`, the implemented system enforces **6 primary authenticated roles** partitioned across two portals:

| Role Enum | Actor Name | Portal Type | Primary Responsibilities |
| :--- | :--- | :--- | :--- |
| `DEPARTMENT_HEAD` | Department Head (`DH`) | `INSIDER` | Provisions users and companies; approves partnerships and capacities; assigns students to companies, mentors, and defense committees; creates defense rooms; monitors attendance; activates/deactivates accounts. |
| `STUDENT` | Student (`ST`) | `INSIDER` | Browses approved opportunities; submits/tracks placement requests; views assigned company, mentor, and supervisor; completes tasks; submits weekly/interim/final reports; views published grades; submits appeals. |
| `MENTOR` | Academic Advisor / Mentor (`MN`) | `INSIDER` | Monitors assigned students' progress and attendance; reviews and approves/reopens weekly, midterm, and final reports; schedules supervision visits; communicates with supervisors and students; assigns academic review tasks. |
| `DEFENSE_COMMITTEE` | Defense Committee (`DC`) | `INSIDER` | Views assigned defense rooms and candidate timetables; inspects final deliverables; marks defense attendance; evaluates candidates using the departmental numerical rubric and submits finalized scores. |
| `COMPANY_REP` | Company Representative (`CR`) | `OUTSIDER` | Completes company profile; announces internship capacities and selection criteria; views assigned students; provisions and manages workplace supervisors; assigns students to supervisors; monitors company internship progress. |
| `SUPERVISOR` | Industry / Workplace Supervisor (`SP`) | `OUTSIDER` | Assigns and scores workplace tasks; calculates evaluation percentages; records daily attendance (triggering 5-day absence alerts); comments on reports; drafts/submits Final Internship Report to DH; responds to supervision visits; messages Academic Advisors. |

*(See Section 9.2 regarding additional actor names mentioned in `proposal.pdf` and `README.md`.)*

---

## 4. Functional Requirements by Module

All requirements below preserve their original module identifiers and baseline traceability tags.

---

### 4.1 Authentication & Access Control Module (`auth`)
*Source: `docs/modules/auth/FUNCTIONAL_REQUIREMENTS.md` & `docs/FUNCTIONAL_REQUIREMENTS.md` (`FR-AUTH`)*

| ID | Traceable To | Actor(s) | Requirement Summary & Behavioral Rules |
| :--- | :--- | :--- | :--- |
| **AUTH-FR-01** | `FR-AUTH-01`, `FR-AUTH-04`, `FR-DH-01`, `FR-ST-01`, `FR-MN-01`, `FR-CR-01`, `FR-SP-01` | All 6 Roles | **Unified User Authentication (Login):** Users authenticate via email and password. Pre-session checks verify credentials, reject `INACTIVE` accounts (`403 Forbidden`), redirect `PENDING_PASSWORD_CHANGE` users to forced password setup (`AUTH-FR-06`), and establish a session for `ACTIVE` accounts, redirecting to their role dashboard. Cross-portal login is blocked. *(See Section 9.3 on login route discrepancy.)* |
| **AUTH-FR-02** | `FR-AUTH-01`, `FR-DH-02`, `FR-ST-02`, `FR-MN-02`, `FR-CR-02`, `FR-SP-02` | Any Authenticated User | **Logout & Session Termination:** Users can log out from the navbar/sidebar; the server invalidates/deletes the active session record, clears the session cookie, blocks subsequent protected API calls (`401 Unauthorized`), and redirects to login. |
| **AUTH-FR-03** | `FR-DH-03`, `FR-AUTH-02` | `DEPARTMENT_HEAD` | **Delegated User Provisioning by Department Head:** DH registers `STUDENT` (`INSIDER`, with academic metadata), `MENTOR` / `DEFENSE_COMMITTEE` (`INSIDER`), and `COMPANY_REP` (`OUTSIDER`, linked to `companyId`). System validates unique `email` and `identifier` (`409 Conflict` on duplicate), records `createdById`, generates a temporary password, sets `status = PENDING_PASSWORD_CHANGE`, and sends onboarding instructions. Non-DH callers receive `403 Forbidden`. |
| **AUTH-FR-04** | `FR-CR-04`, `FR-CR-05`, `FR-AUTH-02` | `COMPANY_REP` | **Delegated Supervisor Provisioning by Company Representative:** CR registers `SUPERVISOR` (`OUTSIDER`) accounts strictly bound to the CR's own `companyId` (cannot be overridden), records `createdById`, generates a temporary password, and sets `status = PENDING_PASSWORD_CHANGE`. CR cannot provision other roles or manage other companies' supervisors. |
| **AUTH-FR-05** | `FR-DH-10`, `FR-CR-05` | `DEPARTMENT_HEAD`, `COMPANY_REP` | **Account Activation & Deactivation:** DH can toggle `ACTIVE` / `INACTIVE` for `STUDENT`, `MENTOR`, `DEFENSE_COMMITTEE`, and `COMPANY_REP`; CR can toggle `SUPERVISOR` within their own `companyId` (`403 Forbidden` across companies). Users cannot deactivate themselves. Deactivation immediately revokes all active `sessions` for that user. |
| **AUTH-FR-06** | `FR-AUTH-01`, `FR-AUTH-02` | Newly Provisioned Users | **First-Time Password Setup:** Users with `status = PENDING_PASSWORD_CHANGE` are blocked from dashboard routes and redirected to `/change-password`. New passwords must be at least 8 characters with at least one uppercase letter, one lowercase letter, and one number. Upon success, status transitions to `ACTIVE`. |
| **AUTH-FR-07** | `FR-AUTH-03` | `ACTIVE` Users | **Forgot Password & Secure Reset:** Users request a reset via registered email; system generates a single-use token in `verifications` with a **30-minute expiration** and always returns a generic `200 OK` response (anti-enumeration). Completing reset updates the password hash, consumes the token, and revokes all prior active sessions. |
| **AUTH-FR-08** | `FR-AUTH-01`, `FR-AUTH-04` | System Enforcement | **RBAC & Session Guarding:** Backend `authenticateSession` resolves sessions (`401` if missing/expired, `403` if `INACTIVE`), and `requireRole` enforces role lists (`403` on mismatch). Frontend route middleware and `<RoleGuard>` enforce role boundaries and UI visibility. |

---

### 4.2 Department Head Operations (`FR-DH`)
*Source: `docs/FUNCTIONAL_REQUIREMENTS.md` (Section 2.1)*  
*(Note: No standalone module FRS file exists under `docs/modules/Head Department/`; see Section 9.1.)*

| ID | Requirement | Description |
| :--- | :--- | :--- |
| **FR-DH-01** | **Login** | The Department Head can securely log in to the system using authorized credentials. |
| **FR-DH-02** | **Logout** | The Department Head can securely log out and terminate their active session. |
| **FR-DH-03** | **Register Stakeholders** | The Department Head can register new students, mentors, and companies in the system. |
| **FR-DH-04** | **Assign Students to Company** | The Department Head can assign students to an approved company for their internship. |
| **FR-DH-05** | **Assign Mentor for Students** | The Department Head can assign an academic mentor to each student. |
| **FR-DH-06** | **Assign Defense Committee** | The Department Head can assign faculty members to serve on the defense committee for students. |
| **FR-DH-07** | **Create Defense Rooms** | The Department Head can create and configure defense rooms (physical or virtual slots) for scheduled defenses. |
| **FR-DH-08** | **Mentor Management** | The Department Head can manage mentor profiles, allocations, and mentor-related settings. |
| **FR-DH-09** | **Students Attendance Management** | The Department Head can view, monitor, and manage student attendance records. |
| **FR-DH-10** | **Activate / Deactivate Users** | The Department Head can activate or deactivate mentor and student accounts. |
| **FR-DH-11** | **Manage Partnerships** | The Department Head can manage institutional partnership records with software industry companies. |

---

### 4.3 Company Representative Module (`company-rep`)
*Source: `docs/modules/Company -Representative/functional_requirement.md` & `docs/FUNCTIONAL_REQUIREMENTS.md` (`FR-CR`)*  
*Precondition: Only companies with a verified, pre-existing partnership agreement with DBU may access this module.*

| ID | Traceable To | Requirement Summary & Behavioral Rules |
| :--- | :--- | :--- |
| **CR-FR-01** *(orig. `FR-01`)* | `FR-CR-01`, `FR-CR-02`, `FR-DH-03` | **Company Representative Account Provisioning & Profile Management:** DH registers CR (name, official email, contact info, associated company) linked to a verified partnership and sends an activation invite. CR activates account, sets credentials, and completes/updates company profile (company name, Commercial Registration/TIN, industry sector, office address, website, representative contact). Access to internship management is restricted until company and partnership information are verified. |
| **CR-FR-02** *(orig. `FR-02`)* | `FR-CR-03` | **Internship Capacity Management:** CR creates capacity announcements per academic year/semester specifying total student capacity, saves as `DRAFT`, submits to DH for approval, and tracks statuses: `DRAFT`, `SUBMITTED`, `APPROVED`, `REVISION_REQUESTED`. |
| **CR-FR-03** *(orig. `FR-03`)* | `FR-CR-03` | **Student Selection Criteria Management:** CR defines minimum CGPA, required technical skills/languages/frameworks/tools, gender-related allocation preferences/reserved slots per university policy, required certifications/prerequisite courses, and work modality (`On-site`, `Hybrid`, `Remote`). Criteria can be updated while `DRAFT` or `REVISION_REQUESTED`. |
| **CR-FR-04** *(orig. `FR-04`)* | `FR-CR-06` | **Student Placement & Assignment Information Management:** CR views finalized students assigned by DH (name, student ID, technical area, placement status), accesses official university placement letters, and receives notifications on new assignments. CR cannot independently add, remove, or alter official placements. |
| **CR-FR-05** *(orig. `FR-05`)* | `FR-CR-05` | **Industry Supervisor Management:** CR registers supervisors (full name, corporate email, technical position, department/team), views and updates company supervisors, and deactivates/removes supervisors while preserving historical assignment records. |
| **CR-FR-06** *(orig. `FR-06`)* | `FR-CR-04` | **Student–Supervisor Assignment Management:** CR assigns officially placed students (individually or in groups by technical area) to registered supervisors, views current assignments, reassigns when needed while preserving assignment history, notifies the assigned supervisor, and updates the student's dashboard. |
| **CR-FR-07** *(orig. `FR-07`)* | `FR-CR-06`, `FR-CR-07` | **Internship Monitoring & Coordination:** CR views an overview of assigned students and supervisors, monitors status of weekly logbook reviews and industry evaluations, views pending/overdue supervisor activities, communicates with DH, and receives coordination notifications. |

---

### 4.4 Student Module (`student`)
*Source: `docs/modules/student/FUNCTIONAL_REQUIREMENTS.md` & `docs/FUNCTIONAL_REQUIREMENTS.md` (`FR-ST`)*

#### 4.4.1 Core Student Functional Requirements (`FR-ST-01` – `FR-ST-19`)

| ID | Module Group | Requirement | Description & Key Rules |
| :--- | :--- | :--- | :--- |
| **FR-ST-01** | Account Mgmt | **Student Registration** | Only the Head of Department can register students with required academic/personal info; prevents duplicate student IDs; notifies student on creation. |
| **FR-ST-02** | Account Mgmt | **Login** | Student securely logs in via `/insider/login` (University Insider Portal) using registered credentials; `PENDING_PASSWORD_CHANGE` triggers forced password change; `INACTIVE` accounts are denied. |
| **FR-ST-03** | Account Mgmt | **Manage Profile & Account Settings** | Student views registered profile, updates permitted personal info, and changes password; cannot modify restricted academic info, student ID, or role. |
| **FR-ST-04** | Account Mgmt | **Logout** | Student terminates active session, clears cookie, blocks protected API calls, and redirects to `/insider/login`. |
| **FR-ST-05** | Opportunity & Placement | **View Available Internship Opportunities** | Student views only DH-approved/published opportunities (`partnershipStatus = ACTIVE`, `CompanyCapacity.status = APPROVED`, `remainingSlots > 0`), including company details, positions, eligibility criteria, and deadlines; supports search/filtering. |
| **FR-ST-06** | Opportunity & Placement | **Request Internship Placement** | Eligible (`isEligible === true`) `ACTIVE` student without an active placement submits a placement request with optional cover note; prevents expired/duplicate requests (`409 Conflict`); records `PENDING` status for DH review. |
| **FR-ST-07** | Opportunity & Placement | **View Placement Request Status** | Student tracks submitted requests (`PENDING`, `APPROVED`, `REJECTED`, `WITHDRAWN`), decision dates, and DH comments; may withdraw a `PENDING` application. |
| **FR-ST-08** | Opportunity & Placement | **View Assigned Internship Placement** | Student views official DH-assigned company, position, sector, office address, contact info, start/end dates, status, and downloadable Official Assignment Letter (`assignmentLetterUrl`); cannot modify assignment. |
| **FR-ST-09** | Supervision & Tasks | **View Assigned Academic Advisor** | Student views assigned Mentor's name, Staff ID (`identifier`), email, contact details, and assignment status (or *"Pending Mentor Assignment"*). |
| **FR-ST-10** | Supervision & Tasks | **View Assigned Industry Supervisor** | Student views assigned Workplace Supervisor's name, position, email, and contact details (or *"Pending Supervisor Assignment"*). |
| **FR-ST-11** | Supervision & Tasks | **View Assigned Tasks** | Student views `Task` records linked to their active `Placement`, filterable by `taskType` (`WORKPLACE` vs. `ACADEMIC_REVIEW`) and `status` (`PENDING`, `IN_PROGRESS`, `SUBMITTED`, `COMPLETED`), and updates progress status/notes/artifact URL. |
| **FR-ST-12** | Reporting | **Submit Weekly Internship Reports** | Student submits `WEEKLY` (with `weekNumber`), `INTERIM`, and `FINAL` reports (PDF/DOCX up to **5MB**; rejects `INVALID_FILE_TYPE` / `FILE_TOO_LARGE`). Academic Advisor and Industry Supervisor review independently without waiting for one another. Tracks `SUBMITTED`, `REVISION_REQUESTED`, and `APPROVED` (locked once approved). |
| **FR-ST-13** | Document Mgmt | **Submit Final Internship Documents** | Student uploads final internship documents to their Academic Advisor for review, tracks correction requests, resubmits when requested, and obtains approval before proceeding to defense. |
| **FR-ST-14** | Feedback & Eval | **View Industry Supervisor Feedback** | Student views supervisor comments, corrections, and recommendations on tasks, reports, and workplace performance (read-only). |
| **FR-ST-15** | Feedback & Eval | **View Academic Advisor Feedback** | Student views advisor comments, corrections, and recommendations on weekly reports, final documents, and academic progress (read-only). |
| **FR-ST-16** | Feedback & Eval | **View Official Grades & Evaluation Results** | Student views evaluation marks and final grades from supervisor, advisor, and defense committee **only after official publication / finalization** (`isFinalized = true`); draft/unpublished results are hidden; accessing another student's grades returns `403 Forbidden`. |
| **FR-ST-17** | Appeals | **Submit Appeals** | Student submits appeals (`PLACEMENT`, `EVALUATION`, `ATTENDANCE`, `OTHER`) with `subject`, `description`, and optional `evidenceUrl` (PDF/DOCX); tracks statuses (`OPEN`, `UNDER_REVIEW`, `RESOLVED`, `DISMISSED`); cannot edit/delete once `UNDER_REVIEW` or finalized. |
| **FR-ST-18** | Schedules | **View Internship Schedules** | Student views supervision visit dates, weekly/interim/final report deadlines, and `DefenseSchedule` (date, start/end time, `DefenseRoom` / `meetingLink`, project title, and status `SCHEDULED`, `PRESENT`, `ABSENT`, `RESCHEDULED`, `EVALUATED`). |
| **FR-ST-19** | Notifications | **Receive Notifications** | Student receives notifications for placement decisions, assignments, tasks, report feedback, document reviews, published grades, appeals, and schedules; views unread counter/drawer and marks individual or all notifications as read. |

#### 4.4.2 Student Dashboard & Access Restrictions
- **Dashboard:** Displays placement status, assigned company/supervisor/advisor, tasks & deadlines, report statuses, feedback, final document status, published grades, supervision/defense schedules, and notifications/appeals.
- **Access Restrictions:** Students access only their own records, cannot self-register, cannot approve placements, cannot modify evaluations/grades, and cannot view unpublished grades.

*(Note: Section 8 of `docs/modules/student/FUNCTIONAL_REQUIREMENTS.md` also defines `ST-FR-01` – `ST-FR-09` as technical expansions mapped to the requirements above; see Section 9.6 for ID mapping discrepancies.)*

---

### 4.5 Academic Advisor / Mentor Module (`mentor`)
*Source: `docs/modules/Advisor(Mentor)/FunctionalRequirments.md` (Status: Draft — Pending Team Approval) & `docs/FUNCTIONAL_REQUIREMENTS.md` (`FR-MN`)*

| ID | Area | Requirement |
| :--- | :--- | :--- |
| **FR-MN-01 / FR-MN-02** | Auth | *(From `FUNCTIONAL_REQUIREMENTS.md`)* Mentor securely logs in and logs out using authorized credentials. |
| **FR-1.1 – FR-1.4** | Dashboard | Display total assigned students (navigable to student list/profiles), count of weekly reports awaiting review, and next scheduled supervision visit with countdown timer. |
| **FR-2.1 – FR-2.6** | Assigned Student Mgmt | View assigned students list, individual academic profiles, assigned company and Company Supervisor info, internship start/end dates, current internship status, and access attendance records, submitted reports, and supervision visit history. |
| **FR-3.1 – FR-3.5** | Progress Monitoring | Monitor progress via submitted activities/reports, view completed activities, identify students with delayed or insufficient progress, provide feedback, and request additional progress information. |
| **FR-4.1 – FR-4.8** | Report Management | View and review weekly reports; add comments/corrections; approve (accept) weekly reports (with ability to reopen and update); request revisions; view midterm and final reports; approve and digitally sign final internship report per department policy; submit approved/signed final report to the department. |
| **FR-5.1 – FR-5.5** | Attendance Monitoring | Automatically view daily attendance records entered by Company Supervisors; view weekly and monthly attendance summaries; filter by student and date range; receive notifications when attendance warning conditions (e.g., repeated absences/lateness) are met. |
| **FR-6.1 – FR-6.4** | Supervisor Communication | View Company Supervisor contact info via student profile; send requests for student progress updates; receive/review supervisor progress updates; communicate regarding progress and challenges. |
| **FR-7.1 – FR-7.10** | Supervision Visit Mgmt | Create supervision visit schedule selecting student and Company Supervisor, proposed date/time, and purpose; auto-notify Company Supervisor; view confirmation or rescheduling request; reschedule or cancel visits; record observations, findings, problems, and recommendations; view completed visit records. |
| **FR-8.1 – FR-8.4** | Direct Messaging | Initiate direct conversations with assigned students and their Company Supervisors; send/receive messages; maintain conversation history. |
| **FR-9.1 – FR-9.5** | In-App Notifications | Notify Mentor when a student submits a weekly/final report, when a supervisor responds to a visit, when attendance warning conditions are met, and when a new direct message arrives; view notification list and related activities. |
| **FR-MN-08** | Task Review | *(From `FUNCTIONAL_REQUIREMENTS.md`)* Mentor can assign review tasks or follow-up items (`ACADEMIC_REVIEW`) for students to complete. |

---

### 4.6 Workplace Supervisor Module (`supervisor`)
*Source: `docs/modules/supervisor/FUNCTIONAL_REQUIREMENTS.md` (Status: Active Specification) & `docs/FUNCTIONAL_REQUIREMENTS.md` (`FR-SP`)*

| ID | Area | Requirement |
| :--- | :--- | :--- |
| **FR-SP-01 / FR-SP-02** | Auth | *(From `FUNCTIONAL_REQUIREMENTS.md`)* Industry Supervisor securely logs in and logs out of the system. |
| **FR-1.1 – FR-1.5** | Dashboard | Display total assigned students, navigable summary cards (students, pending task reviews, attendance, evaluations), count of task submissions awaiting review, highlight students reaching **5 total `ABSENT` days**, and display upcoming/pending supervision visits and unread messages. |
| **FR-2.1 – FR-2.5** | Assigned Student Mgmt | Display students assigned by CR; block access to unassigned students; view permitted profile, academic details, company, placement dates/status, Academic Advisor contact info, and student's tasks, attendance, evaluation progress, and final report status. |
| **FR-3.1 – FR-3.8** | Task Assignment, Review & Scoring | Create/assign tasks (title, instructions, `maxScore > 0`, optional due date); edit before final evaluation submission; hard-delete only if no submissions/evaluations exist; cancel mistaken tasks (`CANCELLED`) excluding them from score calculations while preserving history; view submissions/resubmissions; review with feedback (`REVIEWED` or `RETURNED`); award/edit score `0 <= awardedScore <= maxScore` while evaluation is `DRAFT`; maintain at most one active evaluation per task. |
| **FR-4.1 – FR-4.6** | Supervisor Evaluation & % Calculation | Backend sums `maxScore` across active (non-`CANCELLED`) tasks for `totalMaxScore`; unsubmitted/unreviewed/unrevised active tasks count as `0`; calculate percentage `(totalAwardedScore / totalMaxScore) * 100` (`0.00–100.00%`) and block submission if `totalMaxScore === 0`; show itemized preview; lock final evaluation (`SUBMITTED`) unless reopened via approved workflow; expose percentage to student and grade consolidation. |
| **FR-5.1 – FR-5.5** | Daily Attendance & Absence Alerts | Record daily attendance (`PRESENT`, `ABSENT`, `LATE`, `EXCUSED`) with optional remark; enforce at most one record per student/placement/date (updatable); filter history by student, status, date range with weekly/monthly summaries; count cumulative `ABSENT` days (excluding `LATE` and `EXCUSED`) and flag student when `totalAbsentDays >= 5` for DH review/deactivation; expose records to Student and Academic Advisor and emit warning notifications. |
| **FR-6.1 – FR-6.4** | Report Feedback & Final Report | View shared student reports and add comments/feedback; draft **Final Internship Report** (completion summary, tasks overview, attendance overview, strengths, areas for improvement, recommendation); edit `DRAFT` and submit (`SUBMITTED`) to DH after internship completion; lock submitted report against silent edits. |
| **FR-7.1** | Advisor Visibility | Expose each assigned student's weekly progress on supervisor-assigned tasks (statuses, submission progress, scores, attendance summaries) to the Academic Advisor. *(Note: Module doc states Academic Advisors review weekly/midterm/final reports submitted by Students, not by Supervisors.)* |
| **FR-8.1 – FR-8.3** | Supervision Visit Responses | View scheduled supervision visits (date, time, purpose, advisor); respond by **confirming** or requesting **reschedule** with alternative/reason; make response immediately visible to Academic Advisor. |
| **FR-9.1 – FR-9.3** | Direct Messaging | Receive, initiate, and reply to direct messages with the assigned student's Academic Advisor; maintain conversation history. |
| **FR-10.1 – FR-10.5** | In-App Notifications | Notify supervisor on task submission/resubmission, visit schedule/reschedule/cancel, and new direct messages; trigger notifications to stakeholders on task assignment/review, 5-day `ABSENT` threshold, visit response, final evaluation submission, and Final Internship Report submission; navigate directly to related entity. |

---

### 4.7 Defense Committee Module (`defense-committee`)
*Source: `docs/modules/defense-committee/FUNCTIONAL_REQUIREMENTS.md` (Status: Baseline Draft) & `docs/FUNCTIONAL_REQUIREMENTS.md` (`FR-DC`)*

| ID | Traceable To | Requirement Summary & Behavioral Rules |
| :--- | :--- | :--- |
| **DC-FR-01** | `FR-DC-01`, `FR-DH-07` | **Defense Room & Session Allocation Viewing:** Displays assigned defense rooms/sessions including room name/number or virtual meeting link, campus/building location, session date/time window, and panel composition (fellow committee members). |
| **DC-FR-02** | `FR-DC-03`, `FR-ST-11` | **Candidate Defense Schedule & Timetable:** Displays non-overlapping, time-ordered candidate schedules in the assigned room (date, start/end time, student full name & ID, hosting company, project title, Academic Mentor name, status badge: `Scheduled`, `In Progress`, `Evaluated`, `Absent`, `Rescheduled`), filterable by date, status, and student ID/name. Only students in the member's assigned room are visible. |
| **DC-FR-03** | `FR-DC-02`, `FR-ST-04` | **Student Project Deliverables & Document Review:** Provides secure access to Final Internship Report (in-browser PDF preview & download), Defense Presentation Slides (`.pdf` or `.pptx`), Project Artifacts / Source Code Link (validated `http://` or `https://`), and Supervisor & Mentor approval summary. Missing/late documents flag `Deliverables Incomplete`. |
| **DC-FR-04** | `FR-DC-03`, `FR-DH-09` | **Candidate Attendance & Defense Status Verification:** Committee marks candidate session status (`Present`, `Absent`, `Rescheduled`), updating the Department Head dashboard in real time. |
| **DC-FR-05** | `FR-DC-04` | **Department Rubric Evaluation & Numerical Scoring:** Dynamically loads department rubric criteria (name, description, max score) when candidate is `Present`; validates each score within `[0, criterionMaxScore]`; calculates total numerical grade in real time; captures written evaluator remarks. |
| **DC-FR-06** | `FR-DC-04`, `FR-DH-06` | **Evaluation Finalization & Numerical Score Submission:** Supports **Save as Draft** and **Final Submission** (requires all active rubric criteria filled; locks sheet to read-only; modifications require DH-authorized audit trail). Transmits finalized numerical grade to DH for final grade consolidation. Prerequisite: student's final report must be approved by their Academic Mentor. |

---

## 5. Non-Functional Requirements (NFR)

Consolidated from `docs/formal-documents/proposal.pdf`, `docs/TECH_STACK.md`, `docs/API_CONVENTIONS.md`, `docs/QA_GUIDELINES.md`, and `docs/modules/auth/FUNCTIONAL_REQUIREMENTS.md`:

| Category | ID | Requirement |
| :--- | :--- | :--- |
| **Security & Auth** | **NFR-SEC-01** | **Closed Onboarding:** Public self-registration (`/signup`) must be disabled; accounts are provisioned only by `DEPARTMENT_HEAD` or `COMPANY_REP`. |
| **Security & Auth** | **NFR-SEC-02** | **RBAC & Portal Segregation:** Every protected endpoint must enforce authentication and role/portal checks; unauthorized roles receive `403 Forbidden`, unauthenticated callers receive `401 Unauthorized`. |
| **Security & Auth** | **NFR-SEC-03** | **Session & Cookie Security:** Session cookies must be `HttpOnly`, `SameSite=Lax` (or `Strict`), and `Secure` in production; passwords must be hashed; reset tokens expire in 30 minutes and are single-use. |
| **Security & Auth** | **NFR-SEC-04** | **Rate Limiting & Headers:** Login and forgot-password endpoints must enforce rate limiting; HTTP responses use `helmet` and strict `cors` configuration. |
| **Data Integrity** | **NFR-DAT-01** | **Relational Integrity & Immutability:** PostgreSQL ACID transactions and foreign keys enforce integrity; finalized defense evaluations (`isFinalized = true`), approved reports, and submitted supervisor evaluations/final reports are locked against silent edits. |
| **Auditability** | **NFR-AUD-01** | **Audit Trail:** Provisioned users record `createdById`; deactivation is soft (`INACTIVE`) to preserve historical placements, attendance, and evaluations; defense score modifications after finalization require DH authorization. |
| **Reliability** | **NFR-REL-01** | **Graceful Error Handling:** Standardized error envelopes (`{ success: false, error: { code, message, details } }`) must be returned; 0-byte, oversized (>5MB), or disallowed file uploads must fail cleanly without unhandled `500` errors. |
| **Maintainability** | **NFR-MNT-01** | **Modular Isolation:** Backend and frontend must adhere to 1:1 vertical slice isolation with zero cross-module private imports and strict TypeScript (no `any`). |
| **Performance & Usability** | **NFR-USE-01** | **Role-Tailored UX:** Every list/table must provide loading states and empty states; forms must provide field-level Zod validation errors; real-time notifications use Socket.io. |
| **Scalability** | **NFR-SCL-01** | **Future Expansion:** Architecture must allow future extension to additional departments or universities without redesigning core modules. |

---

## 6. External Interface Requirements

### 6.1 User Interfaces
- **Frontend Framework:** Next.js 16 (App Router) with React 19, Tailwind CSS v4, and `shadcn/ui` primitives.
- **Role-Based Dashboards:** Dedicated route groups under `(dashboard)/` for `department-head`, `student`, `mentor`, `company-rep`, `supervisor`, and `defense-committee`.
- **Authentication Views:** Unauthenticated route group `(auth)/` for login, forced password change, forgot password, and reset password.

### 6.2 Software & API Interfaces
- **RESTful API:** Express.js v4.x server exposed under `/api/*` using standardized JSON envelopes (`{ success, message?, data, pagination? }` and `{ success: false, error: { code, message, details } }`) per `docs/API_CONVENTIONS.md`.
- **Input Validation:** Zod schemas validate request bodies, route params, and query strings (`page`, `limit`, `sortBy`, `order`, `search`, `status`).
- **Timestamps:** All API timestamps use **ISO-8601 UTC** format.
- **File Uploads:** `multipart/form-data` via Multer; allowed formats `.pdf`, `.docx`, `.doc` (plus `.pptx` for defense slides per `DC-FR-03`); max file size **5MB**.
- **Real-Time Events:** Socket.io WebSocket server (`server/src/config/socket.ts`) for instant in-app notifications and status updates.
- **PDF Generation:** PDFKit / `@react-pdf/renderer` for official placement assignment letters and consolidated transcripts.

### 6.3 Database Interface
- **Database & ORM:** PostgreSQL v15+/v16 accessed exclusively via Prisma ORM (`server/prisma/schema.prisma`), spanning 31 planned tables across 9 domain groups (`docs/DATABASE_SCHEMA_PLAN.md`) using `cuid()` primary keys.

---

## 7. System Constraints, Assumptions, and Dependencies

### 7.1 Constraints
- **Approved Tech Stack Only:** Development must strictly use the technologies documented in `docs/TECH_STACK.md` (no unapproved dependencies).
- **Strict Vertical Slice Boundaries:** Cross-module imports of internal services/controllers are prohibited (`AGENTS.md`, `docs/ARCHITECTURE.md`).
- **File Upload Limits:** Attachments are capped at 5MB and restricted to approved document formats.

### 7.2 Assumptions
- All university stakeholders (Students, Mentors, Department Head, Defense Committee) have valid institutional email addresses.
- Partner companies have an established partnership/MoU with DBU prior to receiving `COMPANY_REP` credentials.
- Users have reliable internet access and modern web browsers to access SEIMS.

### 7.3 Dependencies
- **PostgreSQL Database:** Required for Prisma ORM persistence and Better Auth session/account storage.
- **Email Delivery Service (SMTP / Dev Preview):** Required for onboarding credentials and 30-minute password reset links (`AUTH-FR-03`, `AUTH-FR-07`).
- **Module-Level FRS Approvals:** Finalization of `Advisor(Mentor)` (Draft) and `Defense Committee` (Baseline Draft) specifications, plus missing Head Department FRS.

---

## 8. Requirements Traceability Matrix

| Module | Source File | Requirement ID Range | Primary Actor(s) |
| :--- | :--- | :--- | :--- |
| **Auth & Access Control** | `docs/modules/auth/FUNCTIONAL_REQUIREMENTS.md` | `AUTH-FR-01` – `AUTH-FR-08` | All 6 Roles |
| **Department Head** | `docs/FUNCTIONAL_REQUIREMENTS.md` | `FR-DH-01` – `FR-DH-11` | `DEPARTMENT_HEAD` |
| **Company Representative** | `docs/modules/Company -Representative/functional_requirement.md` | `FR-01` – `FR-07` (`CR-FR-01`–`07`) | `COMPANY_REP` |
| **Student** | `docs/modules/student/FUNCTIONAL_REQUIREMENTS.md` | `FR-ST-01` – `FR-ST-19`, `ST-FR-01` – `ST-FR-09` | `STUDENT` |
| **Academic Advisor (Mentor)** | `docs/modules/Advisor(Mentor)/FunctionalRequirments.md` | `FR-1.1` – `FR-9.5`, `FR-MN-08` | `MENTOR` |
| **Workplace Supervisor** | `docs/modules/supervisor/FUNCTIONAL_REQUIREMENTS.md` | `FR-1.1` – `FR-10.5` | `SUPERVISOR` |
| **Defense Committee** | `docs/modules/defense-committee/FUNCTIONAL_REQUIREMENTS.md` | `DC-FR-01` – `DC-FR-06` | `DEFENSE_COMMITTEE` |

---

## 9. Ambiguities, Conflicts, and Open Questions for Team Clarification

Per Issue #678, the following gaps, conflicts, and ambiguities were identified across the source documents and are reported here for team review rather than silently modified:

### 9.1 Missing Module-Level FRS Files
1. **Department Head (`Head Department`):** No `FUNCTIONAL_REQUIREMENTS.md` exists in `docs/modules/Head Department/` (only implementation reports exist). Requirements `FR-DH-01` – `FR-DH-11` were sourced from `docs/FUNCTIONAL_REQUIREMENTS.md`, leaving detailed acceptance criteria for DH capacity approval, placement assignment, defense room/schedule creation, and final grade consolidation undocumented at the module FRS level.
2. **Cross-Cutting Modules:** `docs/ARCHITECTURE.md` lists `notifications/` and `appeals/` as separate vertical modules, and `proposal.pdf` includes **Accreditation Evidence Management** and **Final Grade Consolidation**, none of which have dedicated module FRS files.

### 9.2 Conflicting Actor & Role Counts
- `docs/formal-documents/proposal.pdf` lists **10 actors** (including separate *Internship Coordinator*, *Internship Coordination Committee*, *Accreditation / QA Coordinator*, and *System Administrator*).
- `README.md` and `docs/QA_GUIDELINES.md` mention **7 roles** (including `System Administrator` / `ADMIN` and `ACADEMIC_ADVISOR` / `INDUSTRY_REP`).
- `docs/FUNCTIONAL_REQUIREMENTS.md`, `docs/ARCHITECTURE.md`, and `docs/modules/auth/FUNCTIONAL_REQUIREMENTS.md` standardize on **6 roles**: `DEPARTMENT_HEAD`, `STUDENT`, `MENTOR`, `COMPANY_REP`, `SUPERVISOR`, `DEFENSE_COMMITTEE`.
- **Clarification Needed:** Confirm that the 6-role model is the authoritative baseline and that Coordinator/Admin responsibilities are consolidated into `DEPARTMENT_HEAD`.

### 9.3 Conflicting Authentication & Session Mechanisms
1. **Login Routes:** `docs/ARCHITECTURE.md` and `docs/modules/student/FUNCTIONAL_REQUIREMENTS.md` (`ST-FR-01`) specify separate login routes (`/insider/login` vs. `/partner/login`), whereas `docs/modules/auth/FUNCTIONAL_REQUIREMENTS.md` (`AUTH-FR-01`) specifies a single unified `/login` interface calling `POST /api/portal-auth/login`.
2. **Session vs. JWT:** `docs/TECH_STACK.md` and `docs/API_CONVENTIONS.md` specify stateless `Authorization: Bearer <jwt_access_token>` headers, whereas `docs/ARCHITECTURE.md` and `docs/modules/auth/FUNCTIONAL_REQUIREMENTS.md` specify Better Auth with database-backed `sessions` and HTTP-only cookies.

### 9.4 Placement Workflow & Schema Mismatches
1. **Student Self-Application vs. DH-Assisted Placement:** `proposal.pdf` describes administrator-assisted placement without student applications, whereas Student FRS (`FR-ST-06`, `ST-FR-02`) and Company Rep FRS (`FR-02`, `FR-03`) describe students browsing capacities and submitting placement applications.
2. **Missing Schema Fields:** `ST-FR-02` references `StudentProfile.isEligible` and `CGPA`, and Company Rep `FR-03` references gender-based reserved slots, which are not shown in `student_profiles` or `company_capacities` in `docs/DATABASE_SCHEMA_PLAN.md`.

### 9.5 Report Review & Final Report Ownership Conflicts
1. **Weekly Report Review:** Student FRS (`FR-ST-12`) states both Academic Advisor and Industry Supervisor independently review student weekly reports, whereas Supervisor FRS (`FR-7` note) states *"Academic Advisors review weekly/midterm/final reports submitted directly by the Student, not submitted by the Workplace Supervisor"* while Supervisors focus on task scoring and submitting their own **Supervisor Final Internship Report** (`FR-6.2`) to the DH.
2. **Mentor Digital Signature & Task Assignment:** `Advisor(Mentor)/FunctionalRequirments.md` (`FR-4.7`, `FR-4.8`) is still marked **Draft — Pending Team Approval** and introduces digital signing of final reports, while omitting `FR-MN-08` (assigning `ACADEMIC_REVIEW` tasks) which appears in `docs/FUNCTIONAL_REQUIREMENTS.md` and Student FRS (`ST-FR-04`).

### 9.6 Requirement ID & Traceability Mismatches
- In `docs/modules/student/FUNCTIONAL_REQUIREMENTS.md`, Section 8 (`ST-FR-01` – `ST-FR-09`) maps to an older numbering of `FR-ST-*` (e.g., `ST-FR-02` *View Companies & Apply* maps to `FR-ST-03`, whereas in Section 2.2.1 `FR-ST-03` is *Manage Profile* and *View Opportunities* is `FR-ST-05`).
- `Company -Representative/functional_requirement.md` uses `FR-01` – `FR-07`, `Advisor(Mentor)` uses `FR-1` – `FR-9`, and `supervisor` uses `FR-1` – `FR-10`, creating overlapping `FR-*` identifiers across modules (prefixed with `CR-` in Section 4.3 for clarity while preserving original IDs).
