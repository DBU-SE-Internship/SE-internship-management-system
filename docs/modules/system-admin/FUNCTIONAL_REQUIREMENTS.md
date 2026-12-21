# System Administration Module — Functional Requirements Specification

> **Module Name:** System Administration (`system-admin`)  
> **Target System:** Software Engineering Internship Management System (SEIMS)  
> **Primary Actor:** `SYSTEM_ADMIN` (`/admin`)  
> **Document Status:** Draft Specification (Pre-Implementation)

---

## 1. Module Overview

The **System Administration Module** provides technical and security oversight for SEIMS so the platform stays healthy, auditable, and operational across all academic and industry portals.

### 1.1 Objectives
- Monitor live system health, database connectivity, server resource usage, and upload storage capacity.
- Maintain and expose an immutable, searchable **System Audit & Security Log** covering authentication events, account lifecycle changes, and administrative actions.
- Provide platform-wide operational analytics (user status distribution, active sessions, and login/activity trends) without interfering with academic workflows.
- Enable secure provisioning and lifecycle management of `DEPARTMENT_HEAD` accounts and emergency account/session recovery across all portals.

### 1.2 Separation of Duties (Scope Boundary)
- **System Admin (`SYSTEM_ADMIN`) Owns:** Infrastructure health, security/audit logs, active session revocation, platform analytics, `DEPARTMENT_HEAD` provisioning, and cross-portal account status recovery (`ACTIVE` / `INACTIVE`).
- **System Admin Does NOT Own:** Academic grading, student-mentor assignments, internship placement approvals, company verification/capacity criteria, or defense evaluation scoring. Those remain strictly governed by `DEPARTMENT_HEAD`, `MENTOR`, `COMPANY_REP`, `SUPERVISOR`, and `DEFENSE_COMMITTEE`.

---

## 2. Detailed Functional Requirements

### SA-FR-01: System Health & Infrastructure Monitoring
- **Actor:** `SYSTEM_ADMIN`
- **User Story:** As a System Admin, I want to view real-time system health metrics so that I can detect database, API, or storage issues before they disrupt users.
- **Detailed Description:**
  - Displays live status cards for:
    - **Database Connectivity:** Live PostgreSQL query check (`SELECT 1`) with connection status (`UP` / `DOWN`) and response latency (ms).
    - **Server Runtime:** Process uptime, Node.js version, environment mode, and memory usage (`rss`, `heapUsed`, `heapTotal`).
    - **Upload Storage:** Total file count and disk usage under `server/uploads/` (mentor chat, supervisor chat, student reports, task attachments).
    - **Overall Health Status:** Aggregated `HEALTHY` / `DEGRADED` indicator.
- **Acceptance Criteria (QA):**
  - [ ] Only `SYSTEM_ADMIN` can access the detailed health endpoint (`403 Forbidden` for all other roles).
  - [ ] Database failure reports `DEGRADED` / `DOWN` cleanly without exposing connection strings or credentials.

---

### SA-FR-02: System-Wide Audit & Security Log Viewer
- **Actor:** `SYSTEM_ADMIN`
- **User Story:** As a System Admin, I want to inspect a filterable log of authentication and administrative events so that I can investigate incidents and verify accountability.
- **Detailed Description:**
  - Backed by a persistent `SystemAuditLog` model recording key system events:
    - Authentication events: `LOGIN_SUCCESS`, `LOGIN_FAILED`, `LOGOUT`, `PASSWORD_CHANGED`, `PASSWORD_RESET_REQUESTED`, `PASSWORD_RESET_COMPLETED`.
    - Session events: `SESSION_REVOKED_BY_USER`, `SESSION_REVOKED_BY_ADMIN`.
    - Lifecycle & Admin events: `USER_PROVISIONED`, `USER_ACTIVATED`, `USER_DEACTIVATED`, `DEPT_HEAD_CREATED`.
  - Each log entry captures: `id`, `action`, `actorId` (nullable for unknown-email failed logins), `targetUserId` (nullable), `outcome` (`SUCCESS` / `FAILURE`), `ipAddress`, `userAgent`, `metadata` (non-sensitive JSON summary), and `createdAt`.
  - Supports server-side pagination and filtering by `action`, `outcome`, `actorId`, date range (`from`, `to`), and keyword search.
- **Security Constraints:**
  - Audit logs are **append-only** (no update or delete endpoints).
  - Passwords, reset tokens, and session tokens must **never** be written into `metadata`.
- **Acceptance Criteria (QA):**
  - [ ] Failed and successful logins, password resets, and admin status changes generate audit entries.
  - [ ] Non-admin roles receive `403 Forbidden`.

---

### SA-FR-03: Platform Analytics & Operational Metrics
- **Actor:** `SYSTEM_ADMIN`
- **User Story:** As a System Admin, I want to view system-wide usage and account analytics so that I can track platform adoption and detect anomalies.
- **Detailed Description:**
  - Provides aggregated read-only metrics:
    - **User Breakdown:** Total users grouped by `role` (`DEPARTMENT_HEAD`, `STUDENT`, `MENTOR`, `COMPANY_REP`, `SUPERVISOR`, `DEFENSE_COMMITTEE`, `SYSTEM_ADMIN`) and `status` (`ACTIVE`, `PENDING_PASSWORD_CHANGE`, `INACTIVE`).
    - **Session Activity:** Total currently active (non-expired) sessions.
    - **Auth Activity Summary (Last 7 / 30 Days):** Daily counts of successful logins vs. failed login attempts and password resets.
    - **Module Volume Summary:** High-level record counts (companies, placements, reports, tasks, defense schedules) for capacity awareness.
- **Acceptance Criteria (QA):**
  - [ ] Analytics aggregate counts only; no student grades or confidential evaluation remarks are exposed.

---

### SA-FR-04: Department Head Account Provisioning
- **Actor:** `SYSTEM_ADMIN`
- **User Story:** As a System Admin, I want to provision Department Head accounts from the UI so that the university does not rely on manual database seeding.
- **Detailed Description:**
  - Allows `SYSTEM_ADMIN` to register a new `DEPARTMENT_HEAD` account (`firstName`, `middleName`, `lastName`, `email`, `identifier`, optional Ethiopian `phoneNumber`).
  - Provisions the user with `role = DEPARTMENT_HEAD`, `portalType = INSIDER`, `status = PENDING_PASSWORD_CHANGE`, and a generated temporary password hashed via Better Auth.
  - Displays the one-time temporary password in the UI for secure handoff and records a `DEPT_HEAD_CREATED` audit log entry.
- **Acceptance Criteria (QA):**
  - [ ] Duplicate `email` or `identifier` returns `409 Conflict`.
  - [ ] Newly created Department Head is forced through `/change-password` on first login.

---

### SA-FR-05: Cross-Portal User Status & Access Oversight
- **Actor:** `SYSTEM_ADMIN`
- **User Story:** As a System Admin, I want to search users across all portals and activate or deactivate compromised/stale accounts so that access remains controlled.
- **Detailed Description:**
  - Paginated directory of all `User` accounts with filters by `role`, `portalType`, `status`, and search (`name`, `email`, `identifier`).
  - Allows toggling account status between `ACTIVE` and `INACTIVE` (with mandatory audit logging).
  - **Self-Lockout Guard:** The system must reject attempts by the currently logged-in `SYSTEM_ADMIN` to deactivate their own account (`400` / `409`).
- **Acceptance Criteria (QA):**
  - [ ] Deactivating an account immediately blocks new logins and revokes active sessions for that user.
  - [ ] A `SYSTEM_ADMIN` cannot deactivate their own account.

---

### SA-FR-06: Active Session Oversight & Forced Revocation
- **Actor:** `SYSTEM_ADMIN`
- **User Story:** As a System Admin, I want to inspect active user sessions and revoke suspicious sessions so that compromised accounts can be contained immediately.
- **Detailed Description:**
  - Lists active (unexpired) sessions from `Session` joined with user identity (`name`, `email`, `role`, `ipAddress`, `userAgent`, `createdAt`, `expiresAt`).
  - Supports revoking an individual session or all sessions for a specific user (except preventing accidental self-revocation without confirmation).
  - Every revocation writes a `SESSION_REVOKED_BY_ADMIN` entry to `SystemAuditLog`.
- **Acceptance Criteria (QA):**
  - [ ] Revoked session tokens immediately fail `authenticateSession` (`401 Unauthorized`).

---

### SA-FR-07: Security Alerts & Anomaly Summary
- **Actor:** `SYSTEM_ADMIN`
- **User Story:** As a System Admin, I want to see recent security-relevant events at a glance so that I can respond quickly to brute-force attempts or expired-account probes.
- **Detailed Description:**
  - Surfaces recent high-signal security indicators derived from `SystemAuditLog`:
    - Accounts or IPs with repeated `LOGIN_FAILED` events within a recent time window.
    - Blocked login attempts from `INACTIVE` or expired `DEFENSE_COMMITTEE` accounts.
    - Users still in `PENDING_PASSWORD_CHANGE` older than a configurable threshold (e.g., 7 days).

---

## 3. Security, Access Control & Architectural Constraints

1. **Strict RBAC & Route Isolation:**
   - Backend routes under `/api/admin/*` must enforce `authenticateSession` and `requireRole([ROLES.SYSTEM_ADMIN])`.
   - Frontend routes under `/admin/*` must be protected by `client/proxy.ts`, `DashboardShell` (`isPathAllowedForRole`), and `<RoleGuard allowedRoles={['SYSTEM_ADMIN']}>`.
2. **Standardized Response & Validation Contracts:**
   - All endpoints must validate `body`, `query`, and `params` with Zod (`validate(...)`) and return `ApiResponse` envelopes per `docs/API_CONVENTIONS.md`.
3. **Zero Sensitive Data Leakage:**
   - Responses must never return password hashes, session tokens, `.env` secrets, or stack traces.
4. **Module Isolation:**
   - Backend code resides in `server/src/modules/system-admin/` and frontend code in `client/features/system-admin/`.
