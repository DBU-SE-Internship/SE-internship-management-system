# Department Head Module - Company Management & Internship Opportunity Report

> **Module:** `department-head`  
> **Feature Scope:** Company management and internship opportunity management  
> **Stack:** Next.js + Express + Prisma ORM + Better Auth  
> **Date:** 2026-12-05

---

## 1. Executive Summary

This report documents the Department Head company-management and internship-opportunity feature. Department Heads can view and filter registered companies, inspect and update company profiles, activate or suspend companies, and create, review, edit, and manage internship opportunities for a selected company.

Internship opportunities are stored as `CompanyCapacity` records. Each record belongs to one existing company and includes its academic year, specialization, capacity, deadline, duration, location, and workflow status. Company Representatives can use the opportunity endpoints for their own active company; a shared middleware enforces that company boundary.

No existing Prisma model or database table was removed. The database change is additive: it introduces the `CapacityStatus` enum and the `company_capacities` table, with indexes and foreign keys to existing `companies` and `users` tables.

---

## 2. Implemented Functionality

### 2.1 Company Management

- Lists companies already registered in SEIMS; this feature does not register companies.
- Supports company-name search, partnership-status filtering, and pagination.
- Displays contact information, city, partnership status, and opportunity count.
- Shows the selected company's profile and its associated opportunities.
- Allows Department Heads to update company profile fields already present on the `Company` model: name, industry sector, TIN, address, city, region, website, contact email, and contact phone.
- Allows Department Heads to activate or suspend a company using the existing `partnershipStatus` field.
- Displays the linked representative's name as contact person; it is not editable through this profile form.

### 2.2 Internship Opportunity Management

- Lists opportunities for the selected company only, with academic-year/status filtering, title search, and pagination.
- Creates opportunities as drafts or publishes them.
- Shows opportunity details, associated company, academic year, specialization, capacity, remaining slots, deadline, duration, location, description, and status.
- Allows Department Heads to edit opportunity information and change its status.
- Prevents capacity from being reduced below the number of already allocated slots.
- Does not implement student applications, preference selection, automated placement, or partnership-agreement management.

### 2.3 Workflow

| Creator/action | Resulting status |
| :--- | :--- |
| Save Draft | `DRAFT` |
| Department Head publishes | `APPROVED` |
| Company Representative publishes under an active pre-approved partnership | `APPROVED` |
| Department Head status management | Can set an existing status: `DRAFT`, `SUBMITTED`, `APPROVED`, `REVISION_REQUESTED`, or `CLOSED` |

`APPROVED` opportunities are published and intended for student visibility. New Company Representative opportunities are approved immediately because the university–company partnership has already been manually approved. Legacy `SUBMITTED` opportunities remain available for Department Head review.

---

## 3. Implemented Components & Files

### Backend (`server/`)

- **Department Head module (`server/src/modules/department-head/`):**
  - `controllers/companies.controller.ts` and `services/companies.service.ts` - company listing, details, profile updates, and status updates.
  - `controllers/company-capacities.controller.ts` and `services/company-capacities.service.ts` - opportunity listing, creation, details, editing, and status management.
  - `routes/department-head.routes.ts` - Department Head-only company-management routes.
  - `routes/company-capacities.routes.ts` - opportunity routes shared by Department Heads and Company Representatives, with action-level role restrictions.
  - `validations/department-head.validation.ts` - Zod validation for company and opportunity parameters, queries, and request bodies.
  - `types/department-head.types.ts` - module DTOs and response types.
- **Shared authorization (`server/src/shared/middleware/`):**
  - `company-access.middleware.ts` - ensures a Company Representative can only access the company linked to their account; Department Heads can access any company.
  - `company-access.middleware.test.ts` - tests Department Head access, own-company versus other-company access, unauthenticated access, and inactive-account rejection.
- **Route registration (`server/src/routes.ts`):**
  - Mounts Department Head routes at `/department-head`.
  - Mounts company opportunity routes at `/companies`.

### Frontend (`client/`)

- `client/app/(dashboard)/department-head/companies/` - company list, company details, opportunity creation, and opportunity details routes.
- `client/features/department-head/components/CompanyManagementPage.tsx` - company search, filters, status actions, and listing.
- `client/features/department-head/components/CompanyDetailsPage.tsx` - company information editing and company-specific opportunity list.
- `client/features/department-head/components/CreateInternshipOpportunityPage.tsx` - opportunity creation form with draft/publish actions and validation.
- `client/features/department-head/components/InternshipOpportunityDetailsPage.tsx` - opportunity details, editing, and status management.
- `client/features/department-head/components/DepartmentHeadBackLink.tsx` - shared back navigation for Department Head subpages.
- `client/features/department-head/api/company-management.api.ts` - calls the API through the existing `apiClient`.
- `client/features/department-head/types/company-management.types.ts` and `utils/opportunity-form.validation.ts` - feature types and form validation.
- `client/app/(dashboard)/department-head/register/page.tsx` - also uses the shared Department Head back-navigation component.

---

## 4. Implemented API Endpoints

All request bodies, route parameters, and query parameters are validated before reaching the handlers. Responses use the project's standard API envelopes.

### 4.1 Company Management

| Method and path | Purpose | Authorization |
| :--- | :--- | :--- |
| `GET /department-head/companies` | List/search/filter/paginate registered companies | Authenticated Department Head |
| `GET /department-head/companies/:companyId` | Get a company's profile and associated opportunities | Authenticated Department Head |
| `PATCH /department-head/companies/:companyId` | Update editable company profile fields | Authenticated Department Head |
| `PATCH /department-head/companies/:companyId/status` | Activate or suspend a company | Authenticated Department Head |

### 4.2 Company Internship Opportunities

Mounted under `/companies`:

| Method and path | Purpose | Authorization |
| :--- | :--- | :--- |
| `GET /companies/:companyId/opportunities` | List opportunities for one company | Department Head or that company's active Company Representative |
| `POST /companies/:companyId/opportunities` | Create an opportunity or save a draft | Department Head or that company's active Company Representative |
| `GET /companies/:companyId/opportunities/:opportunityId` | Get one opportunity, scoped to its company | Department Head or that company's active Company Representative |
| `PATCH /companies/:companyId/opportunities/:opportunityId` | Edit opportunity fields | Department Head only |
| `PATCH /companies/:companyId/opportunities/:opportunityId/status` | Update opportunity workflow status | Department Head only |

---

## 5. Shared Company-Access Middleware

### Middleware

`server/src/shared/middleware/company-access.middleware.ts` exports `requireCompanyAccess`. It expects a validated `companyId` route parameter and should be mounted after `authenticateSession`. Routes should also apply their normal role and portal guards.

### Access behavior

- Rejects requests without an authenticated user.
- Rejects users whose account is not active.
- Allows an authenticated Department Head to access any requested company.
- Allows an active Company Representative only when `req.user.companyId` matches `req.params.companyId`.
- Rejects Company Representatives attempting to access another company's data.

### Reuse by other modules

The middleware is shared infrastructure, not limited to Department Head controllers. Company-scoped routes in the Company Representative module, or another module that operates on behalf of a company, can import and reuse it instead of duplicating company-ownership checks. The route must have a `:companyId` parameter and must keep authentication and role/portal checks in its middleware chain.

In the current implementation, `company-capacities.routes.ts` uses this middleware for opportunity list, create, read, and edit/status routes. Other feature modules can reuse it when they add company-scoped endpoints; the middleware does not itself add endpoints or grant roles that a route has not allowed.

---

## 6. Database Impact

### Added

| Prisma object / database object | Change |
| :--- | :--- |
| `CapacityStatus` enum | Added values `DRAFT`, `SUBMITTED`, `APPROVED`, `REVISION_REQUESTED`, and `CLOSED`. |
| Prisma `CompanyCapacity` model / `company_capacities` table | Added opportunity data, status, capacity counts, and creator/publisher/approver audit references. |
| Indexes on `company_capacities` | Added indexes for company and academic year, status and academic year, and creator. |
| Foreign keys from `company_capacities` | Added references to existing `companies` and `users` records. |

### Existing tables and models

- `Company` remains an existing model/table. Its Prisma schema gains the relation field `capacities`; no `companies` database column was added or removed.
- `User` remains an existing model/table. Its Prisma schema gains relation fields for created, published, and approved capacities; no `users` database column was added or removed.
- No existing model, field, or table was deleted or renamed.
- No existing table data was migrated, rewritten, or deleted by this migration.

The migration file is `server/prisma/migrations/20261205150000_add_company_capacities/migration.sql`. It creates the enum, new table, indexes, and foreign-key constraints. The company and creator foreign keys use `ON DELETE RESTRICT`; optional publisher and approver references use `ON DELETE SET NULL`.

---

## 7. Affected Modules and Integration Boundaries

| Area | Impact |
| :--- | :--- |
| Department Head frontend | Company listing/details and opportunity creation/details pages use the new company-management API. |
| Department Head backend | Provides company-management handlers and opportunity handlers/services. |
| Shared backend middleware | Provides reusable company ownership/access enforcement through `requireCompanyAccess`. |
| Company Representative | Can create and view opportunities for their own active company through the shared opportunity routes; editing and status-management endpoints remain Department Head-only. |
| Student module | Student application and placement workflows were not implemented or changed as part of this feature. A future student-facing integration should expose only opportunities that meet the student module's visibility requirements. |
| Database | Adds `company_capacities` and `CapacityStatus`; existing `companies` and `users` tables are referenced, not structurally altered. |

---

## 8. Verification Summary

- Client lint check: passed.
- Client production build, including TypeScript validation: passed.
- Backend build and the targeted Department Head backend tests: passed during implementation.
- Shared company-access middleware tests cover Department Head access, Company Representative ownership boundaries, unauthenticated requests, and inactive accounts.
- Prisma migration was applied to the configured local database; the new `company_capacities` table was verified to exist.

---
