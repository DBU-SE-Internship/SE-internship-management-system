# Authentication Module — Dual-Portal Implementation & API Report

> **Module:** `auth`  
> **Feature Scope:** Dual-Portal Authentication for Insiders and Industry Partners (`#36` – `#44`)  
> **Auth Engine:** Better Auth + Prisma ORM (PostgreSQL)  
> **Date:** 2026-12-02  

---

## 1. Executive Summary

This report documents the implemented **Dual-Portal Authentication** feature (`#36`) across the SEIMS backend (`server/`) and frontend (`client/`), along with the API contracts currently exposed and the remaining APIs needed to complete the rest of the `auth` module specification ([FUNCTIONAL_REQUIREMENTS.md](../FUNCTIONAL_REQUIREMENTS.md)).

### Issue Coverage (`#36` – `#44`)

| Issue | Task | Status |
| :--- | :--- | :--- |
| **#37** | Configure Better Auth Login Integration | Implemented |
| **#38** | Implement Insider Portal Authentication (`/insider/login`) | Implemented |
| **#39** | Implement Industry Partner Portal Authentication (`/partner/login`) | Implemented |
| **#40** | Enforce Portal Type Segregation (`INSIDER` vs. `OUTSIDER`) | Implemented |
| **#41** | Implement Account Status Verification During Login (`ACTIVE`, `INACTIVE`, `PENDING_PASSWORD_CHANGE`) | Implemented |
| **#42** | Implement Role-Based Dashboard Redirection | Implemented |
| **#43** | Configure Secure Session Cookie Handling (`HttpOnly`, `SameSite=Lax`) | Implemented |
| **#44** | Test Dual-Portal Authentication and Security Rules | Verified (6/6 passing) |

---

## 2. Implemented Components & Files

### Backend (`server/`)
- **Better Auth Configuration (`server/src/lib/auth.ts`):**
  - Configured PostgreSQL Prisma adapter, `emailAndPassword` (`minPasswordLength: 8`), 7-day session expiry (`updateAge: 1 day`), and `HttpOnly` / `SameSite=Lax` / `Secure` (production) cookies.
  - Added a `hooks.before` guard blocking external HTTP `POST /api/auth/sign-up/email` requests (`403 FORBIDDEN`) to enforce closed onboarding.
- **Auth Module (`server/src/modules/auth/`):**
  - `auth.types.ts` — `AuthUserSummary`, `PortalLoginResult`, and `ROLE_DASHBOARD_PATHS`.
  - `auth.validation.ts` — `portalLoginSchema` (Zod email normalization & password validation).
  - `auth.service.ts` — `loginWithPortal()` and `logoutSession()` enforcing portal segregation (`#40`), account status verification (`#41`), Better Auth credential verification, cookie forwarding (`#43`), and role-based `redirectTo` calculation (`#42`).
  - `auth.controller.ts` & `auth.routes.ts` — Express handlers mounted at `/api/portal-auth` in `server/src/routes.ts`.
- **Shared Auth & RBAC Middleware (`server/src/shared/middleware/`):**
  - `auth.middleware.ts` (`authenticateSession`) — Resolves Better Auth session cookies, blocks `INACTIVE` accounts (`403`), and attaches `req.user` & `req.session`.
  - `rbac.middleware.ts` (`requireRole`, `requirePortal`) — Enforces role and portal boundaries on protected routes.
- **Database & Seed (`server/prisma/`):**
  - `schema.prisma` (`users`, `sessions`, `accounts`, `verifications`) and `seed.ts` (seeds `head.se@dbu.edu.et` as `DEPARTMENT_HEAD`).

### Frontend (`client/`)
- **Landing & Auth Pages:**
  - `client/app/page.tsx` — Light-themed DBU SEIMS landing page with direct links to `/insider/login` and `/partner/login`.
  - `client/app/(auth)/layout.tsx` — Shared DBU auth layout.
  - `client/app/(auth)/login/page.tsx` — Portal selector page.
  - `client/app/(auth)/insider/login/page.tsx` — University Portal login (`INSIDER`).
  - `client/app/(auth)/partner/login/page.tsx` — Industry Partner Portal login (`OUTSIDER`).
- **Feature Slice (`client/features/auth/`):**
  - `types/auth.types.ts`, `api/auth.api.ts`, and `components/PortalLoginForm.tsx` (shared form component handling validation errors, loading state, portal switching, and post-login redirection).
- **Dashboard Shell & Route Protection:**
  - `client/proxy.ts` — Edge proxy redirecting unauthenticated requests on dashboard prefixes to `/login`.
  - `client/app/(dashboard)/layout.tsx` — Enforces authenticated session, `PENDING_PASSWORD_CHANGE` redirect, and role-scoped route boundaries, with initial landing pages for all 6 roles.

---

## 3. Implemented API Endpoints

Base URL: `/api/portal-auth` (plus Better Auth core handler at `/api/auth/*splat`).

### 3.1 `POST /api/portal-auth/insider/login`
Authenticates University Insiders (`DEPARTMENT_HEAD`, `STUDENT`, `MENTOR`, `DEFENSE_COMMITTEE`).
- **Auth Required:** No
- **Request Body:**
  ```json
  {
    "email": "head.se@dbu.edu.et",
    "password": "Admin@12345"
  }
  ```
- **Success Response (`200 OK`):** Sets `HttpOnly` `better-auth.session_token` cookie and returns:
  ```json
  {
    "success": true,
    "message": "Signed in to University Portal successfully",
    "data": {
      "user": {
        "id": "...",
        "name": "Department Head (SE)",
        "email": "head.se@dbu.edu.et",
        "identifier": "STAFF/DBU/SE/001",
        "role": "DEPARTMENT_HEAD",
        "portalType": "INSIDER",
        "status": "ACTIVE",
        "companyId": null
      },
      "redirectTo": "/department-head"
    }
  }
  ```
- **Error Responses:**
  - `401 UNAUTHENTICATED`: Invalid email or password.
  - `403 FORBIDDEN`: `OUTSIDER` user attempting to use the Insider portal, or `INACTIVE` account.
  - `422 VALIDATION_ERROR`: Invalid email format or empty password.

### 3.2 `POST /api/portal-auth/partner/login`
Authenticates Industry Partners (`COMPANY_REP`, `SUPERVISOR`).
- **Auth Required:** No
- **Request / Response:** Same contract as `insider/login`, enforcing `portalType === "OUTSIDER"` and returning role-specific `redirectTo` (`/company-rep` or `/supervisor`, or `/change-password` if `PENDING_PASSWORD_CHANGE`).

### 3.3 `GET /api/portal-auth/me`
Returns the currently authenticated user's profile from the active Better Auth session.
- **Auth Required:** Yes (`authenticateSession` via session cookie)
- **Success Response (`200 OK`):**
  ```json
  {
    "success": true,
    "message": "Session retrieved successfully",
    "data": {
      "user": { "...": "..." }
    }
  }
  ```
- **Error Responses:** `401 UNAUTHENTICATED` (missing/expired cookie), `403 FORBIDDEN` (`INACTIVE` account).

### 3.4 `POST /api/portal-auth/logout`
Invalidates the active Better Auth session in PostgreSQL and clears the session cookie.
- **Auth Required:** Yes (`authenticateSession`)
- **Success Response (`200 OK`):**
  ```json
  {
    "success": true,
    "message": "Signed out successfully",
    "data": null
  }
  ```

---

## 4. APIs Needed for Remaining Auth Requirements

To complete the remaining functional requirements in [FUNCTIONAL_REQUIREMENTS.md](../FUNCTIONAL_REQUIREMENTS.md), the following APIs are still needed in subsequent phases:

| Endpoint | Requirement | Purpose & Notes |
| :--- | :--- | :--- |
| `POST /api/portal-auth/change-password` | **AUTH-FR-06** | Allows authenticated `PENDING_PASSWORD_CHANGE` (and `ACTIVE`) users to update their password via Better Auth and transitions `users.status` from `PENDING_PASSWORD_CHANGE` to `ACTIVE`. |
| `POST /api/portal-auth/forgot-password` | **AUTH-FR-07** | Accepts `{ email }`, triggers Better Auth `sendResetPassword` with a 30-minute single-use token in `verifications`, and always returns a generic `200 OK` (anti-enumeration). |
| `POST /api/portal-auth/reset-password` | **AUTH-FR-07** | Accepts `{ token, newPassword }`, validates token & password policy, updates credentials, and revokes existing sessions. |
| `POST /api/users/*` & `PATCH /api/users/:id/status` | **AUTH-FR-03**, **AUTH-FR-04**, **AUTH-FR-05** | *(In `modules/users/`)* Delegated provisioning by `DEPARTMENT_HEAD` / `COMPANY_REP` and account activation/deactivation (with session revocation on `INACTIVE`). |

---

## 5. Verification Summary

- **Backend Integration Tests (`server/src/modules/auth/auth.integration.test.ts`):**
  - `cd server && npm test` $\rightarrow$ **6 passed, 0 failed** (verified public sign-up block, `422` Zod envelope, Insider login + `HttpOnly` cookie + `/me` + `/logout`, cross-portal `403` segregation, Partner login, and `INACTIVE` / `PENDING_PASSWORD_CHANGE` handling).
- **Backend TypeScript Check:**
  - `cd server && npm run type-check` $\rightarrow$ **Passed (exit code `0`)**.
- **Frontend TypeScript & Lint Check:**
  - `cd client && npx tsc --noEmit && npm run lint` $\rightarrow$ **Passed (exit code `0`)**.
