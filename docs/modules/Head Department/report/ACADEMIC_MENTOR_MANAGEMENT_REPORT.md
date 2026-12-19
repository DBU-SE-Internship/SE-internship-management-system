# Department Head Module - Academic Mentor Management Report

> **Module:** `department-head`  
> **Feature Scope:** Academic mentor APIs, assigned-student overview, workload retrieval, and Department Head UI  
> **Stack:** Next.js + Express + Prisma ORM + Better Auth  
> **Date:** 2026-12-05

---

## 1. Executive Summary

This report covers the complete Academic Mentor Management feature in the Department Head module: retrieval of registered academic mentors, mentor details, read-only monitoring of existing student assignments, live workload calculation, and the Department Head dashboard/list/details UI.

The feature reuses mentor accounts and profiles created through the existing stakeholder-registration flow. It reads student-mentor relationships from the canonical `Placement` model and does not create a second assignment system. Assignment and reassignment actions remain outside this monitoring feature.

Other than capacity settings, the feature is read-only with respect to mentor profile/contact data and placements. Department Heads can manage a per-mentor supervision-capacity setting. Capacity is disabled by default, which means no limit; when enabled, the configured maximum is compared with live workload. The last maximum is retained while capacity is disabled. General mentor profile/admin-information editing and a change-history view are not provided. CGPA is not present in the current `StudentProfile` model and is displayed as **Not recorded**.

---

## 2. Implemented Functionality

### 2.1 Academic Mentor Listing and Details API

- Retrieves existing insider users with the `MENTOR` role and a related `MentorProfile`.
- Supports name/staff-identifier search, account-status filtering, and pagination.
- Returns profile and administrative details for an individual mentor, including available contact and provisioning information.
- Returns `404 NOT_FOUND` when a mentor does not exist or is not a valid academic mentor.
- Selects only safe fields; authentication accounts, sessions, tokens, and password-related data are not returned.

### 2.2 Mentor-Student Assignment Overview

- Retrieves students through existing `Placement` records for the selected mentor.
- Includes student name and ID, department, program, academic year, batch, CGPA availability, assignment status and dates, company, assignment-letter URL, and assigning user where available.
- Supports student name/ID search, academic-year and assignment-status filters, and pagination.
- Can return current `ASSIGNED`/`ACTIVE` assignments by default for the details page or include historical statuses when requested.
- Filters out invalid/non-student or non-insider accounts and records without a valid StudentProfile.
- Does not create, assign, or reassign students.

### 2.3 Workload and Availability

- Calculates current workload from distinct valid student/mentor pairs in `ASSIGNED` or `ACTIVE` placement records.
- Displays a mentor's current number of assigned students and updates the result on subsequent reads as Placement records change.
- Does not store or maintain a manually updated count.
- Provides a Department Head-only capacity toggle for each mentor. It is off by default and off means no limit.
- When enabled, requires a positive maximum student count. Availability is derived as `AVAILABLE`, `AT_CAPACITY`, or `OVER_CAPACITY`; when disabled, it is `NO_LIMIT`.
- Retains the saved maximum when the toggle is turned off, but ignores that value until capacity is re-enabled.
- Rejects enabling or lowering a maximum below the current workload with a `409 CONFLICT`; existing placements are not changed.
- New assignment blocking is deferred: no production placement creation/assignment endpoint exists in this workspace to enforce the configured limit.

### 2.4 Department Head Frontend

- The Department Head overview displays live totals for registered mentors and currently assigned students.
- The mentor listing shows profile/contact information, workload, and account status, with name/staff-ID search, status filtering, pagination, and a details action.
- The mentor details page shows profile/account information, workload, and assigned students with search and relevant filters.
- No assignment, reassignment, or mentor-profile edit actions are shown.
- Loading, error, empty, retry, and responsive table states are included.

---

## 3. Implemented Components & Files

### Backend (`server/`)

- **Department Head module (`server/src/modules/department-head/`):**
  - `controllers/mentors.controller.ts` - handlers for mentor list/details, overview, workload, and assigned students.
  - `services/mentors.service.ts` - queries existing mentor profiles and returns safe mentor details.
  - `services/mentor-assigned-students.service.ts` - reads and filters existing placement-linked students.
  - `services/mentor-workload.service.ts` - calculates unique current workloads and dashboard totals, derives capacity status, and updates capacity settings.
  - `routes/department-head.routes.ts` - exposes the mentor APIs behind Department Head authentication and role checks.
  - `validations/department-head.validation.ts` - validates IDs, search/status/year filters, pagination, `currentOnly`, and capacity updates.
  - `types/department-head.types.ts` - typed feature DTOs.
  - `mentors.integration.test.ts`, `mentor-assignment-overview.integration.test.ts`, and `validations/department-head.validation.test.ts` - retrieval, filters, pagination, workload, authorization, and validation tests.

### Frontend (`client/`)

- `client/app/(dashboard)/department-head/page.tsx` - live mentor overview statistics on the Department Head home page.
- `client/app/(dashboard)/department-head/mentors/page.tsx` - academic mentor listing route.
- `client/app/(dashboard)/department-head/mentors/[mentorId]/page.tsx` - mentor details route.
- `client/features/department-head/components/MentorManagementOverview.tsx` - summary totals and loading/error states.
- `client/features/department-head/components/MentorManagementPage.tsx` - listing, search, status filter, pagination, workload, and details navigation.
- `client/features/department-head/components/MentorDetailsPage.tsx` - mentor profile, workload, and assigned-student monitoring.
- `client/features/department-head/api/mentor-management.api.ts` - API calls via the shared `apiClient`.
- `client/features/department-head/hooks/useMentorManagement.ts` - data-fetching and refresh hooks.
- `client/features/department-head/types/mentor-management.types.ts` - feature-specific API types.
- `client/components/layout/sidebar.tsx` - Department Head sidebar navigation entry for mentors.
- `client/components/layout/dashboard-shell.tsx` - page title mapping for the mentor listing route.
- `client/app/(dashboard)/layout.tsx` - adds a Suspense boundary for the dashboard shell on dynamic dashboard routes.

---

## 4. Implemented API Endpoints

The Department Head router is mounted at `/api/department-head`. Every endpoint below requires an authenticated Department Head session and returns the standard API envelope.

| Method and path | Purpose |
| :--- | :--- |
| `GET /api/department-head/mentors` | List/search/filter/paginate registered academic mentors |
| `GET /api/department-head/mentors/overview` | Return persisted total-mentor and current-assigned-student statistics |
| `GET /api/department-head/mentors/workload` | List mentor workload and capacity-policy state, with search, account-status filtering, and pagination |
| `GET /api/department-head/mentors/:mentorId` | Return safe profile and administrative details for one mentor |
| `GET /api/department-head/mentors/:mentorId/assigned-students` | Return placement-linked students with search, status/year filters, pagination, and current-only option |
| `PATCH /api/department-head/mentors/:mentorId/capacity` | Enable/disable a mentor's capacity limit or update its maximum |

`authenticateSession` and `requireRole([DEPARTMENT_HEAD])` are applied to the Department Head router. Zod schemas validate supported route parameters and query values before handlers run.

---

## 5. Database Impact

### Added for Mentor Assignment Monitoring

| Prisma/database object | Change |
| :--- | :--- |
| `MentorProfile.capacityEnabled` | Added a per-mentor capacity toggle with database default `false` (no limit). |
| `MentorProfile.maximumStudents` | Added an optional remembered maximum; it is ignored while capacity is disabled. |
| `PlacementStatus` enum | Added `ASSIGNED`, `ACTIVE`, `COMPLETED`, and `TERMINATED` statuses. |
| `Placement` model / `placements` table | Added the canonical relationship record for a student, company, optional mentor/supervisor, academic year, placement dates/status, assignment letter, and assigning user. |
| Placement indexes and foreign keys | Added indexes for student, company, mentor, supervisor, status, and mentor/status/year queries, plus foreign keys to existing `users` and `companies` records. |

The migrations are:

- `server/prisma/migrations/20261205190000_add_placements/migration.sql` - adds the canonical `placements` table and `PlacementStatus`.
- `server/prisma/migrations/20261205190726_add_mentor_capacity_settings/migration.sql` - adds `capacityEnabled` and `maximumStudents` to existing `mentor_profiles`.

These changes add no second mentor-assignment table. Existing `User`, `Company`, `MentorProfile`, and `StudentProfile` records are reused. No CGPA field was added.

No stored workload count or separate capacity-policy model is added. Workload and availability are derived at request time from the eligible Placement records and the per-mentor capacity fields.

---

## 6. Integration Boundaries and Scope

### 6.1 Existing Registration and Assignment Workflows

- Mentor records are provisioned through the existing `POST /api/users/mentors` stakeholder-registration endpoint and read here; that endpoint remains owned by the Users module and was not changed by this feature.
- This feature does not register duplicate mentor accounts or profiles.
- Student-to-mentor relationships are read from `Placement`. This module does not own placement creation, assignment, or reassignment.
- Read-only assignment monitoring does not add a competing assignment workflow or write duplicate placement records.

### 6.2 Existing Mentor Module

- The existing `/api/mentor` routes and Mentor module source were not modified.
- Department Head workload reads persisted Placement data directly within its own feature module; it does not import internal Mentor module services.
- The existing Mentor dashboard service still uses temporary mock data for placements, reports, and supervision visits. This Department Head feature does not replace or alter that implementation.

### 6.3 Not Included

| Requirement | Status / Notes |
| :--- | :--- |
| General mentor profile or administrative-information updates | Not implemented; only the mentor capacity settings have a `PATCH` route. |
| Administrative change history | Not implemented; no relevant audit-history model, endpoint, or UI was found in the Department Head or Mentor modules. Provisioning metadata is available on mentor details but is not a change log. |
| Assignment or reassignment actions | Remain outside this feature; only existing placement records are displayed. |
| Blocking new assignments at capacity | Deferred because the workspace has no production assignment-write endpoint to integrate with. |
| CGPA display as a numeric value | Not available because `StudentProfile` has no CGPA field; the UI displays **Not recorded**. |

---

## 7. Final Testing and Verification

| Check | Result |
| :--- | :--- |
| Mentor list/details retrieval, role/profile filtering, safe response fields, search, status filter, and pagination | Passed in targeted integration tests |
| Assigned-student retrieval, valid student filtering, name/ID search, academic-year/status filters, pagination, and current-only view | Passed in targeted integration tests |
| Workload calculation and recalculation after placement status changes | Passed; duplicate placement rows for one student count once |
| Capacity disabled by default, enabling/disabling, remembered maximum, availability states, and rejecting a maximum below current workload | Passed in targeted integration tests |
| Overview totals compared against persisted mentor and active-assignment records | Passed |
| Missing mentor and unauthenticated access | Passed; tests verify `404` and `401` |
| Department Head role guard | Router applies `requireRole([DEPARTMENT_HEAD])`; a direct non-Department-Head request was not included in the targeted API integration suite |
| Backend TypeScript build (`server`: `npm run build`) | Passed |
| Frontend lint (`client`: `npm run lint`) | Passed |
| Frontend TypeScript check (`client`: `npx tsc --noEmit`) | Passed |
| Prisma schema validation and migration status | Passed; schema is valid and the database reports all 8 migrations up to date. |
| Prisma Client generation | Migration applied. `prisma migrate dev` and a subsequent `prisma generate` reported `EPERM` while renaming the Windows query-engine DLL held by a running process; generated client metadata includes the new fields, and backend build/integration tests passed. Rerun `npx prisma generate` after stopping the process that holds the engine file. |
| Department Head mentor, assignment, and validation suites | Passed, 25/25: `npx tsx --test src/modules/department-head/mentors.integration.test.ts src/modules/department-head/mentor-assignment-overview.integration.test.ts src/modules/department-head/validations/department-head.validation.test.ts` |
| Existing Mentor module tests | 6/7 passed. One unchanged test fails because `mentor.service.ts` returns the fixture name `Nigus Mekonn` while `mentor.test.ts` expects `Sara Mekonnen`; those files were not changed for this feature. |
| Frontend navigation and responsive behavior | Routes, details links, back links, responsive breakpoints, and horizontally scrollable tables were checked in the implementation. Authenticated browser visual testing was not completed because the available browser session redirected to login. |
| General mentor/administrative-information updates and change-history behavior | Not testable because profile editing and audit-history capabilities are not implemented; capacity updates are covered by the tests above. |
| Assignment blocking above configured capacity | Deferred by request; no production assignment-write path exists in the workspace. |
| Duplicate mentor profiles or assignment records | No write endpoints exist in this feature. Integration coverage confirms valid profile filtering and distinct-student workload counting. |
| Unrelated module changes | No unrelated feature module files were changed; the shared dashboard layout change supports the dynamic mentor-details route. |

The mentor routes passed a client production build during the earlier dashboard implementation. A new production build and authenticated visual regression run were not completed for the capacity controls; frontend lint and TypeScript checks passed.

---
