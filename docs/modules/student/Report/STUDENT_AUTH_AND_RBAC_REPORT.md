# Student Module — Insider Portal Authentication & Server RBAC Report

> **Module:** `student`  
> **Feature Scope:** Integrate Student Authentication with University Insider Portal (`#18` / Subtasks `#19` – `#24`)  
> **Functional Reference:** [`FUNCTIONAL_REQUIREMENTS.md`](../FUNCTIONAL_REQUIREMENTS.md) (`FR-ST-02`, `FR-ST-04`)  
> **Stack:** Next.js (App Router) + Express + Better Auth + Prisma ORM (PostgreSQL)  
> **Date:** 2026-12-05

---

## 1. Executive Summary

This report documents the implementation and verification of **Student Authentication Integration with the University Insider Portal (`#18`)**. Students authenticate strictly through the University Insider Portal (`/insider/login`) backed by Better Auth, are blocked from logging in through the Industry Partner Portal (`/partner/login`), are forced to complete initial password setup when in `PENDING_PASSWORD_CHANGE` status, are denied access when `INACTIVE` (both at login and on any protected API call), and are authorized server-side on all `/api/student/*` routes.

### Issue Coverage (`#18` – `#24`)

| Issue | Task / Requirement | Status |
| :--- | :--- | :--- |
| **#18** | Integrate Student Authentication with University Insider Portal | Implemented & Verified |
| **#19** | Authenticate Students through `/insider/login` using Better Auth | Implemented & Verified |
| **#20** | Enforce Server-Side Student Role Authorization (`STUDENT`, `INSIDER` portal) | Implemented & Verified |
| **#21** | Enforce `PENDING_PASSWORD_CHANGE` Redirect & Protected Route Restriction | Implemented & Verified |
| **#22** | Student Logout & Session Invalidation Across Authenticated Screens | Implemented & Verified |
| **#23** | Enforce `INACTIVE` Student Account Denial (Sign-In & Protected APIs) | Implemented & Verified |
| **#24** | End-to-End Integration Tests for Student Auth, Status Restrictions & RBAC | Verified (`test/student-auth.integration.test.ts`) |

---

## 2. Implemented Architecture & Files

### Backend (`server/`)
- **Better Auth Guard (`server/src/lib/auth.ts`):**
  - `hooks.before` rejects external `POST /api/auth/sign-up/email` (`403 FORBIDDEN`) to enforce closed Department Head provisioning.
  - `hooks.before` checks the target user's `status` before `POST /api/auth/sign-in/email` executes and rejects `INACTIVE` accounts with `403 FORBIDDEN`, preventing direct Better Auth sign-in bypasses.
  - Configures `HttpOnly`, `SameSite=Lax`, and production `Secure` session cookies.
- **Shared Auth & Account Status Middleware (`server/src/shared/middleware/auth.middleware.ts`):**
  - `authenticateSession` resolves the Better Auth session from request cookies/headers, rejects unauthenticated calls (`401 UNAUTHENTICATED`), rejects `INACTIVE` accounts (`403 FORBIDDEN`), and attaches `req.user` and `req.session`.
  - `requireActiveAccount` *(new shared helper reusable across all modules)* enforces `req.user.status === 'ACTIVE'`, rejecting both `INACTIVE` and `PENDING_PASSWORD_CHANGE` accounts with `403 FORBIDDEN` when hitting protected domain APIs.
- **Shared RBAC Middleware (`server/src/shared/middleware/rbac.middleware.ts`):**
  - `requirePortal(PORTAL_TYPES.INSIDER)` and `requireRole([ROLES.STUDENT])` restrict `/api/student/*` routes exclusively to authenticated `STUDENT` users in the Insider portal.
- **Student Router Guard (`server/src/modules/student/student.routes.ts`):**
  - Applies the full server security chain on every `/api/student/*` route:
    1. `authenticateSession`
    2. `requireActiveAccount`
    3. `requirePortal(PORTAL_TYPES.INSIDER)`
    4. `requireRole([ROLES.STUDENT])`
- **Database Student Profile Resolution (`server/src/modules/student/services/student-store.ts` & `server/src/modules/student/services/company-application.service.ts`):**
  - `ensureStudentProfile` queries PostgreSQL (`prisma.studentProfile.findUnique` and `prisma.user.findUnique`) for authenticated students provisioned by the Department Head so `evaluateStudentEligibility` and placement handlers read persisted student academic and enrollment records rather than relying only on mock seed entries.
- **Integration Test Suite (`server/src/modules/student/test/student-auth.integration.test.ts`):**
  - Tests active student login via `/api/portal-auth/insider/login`, invalid credential rejection, blocking `/api/portal-auth/partner/login`, `INACTIVE` account denial at login and with stale cookies, `PENDING_PASSWORD_CHANGE` blocking until password update completes, logout invalidation (`401` afterward), and cross-role/cross-portal `403` RBAC enforcement against `DEPARTMENT_HEAD`, `MENTOR`, `DEFENSE_COMMITTEE`, `COMPANY_REP`, and `SUPERVISOR`.

### Frontend (`client/`)
- **University Insider Login (`client/app/(auth)/insider/login/page.tsx`) & Dashboard Shell (`client/app/(dashboard)/layout.tsx`):**
  - Students sign in via `/insider/login`.
  - `PENDING_PASSWORD_CHANGE` users are routed to `/change-password` and blocked from accessing `/student/*` until password setup completes.
  - Sidebar/navbar logout calls Better Auth session sign-out and clears dashboard access.
  - Student landing page lives at `client/app/(dashboard)/student/page.tsx`.

---

## 3. Security & API Contract Overview (For Other Teams)

### Authentication Endpoints (Owned by `auth` Module, Consumed by Student UI)

| Method & Path | Purpose | Who Can Use | Key Responses |
| :--- | :--- | :--- | :--- |
| `POST /api/portal-auth/insider/login` | Sign in to University Portal (`INSIDER`) | `STUDENT`, `DEPARTMENT_HEAD`, `MENTOR`, `DEFENSE_COMMITTEE` | `200 OK` (sets `HttpOnly` cookie, returns `{ user, redirectTo }`), `401 UNAUTHENTICATED`, `403 FORBIDDEN` (`INACTIVE` or `OUTSIDER`), `422 VALIDATION_ERROR` |
| `POST /api/portal-auth/partner/login` | Sign in to Partner Portal (`OUTSIDER`) | `COMPANY_REP`, `SUPERVISOR` | Rejects `STUDENT` with `403 FORBIDDEN` |
| `GET /api/portal-auth/me` | Fetch current authenticated user session | Any authenticated non-`INACTIVE` user | `200 OK` `{ user }`, `401`, `403` |
| `POST /api/portal-auth/logout` | Terminate active session & clear cookie | Authenticated session | `200 OK`; subsequent `/api/student/*` requests return `401 UNAUTHENTICATED` |

### Shared Middleware Available for Other Modules (`mentor`, `department-head`, `supervisor`, `defense-committee`, `company-rep`)

Other teams building protected API routers can mount `requireActiveAccount` directly from `server/src/shared/middleware/auth.middleware.ts`:

```typescript
import { authenticateSession, requireActiveAccount } from '../../shared/middleware/auth.middleware';
import { requirePortal, requireRole } from '../../shared/middleware/rbac.middleware';
import { PORTAL_TYPES, ROLES } from '../../shared/constants/roles';

router.use(
  authenticateSession,
  requireActiveAccount,
  requirePortal(PORTAL_TYPES.INSIDER),
  requireRole([ROLES.MENTOR])
);
```

This guarantees consistent server-side enforcement across all modules:
- Missing/invalid/logged-out session -> `401 UNAUTHENTICATED`
- `INACTIVE` account -> `403 FORBIDDEN`
- `PENDING_PASSWORD_CHANGE` account -> `403 FORBIDDEN`
- Wrong portal (`OUTSIDER` vs `INSIDER`) or wrong role -> `403 FORBIDDEN`

---

## 4. Automated Verification Results

Executed from `server/`:
- `npm run type-check` (`tsc --noEmit`) — **Passed (exit code 0)**
- `npm test` (`auth.integration.test.ts`, `users.integration.test.ts`) — **15 / 15 tests passing** (`0` failed, `0` skipped)
- `npm run test:student` (`student-auth.integration.test.ts`, `student.integration.test.ts`) — **9 / 9 tests passing across both student suites (`#18`–`#24` and `#26`–`#33`)** (`0` failed, `0` skipped)
