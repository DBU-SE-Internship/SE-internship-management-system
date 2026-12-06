# Authentication Module — Unified Login Implementation Plan

> **Objective:** Merge the dual login interfaces (`/insider/login` and `/partner/login`) into a single unified login interface (`/login`) across both frontend and backend, per Department Dean direction.  
> **Scope:** `server/src/modules/auth/`, `client/`, integration tests, and `docs/modules/auth/`  

---

## 1. Architectural Changes Summary

| Area | Before (Dual Portal) | After (Unified Login) |
| :--- | :--- | :--- |
| **Login Route (UI)** | `/insider/login` + `/partner/login` + `/login` selector | Single `/login` page (`LoginForm`) |
| **Landing Page (`/`)** | 2 portal cards (`University Login` / `Partner Login`) | Clean single **Sign In** entry pointing to `/login` |
| **Backend Login API** | `POST /api/portal-auth/insider/login` & `/partner/login` | `POST /api/portal-auth/login` |
| **Portal Segregation** | Blocked at login based on entry URL | Login authenticates any valid `ACTIVE` / `PENDING_PASSWORD_CHANGE` user; `portalType` & `role` still govern dashboard routing & RBAC |
| **Logout / Auth Redirects** | Redirected to `/insider/login` or `/partner/login` | Redirects uniformly to `/login` |

---

## 2. Phase 1: Backend Auth Refactor (`server/`)

1. **`server/src/modules/auth/auth.service.ts`:**
   - Replace `loginWithPortal(dto, expectedPortal, headers)` with `login(dto, headers)`.
   - Keep:
     - Email lookup (`401 UNAUTHENTICATED` if missing).
     - Account status verification (`403 FORBIDDEN` if `INACTIVE`).
     - Better Auth `auth.api.signInEmail(..., { asResponse: true })` and `HttpOnly` cookie forwarding.
     - Role-based `redirectTo` (`/change-password` if `PENDING_PASSWORD_CHANGE`, else `ROLE_DASHBOARD_PATHS[role]`).
   - Remove the login-time `user.portalType !== expectedPortal` rejection.
2. **`server/src/modules/auth/auth.controller.ts` & `auth.routes.ts`:**
   - Replace `loginInsiderHandler` / `loginPartnerHandler` with `loginHandler`.
   - Expose `POST /api/portal-auth/login` (validated with `portalLoginSchema`).
   - Keep `POST /api/portal-auth/logout`, `GET /api/portal-auth/me`, and `POST /api/portal-auth/change-password`.

---

## 3. Phase 2: Frontend Unified Login UI & Redirects (`client/`)

1. **Auth Feature (`client/features/auth/`):**
   - `api/auth.api.ts`: Replace `loginWithPortal` with `login(payload)` calling `POST /portal-auth/login`.
   - `components/PortalLoginForm.tsx` $\rightarrow$ refactor to `LoginForm.tsx`:
     - Single clean DBU-branded sign-in card (`Email` + `Password` + `Forgot password?` link).
     - Redirects via `window.location.assign(response.data.redirectTo)` on success.
     - Removes "Are you an industry partner? Go to Partner Portal" switching links.
2. **Auth Pages (`client/app/(auth)/`):**
   - `login/page.tsx`: Render `<LoginForm />`.
   - Remove `insider/login/page.tsx` and `partner/login/page.tsx` (or redirect them to `/login` for backwards compatibility).
3. **Landing Page (`client/app/page.tsx`):**
   - Simplify to a single clean institutional landing card/section with **Sign In** $\rightarrow$ `/login`.
4. **Guards & Layout Redirects (update all references to `/login`):**
   - `client/proxy.ts`
   - `client/components/layout/dashboard-shell.tsx`
   - `client/components/layout/header.tsx`
   - `client/components/layout/sidebar.tsx`
   - `client/components/layout/app-navbar.tsx`
   - `client/features/auth/components/ChangePasswordForm.tsx`

---

## 4. Phase 3: Tests & Documentation Updates

1. **Update Integration Tests:**
   - `server/src/modules/auth/auth.integration.test.ts` (update login tests to `POST /api/portal-auth/login`, remove cross-portal login test, keep `INACTIVE`, `PENDING_PASSWORD_CHANGE`, `change-password`, `HttpOnly` cookie, and public sign-up block tests).
   - `server/src/modules/users/users.integration.test.ts` (update Department Head login to `POST /api/portal-auth/login`).
   - `server/src/modules/student/student.integration.test.ts` (update `loginUser` helper to `POST /api/portal-auth/login`).
2. **Verification Commands:**
   - `cd server && npm run type-check && npm test`
   - `cd client && npx tsc --noEmit && npm run lint`
3. **Documentation:**
   - Update `docs/modules/auth/FUNCTIONAL_REQUIREMENTS.md` (`AUTH-FR-01` & `AUTH-FR-02`) to reflect unified login.
