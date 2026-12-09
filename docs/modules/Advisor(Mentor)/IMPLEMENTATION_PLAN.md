# Implementation Plan — Academic Advisor (Mentor) Module

> **Role:** `MENTOR` (Academic Advisor)  
> **Portal:** University Portal (`INSIDER`)  
> **Source Requirements:** [FunctionalRequirments.md](./FunctionalRequirments.md)  
> **Architecture Rules:** [AGENTS.md](../../../AGENTS.md) | [API_CONVENTIONS.md](../../API_CONVENTIONS.md)

---

## Development & Documentation Loop (Per Phase)

For **every** phase below, follow this strict sequence before moving to the next:

1. **Build:** Implement only the current phase's files in `client/features/mentor/` and `client/app/(dashboard)/mentor/` (using mock-first API services + DBU theme tokens from `globals.css`).
2. **Verify:** Run `npm run build` and `npm run lint` in `client/`, and test all UI states (loading, empty, populated, validation, role guard).
3. **Document:** Update `docs/modules/Advisor(Mentor)/API_CONTRACT.md` with the APIs **needed from other teams** and **provided by Mentor** for this phase.
4. **Update Checklist & Commit:** Mark the phase checkboxes `[x]` below and commit using Conventional Commits (`feat(mentor): ...`).

---

## Phase 1: Mentor Shell, Dashboard & Assigned Students *(Current)*

**Scope:** Login/Logout integration, `FR-1.1`–`FR-1.4`, `FR-2.1`–`FR-2.6`, `FR-6.1`

- [x] **1.1** Create `client/features/mentor/types/mentor.types.ts` (strict TypeScript DTOs, no `any`)
- [x] **1.2** Create `client/features/mentor/api/mentor.mock.ts` and `mentor.api.ts` (mock-first service layer returning `ApiResponse<T>` / `PaginatedResponse<T>`)
- [x] **1.3** Create Mentor dashboard layout (`client/app/(dashboard)/mentor/layout.tsx`) with `<RoleGuard allowedRoles={['MENTOR']}>`, sidebar navigation, session info, and Logout (`signOut`)
- [x] **1.4** Implement Dashboard (`client/app/(dashboard)/mentor/page.tsx`):
  - [x] `FR-1.1` Total assigned students count card
  - [x] `FR-1.2` Clickable navigation from count card to assigned students list & profiles
  - [x] `FR-1.3` Weekly reports awaiting review count card
  - [x] `FR-1.4` Next scheduled supervision visit card with live countdown
- [ ] **1.5** Implement Assigned Students List (`client/app/(dashboard)/mentor/students/page.tsx`):
  - [ ] `FR-2.1` Searchable/filterable list of assigned students with loading & empty states
- [ ] **1.6** Implement Student Profile Detail (`client/app/(dashboard)/mentor/students/[id]/page.tsx`):
  - [ ] `FR-2.2` Individual profile and academic information
  - [ ] `FR-2.3` & `FR-6.1` Assigned company and Company Supervisor contact info
  - [ ] `FR-2.4` Internship start date and end date
  - [ ] `FR-2.5` Current internship status badge
  - [ ] `FR-2.6` Profile tabs for attendance records, submitted reports, and supervision visit history
- [x] **1.7** Verify (`npm run build` & `npm run lint`) and update `API_CONTRACT.md` for Phase 1

---

## Phase 2: Report Management

**Scope:** `FR-4.1`–`FR-4.8`

- [ ] **2.1** Extend `mentor.types.ts`, `mentor.mock.ts`, and `mentor.api.ts` for weekly, midterm, and final reports
- [ ] **2.2** Implement Weekly Reports Queue & Review (`client/app/(dashboard)/mentor/reports/page.tsx`):
  - [ ] `FR-4.1` & `FR-4.2` View and inspect submitted weekly reports
  - [ ] `FR-4.3` Add comments and corrections (React Hook Form + Zod)
  - [ ] `FR-4.4` Approve (Accept) weekly report, with ability to **reopen and update** review
  - [ ] `FR-4.5` Request revisions with required feedback
- [ ] **2.3** Implement Midterm & Final Report Review + Digital Sign-Off:
  - [ ] `FR-4.6` View midterm and final reports (per departmental reporting rules)
  - [ ] `FR-4.7` Approve and digitally sign final internship report
  - [ ] `FR-4.8` Submit signed final report to the department
- [ ] **2.4** Verify (`npm run build` & `npm run lint`) and update `API_CONTRACT.md` for Phase 2

---

## Phase 3: Internship Progress & Attendance Monitoring

**Scope:** `FR-3.1`–`FR-3.5`, `FR-5.1`–`FR-5.5`

- [ ] **3.1** Extend `mentor.types.ts`, `mentor.mock.ts`, and `mentor.api.ts` for progress activities and attendance records
- [ ] **3.2** Implement Progress Monitoring (`client/app/(dashboard)/mentor/progress/page.tsx` + Student Profile tab):
  - [ ] `FR-3.1` & `FR-3.2` Monitor progress and view completed internship activities
  - [ ] `FR-3.3` Flag students with delayed or insufficient progress
  - [ ] `FR-3.4` Provide progress feedback (Zod-validated)
  - [ ] `FR-3.5` Request additional progress information
- [ ] **3.3** Implement Attendance Monitoring (`client/app/(dashboard)/mentor/attendance/page.tsx` + Student Profile tab):
  - [ ] `FR-5.1` & `FR-5.2` View daily attendance records entered by Company Supervisor
  - [ ] `FR-5.3` Display weekly and monthly attendance summaries
  - [ ] `FR-5.4` Filter by student and date range
  - [ ] `FR-5.5` Highlight configured attendance warning conditions (repeated absences/lateness)
- [ ] **3.4** Verify (`npm run build` & `npm run lint`) and update `API_CONTRACT.md` for Phase 3

---

## Phase 4: Internship Supervision Visit Management

**Scope:** `FR-7.1`–`FR-7.10`

- [ ] **4.1** Extend `mentor.types.ts`, `mentor.mock.ts`, and `mentor.api.ts` for supervision visits
- [ ] **4.2** Implement Visit Scheduling (`client/app/(dashboard)/mentor/visits/page.tsx`):
  - [ ] `FR-7.1`–`FR-7.4` Create schedule (select assigned student & Company Supervisor, date/time, purpose; Zod-validated)
  - [ ] `FR-7.5` Trigger automatic notification to Company Supervisor on creation
  - [ ] `FR-7.6` Display Company Supervisor response (confirmed / reschedule requested)
  - [ ] `FR-7.7` Reschedule or cancel a previously scheduled visit
- [ ] **4.3** Implement Post-Visit Reporting & History:
  - [ ] `FR-7.8` & `FR-7.9` Record observations, findings, problems identified, and recommendations
  - [ ] `FR-7.10` View completed supervision visit history
- [ ] **4.4** Verify (`npm run build` & `npm run lint`) and update `API_CONTRACT.md` for Phase 4

---

## Phase 5: Supervisor Communication, Direct Messaging & Notifications

**Scope:** `FR-6.2`–`FR-6.4`, `FR-8.1`–`FR-8.4`, `FR-9.1`–`FR-9.5`

- [ ] **5.1** Extend `mentor.types.ts`, `mentor.mock.ts`, and `mentor.api.ts` for supervisor update requests, direct messages, and notifications
- [ ] **5.2** Implement Company Supervisor Progress Requests:
  - [ ] `FR-6.2` Send progress update requests to Company Supervisors
  - [ ] `FR-6.3` & `FR-6.4` Receive/review supervisor progress updates and discuss challenges
- [ ] **5.3** Implement Direct Messaging (`client/app/(dashboard)/mentor/messages/page.tsx`):
  - [ ] `FR-8.1` & `FR-8.2` Initiate 1-on-1 conversations with assigned students and Company Supervisors
  - [ ] `FR-8.3` & `FR-8.4` Send/receive messages with persistent conversation history
- [ ] **5.4** Implement In-App Notifications (`client/app/(dashboard)/mentor/notifications/page.tsx` + Topbar Bell):
  - [ ] `FR-9.1`–`FR-9.4` Notifications for report submissions, visit responses, attendance warnings, and new messages
  - [ ] `FR-9.5` View notifications with unread count and links to related activities
- [ ] **5.5** Verify (`npm run build` & `npm run lint`) and finalize `API_CONTRACT.md`
