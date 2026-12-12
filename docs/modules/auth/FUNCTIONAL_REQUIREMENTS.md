# Authentication & Access Control Module — Functional Requirements Specification

> **Module Name:** Authentication & Access Control (`auth`)  
> **Target System:** Software Engineering Internship Management System (SEIMS)  
> **Auth Engine:** Better Auth (Prisma Adapter + PostgreSQL)  
> **Document Status:** Aligned with Implementation  

---

## 1. Module Overview

The **Authentication & Access Control Module** manages identity verification, session lifecycle, delegated account provisioning, password recovery, and Role-Based Access Control (RBAC) across SEIMS.

### 1.1 Core Security & Onboarding Principles
1. **Zero Public Self-Registration:**
   - SEIMS is a closed institutional platform. There are **no** public `/signup` or self-registration pages or endpoints.
   - All accounts are provisioned by authorized administrators:
     - **Department Head** provisions **Students**, **Mentors**, and **Companies / Company Representatives** via `/department-head/register`, and external **Defense Committee** members via the **Defense Management** workspace (`/department-head/defense`).
     - **Company Representative** provisions **Industry Supervisors** strictly within their own organization (`companyId`).
2. **Unified Authentication & Role-Based Routing:**
   - SEIMS uses a single unified login page (`/login`) and endpoint (`POST /api/portal-auth/login`) for all university and industry partner stakeholders.
   - The backend automatically identifies the user's `role`, `portalType` (used for API domain segregation), `status`, and optional `accessExpiresAt` lifecycle, then routes them to their role-specific workspace.
3. **Mandatory First-Time Password Setup & Optional Lifecycle Expiration:**
   - Provisioned accounts start with status `PENDING_PASSWORD_CHANGE` and must set a private password before accessing any dashboard functionality.
   - External `DEFENSE_COMMITTEE` accounts support an optional `accessExpiresAt` timestamp; once expired, login and active sessions are automatically blocked (`403 Forbidden`).

---

## 2. Detailed Functional Requirements

### AUTH-FR-01: Unified User Authentication (Login)
*Traceable to: `FR-AUTH-01`, `FR-DH-01`, `FR-ST-01`, `FR-MN-01`, `FR-CR-01`, `FR-SP-01`*

- **Actor:** All authenticated stakeholders (`DEPARTMENT_HEAD`, `STUDENT`, `MENTOR`, `COMPANY_REP`, `SUPERVISOR`, `DEFENSE_COMMITTEE`).
- **Description:**
  - The frontend exposes a single unified login interface at `/login` for all university members and industry partners.
  - Users authenticate using their registered email and password via Better Auth (`POST /api/portal-auth/login`).
  - **Pre-Session Verification Checks:**
    1. **Credential Check:** Email and password hash (stored in Better Auth `accounts`) must match.
    2. **Account Status Check:**
       - `INACTIVE`: Login is rejected (`403 Forbidden`) with a message advising the user to contact the Department Head or Company Representative.
       - `PENDING_PASSWORD_CHANGE`: Session is created and the client redirects the user to the mandatory **Set New Password** flow (`AUTH-FR-06`).
       - `ACTIVE`: Full session is established in the `sessions` table, HTTP-only session cookie is set, and the user is redirected to their role-specific dashboard.
- **Acceptance Criteria (QA):**
  - [ ] `INACTIVE` accounts cannot obtain an active session.
  - [ ] Successful login creates a record in `sessions`, sets a secure HTTP-only cookie, and redirects to the user's role dashboard.

---

### AUTH-FR-02: Logout & Session Termination
*Traceable to: `FR-AUTH-01`, `FR-DH-02`, `FR-ST-02`, `FR-MN-02`, `FR-CR-02`, `FR-SP-02`*

- **Actor:** Any authenticated user.
- **Description:**
  - Any authenticated user can trigger logout from the application navbar/sidebar.
  - Better Auth invalidates and deletes the active record in `sessions` and clears the session cookie on the client.
  - Upon logout, the user is redirected back to `/login`.
- **Acceptance Criteria (QA):**
  - [ ] Calling protected endpoints after logout returns `401 Unauthorized`.
  - [ ] Session record is removed/invalidated in the database.

---

### AUTH-FR-03: Delegated User Provisioning by Department Head
*Traceable to: `FR-DH-03`, `FR-AUTH-02`*

- **Actor:** `DEPARTMENT_HEAD`
- **Description:**
  - The Department Head has access to a user provisioning workspace to register university stakeholders and partner representatives:
    1. **Student Account:** `studentId` (`DBU` + 7 digits, e.g. `DBU1601321`), `firstName`, `middleName` (required), `lastName`, `gender` (`MALE`/`FEMALE`, required), `email`, `phoneNumber` (optional Ethiopian format `+2519`/`+2517`/`09`/`07`), `cgpa` (`0.00`–`4.00`, required), `department`, `program`, `batch` (4-digit year), and `enrollmentStatus`. Assigned `role = STUDENT`, `portalType = INSIDER`.
    2. **Academic Mentor Account:** `title`, `firstName`, `middleName` (required), `lastName`, `email`, and optional `phoneNumber`. Assigned `role = MENTOR`, `portalType = INSIDER`.
    3. **Company & Representative Account:** Company details (`companyName`, `industrySector`, `tinNumber`, `city`, `region`, `specificAddress`, optional `website` and `companyEmail`) + Representative details (`repFirstName`, `repMiddleName` required, `repLastName`, `repEmail`, optional `repPhoneNumber`). Assigned `role = COMPANY_REP`, `portalType = OUTSIDER`, linked to `companyId`.
    4. **External Defense Committee Account:** Provisioned from `/department-head/defense` (`POST /api/department-head/defense-committee/members`) with `title`, `firstName`, `middleName`, `lastName`, `email`, optional `phoneNumber`, and optional `accessExpiresAt`. Assigned `role = DEFENSE_COMMITTEE`, `portalType = INSIDER`.
  - **System Behavior:**
    - Validates uniqueness of `email` and `identifier`.
    - Records `createdById` = Department Head's `user.id` for auditability.
    - Generates a default/temporary password, hashes it via Better Auth (`hashPassword`), and sets `status = PENDING_PASSWORD_CHANGE`.
    - Returns the provisioned record and one-time temporary password in the UI for secure delivery.
- **Acceptance Criteria (QA):**
  - [ ] Non-Department Head roles attempting to call this endpoint receive `403 Forbidden`.
  - [ ] Duplicate `email` or `identifier` returns `409 Conflict`.
  - [ ] `createdById` accurately references the provisioning Department Head.

---

### AUTH-FR-04: Delegated Supervisor Provisioning by Company Representative
*Traceable to: `FR-CR-04`, `FR-CR-05`, `FR-AUTH-02`*

- **Actor:** `COMPANY_REP`
- **Description:**
  - Within the Industry Partner portal, a Company Representative can register workplace supervisors for their organization.
  - Required inputs: `name`, `email`, `identifier` (Corporate/Employee ID), `phoneNumber` (optional).
  - **System Behavior:**
    - Automatically sets `role = SUPERVISOR` and `portalType = OUTSIDER`.
    - Automatically binds `companyId` to the Company Representative's own `companyId` (cannot be overridden in request payload).
    - Records `createdById` = Company Representative's `user.id`.
    - Generates a temporary password and sets `status = PENDING_PASSWORD_CHANGE`.
- **Acceptance Criteria (QA):**
  - [ ] Supervisors are strictly scoped to the registering Company Rep's `companyId`.
  - [ ] Company Reps cannot provision `STUDENT`, `MENTOR`, `DEPARTMENT_HEAD`, or `COMPANY_REP` accounts.
  - [ ] A Company Rep cannot view or manage supervisors belonging to another company.

---

### AUTH-FR-05: Account Activation & Deactivation
*Traceable to: `FR-DH-10`, `FR-CR-05`*

- **Actor:** `DEPARTMENT_HEAD`, `COMPANY_REP`
- **Description:**
  - Authorized managers can toggle user account status between `ACTIVE` and `INACTIVE` (soft deactivation to preserve historical internship records).
  - **Scope of Authority:**
    - `DEPARTMENT_HEAD` can activate/deactivate `STUDENT`, `MENTOR`, `DEFENSE_COMMITTEE`, and `COMPANY_REP` accounts.
    - `COMPANY_REP` can activate/deactivate `SUPERVISOR` accounts belonging to their own `companyId`.
  - **Immediate Effect on Deactivation:**
    - Updates `users.status` to `INACTIVE`.
    - Immediately deletes/revokes all active records in `sessions` for that `userId`.
    - Any subsequent request or login attempt by the deactivated user is rejected.
- **Acceptance Criteria (QA):**
  - [ ] Deactivating a currently logged-in user immediately invalidates their active session.
  - [ ] Users cannot deactivate their own account.
  - [ ] `COMPANY_REP` receives `403 Forbidden` if attempting to deactivate a supervisor from a different company.

---

### AUTH-FR-06: First-Time Password Setup (Forced Password Change)
*Traceable to: `FR-AUTH-01`, `FR-AUTH-02`*

- **Actor:** Newly provisioned users with `status = PENDING_PASSWORD_CHANGE`
- **Description:**
  - When a user logs in for the first time using temporary credentials:
    - The frontend detects `session.user.status === 'PENDING_PASSWORD_CHANGE'` and blocks access to dashboard routes, redirecting to `/change-password`.
    - The user enters their current (temporary) password, a new password, and password confirmation.
    - **Password Policy:** Minimum 8 characters, at least one uppercase letter, one lowercase letter, and one number.
    - Upon successful update via Better Auth, `users.status` transitions from `PENDING_PASSWORD_CHANGE` to `ACTIVE`, and the user is redirected to their dashboard.
- **Acceptance Criteria (QA):**
  - [ ] Users with `PENDING_PASSWORD_CHANGE` cannot access regular dashboard pages until password is updated.
  - [ ] Weak passwords failing policy rules are rejected with `422 Unprocessable Entity` / `400 Bad Request`.

---

### AUTH-FR-07: Forgot Password & Secure Password Reset
*Traceable to: `FR-AUTH-03`*

- **Actor:** All registered users (`ACTIVE` status)
- **Description:**
  - `/login` links to the **Forgot Password** interface (`/forgot-password`).
  - **Implemented (Frontend):**
    - `/forgot-password` renders `ForgotPasswordForm` with Zod email validation (`min(1)`, `max(254)`, valid email format) and displays a generic confirmation message (*"If an account exists for `<email>`, reset instructions will be provided..."*) without leaking account existence.
  - **Planned (Backend / Reset Token Flow):**
    - Backend token generation in `verifications` (`30-minute` expiration), email dispatch, and `/reset-password?token=...` completion are planned for backend wiring.
- **Acceptance Criteria (QA):**
  - [ ] Expired (>30 min) or already-used tokens are rejected with an explicit error.
  - [ ] Non-existent email requests do not reveal whether the email is registered.
  - [ ] Password reset invalidates all prior active sessions for security.

---

### AUTH-FR-08: Role-Based Access Control (RBAC) & Session Guarding
*Traceable to: `FR-AUTH-01`, `FR-AUTH-04`*

- **Actor:** System Enforcement (Backend Middleware & Frontend Route/Component Guards)
- **Description:**
  - **Backend Enforcement:**
    - `authenticateSession` middleware resolves the Better Auth session from request cookies/headers, attaches `req.user` and `req.session`, and rejects missing/expired sessions (`401 Unauthorized`), `INACTIVE` users (`403 Forbidden`), or expired `accessExpiresAt` accounts (`403 Forbidden`).
    - `requireActiveAccount` blocks `PENDING_PASSWORD_CHANGE` users from protected domain routes until password setup is completed.
    - `requireRole(allowedRoles: Role[])` and `requirePortal(portalType)` enforce role and API domain boundaries (`403 Forbidden` on mismatch).
    - `requireCompanyAccess` enforces company isolation for `COMPANY_REP` resources.
  - **Frontend Enforcement:**
    - Next.js `proxy.ts` redirects unauthenticated requests away from protected dashboard routes to `/login`.
    - `DashboardShell` enforces role boundaries (including hybrid `/defense-committee/*` access for `MENTOR` users with active panel assignments).
    - `<RoleGuard allowedRoles={[...]}>` conditionally renders UI controls based on `session.user.role`.
- **Acceptance Criteria (QA):**
  - [ ] Unauthenticated requests to any protected `/api/*` endpoint return `401 Unauthorized`.
  - [ ] Authenticated requests with an unauthorized role return `403 Forbidden`.

---

## 3. Data Models Used (`prisma/schema.prisma`)

The `auth` module operates on the following initialized tables:
- **`users` (`User`):** Core identity, `identifier`, `role`, `portalType`, `status`, `companyId`, `accessExpiresAt`, `createdById`.
- **`sessions` (`Session`):** Active session tokens, `expiresAt`, `ipAddress`, `userAgent`.
- **`accounts` (`Account`):** Credential provider linkage and hashed password storage.
- **`verifications` (`Verification`):** Password reset and verification tokens with expiration.

---

## 4. Non-Functional & Security Constraints

1. **No Public Sign-Up:** Better Auth's public sign-up endpoint must be disabled or restricted so unauthenticated callers cannot register accounts.
2. **Rate Limiting:** `POST /api/portal-auth/login` enforces `loginRateLimiter` (20 requests per 15-minute window, returning `429 TOO_MANY_REQUESTS` with a `Retry-After` header).
3. **Cookie Security:** Session cookies must be `HttpOnly`, `SameSite=Lax` (or `Strict`), and `Secure` in production.
4. **Standardized Envelopes:** Custom provisioning and user management endpoints under `/api/users` must follow `docs/API_CONVENTIONS.md` (`{ success, message, data }` and `{ success, error }`).

---

## 5. Module Requirements Traceability Matrix

| Module Requirement | Global Requirement ID | Primary Actor | QA Priority |
| :--- | :--- | :--- | :--- |
| **AUTH-FR-01** (Unified Login) | `FR-AUTH-01`, `FR-AUTH-04` | All Roles | P0 (Critical) |
| **AUTH-FR-02** (Logout & Session Termination) | `FR-AUTH-01` | All Roles | P1 (High) |
| **AUTH-FR-03** (Dept Head Provisioning) | `FR-DH-03`, `FR-AUTH-02` | Department Head | P0 (Critical) |
| **AUTH-FR-04** (Company Rep Supervisor Provisioning) | `FR-CR-04`, `FR-CR-05` | Company Rep | P0 (Critical) |
| **AUTH-FR-05** (Account Activation / Deactivation) | `FR-DH-10`, `FR-CR-05` | Dept Head / Company Rep | P0 (Critical) |
| **AUTH-FR-06** (First-Time Password Setup) | `FR-AUTH-01`, `FR-AUTH-02` | Newly Provisioned Users | P1 (High) |
| **AUTH-FR-07** (Forgot & Reset Password) | `FR-AUTH-03` | All Roles | P1 (High) |
| **AUTH-FR-08** (RBAC & Session Guarding) | `FR-AUTH-01`, `FR-AUTH-04` | System Enforcement | P0 (Critical) |
