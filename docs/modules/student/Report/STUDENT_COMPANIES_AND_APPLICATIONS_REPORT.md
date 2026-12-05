# Student Module — Company Browsing & Internship Applications Report

> **Module:** `student`  
> **Feature Scope:** Company Browsing, Eligibility, Internship Applications, Optional Experience/Certificate Uploads, Tracking & Withdrawal (`#25` / Subtasks `#26` – `#33`)  
> **Functional Reference:** [`FUNCTIONAL_REQUIREMENTS.md`](../FUNCTIONAL_REQUIREMENTS.md) (`FR-ST-05`, `FR-ST-06`, `FR-ST-07`) & `[ST-FR-02]`  
> **Stack:** Next.js (App Router) + Express + Zod + Prisma ORM (PostgreSQL)  
> **Date:** 2026-12-05

---

## 1. Executive Summary

This report documents the **Student Company Browsing and Internship Applications (`#25`)** vertical slice across `server/src/modules/student/` and `client/features/student/`. Eligible students can browse Department Head-approved industry partners with available slots, filter/search opportunities, inspect eligibility criteria and company details, rank preferences (`priority` 1–5), attach a PDF/DOCX resume and optional previous internship experience summary + training certificate, submit applications, track statuses (`PENDING`, `APPROVED`, `REJECTED`, `WITHDRAWN`), and withdraw `PENDING` applications.

### Issue Coverage (`#25` – `#33`)

| Issue | Scope | Status |
| :--- | :--- | :--- |
| **#25** | Implement Student Company Browsing and Internship Applications (`[ST-FR-02]`) | Implemented & Verified |
| **#26** | Retrieve & Display Active Partners with Approved Available Capacities | Implemented & Verified |
| **#27** | Company Search, Filtering (`industrySector`, `academicYear`, `minSlots`), Sorting & Pagination | Implemented & Verified |
| **#28** | Company Details, Available Positions, Benefits, Duration, Deadline & Qualification Criteria | Implemented & Verified |
| **#29** | Student Eligibility Evaluation (`isEligible`, enrollment `ACTIVE`, no active placement) | Implemented & Verified |
| **#30** | Submit Application (`PlacementApplication`) with Priority, Skills, Resume & Optional Experience/Certificate | Implemented & Verified |
| **#31** | Prevent Duplicate Capacity Applications, Duplicate Priorities & Active-Placement Submissions | Implemented & Verified |
| **#32** | Track Submitted Applications (`PENDING`, `APPROVED`, `REJECTED`, `WITHDRAWN`) & Withdraw `PENDING` Requests | Implemented & Verified |
| **#33** | HTTP Integration Tests for Company Browsing, File Uploads, Business Rules & Withdrawal | Verified (`test/student.integration.test.ts`) |

---

## 2. Implemented Files & Vertical Slice Structure

### Backend (`server/src/modules/student/`)
- **`student.routes.ts`:** Enforces `authenticateSession`, `requireActiveAccount`, `requirePortal(PORTAL_TYPES.INSIDER)`, and `requireRole([ROLES.STUDENT])` before delegating to `companyApplicationRoutes`.
- **`routes/company-application.routes.ts`:** Defines all company browsing, eligibility, attachment upload/download, and application routes, including a shared `express.raw` parser (`6mb` cap) for PDF/DOCX uploads without external dependencies.
- **`validations/company-application.validation.ts`:** Zod schemas (`companySearchQuerySchema`, `capacityIdParamSchema`, `applicationIdParamSchema`, `resumeIdParamSchema`, `documentIdParamSchema`, `applicationFilterQuerySchema`, `submitApplicationSchema`).
- **`controllers/company-application.controller.ts`:** Validates request inputs, delegates business rules to the service layer, and returns standardized `ApiResponse` envelopes (`success` / `paginated`).
- **`services/company-application.service.ts`:** Implements company filtering/sorting, student eligibility evaluation against PostgreSQL `StudentProfile` + placement state, shared PDF/DOCX document storage & ownership checks (`saveStudentDocument`, `getStudentResumeById`), duplicate/priority/active-placement guards, application submission (including `WITHDRAWN` re-submission), and withdrawal.
- **`services/student-store.ts`:** Resolves authenticated student profiles from Prisma (`studentProfile` + `user`), holds seeded/test company capacities and in-memory application/document collections (`COMPANY_CAPACITIES`, `PLACEMENT_APPLICATIONS`, `PLACEMENTS`, `UPLOADED_RESUMES`) for local verification and tests.
- **`types/student.types.ts` & `types/index.ts`:** Strict TypeScript DTOs and domain records (`AvailableCompanyCapacityDTO`, `CompanyFilterOptionsDTO`, `StudentEligibilityDTO`, `StudentApplicationDTO`, `UploadedResumeDTO`).
- **`index.ts`:** Public module barrel exporting `studentRoutes`, service functions, test helpers, and DTO types for cross-module integration.
- **`test/student.integration.test.ts`:** Full HTTP integration tests covering company visibility, search/filter/pagination, eligibility blocking, resume & certificate upload validation (`415`, `413`, `403` cross-student access), duplicate priority (`409`), duplicate capacity, active placement blocking, and pending/non-pending withdrawal rules.

### Frontend (`client/`)
- **Route (`client/app/(dashboard)/student/companies/page.tsx`):** Renders `AvailableCompaniesView` at `/student/companies`.
- **Feature Slice (`client/features/student/`):**
  - `types/student.types.ts` — Shared client DTO types matching backend responses.
  - `api/student.api.ts` — Typed `apiClient` wrappers including shared `uploadStudentAttachment` (`uploadStudentResume`, `uploadStudentCertificate`).
  - `hooks/useStudentCompanies.ts` — State management, filters, eligibility, applications, uploads, submission, and withdrawal actions.
  - `components/EligibilityBanner.tsx` — Displays student academic snapshot, eligibility status (`Eligible to Apply` / `Application Restricted`), and restriction reasons.
  - `components/CompanyFiltersBar.tsx` — Search, industry sector, academic year, sort selector, and reset controls.
  - `components/CompanyCapacityCard.tsx` — Displays sector, paid/academic badge, open/total slots, duration, deadline, available positions, benefits, criteria, contact email, and application status/Apply CTA.
  - `components/ApplicationSubmitModal.tsx` — Modal supporting priority rank selection (`1`–`5`, preventing active duplicates), preferred position/location, skills tags, optional PDF/DOCX **Resume / CV** upload, optional **Previous Internship / Experience** note (max 500 chars) + **Experience / Training Certificate** upload (max 5MB), and optional **Cover Note** (max 1000 chars).
  - `components/MyApplicationsPanel.tsx` — Status-filterable list (`ALL`, `PENDING`, `APPROVED`, `REJECTED`, `WITHDRAWN`) displaying priority, skills, resume download link, previous experience summary, certificate download link, review notes, and **Withdraw** action for `PENDING` requests.
  - `components/AvailableCompaniesView.tsx` — Top-level tabbed view (`Browse Companies` / `My Applications`).

---

## 3. REST API Reference (For QA & Cross-Team Integration)

**Base Path:** `/api/student`  
**Required Auth on All Endpoints:** Valid Better Auth session cookie (`INSIDER` portal, `STUDENT` role, `ACTIVE` account status).  
**Response Format:** Standardized envelopes (`{ success: true, data, message? }` or `{ success: true, data, pagination }`; errors return `{ success: false, error: { code, message, details } }`).

### 3.1 Browse Companies & Filters

#### `GET /api/student/companies/filters`
Returns distinct `sectors` and `academicYears` derived from currently eligible (`ACTIVE` partnership + `APPROVED` capacity + `remainingSlots > 0`) opportunities.
- **Success (`200 OK`):** `{ "success": true, "data": { "sectors": ["..."], "academicYears": ["2026/27"] } }`

#### `GET /api/student/companies`
Returns paginated available company capacities visible to the student.
- **Query Params:**
  - `page` (int >= 1, default `1`), `limit` (int 1–100, default `10`)
  - `search` (string, max 120 chars — matches company name, sector, address, criteria, positions, benefits)
  - `industrySector` (string, max 100 chars)
  - `academicYear` (string, max 20 chars)
  - `minSlots` (int 1–500)
  - `sortBy`: `companyName` | `remainingSlots` | `academicYear` | `createdAt` (default `createdAt`)
  - `order`: `asc` | `desc` (default `desc`)
- **Filtering Guarantee:** Only companies with `partnershipStatus === 'ACTIVE'` and capacities with `status === 'APPROVED'` and `remainingSlots > 0` are returned. Includes `hasApplied` and `applicationStatus` for the current student.

#### `GET /api/student/companies/:capacityId`
Returns detailed capacity info (`AvailableCompanyCapacityDTO`) for a single eligible company capacity, or `404 NOT_FOUND` if missing or unavailable (`CLOSED` / `PUBLISHED` / inactive partner / `0` remaining slots).

---

### 3.2 Student Eligibility

#### `GET /api/student/eligibility`
Evaluates whether the authenticated student may submit placement applications (`StudentEligibilityDTO`):
- Checks account `status === 'ACTIVE'`, `enrollmentStatus === 'ACTIVE'`, `isEligible === true`, and absence of an active/assigned placement (`ASSIGNED` / `ACTIVE` / `COMPLETED`).
- Returns `{ canApply: boolean, reasons: string[], studentId, fullName, department, program, batch, academicYear, cgpa, skills, isEligible, hasActivePlacement, ... }`.

---

### 3.3 Resume & Optional Experience Certificate Uploads

Both upload endpoints accept raw binary payloads (`express.raw`, max 5MB payload enforced at 5,242,880 bytes) with headers:
- `Content-Type`: `application/pdf`, `application/vnd.openxmlformats-officedocument.wordprocessingml.document`, or `application/octet-stream`
- `X-File-Name`: URL-encoded filename ending in `.pdf` or `.docx`

| Method & Path | Purpose | Success (`201 Created`) `data` | Error Codes |
| :--- | :--- | :--- | :--- |
| `POST /api/student/resumes` | Upload optional student Resume / CV | `{ fileUrl: "/api/student/resumes/<id>", originalName, mimeType, sizeBytes }` | `400`, `413` (>5MB), `415` (non-PDF/DOCX) |
| `GET /api/student/resumes/:resumeId` | Download owned Resume / CV | Binary file stream (`Content-Disposition: inline`) | `403 FORBIDDEN` (other student), `404 NOT_FOUND` |
| `POST /api/student/documents` | Upload optional Experience / Training Certificate | `{ fileUrl: "/api/student/documents/<id>", originalName, mimeType, sizeBytes }` | `400`, `413` (>5MB), `415` (non-PDF/DOCX) |
| `GET /api/student/documents/:documentId` | Download owned Certificate | Binary file stream (`Content-Disposition: inline`) | `403 FORBIDDEN` (other student), `404 NOT_FOUND` |

---

### 3.4 Placement Applications (Submit, Track, Withdraw)

#### `POST /api/student/applications`
Submits a new placement application (or re-submits a previously `WITHDRAWN` application for the same capacity).
- **Request Body (`SubmitApplicationDTO`):**
  ```json
  {
    "capacityId": "cap-ethio-2026",
    "priority": 1,
    "preferredPosition": "Full-Stack Software Intern",
    "preferredLocation": "Addis Ababa",
    "skills": ["TypeScript", "React", "PostgreSQL"],
    "resumeUrl": "/api/student/resumes/res-...",
    "resumeFileName": "cv.pdf",
    "previousExperience": "3-month summer web development internship.",
    "certificateUrl": "/api/student/documents/res-...",
    "certificateFileName": "internship_certificate.pdf",
    "coverNote": "Optional motivation note (max 1000 chars)"
  }
  ```
- **Validation & Business Rules Enforced:**
  - `priority`: integer `1`–`5`; cannot reuse a priority already held by another `PENDING` or `APPROVED` application (`409 CONFLICT`).
  - `skills`: 1–15 non-empty tags (default `['TypeScript']` if omitted via API).
  - `preferredLocation`: min 2 chars, max 120 chars.
  - `previousExperience` (optional): max 500 chars.
  - `resumeUrl` / `certificateUrl` (optional): must start with `/api/student/resumes/` or `/api/student/documents/` and belong to the submitting student (`403 FORBIDDEN` if another student's file ID is referenced).
  - Student must pass eligibility (`canApply === true`, else `403 FORBIDDEN` or `409 CONFLICT` if an active placement exists).
  - Target company must be `ACTIVE` and capacity `APPROVED` with `remainingSlots > 0` (`409 CONFLICT` if full/unavailable).
  - Duplicate `PENDING` / `APPROVED` / `REJECTED` application to the same capacity is blocked (`409 CONFLICT`).
- **Success (`201 Created`):** Returns full `StudentApplicationDTO` with `status: "PENDING"` and `cgpaSnapshot`.

#### `GET /api/student/applications?status=PENDING|APPROVED|REJECTED|WITHDRAWN`
Returns the authenticated student's applications (`StudentApplicationDTO[]`) sorted newest first, optionally filtered by `status`.

#### `GET /api/student/applications/:applicationId`
Returns a single application owned by the authenticated student (`403 FORBIDDEN` if owned by another student, `404 NOT_FOUND` if missing).

#### `PATCH /api/student/applications/:applicationId/withdraw`
Transitions a student's own `PENDING` application to `WITHDRAWN`.
- **Error Responses:** `403 FORBIDDEN` (other student's application), `404 NOT_FOUND`, `409 CONFLICT` (status is not `PENDING`).

---

## 4. Cross-Team Integration Notes

### 4.1 What Other Teams Can Use Right Now
- **Public Module Exports (`server/src/modules/student/index.ts`):**
  - Router: `studentRoutes` (mounted at `/api/student` in `server/src/routes.ts`).
  - Service functions: `evaluateStudentEligibility`, `listAvailableCompanyCapacities`, `getAvailableCompanyCapacityById`, `getAvailableCompanyFilters`, `submitStudentApplication`, `listStudentApplications`, `getStudentApplicationById`, `withdrawStudentApplication`, `saveStudentDocument`, `saveStudentResume`, `getStudentResumeById`.
  - Shared DTO Types: `AvailableCompanyCapacityDTO`, `CompanyFilterOptionsDTO`, `StudentApplicationDTO`, `StudentEligibilityDTO`, `UploadedResumeDTO`.
- **Alignment with Department Head Module (`server/src/modules/department-head/`):**
  - Department Head manages `Company` (`partnershipStatus`) and `CompanyCapacity` (`status` workflow including `APPROVED`) in PostgreSQL (`prisma/schema.prisma`).
  - Currently, `student-store.ts` resolves `StudentProfile` + `User` from PostgreSQL while holding `COMPANY_CAPACITIES`, `PLACEMENT_APPLICATIONS`, `PLACEMENTS`, and uploaded attachment buffers in-memory until the `PlacementApplication` / `Placement` Prisma models are added in a coordinated schema update.
  - Because the REST contracts and `StudentApplicationDTO` / `AvailableCompanyCapacityDTO` shapes are already typed and tested, swapping `student-store.ts` to query Prisma `companyCapacity` / `placementApplication` / `placement` tables later requires no breaking API or frontend changes.

### 4.2 Pending Work for Next Student Features (Out of `#18` & `#25` Scope)
The remaining functional requirements in [`FUNCTIONAL_REQUIREMENTS.md`](../FUNCTIONAL_REQUIREMENTS.md) are planned for subsequent tasks/PRs:
- Viewing assigned placement & mentor/supervisor profiles (`FR-ST-08` – `FR-ST-10`)
- Assigned tasks, weekly reports, and final document submission (`FR-ST-11` – `FR-ST-13`)
- Supervisor/advisor feedback, published evaluation grades, appeals, schedules, and notifications (`FR-ST-14` – `FR-ST-19`)

---

## 5. Automated Verification Results

- `server`: `npm run type-check` (`tsc --noEmit`) — **Passed (exit code 0)**
- `server`: `npm test` — **15 / 15 tests passing** (`0` failed, `0` skipped)
- `server`: `npm run test:student` — **9 / 9 tests passing across `student-auth.integration.test.ts` and `test/student.integration.test.ts`** (`0` failed, `0` skipped)
- `client`: `npx tsc --noEmit` — **Passed (exit code 0)**
- `client`: `npm run lint` (`eslint`) — **Passed (exit code 0, 0 errors)**
