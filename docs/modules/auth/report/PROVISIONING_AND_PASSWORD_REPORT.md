# Authentication & User Management — Stakeholder Provisioning & Password Setup Report

> **Module:** `auth` / `users`  
> **Scope:** Delegated Stakeholder Registration, Role-Based Default Passwords, and Change Password Flow  
> **Date:** 2026-12-03  

---

## 1. Executive Summary

This report documents the implementation of **Delegated Stakeholder Provisioning** (by the Department Head) and the **Change Password / First-Time Password Setup** workflow across the SEIMS backend (`server/`) and frontend (`client/`).

### Key Capabilities Delivered
1. **Database Schema Extension (`server/prisma/schema.prisma`):** Added `StudentProfile` (`student_profiles`) and `Company` (`companies`) models with `PartnershipStatus` enum (`20261202163211_add_student_profile_and_company`).
2. **Department Head Stakeholder Provisioning (`server/src/modules/users/`):** Transactional API endpoints for registering Students, Academic Mentors, and Companies + Company Representatives.
3. **Role-Based Default Passwords (`DEFAULT_ROLE_PASSWORDS`):** Predictable, role-specific initial passwords (`Student@1234`, `Mentor@1234`, `Company@1234`, `Supervisor@1234`, `Committee@1234`) hashed via Better Auth (`hashPassword`) and displayed in the Department Head's **Registration Summary** card with a **Copy** button (no SMTP/email setup required).
4. **Frontend Registration Integration (`client/features/department-head/`):** Replaced all stubbed submissions in the registration forms with live `apiClient` calls.
5. **Change Password & First-Time Setup (`AUTH-FR-06`):** Added `POST /api/portal-auth/change-password` and `/change-password` UI, transitioning accounts from `PENDING_PASSWORD_CHANGE` to `ACTIVE` upon password update.

---

## 2. Implemented Components & Files

### Database (`server/prisma/`)
- `schema.prisma`:
  - `StudentProfile` (`id`, `userId` [Unique], `academicYear`, `batch`, `cgpa`, `isEligible`)
  - `Company` (`id`, `name` [Unique], `industrySector`, `address`, `contactEmail`, `contactPhone`, `partnershipStatus`, `registeredById`, `members`)
- Migration: `prisma/migrations/20261202163211_add_student_profile_and_company/migration.sql`

### Backend (`server/src/modules/`)
- **Users Provisioning Module (`server/src/modules/users/`):**
  - `users.types.ts` — `ProvisionedUserResult` (includes `temporaryPassword`), `ProvisionedCompanyResult`.
  - `users.validation.ts` — `registerStudentSchema`, `registerMentorSchema`, `registerCompanySchema` (Zod validation with email lowercase, identifier uppercase, and `cgpa` bounds `0.00–4.00`).
  - `users.service.ts` — `provisionStudent()`, `provisionMentor()`, `provisionCompany()` using `prisma.$transaction`, `ensureUniqueUser()` (`409 CONFLICT`), and `hashPassword()` from `better-auth/crypto`.
  - `users.controller.ts` & `users.routes.ts` — Protected by `authenticateSession` + `requireRole(['DEPARTMENT_HEAD'])`, mounted at `/api/users` in `server/src/routes.ts`.
- **Auth Change Password (`server/src/modules/auth/`):**
  - `auth.validation.ts` — `changePasswordSchema` (min 8 chars, uppercase, lowercase, digit, confirmation match, must differ from current password).
  - `auth.service.ts` — `changeUserPassword()` calling `auth.api.changePassword({ revokeOtherSessions: true })` and updating `users.status` to `ACTIVE`.
  - `auth.controller.ts` & `auth.routes.ts` — `POST /api/portal-auth/change-password` protected by `authenticateSession`.

### Frontend (`client/`)
- **Department Head Registration (`client/features/department-head/`):**
  - `api/department-head.api.ts` — `provisionStudent()`, `provisionMentor()`, `provisionCompany()`.
  - `components/StudentRegistrationForm.tsx`, `MentorRegistrationForm.tsx`, `CompanyRegistrationForm.tsx` — Wired to live `/api/users/*` endpoints.
  - `components/RegistrationSuccessCard.tsx` — Displays `Default Password` with a one-click **Copy** button.
- **Change Password UI (`client/features/auth/` & `client/app/(auth)/change-password/`):**
  - `features/auth/api/auth.api.ts` — `changePassword()`.
  - `features/auth/components/ChangePasswordForm.tsx` — Reuses shared `Card`, `Input`, `Button`, `Badge`, `Alert`, and `PageLoader` primitives; enforces password policy client-side and redirects to the user's role dashboard on success.
  - `app/(auth)/change-password/page.tsx` — Route page inside `(auth)` layout.

---

## 3. API Reference

### 3.1 `POST /api/users/students`
Provisions a new Student (`STUDENT`, `INSIDER`, `PENDING_PASSWORD_CHANGE`) + `StudentProfile`.
- **Auth / RBAC:** `DEPARTMENT_HEAD` required.
- **Request Body:**
  ```json
  {
    "name": "Abebe Kebede",
    "email": "student@dbu.edu.et",
    "identifier": "UGR/1234/14",
    "phoneNumber": "+251911000001",
    "academicYear": "4",
    "batch": "2021",
    "cgpa": 3.75
  }
  ```
- **Success (`201 Created`):** Returns `ProvisionedUserResult` including `temporaryPassword: "Student@1234"`.
- **Errors:** `401 UNAUTHENTICATED`, `403 FORBIDDEN`, `409 CONFLICT`, `422 VALIDATION_ERROR`.

### 3.2 `POST /api/users/mentors`
Provisions a new Academic Mentor (`MENTOR`, `INSIDER`, `PENDING_PASSWORD_CHANGE`).
- **Auth / RBAC:** `DEPARTMENT_HEAD` required.
- **Request Body:** `{ name, email, identifier, phoneNumber? }`
- **Success (`201 Created`):** Returns `ProvisionedUserResult` including `temporaryPassword: "Mentor@1234"`.

### 3.3 `POST /api/users/companies`
Atomically provisions a `Company` and its `Company Representative` (`COMPANY_REP`, `OUTSIDER`, `PENDING_PASSWORD_CHANGE`).
- **Auth / RBAC:** `DEPARTMENT_HEAD` required.
- **Request Body:** `{ companyName, industrySector, address, repName, repEmail, repIdentifier, repPhoneNumber? }`
- **Success (`201 Created`):** Returns `{ company, representative }` with `temporaryPassword: "Company@1234"`.

### 3.4 `POST /api/portal-auth/change-password`
Updates the authenticated user's password and activates `PENDING_PASSWORD_CHANGE` accounts.
- **Auth / RBAC:** Any authenticated user (`authenticateSession`).
- **Request Body:**
  ```json
  {
    "currentPassword": "Student@1234",
    "newPassword": "MyNewPassword1",
    "confirmPassword": "MyNewPassword1"
  }
  ```
- **Success (`200 OK`):**
  ```json
  {
    "success": true,
    "message": "Password updated successfully",
    "data": {
      "redirectTo": "/student"
    }
  }
  ```
- **Errors:** `400 VALIDATION_ERROR` (incorrect current password), `401 UNAUTHENTICATED`, `422 VALIDATION_ERROR` (password policy mismatch).

---

## 4. Remaining Auth / User Management APIs Needed

| Endpoint | Requirement | Purpose |
| :--- | :--- | :--- |
| `POST /api/users/supervisors` | **AUTH-FR-04** | Allows `COMPANY_REP` to provision `SUPERVISOR` accounts scoped to their own `companyId` (default password: `Supervisor@1234`). |
| `PATCH /api/users/:id/status` | **AUTH-FR-05** | Allows `DEPARTMENT_HEAD` / `COMPANY_REP` to toggle `ACTIVE` $\leftrightarrow$ `INACTIVE` and revoke active sessions. |
| `GET /api/users` | User Directory | Paginated user listing with role/status filters for Department Head & Company Rep management tables. |
| `POST /api/portal-auth/forgot-password` & `reset-password` | **AUTH-FR-07** | Token-based password recovery (deferred until email delivery is configured). |

---

## 5. Verification Summary

- **Backend TypeScript & Integration Tests (`cd server && npm run type-check && npm test`):**
  - **13 / 13 tests passed** across `auth.integration.test.ts` (6 tests, including `change-password` transition `PENDING_PASSWORD_CHANGE` $\rightarrow$ `ACTIVE`) and `users.integration.test.ts` (7 tests covering Student, Mentor, Company provisioning, RBAC `401`, validation `422`, and duplicate conflicts `409`).
- **Frontend TypeScript & Lint (`cd client && npx tsc --noEmit && npm run lint`):**
  - **0 errors** (exit code `0`).
