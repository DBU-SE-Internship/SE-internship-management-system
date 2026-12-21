# System Administration Module — Implementation Plan

> **Module Name:** System Administration (`system-admin`)  
> **Traceable To:** [`docs/modules/system-admin/FUNCTIONAL_REQUIREMENTS.md`](./FUNCTIONAL_REQUIREMENTS.md)  
> **Architecture Guardrails:** [`AGENTS.md`](../../../AGENTS.md), [`docs/API_CONVENTIONS.md`](../../API_CONVENTIONS.md)

---

## Phase 1 — Schema, Role Plumbing & Route Protection

1. **Prisma Schema (`server/prisma/schema.prisma`)**:
   - Add `SYSTEM_ADMIN` to the `Role` enum.
   - Add `SystemAuditLog` model:
     - `id` (`cuid`), `action` (`String`), `outcome` (`String`: `SUCCESS` | `FAILURE`), `actorId` (`String?`), `targetUserId` (`String?`), `ipAddress` (`String?`), `userAgent` (`String?`), `metadata` (`Json?`), `createdAt` (`DateTime @default(now())`).
     - Indexes on `[action, createdAt]`, `[outcome, createdAt]`, `[actorId]`, `[createdAt]`.
   - Run `npx prisma migrate dev` and `npx prisma generate`.
2. **Shared Role Constants & Routing**:
   - `server/src/shared/constants/roles.ts`: Add `SYSTEM_ADMIN: 'SYSTEM_ADMIN'` to `ROLES`.
   - `server/src/modules/auth/auth.types.ts`: Add `[ROLES.SYSTEM_ADMIN]: '/admin'` to `ROLE_DASHBOARD_PATHS`.
   - `client/types/auth.types.ts`: Add `'SYSTEM_ADMIN'` to `Role`.
   - `client/components/layout/nav-config.ts`: Add `SYSTEM_ADMIN` to `ROLE_DASHBOARD_HOME`, `ROLE_LABELS`, and `ROLE_NAV_ITEMS` (`/admin`, `/admin/audit-logs`, `/admin/users`, `/admin/sessions`).
   - `client/components/layout/sidebar.tsx`: Add `SYSTEM_ADMIN` navigation items/icons.
   - `client/proxy.ts`: Add `'/admin'` to `PROTECTED_PREFIXES` and `'/admin/:path*'` to `config.matcher`.
   - `client/components/layout/dashboard-shell.tsx`: Add `/admin*` route titles to `PAGE_TITLES` and allow `/admin` for `SYSTEM_ADMIN` in `isPathAllowedForRole`.
3. **Seed Support**:
   - Update `server/prisma/seed.ts` (if present) or add a dedicated admin seed helper so an initial `SYSTEM_ADMIN` account can be created safely in development.

---

## Phase 2 — Shared Audit Logger & Auth Instrumentation

1. **Shared Utility (`server/src/shared/utils/auditLogger.ts`)**:
   - Create `recordSystemAuditLog(input)` to append immutable entries to `prisma.systemAuditLog`.
   - Strip sensitive keys (`password`, `token`, `secret`, `cookie`) from `metadata` defensively and swallow/log internal DB write errors so audit failures never crash login/logout flows unexpectedly.
2. **Auth Event Instrumentation (`server/src/modules/auth/auth.service.ts`)**:
   - Record `LOGIN_SUCCESS`, `LOGIN_FAILED`, `LOGOUT`, `PASSWORD_CHANGED`, `PASSWORD_RESET_REQUESTED`, and `PASSWORD_RESET_COMPLETED` with request IP and User-Agent.

---

## Phase 3 — Backend `system-admin` Module (`server/src/modules/system-admin/`)

Create vertical-slice module files:
- `system-admin.types.ts` — Strongly typed DTOs for health, analytics, audit logs, users, Department Head creation, and sessions.
- `system-admin.validation.ts` — Zod schemas for query filters (`auditLogsQuerySchema`, `usersQuerySchema`, `sessionsQuerySchema`), `createDepartmentHeadSchema` (matching Ethiopian phone & name standards), and `updateUserStatusSchema`.
- `system-admin.service.ts`:
  - `getSystemHealth()`: PostgreSQL `SELECT 1` + latency, process uptime, Node version, memory usage, and `server/uploads/` disk usage & file count.
  - `getPlatformAnalytics()`: User counts by `role` and `status`, active session count, 7/30-day auth activity summary from `SystemAuditLog`, high-level module entity counts, and security alerts (repeated `LOGIN_FAILED`, stale `PENDING_PASSWORD_CHANGE` accounts).
  - `listAuditLogs(query)`: Paginated, filterable `SystemAuditLog` query.
  - `listUsers(query)`: Paginated cross-portal user directory.
  - `createDepartmentHead(adminId, dto, headers)`: Creates `DEPARTMENT_HEAD` (`PENDING_PASSWORD_CHANGE`, temporary password hashed via Better Auth) and logs `DEPT_HEAD_CREATED`.
  - `updateUserStatus(adminId, targetUserId, status)`: Self-deactivation guard; updates `status`, revokes active sessions when set to `INACTIVE`, and logs `USER_ACTIVATED` / `USER_DEACTIVATED`.
  - `listActiveSessions(query)` & `revokeSessionById(adminId, sessionId, currentSessionId)`: Lists active sessions with user info; revokes target session (guarding current admin session) and logs `SESSION_REVOKED_BY_ADMIN`.
- `system-admin.controller.ts` & `system-admin.routes.ts`:
  - All routes protected by `authenticateSession` + `requireRole([ROLES.SYSTEM_ADMIN])` + `validate(...)`, returning `ApiResponse` envelopes.
- Mount `/api/admin` in `server/src/app.ts`.

---

## Phase 4 — Frontend `system-admin` Feature & `/admin` Pages

1. **Feature Directory (`client/features/system-admin/`)**:
   - `types/system-admin.types.ts`
   - `schemas/system-admin.schema.ts`
   - `api/system-admin.api.ts` (using `apiClient`)
   - `components/`:
     - `AdminOverviewWorkspace.tsx` (Health cards, Security Alerts, User/Session KPIs, Auth Activity table/summary)
     - `AuditLogsWorkspace.tsx` (Filterable, paginated audit log table + metadata inspection)
     - `AdminUsersWorkspace.tsx` (Cross-portal user directory, status toggle with confirmation, **Provision Department Head** modal showing one-time temporary password)
     - `AdminSessionsWorkspace.tsx` (Active sessions table + force-revoke action)
2. **App Router Pages (`client/app/(dashboard)/admin/`)**:
   - `page.tsx` (`/admin`)
   - `audit-logs/page.tsx` (`/admin/audit-logs`)
   - `users/page.tsx` (`/admin/users`)
   - `sessions/page.tsx` (`/admin/sessions`)
   - Wrap each view with `<RoleGuard allowedRoles={['SYSTEM_ADMIN']}>`.

---

## Phase 5 — Testing, Security Review & Verification

1. **Backend Integration Tests (`server/src/modules/system-admin/system-admin.integration.test.ts`)**:
   - Verify `403 Forbidden` for non-`SYSTEM_ADMIN` roles on all `/api/admin/*` endpoints.
   - Verify Department Head provisioning, duplicate email/identifier `409 Conflict`, and `DEPT_HEAD_CREATED` audit log.
   - Verify self-deactivation guard and session revocation on `INACTIVE`.
   - Verify audit log generation on login success/failure and password reset.
2. **Verification**:
   - Run `npx tsc --noEmit`, `npx eslint`, and `npm run build` on `client/`.
   - Run `npx tsc --noEmit` and `system-admin.integration.test.ts` on `server/`.
