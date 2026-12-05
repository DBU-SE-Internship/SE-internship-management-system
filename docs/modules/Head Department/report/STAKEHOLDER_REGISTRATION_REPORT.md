# Department Head Module — Stakeholder Registration Interface & API Report

> **Module:** `department-head`  
> **Feature Scope:** `/department-head/register` stakeholder registration interface (`FR-DH-03`, parent issue `#52`, sub-issues `#54` – `#61`)  
> **Stack:** Next.js + Express + Prisma ORM + Better Auth  
> **Date:** 2026-12-03  

---

## 1. Executive Summary

This report documents the Department Head registration page at `/department-head/register`. The page provides one workflow for registering the three stakeholder types: **Student**, **Academic Mentor (staff)**, and **Company**, including a company representative. It lets the Department Head choose a type, complete the corresponding form, submit the information, and review a confirmation summary.

`/department-head/register` is a Next.js page route, not a backend REST endpoint. Its forms call the existing `/api/users/students`, `/api/users/mentors`, and `/api/users/companies` provisioning endpoints through the shared API client. Authentication/account creation is handled by the backend rather than duplicated in the page. The common dashboard layout provides the surrounding interface.

### Issue Coverage (`#54` – `#61`)

| Issue | Task | Status |
| :--- | :--- | :--- |
| **#54** | Design Department Head Stakeholder Registration Interface | Implemented |
| **#55** | Implement Stakeholder Type Selection and Dynamic Forms | Implemented |
| **#56** | Implement Student Registration Form |  implemented |
| **#57** | Implement Academic Mentor Registration Form |  implemented  |
| **#58** | Implement Company and Representative Registration Form | Implemented |
| **#59** | Integrate Stakeholder Registration with Authentication and Company Services | Implemented in the Users provisioning workflow |
| **#60** | Implement Registration Validation and Error Handling | Implemented |
| **#61** | Test Department Head Stakeholder Registration Workflows | Implemented |

The supplied issue snapshot marked **#58**–**#61** as Todo. The workspace contains corresponding form, API, validation, and test code; confirm and update the issue tracker based on the team's acceptance criteria.

---

## 2. Implemented Components & Files

### Backend (`server/`)
- **Users Provisioning Module (`server/src/modules/users/`):**
  - `users.routes.ts` — Mounts student, mentor, and company provisioning routes behind `authenticateSession` and `requireRole([DEPARTMENT_HEAD])`.
  - `users.validation.ts` — Zod schemas for student, mentor, and company registration; validates required fields, email addresses, enum values, student ID format, batch format, and representative identifier.
  - `users.service.ts` — Provisions users and role-specific records, normalizes emails/identifiers, detects duplicate emails, identifiers, and company names, hashes initial credentials, and uses Prisma transactions.
  - `users.controller.ts` — Returns standardized created-response envelopes and derives the acting Department Head's ID from `req.user`.
  - `users.integration.test.ts` — Covers unauthenticated access, invalid input, successful provisioning, and duplicate registration cases.
- **Authentication and Database Integration:**
  - Provisioning creates account credentials through the existing Better Auth account model; the frontend does not generate credentials or duplicate account-provisioning logic.
  - Student and mentor registrations create their user, account, and profile records in transactions.
  - Company registration creates the company and representative user/account in one transaction. The current implementation creates the company through the Users service and Prisma model.

### Frontend (`client/`)
- **Department Head Registration (`client/features/department-head/`):**
  - `components/StakeholderRegistrationForm.tsx` and `components/StakeholderTypeSelector.tsx` — Stakeholder choice and dynamic registration flow.
  - `components/StudentRegistrationForm.tsx`, `components/MentorRegistrationForm.tsx`, and `components/CompanyRegistrationForm.tsx` — Stakeholder-specific forms with client-side validation and submission/error states.
  - `components/RegistrationSuccessCard.tsx` — Displays provisioned stakeholder details and provides a **Register Another** action.
  - `api/department-head.api.ts` — Calls the existing shared `apiClient` for the provisioning endpoints.
  - `types/department-head.types.ts` — Feature-specific request and response types.
  - `client/app/(dashboard)/department-head/register/page.tsx` — The `/department-head/register` page route that presents the registration workflow.
- **Common Dashboard Interface (`client/components/layout/`):**
  - `dashboard-layout.tsx`, `dashboard-shell.tsx`, `header.tsx`, and `sidebar.tsx` — Shared dashboard shell and navigation presentation.
  - `nav-config.ts` — Role-specific dashboard home paths and navigation items.

### Related Commits

| Commit | Issue reference | Contribution |
| :--- | :--- | :--- |
| `efc3512` | Foundation for **#54** and **#55** | Implemented the shared dashboard layout and initial stakeholder registration interface, selector, and forms. |
| `dbeff13` | **#56** | Implemented the student registration form. |
| `c61003b` | **#57** | Implemented the academic mentor registration form. |
| `06f9cf0` | Follow-up to **#56** / **#57** | Fixed student and mentor registration persistence and updated provisioning integration tests. |

The subjects for `efc3512` and `06f9cf0` do not contain issue references; their issue mapping is based on the changes in those commits.

---

## 3. Implemented API Endpoints

The Department Head page route is `/department-head/register`. It submits registrations to the backend API base URL `/api/users`:

These are backend REST endpoints, distinct from the `/department-head/register` frontend page route. All three require an authenticated `DEPARTMENT_HEAD` session. Request bodies are validated before reaching their controllers.

### 3.1 `POST /api/users/students`
Provisions a Student account and StudentProfile.
- **Auth Required:** Yes (`authenticateSession`, `DEPARTMENT_HEAD`)
- **Current Request Fields:** `studentId`, `firstName`, `middleName?`, `lastName`, `gender?`, `email`, `phoneNumber?`, `department`, `program`, `batch`, and `enrollmentStatus`.
- **Success Response (`201 Created`):** Standard success envelope containing the provisioned user details and account status.
- **Errors:** `401 UNAUTHENTICATED`, `403 FORBIDDEN`, `409 CONFLICT` for duplicate email/identifier, and `422 VALIDATION_ERROR` for invalid request data.

### 3.2 `POST /api/users/mentors`
Provisions an Academic Mentor account and MentorProfile.
- **Auth Required:** Yes (`authenticateSession`, `DEPARTMENT_HEAD`)
- **Current Request Fields:** `title`, `firstName`, `middleName?`, `lastName`, `email`, and `phoneNumber?`.
- **Success Response (`201 Created`):** Standard success envelope containing the provisioned user details and account status.
- **Errors:** `401 UNAUTHENTICATED`, `403 FORBIDDEN`, `409 CONFLICT` for duplicate email, and `422 VALIDATION_ERROR` for invalid request data.
- **Scope Note:** The current form does not accept a staff ID; the backend generates a staff identifier.

### 3.3 `POST /api/users/companies`
Creates a Company and provisions its Company Representative account.
- **Auth Required:** Yes (`authenticateSession`, `DEPARTMENT_HEAD`)
- **Current Request Fields:** Required `companyName`, `industrySector`, `tinNumber`, `city`, `region`, `specificAddress`, `repFirstName`, `repLastName`, and `repEmail`; optional `website`, `companyEmail`, `repMiddleName`, and `repPhoneNumber`.
- **Success Response (`201 Created`):** Standard success envelope containing the company and representative details.
- **Errors:** `401 UNAUTHENTICATED`, `403 FORBIDDEN`, `409 CONFLICT` for duplicate company name/email/identifier, and `422 VALIDATION_ERROR` for invalid request data.
- **Consistency:** Company and representative records are created within a single Prisma transaction.

---

## 4. Remaining Requirements and Follow-up

| Requirement | Status / Notes |
| :--- | :--- |
| Company Partnership / MoU details | To be implemented: MoU reference/agreement number (optional), MoU start date, MoU expiry date, and signed MoU document upload (PDF, maximum 5MB). These fields are required only when an agreement exists. |
---
## 5. Verification Summary

- **Backend Integration Tests (`server/src/modules/users/users.integration.test.ts`):**
  - Verified Department Head authorization.
  - Tested invalid student input.
  - Verified successful student, mentor, and company provisioning.
  - Tested duplicate registration conflicts.
  - All integration tests passed.

- **Backend TypeScript Check:** Passed.
- **Frontend TypeScript Check:** Passed.
- **Frontend Lint Check:** Passed.
