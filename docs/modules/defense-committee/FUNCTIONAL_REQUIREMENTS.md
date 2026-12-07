# Defense Committee Module — Functional Requirements Specification

> **Module Name:** Defense Committee (`defense-committee`) 
> **Target System:** Software Engineering Internship Management System (SEIMS)  
> **Document Status:** Aligned with Implementation

---

## 1. Module Overview

The **Defense Committee Module** provides defense evaluators and panel members with a dedicated, role-tailored workspace to manage defense schedules, access student final deliverables, verify defense venue/room assignments, and conduct standardized, rubric-based evaluations.

### 1.1 Objectives
- Provide defense committee members with clear visibility into their assigned defense rooms, schedules, and candidate rosters.
- Enable efficient online review of student final internship documents, project deliverables, and presentation decks prior to defense sessions.
- Standardize the oral defense evaluation process through a structured departmental scoring rubric.
- Ensure verifiable, tamper-evident scoring records that feed directly into the department's final grade consolidation.

### 1.2 Module Stakeholders & Interactions
- **Defense Committee Evaluator (Primary User):** Either a dedicated external `DEFENSE_COMMITTEE` user or an existing `MENTOR` assigned to a `DefenseRoom` panel (`DefensePanelMember`). Views assigned rooms/schedules, reviews candidate deliverables context, marks attendance, and submits rubric score sheets.
- **Department Head:** Provisions external `DEFENSE_COMMITTEE` accounts (with optional `accessExpiresAt` lifecycle), creates defense rooms, assigns committee panels (mentors + external evaluators), configures evaluation rubrics, schedules candidate slots, and reviews/unlocks consolidated defense scores.
- **Student:** Appears as a scheduled defense candidate associated with their internship placement, hosting company, and assigned academic mentor.

---

## 2. Detailed Functional Requirements

### DC-FR-01: Defense Room & Session Allocation Viewing
*Traceable to: Global `FR-DC-01`*

- **User Story:** As a Defense Committee member, I want to view my assigned defense room and session details so that I know where and when I am expected to conduct evaluations.
- **Detailed Description:**
  - The system must display a list of all defense rooms and sessions to which the logged-in committee member has been assigned.
  - Room details must include:
    - Room Name / Number (e.g., "Lab 3", "Conference Hall B", or Virtual Meeting Link).
    - Campus / Building location details.
    - Assigned session dates and time windows (e.g., "Morning Session: 08:30 – 12:30").
    - Panel composition (names and roles of fellow committee members assigned to the same room).
- **Pre-conditions:** The Department Head has created defense rooms and assigned the committee member to the room.
- **Post-conditions:** The committee member can see active and upcoming room assignments.

---

### DC-FR-02: Candidate Defense Schedule & Timetable
*Traceable to: Global `FR-DC-03`*

- **User Story:** As a Defense Committee member, I want to view the timetable of students presenting in my room so that I can prepare for each candidate in advance.
- **Detailed Description:**
  - The system must present an organized schedule of assigned candidates ordered by time slot.
  - For each scheduled defense, the timetable must display:
    - Scheduled date, start time, and end time (e.g., 09:00 – 09:45).
    - Student Full Name and University Student ID (e.g., `DBU1601...`).
    - Hosting Company / Organization name where the internship was undertaken.
    - Project / Internship Title.
    - Assigned Academic Mentor name.
    - Defense Status badge: `Scheduled`, `In Progress`, `Evaluated`, `Absent`, or `Rescheduled`.
  - Filters must be available for date, status, and search by student ID or name.
- **Pre-conditions:** Students have been scheduled into the room by the Department Head.
- **Acceptance Criteria (QA):**
  - [ ] Only students scheduled for the logged-in committee member's room are visible.
  - [ ] Time slots do not overlap within the same room.

---

### DC-FR-03: Student Project Deliverables & Document Review
*Traceable to: Global `FR-DC-02`*

- **User Story:** As a Defense Committee member, I want to inspect a student's final report, slides, and project repository before and during the defense so that I can rigorously assess their work.
- **Detailed Description:**
  - The system provides a contextual summary of the candidate's internship placement and submitted supervisor final report:
    - **Placement Context:** Hosting company name, assigned academic mentor name, and industry supervisor name.
    - **Supervisor Final Report:** Submission status (`SUBMITTED` vs `Deliverables Incomplete`), submission timestamp, and completion summary/recommendation.
    - **Supervisor Evaluations:** Count of submitted workplace evaluations.
- **Pre-conditions:** The candidate is scheduled in a defense room assigned to the evaluator.
- **Error Handling:** If the supervisor final report has not been submitted (`status !== 'SUBMITTED'`), the UI displays a `Deliverables Incomplete` badge.
- **Acceptance Criteria (QA):**
  - [x] Evaluators can inspect placement context and supervisor final report status before scoring.
  - [x] Missing final report status is clearly flagged with `Deliverables Incomplete`.

---

### DC-FR-04: Candidate Attendance & Defense Status Verification
*Traceable to: Global `FR-DC-03`, `FR-DH-09`*

- **User Story:** As a Defense Committee member, I want to record the candidate's attendance at the start of the session so that the department knows whether the defense took place.
- **Detailed Description:**
  - Evaluators assigned to the room can update the candidate's session status:
    - `PRESENT`: Transitions schedule status to `IN_PROGRESS` (or preserves `EVALUATED` if already finalized) and unlocks rubric scoring.
    - `ABSENT`: Transitions schedule status to `ABSENT`.
    - `RESCHEDULED`: Transitions schedule status to `RESCHEDULED`.
- **Post-conditions:** Status change is persisted and reflected on both Defense Committee and Department Head schedule views.

---

### DC-FR-05: Department Rubric Evaluation & Numerical Scoring
*Traceable to: Global `FR-DC-04`*

- **User Story:** As a Defense Committee member, I want to evaluate a candidate by inputting numerical marks against the department's evaluation rubric so that the student receives an accurate, objective score.
- **Detailed Description:**
  - The system dynamically displays the standardized evaluation rubric and criteria configured by the department.
  - For each rubric criterion defined by the department, the committee member enters an awarded numerical score.
  - Form Features & Validation:
    - Displays each criterion name, description, and maximum permissible score.
    - Validates that each entered score is a valid number within `[0, criterionMaxScore]`.
    - Real-time tallying: Automatically sums and calculates the total numerical grade as marks are entered.
    - Evaluator Remarks: Provides a feedback text area for written comments and evaluation notes regarding the defense.
- **Pre-conditions:** Candidate status is marked `Present` and the department rubric is loaded for the defense session.
- **Post-conditions:** Generates a defense evaluation record with itemized criterion scores and the calculated total numerical grade.

---

### DC-FR-06: Evaluation Finalization & Numerical Score Submission
*Traceable to: Global `FR-DC-04`*

- **User Story:** As a Defense Committee member, I want to finalize and submit my numerical evaluation so that the student's official defense marks are securely transmitted to the department.
- **Detailed Description:**
  - Evaluators review their itemized numerical scores and total calculated mark prior to final submission.
  - Submission Modes:
    - **Save as Draft:** Saves partial or working numerical scores during the defense presentation, allowing further edits.
    - **Final Submission:** Locks the evaluation sheet. Once submitted, the numerical marks become immutable, preventing further modification without explicit Department Head authorization.
- **Acceptance Criteria (QA):**
  - [ ] Cannot submit final evaluation without filling valid numerical scores for all active department rubric criteria.
  - [ ] Numerical scores strictly reject values less than 0 or greater than the maximum specified by the rubric.
  - [ ] Upon final submission, the score sheet transitions to a read-only state.
  - [ ] The submitted numerical grade is recorded and transmitted to the Department Head for final grade consolidation.

---

## 3. Data Requirements & Model Entities

The Defense Committee module operates on the following core conceptual models:

```text
┌──────────────────────┐          ┌──────────────────────┐
│     DefenseRoom      │1        *│  DefensePanelMember  │
│──────────────────────│──────────│──────────────────────│
│ id                   │          │ id                   │
│ name                 │          │ roomId               │
│ buildingLocation     │          │ userId               │
│ date                 │          │ panelRole            │
│ sessionWindow        │          │ accessExpiresAt?     │
└──────────┬───────────┘          └──────────────────────┘
           │ 1
           │ *
┌──────────┴───────────┐          ┌──────────────────────┐
│   DefenseSchedule    │1        *│  DefenseEvaluation   │
│──────────────────────│──────────│──────────────────────│
│ id                   │──────────│ id                   │
│ roomId               │          │ scheduleId           │
│ studentId            │          │ evaluatorId          │
│ projectTitle         │          │ totalScore (Float)   │
│ scheduledStartTime   │          │ remarks              │
│ scheduledEndTime     │          │ isFinalized (Boolean)│
│ status (Enum)        │          │ submittedAt?         │
└──────────────────────┘          └──────────┬───────────┘
                                             │ 1
                                             │ *
┌──────────────────────┐          ┌──────────┴───────────┐
│DefenseRubricCriterion│1        *│DefenseEvaluationScore│
│──────────────────────│──────────│──────────────────────│
│ id                   │──────────│ id                   │
│ name                 │          │ evaluationId         │
│ description          │          │ criterionId          │
│ maxScore (Float)     │          │ score (Float)        │
│ displayOrder / active│          └──────────────────────┘
└──────────────────────┘
```

---

## 4. Business Rules & Constraints

1. **Hybrid Role & Panel Access Restriction:** Only authenticated `INSIDER` faculty holding either `DEFENSE_COMMITTEE` or `MENTOR` with an active, non-expired `DefensePanelMember` assignment for the candidate's room can view deliverables, mark attendance, or submit evaluations. `DEPARTMENT_HEAD` manages rooms, panels, rubrics, schedules, and score unlocking.
2. **Mentor–Mentee Conflict-of-Interest Rule:** An academic mentor cannot be assigned to a defense room panel containing their own assigned mentee (`409 CONFLICT`), and cannot submit an evaluation for their own mentee (`403 FORBIDDEN`).
3. **Optional Access Lifecycle Expiration:** External `DEFENSE_COMMITTEE` accounts and `DefensePanelMember` assignments support an optional `accessExpiresAt` timestamp; expired accounts/assignments are automatically blocked (`403 FORBIDDEN`).
4. **Numerical Scoring Standard:** Committee members award numerical scores within `[0, criterion.maxScore]` against active `DefenseRubricCriterion` items. The backend calculates `totalScore` from itemized scores and requires all active criteria to be scored before final submission.
5. **Score Immutability:** Once a committee member submits with `isFinalized: true`, the evaluation becomes read-only and subsequent edits return `403 FORBIDDEN` unless unlocked by the `DEPARTMENT_HEAD`.
6. **Attendance Prerequisite Check:** A candidate must be marked `PRESENT` (`IN_PROGRESS` or `EVALUATED` schedule status) before rubric scores can be saved or finalized. Missing supervisor final reports are surfaced as `Deliverables Incomplete`.

---

## 5. Module Requirements Traceability Matrix

| Module Requirement | Global Requirement ID | System Actor | QA Test Priority |
| :--- | :--- | :--- | :--- |
| **DC-FR-01** (Room & Session Allocation) | `FR-DC-01`, `FR-DH-07` | Defense Committee | P1 (High) |
| **DC-FR-02** (Candidate Schedule) | `FR-DC-03`, `FR-ST-11` | Defense Committee | P0 (Critical) |
| **DC-FR-03** (Deliverables & Document Review) | `FR-DC-02`, `FR-ST-04` | Defense Committee | P0 (Critical) |
| **DC-FR-04** (Candidate Attendance Verification) | `FR-DC-03`, `FR-DH-09` | Defense Committee | P1 (High) |
| **DC-FR-05** (Department Rubric Evaluation & Numerical Scoring) | `FR-DC-04` | Defense Committee | P0 (Critical) |
| **DC-FR-06** (Evaluation Finalization & Numerical Score Submission) | `FR-DC-04`, `FR-DH-06` | Defense Committee | P0 (Critical) |
