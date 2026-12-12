# Software Design Description (SDD)

## Software Engineering Internship Management System (SEIMS)

| | |
| :--- | :--- |
| **Institution** | Debre Birhan University, College of Computing, Department of Software Engineering |
| **Course** | Component Design (Group 3) |
| **Deliverable** | `docs/design/SDD.md` (Issue #682, parent #681) |
| **Companion documents** | [`UML_DIAGRAMS.md`](./UML_DIAGRAMS.md) (#683) · [`ARCHITECTURE_DIAGRAMS.md`](./ARCHITECTURE_DIAGRAMS.md) (#684) · [`../requirements/SRS.md`](../requirements/SRS.md) (#678) |
| **Design baseline** | `develop` branch, commit `2dde0ca` (2026-12-13) |
| **Status** | Draft for team review |
| **Prepared by** | @tsiondaniel-ux, in collaboration with @naomi-dereje and @Sara-T7 |

### Review & Approval

| Role | Reviewer | Review focus | Status |
| :--- | :--- | :--- | :--- |
| Author | @tsiondaniel-ux | — | Draft complete |
| SRS co-author | @naomi-dereje | Consistency with SRS / FRS | Pending |
| SRS co-author | @Sara-T7 | Consistency with SRS / FRS | Pending |
| Module owners | Auth, DH, Student, Mentor, Supervisor, DC teams | Technical accuracy of their module sections | Pending |
| Project lead | @yishaq-official | Acceptance (Definition of Done) | Pending |

---

## Table of Contents

1. [Introduction](#1-introduction)
2. [System Overview](#2-system-overview)
3. [Design Constraints, Dependencies & Assumptions](#3-design-constraints-dependencies--assumptions)
4. [Architectural Overview](#4-architectural-overview)
5. [Frontend Architecture (Next.js)](#5-frontend-architecture-nextjs)
6. [Backend Architecture (Node.js & Express)](#6-backend-architecture-nodejs--express)
7. [Database Architecture (PostgreSQL & Prisma)](#7-database-architecture-postgresql--prisma)
8. [Authentication & Authorization Architecture (Better Auth)](#8-authentication--authorization-architecture-better-auth)
9. [Module Responsibilities & Boundaries](#9-module-responsibilities--boundaries)
10. [Communication & Data Flow](#10-communication--data-flow)
11. [Architectural & Technical Design Decisions](#11-architectural--technical-design-decisions)
12. [Design Patterns Applied](#12-design-patterns-applied)
13. [Key Behavioural Designs](#13-key-behavioural-designs)
14. [Deployment & Configuration](#14-deployment--configuration)
15. [Requirements Traceability](#15-requirements-traceability)
16. [Consistency Review: Documentation vs. Implementation](#16-consistency-review-documentation-vs-implementation)
17. [Open Items](#17-open-items)
18. [Appendix A: API Endpoint Catalogue](#appendix-a-api-endpoint-catalogue)

---

## 1. Introduction

### 1.1 Purpose

This SDD describes the technical design of SEIMS. It explains how the requirements in the SRS are realized as an implementable software architecture: the components, their responsibilities and boundaries, how they communicate, and the decisions behind them. It is the design reference for developers, QA engineers, the project lead and course evaluators.

### 1.2 Design Principle of This Document

As required by Issues #681 and #682, this document **describes the architecture the team has actually implemented and the decisions the team has already approved. It does not introduce new architecture.**

- The code on `develop` is treated as the source of truth.
- Where a planning document (`ARCHITECTURE.md`, `TECH_STACK.md`, `DATABASE_SCHEMA_PLAN.md`) differs from the code, the difference is listed in [Section 16](#16-consistency-review-documentation-vs-implementation) for a team decision. This SDD does not resolve such differences by itself.
- Features that the SRS requires but that are not yet built are marked *Planned*. Their design is described only to the level already set in the approved SRS, FRS and architecture documents.

### 1.3 Scope

| In scope | Path |
| :--- | :--- |
| Web client (Next.js) | `client/` |
| API server (Node.js, Express, Better Auth) | `server/src/` |
| Database schema and migrations (PostgreSQL, Prisma) | `server/prisma/` |
| CI quality gates | `.github/workflows/` |

Implementation status markers used throughout:

| Marker | Meaning |
| :--- | :--- |
| **Implemented** | Present on `develop` and wired into the router / UI |
| **Partial** | Present, but uses temporary in-memory/file data or lacks part of the SRS scope |
| **Planned** | Required by the SRS; not yet implemented (absent or placeholder folder) |

### 1.4 Intended Audience

| Reader | Recommended sections |
| :--- | :--- |
| Frontend developers | 4, 5, 8.9, 10 |
| Backend developers | 4, 6, 7, 8, 9, 12 |
| QA engineers | 8, 13, 15, Appendix A |
| Project lead / PM | 2, 4, 11, 15, 16, 17 |
| Course evaluators | 2, 4, 9, 11, 12, 13 |

### 1.5 Definitions & Acronyms

Role and domain terms (DH, ST, MN, CR, SP, DC, INSIDER, OUTSIDER, RBAC, FRS) follow SRS Appendix A. Additional design terms:

| Term | Definition |
| :--- | :--- |
| **Modular monolith** | One deployable backend process whose code is divided into isolated modules with explicit boundaries |
| **Vertical slice** | A module that owns its routes, controllers, services, validation and types end to end |
| **Shared kernel** | Cross-cutting backend code that every module may import (`config/`, `lib/`, `shared/`) |
| **Envelope** | Standard JSON response shape: `{ success: true, data }` or `{ success: false, error }` |
| **Guard** | Middleware or function that rejects a request that is not allowed (401/403) |
| **Policy object** | Stateless object holding the business rules of one concept (e.g. `TASK_STATE_POLICY`) |
| **SSE** | Server-Sent Events, a one-way HTTP stream from server to browser |
| **ADR** | Architecture Decision Record |

### 1.6 Documents Reviewed

| # | Document | Used for |
| :-: | :--- | :--- |
| 1 | `docs/requirements/SRS.md` (#678) | Requirements baseline, TBD list |
| 2 | `docs/FUNCTIONAL_REQUIREMENTS.md` | Baseline FR-DH / FR-ST / FR-MN / FR-CR / FR-SP / FR-DC |
| 3 | `docs/modules/auth/FUNCTIONAL_REQUIREMENTS.md` | AUTH-FR-01…08; Better Auth session decision |
| 4 | `docs/modules/student/FUNCTIONAL_REQUIREMENTS.md` | Student FRS |
| 5 | `docs/modules/Advisor(Mentor)/FunctionalRequirments.md` | Mentor FRS (draft) |
| 6 | `docs/modules/supervisor/FUNCTIONAL_REQUIREMENTS.md` | Supervisor FRS |
| 7 | `docs/modules/Company -Representative/functional_requirement.md` | Company Rep FRS |
| 8 | `docs/modules/defense-committee/FUNCTIONAL_REQUIREMENTS.md`, `IMPLEMENTATION_PLAN.md` | DC FRS; *Hybrid Faculty Model* decision |
| 9 | `docs/modules/auth/IMPLEMENTATION_PLAN.md`, `FORM_VALIDATION_PLAN.md`, `report/*` | Auth implementation decisions |
| 10 | `docs/modules/Head Department/report/*`, `student/Report/*`, `Advisor(Mentor)/REPORT.md` | Implementation reports |
| 11 | `docs/ARCHITECTURE.md`, `docs/TECH_STACK.md`, `docs/API_CONVENTIONS.md`, `docs/DATABASE_SCHEMA_PLAN.md`, `docs/QA_GUIDELINES.md` | Approved architecture and conventions |
| 12 | `AGENTS.md`, `CONTRIBUTING.md` | Coding guardrails, Git workflow |
| 13 | Source code on `develop` (`client/`, `server/`, `.github/`) | As-built design |
| 14 | IEEE Std 1016-2009 | SDD structure reference |

---

## 2. System Overview

### 2.1 Context

SEIMS is a web platform for the DBU Software Engineering internship lifecycle: closed onboarding, company opportunities, placement, workplace monitoring, supervision, defense evaluation and grading. Six roles reach it through two logical portals.

```mermaid
flowchart LR
    subgraph Insiders["University Insiders (INSIDER portal)"]
        DH["Department Head"]
        ST["Student"]
        MN["Academic Mentor"]
        DC["Defense Committee"]
    end
    subgraph Outsiders["Industry Partners (OUTSIDER portal)"]
        CR["Company Representative"]
        SP["Workplace Supervisor"]
    end
    SEIMS["SEIMS Web Platform"]
    DB[("PostgreSQL")]
    FS[("Local file storage<br/>server/uploads")]
    MAIL["Email service<br/>(planned)"]
    Insiders -->|HTTPS| SEIMS
    Outsiders -->|HTTPS| SEIMS
    SEIMS -->|Prisma| DB
    SEIMS -->|fs| FS
    SEIMS -.->|SMTP planned| MAIL
```

### 2.2 Roles and Portals

| Role enum | Portal | Dashboard path | Main capabilities (as built) |
| :--- | :--- | :--- | :--- |
| `DEPARTMENT_HEAD` | INSIDER | `/department-head` | Provision users and companies, manage mentors and assignments, review company capacities, run placement matching and manual placement, set the application cycle, set up defense, review/unlock scores, calculate and publish departmental grades, review appeals, report and attendance oversight, notifications |
| `STUDENT` | INSIDER | `/student` | Browse opportunities, apply, view placement and letter, submit workplace task work, weekly/final reports (edit and resubmit), schedule, grades, appeals, notifications |
| `MENTOR` | INSIDER | `/mentor` | Dashboard, student progress, report review and comments, mentor evaluation, attendance view, supervision visits, chat, notifications; may sit on defense panels |
| `DEFENSE_COMMITTEE` | INSIDER | `/defense-committee` | Assigned rooms and candidates, attendance, rubric scoring (time-boxed access) |
| `COMPANY_REP` | OUTSIDER | `/company-rep` | Company profile and verification, capacities and selection criteria, placed students and letters, supervisor provisioning, student-to-supervisor assignment, reports, settings, notifications |
| `SUPERVISOR` | OUTSIDER | `/supervisor` | Tasks, reviews, scores, attendance, weighted and monthly evaluation, final report, visit responses, chat, notifications |

### 2.3 Implementation Status Summary

| SRS function group (SRS §2.2) | Status |
| :--- | :--- |
| 1. Closed identity & access management | Implemented (DH provisioning, CR supervisor provisioning, login, forced password change); email-based reset Planned |
| 2. Industry partnership & capacity management | Implemented (DH side and CR portal: capacities, selection criteria, DH review) |
| 3. Placement & role assignment | Implemented (persisted applications, application cycle, DH placement runs and manual placement, mentor assignment, CR supervisor assignment); student résumé uploads still in memory and CR placement history/notifications not written on finalization (Partial, D-16) |
| 4. Monitoring, tasks & attendance | Implemented (workplace tasks, attendance, student weekly/final reports with versions, mentor review) |
| 5. Supervision & communication | Visits and chat Implemented; in-app notifications Implemented per role module; email notifications Planned |
| 6. Defense, evaluation & appeals | Implemented (defense setup and evaluation, mentor evaluation, grade consolidation and publication, appeals) |

---

## 3. Design Constraints, Dependencies & Assumptions

### 3.1 Design Constraints (approved)

| ID | Constraint | Source |
| :--- | :--- | :--- |
| C-1 | Decoupled modular monolith; modules must not import another module's private files | `ARCHITECTURE.md` §1, §6; `AGENTS.md` §1.1 |
| C-2 | Strict TypeScript on both tiers; `any` prohibited | `AGENTS.md` §1.6; SRS §3.5.1 |
| C-3 | All request bodies, params and queries validated with Zod before the controller | `AGENTS.md` §4; SRS §2.5 |
| C-4 | Every API response uses the standard envelope | `API_CONVENTIONS.md`; `AGENTS.md` §3 |
| C-5 | Closed onboarding; no public sign-up endpoint or page | SRS §2.5, §3.3.3; Auth FRS §1.1 |
| C-6 | No unapproved npm dependencies | `AGENTS.md` §1.2; SRS §2.5 |
| C-7 | No destructive Prisma migrations without approval | `AGENTS.md` §1.4 |
| C-8 | Soft deactivation (`INACTIVE`) instead of deleting users; finalized evaluations locked | SRS §2.7, §3.7 |
| C-9 | Uploads limited to 5 MB and allowed document types | SRS §2.7 |
| C-10 | Timestamps in ISO-8601 UTC | SRS §3.1.4 |
| C-11 | Shared UI primitives, `apiClient`, `RoleGuard` and theme tokens must be reused ("Rule of Two") | `ARCHITECTURE.md` §6; `AGENTS.md` §6 |
| C-12 | Conventional Commits, PRs to `develop`, CI must pass | `CONTRIBUTING.md`; `ci.yml` |

### 3.2 Runtime & Library Dependencies (as installed on `develop`)

| Tier | Dependency | Version (package.json) | Role |
| :--- | :--- | :--- | :--- |
| Server | Node.js | 20 (CI) | Runtime |
| Server | `express` | ^5.3.0 | HTTP framework |
| Server | `better-auth` | ^1.1.0 | Authentication, sessions, password hashing |
| Server | `@prisma/client`, `prisma` | ^6.0.0 | ORM and migrations |
| Server | `zod` | ^3.24.0 | Validation (requests, environment) |
| Server | `cors`, `dotenv` | ^2.8.5, ^18.0.10 | CORS, environment loading |
| Server (dev) | `typescript`, `tsx`, `eslint`, `typescript-eslint` | ^5.7, ^4.19, ^10, ^8 | Build, dev server, tests (`node:test` via `tsx`), linting |
| Client | `next` | 16.4.6 | App Router framework |
| Client | `react`, `react-dom` | 19.3.0 | UI library |
| Client | `better-auth` | ^1.1.0 | `createAuthClient` (React) |
| Client | `react-hook-form`, `@hookform/resolvers` | ^7.93, ^7.0 | Forms |
| Client | `zod` | ^4.6.7 | Form schemas |
| Client (dev) | `tailwindcss`, `@tailwindcss/turbopack` | 4.3.3 | Styling |
| Data | PostgreSQL | 15+ / 16 | Relational database |

### 3.3 External Dependencies

| Dependency | Status | Notes |
| :--- | :--- | :--- |
| PostgreSQL server | Required | `DATABASE_URL` |
| SMTP / email service | Planned | Onboarding credentials and reset links (SRS §2.1.1) |
| DBU SIS / LMS / HR | Out of scope (v1.0) | SRS §1.2 |

### 3.4 Assumptions

1. A first `DEPARTMENT_HEAD` account exists, created by `prisma/seed.ts` (`SEED_DH_EMAIL`, default `head.se@dbu.edu.et`).
2. Partner companies have a verified partnership with DBU before their representative is provisioned.
3. Users have modern browsers with cookies, `fetch(credentials: 'include')` and `EventSource` support.
4. Client and API run on separate origins; the API allows only `CLIENT_URL` (CORS) and trusts it in Better Auth.
5. The API runs as a **single instance**: SSE hubs, presence, the login rate limiter and temporary stores are held in process memory or in local JSON files (§7.8).
6. The 6-role model is authoritative (SRS TBD-02 action).

---

## 4. Architectural Overview

### 4.1 Architectural Style

SEIMS is a **three-tier, client–server system with a decoupled modular-monolith backend**:

| Tier | Container | Technology |
| :--- | :--- | :--- |
| Presentation | Web client | Next.js 16 App Router, React 19, Tailwind CSS 4 |
| Application | API server (one process) | Node.js 20, Express 5, TypeScript, Better Auth, Zod |
| Data | Database + file storage | PostgreSQL via Prisma 6; local disk `server/uploads/` |

Inside the API server, each module is **layered** (Routes → Guards → Controller → Service → Data access) and isolated from other modules.

```mermaid
flowchart TB
    subgraph Presentation["Presentation layer — client/"]
        P1["app/ routes & layouts"]
        P2["features/&lt;role&gt;/ components & hooks"]
        P3["components/ ui, layout, feedback, auth"]
        P4["lib/ apiClient, authClient"]
    end
    subgraph API["API layer — server/src"]
        A1["app.ts: CORS, Better Auth mount, body parsers"]
        A2["routes.ts: central router"]
        A3["shared/middleware: auth, RBAC, validate, rate limit, errors"]
    end
    subgraph Domain["Module layer — server/src/modules/&lt;module&gt;"]
        D1["controllers"]
        D2["services"]
        D3["domain policies (supervisor)"]
        D4["repositories (supervisor)"]
    end
    subgraph Data["Data layer"]
        R1["config/prisma.ts (singleton)"]
        R2[("PostgreSQL")]
        R3[("server/uploads/")]
    end
    Presentation -->|"HTTPS JSON + cookies"| API
    API --> Domain
    Domain --> Data
    R1 --> R2
```

Detailed container, component and deployment views are in [`ARCHITECTURE_DIAGRAMS.md`](./ARCHITECTURE_DIAGRAMS.md).

### 4.2 How the SRS Maps to the Architecture

| SRS concern | Architectural element |
| :--- | :--- |
| Six roles, two portals (SRS §2.3) | `Role` and `PortalType` enums on `User`; `requireRole` / `requirePortal` guards; one dashboard route group per role |
| Closed onboarding (SRS §3.7 rule 1) | Better Auth sign-up blocked by hook; account creation only in the `users` module, called by DH routes and (for supervisors) by the CR's `companies` routes |
| Role-scoped data (SRS §3.3.3) | Router-level guards + ownership checks inside services |
| Lifecycle rules (SRS §3.7) | State/Strategy policy objects, status enums, lock flags (`isFinalized`, `EvaluationStatus.SUBMITTED`) |
| Server-side calculations (SRS §3.3.1) | Supervisor evaluation, attendance, placement matching and departmental grade calculation run in the API |
| Auditability (SRS §2.7) | `createdById`, `assignedById`, `approvedById`, `registeredById`, `reviewedById`; `INACTIVE` instead of delete |
| Real-time updates (SRS §2.1.4) | SSE streams for chat and supervisor notifications; other roles' in-app notifications are fetched on demand (§10.5) |

### 4.3 Quality Goals

| Priority | Quality attribute | Design response |
| :--- | :--- | :--- |
| P0 | Security & integrity | Layered guards on every protected route; HttpOnly session cookies; Zod validation; locked finalized records |
| P0 | Correctness | Pure policy objects for grading, attendance and placement matching, with unit tests (`attendance.policy.test.ts`, `visit.state.test.ts`, `dbu-evaluation.policy.test.ts`, `placement-matching.engine.test.ts`) |
| P1 | Maintainability | Vertical slices, shared kernel, Rule of Two, CI (lint, type-check, build, CodeQL) |
| P1 | Usability | Role dashboards, consistent loading/empty/error states, field-level form errors |

---

## 5. Frontend Architecture (Next.js)

### 5.1 Technology

Next.js 16.4 (App Router, Turbopack), React 19.3, TypeScript 5, Tailwind CSS 4 (`@theme` tokens in `app/globals.css`), React Hook Form + Zod, and the Better Auth React client. `next.config.ts` enables `cacheComponents` and `partialPrefetching`.

### 5.2 Directory Structure

```text
client/
├── app/                       Routes and layouts only (App Router)
│   ├── (auth)/                Unauthenticated: login/, insider/login/ (redirects to /login),
│   │                          change-password/, forgot-password/
│   ├── (dashboard)/           Authenticated: layout.tsx + one folder per role
│   ├── layout.tsx, page.tsx, not-found.tsx, globals.css
├── components/
│   ├── ui/                    Design-system primitives: button, input, card, badge, select, password-input
│   ├── feedback/              alert, empty-state, loading-spinner, spinner
│   ├── layout/                dashboard-shell, app-sidebar, app-navbar, header, sidebar, nav-config
│   ├── auth/                  role-guard
│   ├── register/, createopportinuty/   Shared forms used by more than one page
├── features/<role>/           Vertical slices: api/, components/, hooks/, schemas/, types/
├── lib/                       api-client.ts, auth-client.ts, utils.ts
├── types/                     api.types.ts, auth.types.ts, common.types.ts
└── proxy.ts                   Request-time route gate (Next.js 16 proxy)
```

### 5.3 Routing

| Route group | Paths | Purpose |
| :--- | :--- | :--- |
| `(auth)` | `/login`, `/insider/login` → `/login`, `/change-password`, `/forgot-password` | Single unified login page ("SEIMS Unified Portal"), forced password change |
| `(dashboard)/department-head` | `/`, `register`, `students[/:id]`, `mentors[/:id]`, `companies[/:id[/opportunities/new\|/:opportunityId]]`, `placements[/history]`, `application-cycle`, `attendance[/records/:id\|/students/:id]`, `reports`, `appeals`, `notifications`, `defense` | DH workspace |
| `(dashboard)/student` | `/`, `companies`, `placement`, `tasks`, `reports`, `schedule`, `grades`, `appeals`, `notifications` | Student workspace |
| `(dashboard)/mentor` | `/`, `students[/:id]`, `reports`, `evaluations`, `attendance`, `visits`, `messages`, `defense`, `notifications` | Mentor workspace |
| `(dashboard)/supervisor` | `/`, `students[/:id]`, `tasks[/create\|/:id]`, `submissions[/:taskId]`, `evaluations[/:studentId]`, `reports[/:studentId]`, `attendance`, `visits`, `messages`, `notifications` | Supervisor workspace |
| `(dashboard)/defense-committee` | `/`, `schedule`, `candidates`, `evaluations[/:scheduleId]` | Panel workspace (DC and assigned mentors) |
| `(dashboard)/company-rep` | `/`, `register`, `profile`, `capacities[/new\|/:capacityId]`, `students[/:placementId]`, `supervisors[/:supervisorId]`, `assignments`, `reports`, `settings`, `notifications` | Company Representative workspace |

### 5.4 Rendering & Layout Model

- Route `page.tsx` files are thin and render feature components; interactive feature components and hooks are client components (`'use client'`).
- `(dashboard)/layout.tsx` wraps every role page in `<Suspense fallback={<DashboardLayoutSkeleton/>}>` and `<DashboardShell>`.
- `DashboardShell` (client component) renders the role-aware `AppSidebar` and `AppNavbar` from `nav-config.ts` (`ROLE_NAV_ITEMS`, `ROLE_DASHBOARD_HOME`).
- The mentor and supervisor sections have their own nested `layout.tsx`.

### 5.5 Client-side Access Control

Client checks improve navigation and UX. **They are not the security boundary**; the API re-checks every request (§8).

| Layer | Mechanism | Behaviour |
| :--- | :--- | :--- |
| Request time | `proxy.ts` (matcher: the six role prefixes) | No `better-auth.session_token` / `__Secure-better-auth.session_token` cookie → redirect to `/login?callbackUrl=…` |
| Shell | `DashboardShell` + `useSession()` | No session → `/login`; `PENDING_PASSWORD_CHANGE` → `/change-password`; `INACTIVE` blocked; path not allowed for the role → role home; mentors may open `/defense-committee` only when `GET /api/defense-committee/access` grants it |
| Component | `<RoleGuard allowedRoles fallback>` | Hides actions the role may not use |

### 5.6 Feature Slice Anatomy

```text
features/supervisor/
├── api/supervisor.api.ts        One function per endpoint, all through apiClient
├── hooks/useSupervisorTasks.ts  State: data, pagination, filters, isLoading, error, refresh()
├── components/TasksListTable.tsx, TaskForm.tsx, …
└── types/supervisor.types.ts    DTOs for this slice
```

Implemented slices: `auth`, `department-head`, `student`, `mentor`, `supervisor`, `defense-committee`, `companies` (Company Representative portal) and `grading` (mentor evaluation page and the grade card used by the DH). The remaining per-feature folders from `ARCHITECTURE.md` (`appeals`, `attendance`, `defense`, `notifications`, `placements`, `reports`, `tasks`, `users`) still exist as empty placeholders; those features are served by the role slices.

### 5.7 State, Data Fetching & Forms

| Concern | As-built design |
| :--- | :--- |
| Server state | Custom hooks using `useState` / `useEffect` / `useCallback`; each exposes `isLoading`, `error`, data, pagination and `refresh()` |
| Session state | `useSession()` from `lib/auth-client.ts` |
| API calls | `apiClient<T>(endpoint, options)` in `lib/api-client.ts`: prefixes `NEXT_PUBLIC_API_URL` + `/api`, sends JSON with `credentials: 'include'`, throws `Error(error.message)` on non-2xx |
| Binary uploads | Feature API functions send the raw file body with an `x-file-name` header |
| Real-time | `EventSource` on `/api/mentor/messages/stream`, `/api/supervisor/messages/stream` and `/api/supervisor/notifications/stream` |
| Forms | React Hook Form + `@hookform/resolvers/zod`; schemas in `features/<role>/schemas/` or component-local validation files |
| Shared types | `types/api.types.ts` (`ApiResponse<T>`, `PaginationMeta`), `types/auth.types.ts` (`Role`, `PortalType`, `UserStatus`) |

### 5.8 Styling & UX Standards

Brand colours and surfaces come from CSS variables mapped through Tailwind `@theme inline` (`--color-primary`, `--color-secondary`, …). Components use these tokens, never hard-coded hex values. Lists and tables show a loading state and `<EmptyState/>`; mutations show success or error feedback (`AGENTS.md` §6.E).

---

## 6. Backend Architecture (Node.js & Express)

### 6.1 Bootstrap & Application Pipeline

| File | Responsibility |
| :--- | :--- |
| `server.ts` | Loads `.env` (`dotenv/config`), starts `app.listen(env.PORT)` |
| `config/env.ts` | Zod-validates `PORT`, `NODE_ENV`, `DATABASE_URL`, `BETTER_AUTH_SECRET` (≥ 32 chars), `BETTER_AUTH_URL`, `CLIENT_URL`; exits on failure |
| `app.ts` | Middleware order: `cors({ origin: CLIENT_URL, credentials: true })` → `app.all('/api/auth/*splat', toNodeHandler(auth))` → `express.json()` / `urlencoded()` → `GET /api/health` → `app.use('/api', routes)` → `notFoundHandler` → `errorHandler` |
| `routes.ts` | Mounts module routers (see §6.2) |

The Better Auth handler is mounted **before** the JSON body parser because it reads the raw request itself.

### 6.2 Router Mount Table

| Mount path | Router | Module |
| :--- | :--- | :--- |
| `/api/auth/*` | Better Auth handler | `lib/auth.ts` |
| `/api/portal-auth` | `authRoutes` | `auth` |
| `/api/users` | `userRoutes` | `users` |
| `/api/department-head` | `departmentHeadRoutes` (nests `placementManagementRoutes` at `/placements`) | `department-head` |
| `/api/companies` | `companyRoutes` (mounted first: `/me/*`, capacity review, representatives) | `companies` |
| `/api/companies` | `companyCapacityRoutes` | `department-head` (opportunities) |
| `/api/mentor` | `mentorRoutes` | `mentor` |
| `/api/supervisor` | `supervisorRoutes` | `supervisor` |
| `/api/defense-committee` | `defenseCommitteeRoutes` | `defense-committee` |
| `/api/grading` | `gradingRoutes` | `grading` |
| `/api/student` | `studentRoutes` | `student` |
| `/api/health` | inline | `app.ts` |

`routes.ts` still contains commented placeholders for `/placements`, `/reports`, `/tasks`, `/attendance`, `/defense`, `/appeals` and `/notifications` routers. Those features are now served by the role modules (`department-head`, `student`, `mentor`, `supervisor`, `companies`) and by `grading`, so the placeholders are unused.

### 6.3 Module Anatomy

**Standard module** (`auth`, `users`, `defense-committee`, `mentor`, `grading`):

```text
<module>.routes.ts      Router: guards + validate() + handler per endpoint
<module>.controller.ts  Reads req.user / params / body, calls the service, returns ApiResponse
<module>.service.ts     Business rules and Prisma queries; throws AppError
<module>.validation.ts  Zod schemas and inferred DTO types
<module>.types.ts       DTOs and result types
index.ts                Public boundary (exports the router and public types)
```

**Folder-per-layer module** (`department-head`, `student`): the same layers split into `routes/`, `controllers/`, `services/`, `validations/`, `types/`.

**Flat multi-feature module** (`companies`): one router (`companies.routes.ts`) and a set of `<feature>.controller/service/validation/types.ts` files per sub-feature (`companies`, `capacity`, `criteria`, `placements`, `supervisors`, `assignments`, `reports-settings`), plus `companies.middleware.ts`.

**Layered domain module** (`supervisor`, the most complete reference design):

| Layer | Folder | May depend on | Must not |
| :--- | :--- | :--- | :--- |
| Routes | `routes/`, `supervisor.routes.ts` | middleware, controllers, validations | contain logic |
| Controllers | `controllers/` | services, `ApiResponse` | use Prisma |
| Services | `services/` (classes, constructor-injected) | domain policies, repository **interfaces**, guards | touch `req` / `res` |
| Domain | `domain/` | types, `AppError` | perform I/O |
| Repositories | `repositories/` (`I*Repository` + `Prisma*Repository`) | `prisma`, `fs`, mappers | enforce business rules |
| Shared | `shared/placement-access.guard.ts`, `supervisor.constants.ts` | repositories | — |

### 6.4 Shared Kernel

| Component | File | Responsibility |
| :--- | :--- | :--- |
| `prisma` | `config/prisma.ts` | Single `PrismaClient`; cached on `global` outside production to survive hot reloads; query logging in development |
| `auth` | `lib/auth.ts` | Better Auth instance (§8.2) |
| `authenticateSession`, `requireActiveAccount` | `shared/middleware/auth.middleware.ts` | Session resolution and account-status checks |
| `requireRole`, `requirePortal` | `shared/middleware/rbac.middleware.ts` | Role and portal guards |
| `requireCompanyAccess` | `shared/middleware/company-access.middleware.ts` | Company ownership guard |
| `validate` | `shared/middleware/validate.ts` | Zod parsing of body / query / params |
| `createRateLimiter`, `loginRateLimiter` | `shared/middleware/rateLimiter.ts` | In-memory per-IP limiter (login: 20 per 15 min) |
| `errorHandler`, `notFoundHandler` | `shared/middleware/errorHandler.ts` | Error → envelope mapping |
| `AppError` | `shared/utils/AppError.ts` | Operational error with `statusCode`, `code`, `details` |
| `ApiResponse` | `shared/utils/apiResponse.ts` | `success`, `created`, `paginated`, `error` |
| `publishNotification`, `NOTIFICATION_EVENT_ACTION_ROUTES` | `shared/utils/notifications.ts` | Writes a de-duplicated in-app notification row to `notifications`; used by `department-head` (placement runs) and `student` |
| Application-cycle helpers | `shared/utils/internship-application-cycle.ts` | Shared rules for the open/closed application cycle |
| `ROLES`, `PORTAL_TYPES`, `USER_STATUSES`, `INSIDER_ROLES`, `OUTSIDER_ROLES` | `shared/constants/roles.ts` | Enum constants |
| `express.d.ts` | `shared/types/` | Adds typed `req.user` and `req.session` |

### 6.5 Validation & Error Handling

| Concern | Design |
| :--- | :--- |
| Input validation | `validate({ body, query, params })` parses with Zod and replaces the request values with the parsed (trimmed, coerced, transformed) data |
| Validation failure | `ZodError` → **422** `VALIDATION_ERROR`, `details: [{ field, message }]` |
| Business-rule failure | Services throw `AppError` (e.g. 404 `NOT_FOUND`, 409 `CONFLICT`, 422 `VALIDATION_ERROR`, 403 `FORBIDDEN`) |
| Database errors | Prisma `P2002` → 409 `CONFLICT`; `P2025` → 404 `NOT_FOUND` |
| Unexpected errors | Logged (`console.error`); 500 `INTERNAL_SERVER_ERROR` with a generic message in production |
| Unknown route | 404 envelope from `notFoundHandler` |
| Rate limit | 429 `TOO_MANY_REQUESTS` + `Retry-After` header |

### 6.6 File Handling

| Step | Design |
| :--- | :--- |
| Upload | Route-level `express.raw({ type: () => true, limit: '6mb' })`; file name in `x-file-name`, type in `Content-Type` |
| Checks | Services enforce 5 MB (`MAX_ATTACHMENT_SIZE_BYTES`, `CHAT_MAX_ATTACHMENT_BYTES`, `MAX_RESUME_BYTES`) and allowed extensions/MIME types |
| Storage | `server/uploads/supervisor/` (task briefs, submissions, chat) and `uploads/mentor-chat/`; sanitized names with generated IDs. Student report files (`report_files`) and appeal evidence (`appeal_evidence_files`) are stored as `Bytes` in PostgreSQL. Student résumés/documents are still held in the student module's in-memory store |
| Download | Guarded `GET …/attachments/:id`, `GET /student/report-files/:fileId` and `GET /student/appeals/evidence/:fileId` routes return the file after role and ownership checks |
| Generated documents | PDFs: assignment letter (`student/services/placement.service.ts`, also served to the CR via `/companies/me/placements/:id/letter/download`), weekly report template (`student/utils/pdf-builder.ts`), mentor report export (`GET /mentor/reports/:id/pdf`). ZIP: DH mentor-report archive (`department-head/services/zip-archive.ts`) |

### 6.7 Real-time (SSE)

`mentor/mentor-chat.realtime.ts` and `supervisor/domain/chat.realtime.ts` each keep an in-memory map of user ID → open SSE responses and a presence map. Opening `GET …/messages/stream` registers the response; a `ping` heartbeat is sent every 20 s and marks the user online for 45 s. Services call `emitSseEvent(userId, event, payload)` after a database write. A third hub, `supervisorNotificationEventBus` (`supervisor/domain/notifications.events.ts`), pushes `notification:new` events to `GET /supervisor/notifications/stream`. Event types are listed in §10.5.

### 6.8 Testing

Tests use Node's built-in `node:test` runner through `tsx`: integration tests per module (`auth`, `users`, `companies`, `department-head`, `student`, `mentor`, `defense-committee`, `grading`) and unit tests for pure rules (`attendance.policy.test.ts`, `visit.state.test.ts`, `task.state.test.ts`, `dbu-evaluation.policy.test.ts`, `final-report.builder.test.ts`, `notifications.events.test.ts`, `placement-matching.engine.test.ts`, `placement-run-reversal.test.ts`, `company-access.middleware.test.ts`, and the `department-head` validation tests).

---

## 7. Database Architecture (PostgreSQL & Prisma)

### 7.1 Overview

| Aspect | Design |
| :--- | :--- |
| DBMS | PostgreSQL 15+ / 16 (`provider = "postgresql"`) |
| Access | Prisma Client only, through the `config/prisma.ts` singleton (Better Auth uses the same client via `prismaAdapter`) |
| Schema source of truth | `server/prisma/schema.prisma` |
| Size | 54 models, 45 enums, snake_case tables via `@@map` |
| Keys | `String @id @default(cuid())` on all models except the singleton `internship_application_cycle_settings` row (`id @default("global")`) |
| Timestamps | `createdAt @default(now())`, `updatedAt @updatedAt` on domain models; `@db.Date` for attendance days |
| Migrations | 33 versioned migrations (`prisma migrate`) |
| Seeding | `prisma/seed.ts` creates the first Department Head if absent |

### 7.2 Schema Domains

| Domain | Tables | Written mainly by |
| :--- | :--- | :--- |
| Identity & auth | `users`, `sessions`, `accounts`, `verifications` | Better Auth, `users`, `auth`, `department-head` |
| Profiles | `student_profiles`, `mentor_profiles`, `company_rep_profiles`, `industry_supervisor_profiles` | `users`, `department-head`, `companies` |
| Organisation | `companies`, `company_audit_logs`, `company_capacities`, `company_capacity_histories`, `company_capacity_criteria`, `company_capacity_skills`, `company_capacity_certifications`, `company_capacity_prerequisite_courses`, `company_capacity_criteria_histories` | `users` (company creation), `companies` (CR profile, capacities, criteria), `department-head` (review, status) |
| Applications & placement | `internship_application_cycle_settings`, `internship_applications`, `placement_runs`, `placements`, `placement_histories`, `company_placement_notifications` | `student` (applications), `department-head` (cycle, runs, manual placement) |
| Role assignment | `student_mentor_assignments`, `student_supervisor_assignments`, `supervisor_assignment_notifications` | `department-head` (mentors), `companies` (supervisors) |
| Workplace tasks | `supervisor_projects`, `supervisor_tasks`, `task_submissions`, `task_evaluations`; academic `tasks` | `supervisor`; `student` (progress on `tasks`) |
| Monitoring | `attendances`, `supervisor_evaluations`, `supervisor_final_reports`, `supervision_visits` | `supervisor`, `mentor` |
| Student reports | `reports`, `report_versions`, `report_comments`, `report_files` | `student`, `mentor` (review, comments) |
| Messaging | `conversations`, `direct_messages` | `mentor`, `supervisor` |
| Defense | `defense_rooms`, `defense_panel_members`, `defense_schedules`, `defense_rubric_criteria`, `defense_evaluations`, `defense_evaluation_scores` | `department-head`, `defense-committee` |
| Grading & appeals | `grading_weight_configs`, `mentor_evaluations`, `departmental_grades`, `appeals`, `appeal_evidence_files` | `grading`, `student` (appeals), `department-head` (appeal review) |
| Notifications | `notifications`, `student_dismissed_notifications` | `student`, `grading`, `department-head` (via the shared `publishNotification`) |

`Placement` is the central aggregate: tasks, attendance, evaluations, the final report, visits, conversations, student reports, the mentor evaluation and the departmental grade all reference `placementId`. Full class and ER diagrams are in [`UML_DIAGRAMS.md` §2 and §6](./UML_DIAGRAMS.md).

### 7.3 Integrity Constraints

| Rule | Mechanism |
| :--- | :--- |
| Unique login identity | `users.email`, `users.identifier`, `student_profiles.studentId` unique |
| One profile per user | `student_profiles.userId`, `mentor_profiles.userId` unique |
| Unique company | `companies.name`, `companies.tinNumber` unique |
| One attendance record per placement per day | `@@unique([placementId, date])` |
| Versioned submissions | `task_submissions @@unique([taskId, version])` |
| One evaluation per task | `task_evaluations.taskId` unique |
| One supervisor evaluation per placement and supervisor | `@@unique([placementId, supervisorId])` |
| One supervisor final report per placement | `supervisor_final_reports.placementId` unique |
| One defense evaluation per evaluator per slot | `@@unique([scheduleId, evaluatorId])` |
| One score per criterion per evaluation | `@@unique([evaluationId, criterionId])` |
| One panel seat per user per room | `@@unique([roomId, userId])` |
| One conversation per participant pair per placement | `@@unique([participantOneId, participantTwoId, placementId])` |
| One application per student per capacity | `internship_applications @@unique([studentId, capacityId])` |
| Versioned student reports | `report_versions @@unique([reportId, versionNumber])` |
| One mentor evaluation and one departmental grade per placement | `mentor_evaluations.placementId`, `departmental_grades.placementId` unique |
| One grading-weight row per academic year (null = global) | `grading_weight_configs.academicYear` unique |
| One dismissal per recipient per notification entity | `student_dismissed_notifications @@unique([recipientId, entityType, entityId])` |

### 7.4 Referential Actions

| Action | Used for | Effect |
| :--- | :--- | :--- |
| `Cascade` | Child records of an aggregate (sessions, accounts, profiles; tasks, attendance, visits under `Placement`; scores under evaluations; panel/schedules under rooms) | Deleting the parent removes dependants |
| `Restrict` | References to users and companies from history (placements, tasks, evaluations, attendance, assignments, capacities) | Prevents deleting a user or company that has history; consistent with soft deactivation (C-8) |
| `SetNull` | Optional links (placement mentor/supervisor, capacity publisher/approver, submission reviewer, reply-to message) | Keeps the record if the optional party is removed |

### 7.5 Indexing

Indexes support the main queries: role, portal, status and company on `users`; `(status, academicYear)` and `(companyId, academicYear)` on capacities; `(mentorId, status, academicYear)` and each participant on placements; `(supervisorId, status)` and `(placementId, status)` on tasks; `(studentId, date)` on attendance; `(mentorId, scheduledAt)` on visits; `(conversationId, createdAt)` on messages; `(roomId, scheduledStartTime)` on defense schedules; `(isActive, displayOrder)` on rubric criteria.

### 7.6 Transactions & Concurrency

| Technique | Where | Purpose |
| :--- | :--- | :--- |
| `prisma.$transaction` (interactive) | `users` provisioning (User + Account + profile/company); defense evaluation (evaluation + scores + slot status) | Atomic multi-row writes |
| Optimistic concurrency (`updateMany … where` current state, expect count 1) | Opportunity update and status change | Prevents lost updates; 409 on conflict |
| Overlap check before insert | Defense schedules per room | No double-booked slots |
| Upsert on unique keys | Attendance per day, task evaluation, defense evaluation | Safe re-submission |

### 7.7 Migration History

| Migration | Change |
| :--- | :--- |
| `20261202130217_init` | Better Auth tables, `users` with role/portal/status |
| `20261202163211_add_student_profile_and_company` | Student profile, company |
| `20261203090735_update_student_mentor_profiles`, `20261203095927_restore_name_identifier_add_mentor_profile` | Profile refinements, mentor profile |
| `20261203160531_company_registration_details`, `20261204124735_add_company_profile_verification_models` | Company registration fields; CR profile, verification and audit log |
| `20261205150000_add_company_capacities` | Internship opportunities |
| `20261205190000_add_placements`, `20261205190726_add_mentor_capacity_settings` | Placements, mentor capacity |
| `20261206064816_add_supervisor_and_placement_models` | Supervisor tasks, submissions, attendance, evaluations, visits, messaging |
| `20261206065139_extend_company_capacity_and_history`, `20261206081747_add_student_selection_criteria_models` | Capacity history; selection criteria (skills, certifications, courses) |
| `20261206100000_update_internship_opportunity_fields`, `20261206115056_add_student_cgpa` | Opportunity fields, CGPA |
| `20261206150300_add_student_mentor_assignments` | Mentor assignment history |
| `20261206170558_add_custom_evaluation_weights_and_project_score`, `20261206183437_add_component_direct_scores` | Weighted supervisor evaluation |
| `20261206233401_add_defense_committee_models` | Defense rooms, panel, schedules, rubric, evaluations |
| `20261207205800_placement_application_and_run_foundation`, `20261209222500_add_placement_capacity_link`, `20261210172000_internship_application_cycle` | Persisted applications, placement runs, placement–capacity link, application cycle |
| `20261208060350_add_student_reports_and_feedback`, `20261210110900_remove_interim_report_type` | Student reports, versions, comments, files; report types reduced to `WEEKLY` and `FINAL` |
| `20261208072245_add_student_assigned_tasks` | Academic `tasks` |
| `20261208135856_add_company_placement_history_and_notifications` | Placement history; CR placement notifications |
| `20261208150310_add_industry_supervisor_profile`, `20261210081000_add_student_supervisor_assignment` | CR-provisioned supervisors; student-to-supervisor assignment and its notifications |
| `20261209234023_add_student_appeals`, `20261209235206_link_appeal_evidence_file` | Appeals and evidence files |
| `20261210001832_add_departmental_grades`, `20261210112418_add_grading_module_models` | Departmental grades; grading weights and mentor evaluations |
| `20261210011707_add_notifications`, `20261210104015_add_student_dismissed_notifications` | In-app notifications; per-student dismissals |

### 7.8 Temporary In-memory Data

Applications, placements, student reports, report comments, appeals, grades and notifications are now persisted in PostgreSQL. A few stores remain outside the database. In-memory data is lost on restart; local JSON files survive a restart but not a move to another host:

| Module | Data | Storage | Persisted equivalent |
| :--- | :--- | :--- | :--- |
| `student` (`services/student-store.ts`) | Uploaded résumés/documents; test fixtures and fallbacks for profiles, placements, assigned mentor/supervisor and letters (primary reads use Prisma) | In memory | None yet for résumés |
| `mentor` (`mentor-progress.store.ts`) | Mentor progress feedback and additional-info requests | In memory | None yet |
| `mentor` (`mentor-notifications.store.ts`) | Mentor notification read state | `data/mentor-notifications.json` | None yet |
| `supervisor` (`monthly-evaluation.store.ts`, `final-report-assessment.store.ts`) | Monthly DBU evaluations; DBU final-report assessment | JSON files in `uploads/supervisor-evaluations/` and `uploads/supervisor-final-reports/` | `supervisor_evaluations`, `supervisor_final_reports` hold the main records |

---

## 8. Authentication & Authorization Architecture (Better Auth)

### 8.1 Components

```mermaid
flowchart LR
    subgraph Client
        LF["LoginForm / ChangePasswordForm"]
        AC["authClient (Better Auth React)<br/>useSession()"]
        PX["proxy.ts"]
        SH["DashboardShell"]
        RG["RoleGuard"]
    end
    subgraph Server
        PA["auth module<br/>/api/portal-auth/*"]
        BA["Better Auth instance<br/>lib/auth.ts<br/>/api/auth/*"]
        AS["authenticateSession"]
        GD["requireActiveAccount · requirePortal<br/>requireRole · requireCompanyAccess"]
        OW["Ownership checks in services"]
        US["users module (provisioning)"]
    end
    subgraph DB["PostgreSQL"]
        U[("users")]
        A[("accounts")]
        S[("sessions")]
        V[("verifications")]
    end
    LF --> PA --> BA
    AC --> BA
    AS --> BA
    AS --> GD --> OW
    US --> A
    US --> U
    BA --> U & A & S & V
    PX -.-> SH -.-> RG
```

### 8.2 Better Auth Configuration (`server/src/lib/auth.ts`)

| Setting | Value | Reason |
| :--- | :--- | :--- |
| Database | `prismaAdapter(prisma, { provider: 'postgresql' })` | Sessions and accounts in the same database |
| Method | `emailAndPassword.enabled`, `minPasswordLength: 8` | Institutional credentials |
| Session | `expiresIn` 7 days; `updateAge` 1 day | Long-lived but refreshed |
| User fields | `identifier`, `role`, `portalType`, `status` (default `PENDING_PASSWORD_CHANGE`), `phoneNumber`, `companyId`, `createdById`, `accessExpiresAt` | SEIMS identity carried in every session |
| `before` hook | Rejects HTTP `/sign-up/email` (403); rejects `/sign-in/email` for `INACTIVE` users (403) | Closed onboarding; blocks bypassing the portal login |
| Cookies | `httpOnly`, `sameSite: 'lax'`, `secure` and secure prefix in production, `path: '/'` | XSS/CSRF hardening |
| `trustedOrigins` | `[CLIENT_URL]` | Cross-origin client |
| Secret / URL | `BETTER_AUTH_SECRET`, `BETTER_AUTH_URL` | From validated env |

### 8.3 Identity Data Model

| Table | Holds |
| :--- | :--- |
| `users` | Identity + SEIMS fields (role, portalType, status, companyId, createdById, accessExpiresAt) |
| `accounts` | Credential (`providerId = 'credential'`), password hash |
| `sessions` | Session token, expiry, IP, user agent |
| `verifications` | Single-use tokens (used by Better Auth flows such as password reset) |

### 8.4 Login Design (AUTH-FR-01)

A single API, `POST /api/portal-auth/login`, serves both portals. The portal is a property of the stored user, not something the user picks, so a user cannot log in "through the wrong portal". Portal segregation is enforced on every protected router by `requirePortal()`.

1. `loginRateLimiter` (20 / 15 min / IP) → `validate(portalLoginSchema)` (email trimmed and lower-cased).
2. Load the user by email; unknown → 401 (generic message to avoid enumeration).
3. `accessExpiresAt` in the past → set `INACTIVE`, 403.
4. `INACTIVE` → 403.
5. `auth.api.signInEmail()` verifies the password and creates the session; failure → 401.
6. Forward `Set-Cookie`; respond with the user and `redirectTo` = `/change-password` (pending) or the role dashboard (`ROLE_DASHBOARD_PATHS`).

### 8.5 Session Lifecycle

| Event | Mechanism |
| :--- | :--- |
| Create | Successful login (Better Auth `signInEmail`) |
| Resolve | `authenticateSession` → `auth.api.getSession({ headers })` on every protected request, which returns the current user row; status changes therefore apply on the next request |
| Refresh | Automatic after 24 h of use (`updateAge`) |
| End | `POST /api/portal-auth/logout` → `auth.api.signOut()` deletes the session and clears the cookie |
| Password change | `auth.api.changePassword({ revokeOtherSessions: true })`, then status → `ACTIVE` |
| Expiry | 7 days, or `accessExpiresAt` for time-boxed defense accounts |

### 8.6 Account States

| Status | Can log in | Protected domain routes | Set by |
| :--- | :-: | :-: | :--- |
| `PENDING_PASSWORD_CHANGE` | Yes (redirected to `/change-password`) | No (403 from `requireActiveAccount`) | Provisioning |
| `ACTIVE` | Yes | Yes | Successful password change; reactivation |
| `INACTIVE` | No (403) | No (403) | DH / CR deactivation; expired `accessExpiresAt` |

### 8.7 Delegated Provisioning (AUTH-FR-03)

`POST /api/users/{students|mentors|companies}` (DH only) → uniqueness check (409) → `hashPassword()` (from `better-auth/crypto`) on a temporary password → one transaction creating `User` (`PENDING_PASSWORD_CHANGE`, `createdById`), `Account` and profile (or `Company` + representative `User` linked by `companyId`) → 201 with the temporary password. The DH also creates defense committee members with an optional access expiry and adds further company representatives (`POST /api/companies/:companyId/representatives`, with `…/resend-invitation`). The CR provisions industry supervisors (AUTH-FR-04) through `POST /api/companies/me/supervisors`: the `companies` module creates the `industry_supervisor_profiles` row and calls `provisionSupervisorAccountInTx` from the `users` module's public interface inside the same transaction, which creates the `SUPERVISOR` user (`PENDING_PASSWORD_CHANGE`) and returns a temporary password. The CR can deactivate and reactivate its supervisors.

### 8.8 Authorization Layers

| Layer | Question answered | Mechanism | Failure |
| :--- | :--- | :--- | :--- |
| 1. Authentication | Is there a valid session? | `authenticateSession` | 401 |
| 2. Account state | Is the account usable? | `authenticateSession` (INACTIVE, expired) + `requireActiveAccount` (pending) | 403 |
| 3. Portal | INSIDER or OUTSIDER area? | `requirePortal(type)` | 403 |
| 4. Role | Is this role allowed here? | `requireRole([...])` | 403 |
| 5. Ownership | Is this *their* record? | `requireCompanyAccess`; `placement-access.guard.ts` (supervisor sees only own placements); `assertRoomAccess` (panel members); mentor- and student-scoped queries (`mentorId` / `studentId = req.user.id`) | 403 / 404 |
| 6. Business state | Is the record still editable? | Policy objects and lock flags | 409 / 422 |

### 8.9 RBAC Matrix (router level)

| Router | DH | ST | MN | DC | CR | SP | Portal |
| :--- | :-: | :-: | :-: | :-: | :-: | :-: | :--- |
| `/api/users` | ✓ | | | | | | — |
| `/api/department-head` (incl. `/placements/*`) | ✓ | | | | | | — |
| `/api/companies/me/*` (CR portal) | | | | | ✓ own company | | OUTSIDER |
| `/api/companies/approved-capacities[/:id/criteria]` | ✓ | ✓ | ✓ | | | | INSIDER |
| `/api/companies` (list), `/capacities[/pending]`, `/capacities/:id/review`, `/capacities/:id/criteria[/allocation-policy]`, `/:id/representatives`, `/:id/partnership` | ✓ | | | | | | INSIDER |
| `/api/companies/:companyId` (profile) | ✓ | | | | ✓ | | — |
| `/api/companies/:id/opportunities` (CRUD) | ✓ | | | | ✓ own company | | — |
| `/api/companies/:id/opportunities/:id/status` | ✓ | | | | | | INSIDER |
| `/api/grading/weights` (GET) | ✓ | | ✓ | | | | INSIDER |
| `/api/grading/weights` (PUT), `/departmental/*` | ✓ | | | | | | INSIDER |
| `/api/grading/mentor/*` | | | ✓ | | | | INSIDER |
| `/api/student` | | ✓ | | | | | INSIDER |
| `/api/mentor` | | | ✓ | | | | INSIDER |
| `/api/supervisor` (portal routes) | | | | | | ✓ | OUTSIDER |
| `/api/supervisor/student/*` | | ✓ | | | | | INSIDER |
| `/api/supervisor/mentor/students/:id/progress` | | | ✓ | | | | INSIDER |
| `/api/supervisor/department-head/attendance/flagged` | ✓ | | | | | | INSIDER |
| `/api/supervisor/attachments/:id` | ✓ | ✓ | ✓ | | | ✓ | — |
| `/api/supervisor/messages/attachments/:file` | | | ✓ | | | ✓ | — |
| `/api/defense-committee` | | | ✓ (if on a panel) | ✓ | | | INSIDER |

Mentors on a defense panel cannot score their own active mentees (403), following the approved *Hybrid Faculty Model* (DC `IMPLEMENTATION_PLAN.md`).

### 8.10 Security Controls Summary

| Threat | Control |
| :--- | :--- |
| Unauthorized registration | Sign-up hook blocked; provisioning restricted to the DH (students, mentors, companies, DC) and the CR (own company's supervisors) |
| Credential stuffing / brute force | Login rate limiter; generic error messages |
| Session theft via XSS | HttpOnly cookies; no tokens in JavaScript |
| CSRF | `SameSite=Lax` cookies; CORS restricted to `CLIENT_URL` with credentials |
| Privilege escalation | Role and portal guards on every router; ownership checks in services |
| Tampered input | Zod validation; bounded scores; file size/type checks; sanitized file names |
| Silent grade edits | `SUBMITTED` / `isFinalized` locks; DH-only unlock |
| Information leakage | Generic 500 messages in production |
| Insecure transport | `Secure` cookies in production (HTTPS required) |

---

## 9. Module Responsibilities & Boundaries

### 9.1 Module Catalogue

| Module | Responsibility | Writes | Reads (shared tables) | Status |
| :--- | :--- | :--- | :--- | :--- |
| `auth` | Login, logout, current user, password change | `sessions` (via Better Auth); `users.status` on password change/expiry | `users` | Implemented |
| `users` | Delegated provisioning by the DH | `users`, `accounts`, `student_profiles`, `mentor_profiles`, `companies` | `users` | Implemented |
| `department-head` | Student/mentor oversight, mentor capacity and assignment, company management, opportunity approval, application cycle, placement runs (matching engine, review, finalize, reverse) and manual placement, attendance oversight, report and submission oversight (with ZIP archive), appeal review, aggregated notifications, defense setup, score review/unlock | `student_mentor_assignments`, `mentor_profiles` (capacity), `companies` (status), `company_capacities`, `internship_application_cycle_settings`, `placement_runs`, `placements`, `placement_histories`, `appeals` (review fields), `users` (status, DC members), `defense_rooms`, `defense_panel_members`, `defense_schedules`, `defense_rubric_criteria`, `defense_evaluations.isFinalized` (unlock) | `users`, profiles, `internship_applications`, `attendances`, `reports`, `defense_evaluations` | Implemented |
| `companies` | Company Representative portal: onboarding and profile, verification status, capacities and selection criteria, placed students and assignment letters, supervisor provisioning, student-to-supervisor assignment, reports and settings, notifications; DH capacity review and representatives | `companies`, `company_rep_profiles`, `company_audit_logs`, `company_capacities` and criteria tables, `industry_supervisor_profiles`, `student_supervisor_assignments`, `supervisor_assignment_notifications`, `company_placement_notifications` (read state); `users` via the `users` module | `placements`, `placement_histories`, `users` | Implemented |
| `student` | Opportunities, eligibility, documents, applications, placement view, assignment letter, academic tasks, weekly/final reports (edit, resubmit), feedback, dashboard and schedule, grades, appeals, notifications | `internship_applications`, `reports`, `report_versions`, `report_files`, `tasks` (progress), `appeals`, `appeal_evidence_files`, `notifications`, `student_dismissed_notifications`; in-memory résumés | `student_profiles`, `company_capacities`, `placements`, `users` (mentor, supervisor), `defense_schedules`, `departmental_grades` | Implemented (résumés Partial) |
| `mentor` | Dashboard, progress monitoring, feedback, report review, comments and final action, report PDF, attendance view, defense schedule, supervision visits, chat, notifications | `supervision_visits`, `conversations`, `direct_messages`, `reports` (review status), `report_comments`; in-memory feedback/info requests; JSON notification read state | `placements` (with related `supervisor_tasks`, `supervisor_evaluations`), `attendances`, `defense_schedules`, `users` | Implemented (feedback and info requests Partial) |
| `grading` | Grading weights (global or per academic year), mentor evaluation, departmental grade calculation, publication and unpublication | `grading_weight_configs`, `mentor_evaluations`, `departmental_grades`, `notifications` (grade published) | `placements`, `supervisor_evaluations`, `defense_evaluations`, `defense_rubric_criteria` | Implemented |
| `supervisor` | Workplace tasks and projects, submissions, reviews and scores, weighted and monthly evaluation, final report, attendance, visit responses, chat, notifications (with SSE stream); read views for student, mentor and DH | `supervisor_projects`, `supervisor_tasks`, `task_submissions`, `task_evaluations`, `attendances`, `supervisor_evaluations`, `supervisor_final_reports`, `supervision_visits` (response fields), `conversations`, `direct_messages`; JSON monthly evaluation and final-report assessment | `placements`, `users`, `student_profiles`, `companies`, `supervisor_assignment_notifications` | Implemented |
| `defense-committee` | Panel workspace: rooms, candidates, deliverables, attendance, rubric scoring | `defense_schedules.status`, `defense_evaluations`, `defense_evaluation_scores` | `defense_rooms`, `defense_panel_members`, `defense_rubric_criteria`, `student_mentor_assignments` | Implemented |
| `notifications` | Shared notification module and email delivery. In-app notifications are currently served by each role module (§10.5); the `server/src/modules/notifications/` folder is still empty | — | — | Planned |

### 9.2 Boundary Rules

1. A module exposes its router, public types and any public functions through `index.ts` (or its routes file). Verified on `develop`: no module imports another module's internal files.
2. Modules share data **mainly through database tables and foreign keys**. Where a synchronous call is needed, it goes through the other module's `index.ts` only. On `develop` this applies to `users` → `companies` (company provisioning helpers), `companies` → `users` (`provisionSupervisorAccountInTx`), `auth` → `companies` (`markCompanyRepActivatedIfApplicable`), and `student` / `department-head` → `companies` (selection-criteria summaries and eligibility).
3. A screen that needs another role's data is served by the **owning** module through a separately guarded route. Examples: `supervisor` serves `/student/tasks`, `/mentor/students/:id/progress` and `/department-head/attendance/flagged`.
4. Cross-cutting concerns (auth, RBAC, validation, errors, envelopes, constants) live only in the shared kernel. The kernel never imports a module.
5. Domain events leave a module through an event bus (`supervisorAttendanceEventBus`, `supervisorNotificationEventBus`), not by calling another module.

### 9.3 Inter-module Dependencies (through data)

```mermaid
flowchart LR
    USERS["users"] -->|"creates users, profiles, companies"| T_U[("users / profiles / companies")]
    COMP["companies"] -->|"capacities, criteria,<br/>supervisors, assignments"| T_K[("company_capacities + criteria<br/>industry_supervisor_profiles<br/>student_supervisor_assignments")]
    COMP -.->|"index.ts: provision supervisor"| USERS
    T_U --> DH["department-head"]
    T_U --> STU["student"]
    T_K --> DH
    T_K --> STU
    STU -->|"applies"| T_A[("internship_applications")]
    T_A --> DH
    DH -->|"runs, manual placement,<br/>mentor assignments,<br/>defense setup"| T_P[("placements<br/>placement_runs<br/>student_mentor_assignments<br/>defense_*")]
    T_P --> MEN["mentor"]
    T_P --> SUP["supervisor"]
    T_P --> STU
    T_P --> COMP
    SUP -->|"tasks, attendance,<br/>evaluations, final report"| T_W[("supervisor_tasks<br/>attendances<br/>supervisor_evaluations<br/>supervisor_final_reports")]
    T_W --> MEN
    STU -->|"reports"| T_R[("reports<br/>report_versions")]
    MEN -->|"reviews, comments"| T_R
    T_R --> DH
    MEN -->|"schedules"| T_V[("supervision_visits")]
    SUP -->|"responds"| T_V
    MEN <-->|"conversations / messages"| T_C[("conversations<br/>direct_messages")]
    SUP <--> T_C
    T_P --> DCM["defense-committee"]
    DCM -->|"evaluations"| T_E[("defense_evaluations")]
    T_E --> DH
    T_W --> GR["grading"]
    T_E --> GR
    MEN -->|"mentor evaluation"| GR
    GR -->|"departmental grades"| T_G[("departmental_grades<br/>notifications")]
    T_G --> STU
    STU -->|"appeals"| T_AP[("appeals")]
    DH -->|"reviews"| T_AP
```

---

## 10. Communication & Data Flow

### 10.1 Communication Channels

| From → To | Channel | Format | Auth |
| :--- | :--- | :--- | :--- |
| Browser → Next.js | HTTPS | HTML / React Server Components payload | Session cookie (checked by `proxy.ts`) |
| Browser → API (REST) | HTTPS, `fetch` with `credentials: 'include'` | JSON envelope | Session cookie |
| Browser → Better Auth | HTTPS `/api/auth/*` (via `authClient`) | JSON | Session cookie |
| Browser → API (files) | HTTPS raw body / streamed download | Binary + `x-file-name` | Session cookie |
| API → Browser (push) | SSE `text/event-stream` | Named events with JSON data | Session cookie at connect |
| API → PostgreSQL | TCP (Prisma) | SQL | `DATABASE_URL` |
| API → disk | `fs` | Files | Process |
| Module → module | Database tables; in-process event bus | Rows; event objects | — |

### 10.2 Standard Request Flow

```mermaid
sequenceDiagram
    autonumber
    participant UI as Feature component
    participant H as Feature hook
    participant AC as apiClient
    participant API as Express router
    participant G as Guards + validate
    participant C as Controller
    participant S as Service + policy
    participant DB as Prisma / PostgreSQL

    UI->>H: user action / mount
    H->>AC: featureApi.call(params)
    AC->>API: fetch /api/... (JSON, cookie)
    API->>G: authenticateSession, portal, role, Zod
    alt rejected
        G-->>AC: 401 / 403 / 422 envelope
    end
    G->>C: req.user + parsed input
    C->>S: service(userId, dto)
    S->>DB: query / transaction
    DB-->>S: rows
    S-->>C: DTO (or AppError)
    C-->>AC: ApiResponse.success / errorHandler envelope
    AC-->>H: data or thrown Error(message)
    H-->>UI: data / isLoading / error
```

### 10.3 Authentication Flow

Login → session cookie → every request resolves the session → guards → handler. See §8.4 and the sequence diagrams in [`UML_DIAGRAMS.md` §3.1–3.2](./UML_DIAGRAMS.md#31-portal-login-auth-fr-01).

### 10.4 File Upload & Download Flow

```mermaid
sequenceDiagram
    autonumber
    participant B as Browser
    participant R as Upload route (express.raw 6 MB)
    participant S as Service
    participant FS as server/uploads
    participant DB as PostgreSQL

    B->>R: POST .../attachments (raw bytes, x-file-name, Content-Type)
    R->>S: buffer + metadata (after guards)
    S->>S: check size <= 5 MB and allowed type, sanitize name
    S->>FS: write file (generated id)
    S-->>B: attachment id / URL
    B->>R: POST entity (task, submission, message) with attachment reference
    S->>DB: store attachmentName, attachmentUrl, MIME, size on the row
    B->>R: GET .../attachments/:id
    R->>S: role + ownership check
    S->>FS: read
    S-->>B: file stream
```

### 10.5 Real-time Flow (SSE)

| Event | Payload | Emitted when |
| :--- | :--- | :--- |
| `ping` | `{ ts }` | Every 20 s |
| `message:new` | Message DTO | Message sent or forwarded |
| `message:updated` | Message DTO | Message edited |
| `message:deleted` | `{ id, conversationId, mode }` | Delete for me / for everyone |
| `read` | `{ conversationId, readByUserId }` | Conversation read |
| `typing` | `{ conversationId, userId, isTyping }` | Typing indicator |
| `connected` | `{ userId }` | Supervisor notification stream opened |
| `notification:new` | Supervisor domain notification event | A supervisor-facing event is emitted on `supervisorNotificationEventBus` |

Flow: the client opens an `EventSource` → the module registers the response in its hub → a service writes to the database → it calls `emitSseEvent` for the sender and the recipient → connected clients update their view. Each module pushes only to streams opened through that module (see D-13). Sequence: [`UML_DIAGRAMS.md` §3.10](./UML_DIAGRAMS.md#310-real-time-direct-messaging-over-sse-fr-mn-8x-fr-sp-9x).

**In-app notifications (as built).** There is no shared `notifications` module yet. Each role module serves its own list, read and read-all endpoints:

| Role | Endpoints | Source of notifications |
| :--- | :--- | :--- |
| Student | `/student/notifications` (+ unread count, read, read-all, dismiss) | Domain rows (placement, reports, tasks, defense schedules, appeal status, published grades) are synchronised into the `notifications` table on read; dismissals go to `student_dismissed_notifications` |
| Department Head | `/department-head/notifications` | Built on request from appeals, capacity history, applications and placement runs |
| Mentor | `/mentor/notifications` | Built on request from visits and messages; read state in `data/mentor-notifications.json` |
| Supervisor | `/supervisor/notifications` (+ `stream`, unread count) | `supervisor_assignment_notifications` and domain rows; live push over SSE |
| Company Rep | `/companies/me/notifications` | `company_placement_notifications` (not written by run finalization on `develop`, see D-16) |
| Grading, placement runs | — | Write a `notifications` row for the student when a departmental grade is published or a placement is finalized (shared `publishNotification`) |

Email delivery is not implemented (D-14).

### 10.6 Lifecycle Data Flow Across Modules

```mermaid
flowchart LR
    A["users:<br/>DH provisions company + CR,<br/>students, mentors"] --> B["companies / department-head:<br/>capacity + criteria submitted,<br/>reviewed / approved"]
    B --> C["student:<br/>browse & apply<br/>(application cycle open)"]
    A --> D["department-head:<br/>mentor assigned"]
    C --> E["department-head:<br/>placement run (match, review,<br/>finalize) or manual placement"]
    D --> E
    E --> S["companies:<br/>CR provisions supervisor,<br/>assigns student"]
    S --> F["supervisor:<br/>tasks · submissions · scores<br/>attendance · evaluation · final report"]
    E --> G["mentor:<br/>progress · visits · chat"]
    E --> R["student:<br/>weekly / final reports"]
    R --> G
    F --> G
    F -->|"absence events"| H["department-head:<br/>flagged attendance"]
    F --> I["department-head:<br/>defense rooms, panel, schedule"]
    I --> J["defense-committee:<br/>attendance · rubric scores"]
    J --> K["department-head:<br/>score review / unlock"]
    G -->|"mentor evaluation"| L["grading:<br/>calculate & publish<br/>departmental grade"]
    F --> L
    K --> L
    L --> M["student:<br/>grades · appeal"]
    M --> N["department-head:<br/>appeal review"]
```

---

## 11. Architectural & Technical Design Decisions

Each decision below is already implemented or documented as approved; the approval source is given. None is introduced by this SDD.

| ADR | Decision | Alternatives considered | Justification | Approval source |
| :--- | :--- | :--- | :--- | :--- |
| ADR-01 | Decoupled modular monolith with vertical slices | Microservices; layering by file type | One team, one DB, simple deployment; slices give clear ownership and fewer merge conflicts for 10 developers | `ARCHITECTURE.md` §1 |
| ADR-02 | Separate Next.js client and Express API | Next.js API routes only | Clear tier separation; backend usable on its own; team split by tier | `ARCHITECTURE.md`, `TECH_STACK.md` §1 |
| ADR-03 | Backend modules organized mainly per role (`department-head`, `student`, `mentor`, `supervisor`, `defense-committee`, and `companies` for the Company Representative) plus `auth`, `users` and the cross-role `grading` module | Per-feature modules (`placements`, `reports`, `appeals`, …) | Matches how work was assigned (one sub-team per role); still vertical and isolated | As built on `develop` (see D-3 for the doc update) |
| ADR-04 | Better Auth with database sessions in HttpOnly cookies | Stateless JWT bearer tokens | Immediate revocation (logout, deactivation, password change); no tokens exposed to JavaScript | Auth FRS (AUTH-FR-01, 02, 08); resolves SRS TBD-03 (D-1) |
| ADR-05 | One login API; portal derived from the user record; portal enforced per router | Separate insider/partner login endpoints | Simpler UX; users cannot pick the wrong portal; segregation still enforced on the server | Auth FRS AUTH-FR-01 "Unified User Authentication"; as built (D-2) |
| ADR-06 | Closed onboarding via provisioning endpoints + sign-up hook block | Public registration with approval | Institutional control over who gets access | SRS §3.7 rule 1; Auth FRS §1.1 |
| ADR-07 | PostgreSQL + Prisma, `cuid()` keys, versioned migrations | Raw SQL; other ORMs | Type-safe queries, ACID transactions, reviewable migrations | `TECH_STACK.md` §3 |
| ADR-08 | Zod on both tiers (request and environment validation) | Manual checks | One schema language; inferred DTO types | `AGENTS.md` §4 |
| ADR-09 | Standard envelope + central error handler | Ad-hoc responses | Uniform client error handling | `API_CONVENTIONS.md` |
| ADR-10 | SSE for chat and presence | Socket.io; polling | One-way push over plain HTTP; no extra dependency (C-6) | As built (D-4) |
| ADR-11 | `express.raw()` uploads to local disk | Multer; cloud storage | No new dependency; storage behind an adapter (`attachment-storage.ts`) so it can be replaced later | As built (D-5); `TECH_STACK.md` "local disk in dev" |
| ADR-12 | State / Strategy / Observer policy objects and repository interfaces in `supervisor` | Rules inside services or controllers | Pure, testable rules; services depend on abstractions | Supervisor module design (`domain/` files document the GoF patterns) |
| ADR-13 | Optimistic concurrency on opportunity changes | Pessimistic locks | Low contention; simple; clear 409 on conflict | As built |
| ADR-14 | Hybrid Faculty Model for defense: dedicated time-boxed `DEFENSE_COMMITTEE` accounts + assignment-gated `MENTOR` access; no self-mentee scoring | DC-only panels | Reuses faculty accounts while preventing conflicts of interest | DC `IMPLEMENTATION_PLAN.md` |
| ADR-15 | `proxy.ts` cookie gate + `DashboardShell` role routing + server-side RBAC | Client-only guards | Fast UX redirects; security stays on the server | Auth FRS AUTH-FR-08; as built |
| ADR-16 | Hand-written React state hooks around `apiClient` | TanStack Query, Axios | No added dependencies while features stabilize | As built (D-8) |

---

## 12. Design Patterns Applied

| Pattern | Category | Where | Purpose |
| :--- | :--- | :--- | :--- |
| Layered architecture | Architectural | All backend modules | Separate HTTP, business and data concerns |
| Modular monolith / vertical slices | Architectural | `server/src/modules/*`, `client/features/*` | Independent team ownership |
| Chain of Responsibility | Behavioural (GoF) | Express middleware pipeline | Each guard handles (rejects) the request or passes it on |
| State | Behavioural (GoF) | `TASK_STATE_POLICY`, `VISIT_STATE_POLICY` | Centralize allowed transitions and locks |
| Strategy | Behavioural (GoF) | `WEIGHTED_EVALUATION_POLICY` | Interchangeable scoring: computed from tasks/attendance or direct component scores, with configurable weights |
| Observer | Behavioural (GoF) | `SupervisorAttendanceEventBus` | Publish attendance events without coupling to consumers |
| Singleton | Creational (GoF) | `prisma`, `auth`, `env`, event bus, SSE hubs | One shared instance per process |
| Facade | Structural (GoF) | Module `index.ts`, `ApiResponse`, `apiClient` | Simple surface over internals |
| Adapter | Structural (GoF) | `toNodeHandler`, `fromNodeHeaders` (Better Auth ↔ Express); `placement.mapper.ts`; `attachment-storage.ts` | Bridge incompatible interfaces |
| Repository | Data access (PoEAA) | `supervisor/repositories/*` | Hide Prisma queries and mapping |
| Dependency Inversion / constructor injection | SOLID | Supervisor services depend on `I*Repository` interfaces | Testability, swappable persistence |
| Unit of Work | Data access | `prisma.$transaction` | Atomic multi-row writes |
| Optimistic locking | Concurrency | Opportunity update and status change | Prevent lost updates |
| DTO | Enterprise | `*.types.ts`, Zod-inferred types | Typed contracts between layers and tiers |
| Guard / Policy object | Enterprise | `requireCompanyAccess`, `placement-access.guard.ts`, `ATTENDANCE_POLICY` | Reusable authorization and validation rules |

UML for the State, Strategy and Observer designs: [`UML_DIAGRAMS.md` §2.5 and §4](./UML_DIAGRAMS.md#25-design-class-diagram--supervisor-module-reference-layering).

---

## 13. Key Behavioural Designs

Sequence, state and activity diagrams for each item are in [`UML_DIAGRAMS.md`](./UML_DIAGRAMS.md).

### 13.1 Internship Opportunity Approval (CR-FR-02, UC-03)

`SAVE_DRAFT` → `DRAFT`. `PUBLISH` → `SUBMITTED` by a CR, or `APPROVED` directly by the DH. The DH changes status through `PATCH …/status` (DH + INSIDER), which records `approvedById`/`approvedAt` and uses optimistic concurrency. Only `ACTIVE` partner companies accept new opportunities. Capacity cannot be reduced below already allocated slots. In the CR portal (`companies` module) the transitions are enforced: the CR edits only in `DRAFT` or `REVISION_REQUESTED`, submits from `DRAFT`, resubmits from `REVISION_REQUESTED`, and the DH reviews a `SUBMITTED` capacity through `PATCH /companies/capacities/:id/review` (`APPROVED` or `REVISION_REQUESTED`).

### 13.2 Workplace Task Lifecycle (FR-SP 3.x)

`ASSIGNED` → student submits → `SUBMITTED` (new version per submission) → supervisor approves with a score → `REVIEWED`, or returns it with feedback → `RETURNED` → resubmission. Any non-cancelled task can be `CANCELLED`. Hard delete is allowed only with no submissions and no evaluation. All changes are blocked once the supervisor's final evaluation is `SUBMITTED`.

### 13.3 Supervisor Weighted Evaluation (FR-SP 4.x)

```text
weights: finalProject (default 50) + dailyContributions (40) + attendance (10) = 100
finalProject       = direct score  OR  (Σ awarded / Σ max over active PROJECT tasks) × weight
dailyContributions = direct score  OR  (Σ awarded / Σ max over active TASK tasks)    × weight
attendance         = direct score  OR  ((present + excused + 0.5 × late) / recorded days) × weight
CANCELLED tasks excluded; unreviewed tasks count 0; each component capped at its weight
total % = min(100, finalProject + dailyContributions + attendance)
```

Submission is blocked when there is nothing to grade. Once `SUBMITTED`, the evaluation is locked (409).

### 13.4 Attendance & Absence Threshold (FR-SP 5.x)

Recorded as a single entry or a batch of up to 100 entries for one date; one record per placement per date (PRESENT, ABSENT, LATE, EXCUSED); updatable until the placement or evaluation is locked. Each saved record emits an event on `supervisorAttendanceEventBus`: `ATTENDANCE_RECORDED`, or `ATTENDANCE_WARNING_5_ABSENT` once cumulative ABSENT days reach 5 (LATE and EXCUSED not counted). Flagged students appear on the supervisor dashboard and in the DH flagged list; mentors see read-only summaries.

### 13.5 Supervision Visit (FR-MN 7.x, FR-SP 8.x)

Mentor schedules → `SCHEDULED`; supervisor confirms (`CONFIRMED`) or proposes a future time (`RESCHEDULE_REQUESTED`); mentor reschedules (back to `SCHEDULED`) or cancels (`CANCELLED`); mentor records observations and completes the visit (`COMPLETED`, only from `CONFIRMED`).

### 13.6 Defense Evaluation (DC-FR-01…06)

The DH creates rooms, assigns the panel (optional access expiry), defines rubric criteria and schedules non-overlapping slots. A panel member marks attendance (Present → `IN_PROGRESS`, Absent, Rescheduled). Scores are accepted only while `IN_PROGRESS`/`EVALUATED`, each within [0, criterion max], with no self-mentee scoring. Final submission needs every active criterion, runs in one transaction, sets the slot to `EVALUATED` and locks the evaluation until the DH unlocks it.

### 13.7 Application Cycle & Placement Run (FR-DH-04, FR-ST-05…08, CR-FR-04)

The DH opens or closes the application cycle and sets the eligible batches (`internship_application_cycle_settings`, a single `global` row). Students may browse approved capacities and apply only while the cycle is open for their batch. Applications are stored in `internship_applications` (`PENDING`, `APPROVED`, `REJECTED`, `WITHDRAWN`; one per student per capacity). The DH creates a placement run (`PENDING`), triggers matching (`RUNNING` → `COMPLETED` or `FAILED`; a run can be matched again from `PENDING` or `FAILED`), and reviews a `COMPLETED` run. Approval finalizes it (`FINALIZED` / `APPROVED`) in one serializable transaction: it creates `placements`, decrements capacity slots, sets application statuses, and then notifies each placed student through `publishNotification`. A finalized run can be reversed (placements terminated, slots restored, run back to `COMPLETED` / `REJECTED`). The design also calls `recordFinalizedCompanyPlacements` (from `companies`) after finalization to write `placement_histories` and `company_placement_notifications`. On `develop` that call sits after the function's `return` and never runs (reported by ESLint `no-unreachable`; see D-16). The DH can also place or unplace a single student manually (`POST`/`DELETE /department-head/students/:id/placement`).

### 13.8 Student Reports (FR-ST-12, 13, FR-MN 4.x)

A student with an active placement submits a `WEEKLY` or `FINAL` report (`SUBMITTED`, version 1, optional files). The student may **edit** it directly while it is `SUBMITTED` and before its edit deadline (end of the report week, or the placement end date for a final report). An edit updates the current `report_versions` row in place (the version number does not change); after the deadline the edit is refused (403). The mentor comments, approves (`APPROVED`) or requests a revision (`REVISION_REQUESTED`), and may reopen an approved report (back to `SUBMITTED`) until it has been submitted to the department; for final reports the mentor signs or submits to the department (`PATCH /mentor/reports/:id/final-action`). An `APPROVED` report cannot be edited or resubmitted by the student. In that state the student **resubmits** (new version, back to `SUBMITTED`). The DH sees submission statistics and can download mentor-reviewed reports as a ZIP archive.

### 13.9 Appeals (FR-ST-17)

A student files an appeal (`PLACEMENT`, `EVALUATION`, `ATTENDANCE`, `OTHER`) with optional evidence files. It starts `OPEN` and may be edited or deleted only while `OPEN`. The DH moves it to `UNDER_REVIEW`, `RESOLVED` or `DISMISSED` from `OPEN`, and from `UNDER_REVIEW` to `RESOLVED` or `DISMISSED` (`appeal-review-lifecycle.ts`). The student is notified of each status change.

### 13.10 Grade Consolidation & Publication (FR-ST-16)

```text
weights (per academic year, else global; default): supervisor 50 + mentor 25 + defense 25
supervisor = (awarded / max of the SUBMITTED supervisor evaluation) × supervisorWeight
mentor     = (awarded / max of the SUBMITTED mentor evaluation)     × mentorWeight
defense    = mean of finalized defense evaluation ratios            × defenseWeight
total      = supervisor + mentor + defense  → letter grade (A+ ≥ 90 … D ≥ 40, else F)
```

Calculation fails with 422 if any of the three inputs is missing, and with 409 if the grade is already published. The DH publishes (student notified; the grade becomes visible under `/student/grades`) or unpublishes before recalculating. A mentor evaluation is locked once `SUBMITTED`.

---

## 14. Deployment & Configuration

### 14.1 Runtime Topology

| Node | Runs | Port |
| :--- | :--- | :--- |
| Client host | Next.js (`next dev` / `next build` + `next start`) | 3000 |
| API host | Node.js 20 + Express 5 (`tsx watch src/server.ts` / `node dist/src/server.js`) | 5000 |
| DB host | PostgreSQL 15+/16 | 5432 |
| API host disk | `server/uploads/` | — |

### 14.2 Configuration

| Variable | Tier | Default | Purpose |
| :--- | :--- | :--- | :--- |
| `PORT` | Server | 5000 | API port |
| `NODE_ENV` | Server | development | `development`, `test`, `production` |
| `DATABASE_URL` | Server | — (required) | PostgreSQL connection |
| `BETTER_AUTH_SECRET` | Server | — (required, ≥ 32 chars) | Session signing secret |
| `BETTER_AUTH_URL` | Server | http://localhost:5000 | Auth base URL |
| `CLIENT_URL` | Server | http://localhost:3000 | CORS and trusted origin |
| `SEED_DH_EMAIL` | Seed | head.se@dbu.edu.et | First Department Head |
| `NEXT_PUBLIC_API_URL` | Client | http://localhost:5000 | API and Better Auth base URL |

### 14.3 Build & Quality Gates

`ci.yml` runs on pushes and PRs to `main` / `develop`: server — `npm ci`, `prisma validate`, `prisma generate`, ESLint, `tsc --noEmit`, build; client — `npm ci`, ESLint, type-check, `next build`. `codeql.yml` and `security.yml` add static security analysis.

### 14.4 Operational Constraints Implied by the Design

| Constraint | Reason |
| :--- | :--- |
| Single API instance | In-memory SSE hubs, presence, rate limiter, temporary stores |
| HTTPS and `NODE_ENV=production` in production | `Secure` cookies; generic error messages |
| Persistent storage for `server/uploads/` | Attachments must survive redeploys |
| `prisma migrate deploy` + seed before go-live | SRS §2.1.8 |

---

## 15. Requirements Traceability

| SRS area | Requirement IDs | Backend | Frontend | Status |
| :--- | :--- | :--- | :--- | :--- |
| Login / logout | AUTH-FR-01, 02 | `auth`, Better Auth | `features/auth`, `(auth)/login` | Implemented |
| Forced password setup | AUTH-FR-06 | `auth` | `(auth)/change-password` | Implemented |
| Forgot password | AUTH-FR-07 | Better Auth (no SEIMS email sender) | `(auth)/forgot-password` | Partial |
| RBAC & session guarding | AUTH-FR-08 | Shared middleware | `proxy.ts`, `DashboardShell`, `RoleGuard` | Implemented |
| Provisioning by DH | AUTH-FR-03, FR-DH-03 | `users`, `department-head` (DC members) | `department-head/register` | Implemented |
| Provisioning by CR | AUTH-FR-04, CR-FR-05 | `companies` (via `users`) | `company-rep/supervisors` | Implemented |
| Activate / deactivate | AUTH-FR-05, FR-DH-10 | `department-head` (student, mentor and company status, DC lifecycle); `companies` (supervisor deactivate/reactivate) | `department-head`, `company-rep/supervisors` | Implemented |
| Mentor management & assignment | FR-DH-05, FR-DH-08 | `department-head` | `department-head/mentors`, `students` | Implemented |
| Partnerships & opportunities | FR-DH-11, CR-FR-01…03 | `department-head`, `companies` (CR profile, capacities, criteria, DH review) | `department-head/companies`, `company-rep/{profile, capacities}` | Implemented |
| Student opportunities & applications | FR-ST-05…07 | `student`, `companies` (approved capacities, criteria), `department-head` (application cycle) | `student/companies`, `department-head/application-cycle` | Implemented (résumé uploads in memory) |
| Placement & letter | FR-DH-04, FR-ST-08…10, CR-FR-04 | `department-head` (placement runs, manual placement), `student` (read, letter), `companies` (placed students, letter) | `department-head/placements`, `student/placement`, `company-rep/students` | Implemented (CR placement history/notifications on finalization Partial, D-16) |
| Supervisor assignment by CR | CR-FR-06 | `companies` (assignments, group assignment, reassign, history) | `company-rep/assignments` | Implemented |
| Workplace tasks & scoring | FR-SP 3.x, FR-ST-11, 14 | `supervisor` | `supervisor/tasks` | Implemented |
| Supervisor evaluation | FR-SP 4.x | `supervisor` | `supervisor/evaluations` | Implemented |
| Attendance | FR-SP 5.x, FR-MN 5.x, FR-DH-09 | `supervisor` | `supervisor/attendance` | Implemented |
| Supervisor final report | FR-SP 6.x | `supervisor` (`final-reports`) | `supervisor/reports` | Implemented (DBU assessment part in JSON files) |
| Student reports (submit, edit, resubmit) and advisor feedback | FR-ST-12, 13, 15, FR-MN 4.x | `student`, `mentor` (review, comments, PDF), `department-head` (oversight, archive) | `student/reports`, `mentor/reports`, `department-head/reports` | Implemented |
| Student task view & schedule | FR-ST-11, FR-ST-18 | `student` | `student/tasks`, `student/schedule` | Implemented |
| Supervision visits | FR-MN 7.x, FR-SP 8.x | `mentor`, `supervisor` | `mentor/visits`, `supervisor/visits` | Implemented |
| Direct messaging | FR-MN 8.x, FR-SP 9.x | `mentor`, `supervisor` | `mentor/messages`, `supervisor/messages` | Implemented |
| Notifications (in-app) | FR-ST-19, FR-MN 9.x, FR-SP 10.x | `student`, `mentor`, `supervisor`, `department-head`, `companies`, `grading` (per role, §10.5) | `*/notifications` pages | Implemented (email and shared module Planned) |
| Defense setup | FR-DH-06, 07 | `department-head` | `department-head/defense` | Implemented |
| Defense evaluation | DC-FR-01…06 | `defense-committee` | `defense-committee/*` | Implemented |
| Mentor evaluation (advisor marks) | FR-ST-16 | `grading` | `mentor/evaluations` | Implemented |
| Grades (consolidation & publication) | FR-ST-16 | `grading`, `student` (read) | `department-head/students/:id` (grade card), `student/grades` | Implemented |
| Appeals | FR-ST-17 | `student`, `department-head` (review) | `student/appeals`, `department-head/appeals` | Implemented |

---

## 16. Consistency Review: Documentation vs. Implementation

The table lists every point where a planning document differs from the code on `develop`. This SDD documents the code; **it does not decide these items**. For each one, the team either updates the planning document or changes the code through the normal issue/PR process.

| # | Topic | Planning document | Code on `develop` | Decision needed |
| :-: | :--- | :--- | :--- | :--- |
| D-1 | Auth mechanism (SRS TBD-03) | `TECH_STACK.md`, `API_CONVENTIONS.md`: JWT bearer + `bcryptjs` | Better Auth DB sessions, HttpOnly cookies (matches the Auth FRS) | Confirm sessions; update `TECH_STACK.md` / `API_CONVENTIONS.md` |
| D-2 | Login routes (SRS TBD-03) | `ARCHITECTURE.md`: `/insider/login`, `/partner/login` | One `/login` page ("Unified Portal"); `/insider/login` redirects to it; one API `POST /portal-auth/login` (matches the Auth FRS) | Confirm the unified login; update `ARCHITECTURE.md` §4 |
| D-3 | Module organisation | Per-feature modules | Mainly per-role modules plus `companies` and `grading`; the other per-feature folders (`notifications`, and on the client `appeals`, `placements`, `reports`, …) are empty placeholders, and an empty `server/src/modules/defenseCommite/` folder duplicates `defense-committee` | Confirm the per-role layout; update `ARCHITECTURE.md` §3–5; remove the empty duplicate folder |
| D-4 | Real-time transport | Socket.io (`config/socket.ts`) | SSE; Socket.io not installed | Confirm SSE, or schedule Socket.io work |
| D-5 | Upload parsing | Multer | `express.raw()` + local disk | Confirm; update `TECH_STACK.md` |
| D-6 | Express version | v4.x | v5.x | Update docs |
| D-7 | Security headers | `helmet` (SRS §3.3.3) | Not installed; CORS + custom rate limiter | Decide: add `helmet` (needs dependency approval) or amend the SRS hardening line |
| D-8 | Client data layer | TanStack Query, Zustand, Axios, TanStack Table, Recharts | `fetch` `apiClient` + React state hooks; those libraries not installed | Confirm the current approach or schedule adoption |
| D-9 | Route gate file | `client/middleware.ts` | `client/proxy.ts` (Next.js 16 naming) | Update docs |
| D-10 | Zod versions | v3 on both tiers | Server ^3.24, client ^4.6 | Decide whether to align |
| D-11 | Schema | 31 planned tables | 54 models; the planned applications, academic tasks, reports, appeals and notifications now exist (`placement_applications` is named `internship_applications`); extra tables for capacity criteria, placement runs/history, supervisor profiles and assignments, report versions/files, grading and dismissals | Update `DATABASE_SCHEMA_PLAN.md` to the as-built schema |
| D-12 | Temporary non-database data | — | `student` (résumés) and `mentor` (feedback, info requests) keep data in memory; mentor notification read state and supervisor monthly/final-report assessments use JSON files (§7.8) | Track the migration to Prisma |
| D-13 | Real-time hubs and notifications | One real-time manager; one notifications module | Three SSE hubs (mentor chat, supervisor chat, supervisor notifications); each role module serves its own notifications; a shared `publishNotification` helper exists in `shared/utils/` | Decide on a shared hub and whether to consolidate notifications into the planned module |
| D-14 | Email delivery | SMTP onboarding / reset emails / notifications | No email sender; provisioning returns the temporary password | Track the email service (Phase 1) |
| D-15 | Session revocation on deactivation (AUTH-FR-05) | Delete all sessions of the user | Sessions are not deleted, but `authenticateSession` rejects `INACTIVE` users on the next request, so access ends immediately | Confirm this satisfies AUTH-FR-05, or add explicit revocation |
| D-16 | CR placement history and notifications (CR-FR-04) | Finalizing a placement run records `placement_histories` and `company_placement_notifications` | `recordFinalizedCompanyPlacements` is called after the `return` in `placement-runs.service.ts`, so it never runs (CI ESLint `no-unreachable`, `no-unassigned-vars`) | Fix in a code PR by the `department-head` owners |

---

## 17. Open Items

These come from the SRS TBD list and the approved phase plan (SRS §2.9). They are not new design proposals.

1. Sign-off on SRS TBD-01…06 (D-1 and D-2 above cover TBD-03).
2. Shared notifications module, as listed in `ARCHITECTURE.md` §3, consolidating the per-role notification endpoints and consuming domain events such as `supervisorAttendanceEventBus` (D-13); email delivery (D-14).
3. CR placement history and notifications on placement-run finalization (D-16).
4. Persisting the remaining non-database data: student résumés, mentor feedback and info requests, mentor notification read state, supervisor monthly and final-report assessments (D-12).
5. Production file storage (`TECH_STACK.md`: local disk in dev, S3 in prod), including the JSON stores under `uploads/` and `data/`.
6. Enforcing the intended opportunity status transitions (§13.1) on the older DH status endpoint `PATCH /companies/:companyId/opportunities/:id/status` (the CR portal path already enforces them), as is already done for tasks, visits, placement runs and appeals.

Items resolved since the previous baseline (`ecb0296`): CR portal with supervisor provisioning (AUTH-FR-04) and assignment (CR-FR-06); DH placement runs and manual placement (FR-DH-04) with persisted applications; student weekly/final reports with editing and resubmission; supervisor final report UI; grade consolidation and publication; appeals.

---

## Appendix A: API Endpoint Catalogue

All paths are under `/api`. Guards are listed at router level in §8.9.

| Router | Endpoints |
| :--- | :--- |
| `/auth/*` | Better Auth (sign-in, get-session, sign-out, change-password; sign-up blocked) |
| `/portal-auth` | `POST /login` · `POST /logout` · `GET /me` · `POST /change-password` |
| `/users` | `POST /students` · `POST /mentors` · `POST /companies` |
| `/department-head` | `GET /application-cycle` · `PUT /application-cycle` · `GET /reports/overview` · `GET /reports/submissions` · `GET /reports/submissions/mentor/archive` · `GET /reports/submissions/mentor/:reportId/file` · `GET /reports` · `GET /notifications` · `PATCH /notifications/read-all` · `PATCH /notifications/:notificationId/read` · `GET /appeals/overview` · `GET /appeals` · `GET /appeals/:appealId/evidence` · `PATCH /appeals/:appealId/review` · `GET /appeals/:appealId` · `GET /students` · `GET /students/:studentId` · `PATCH /students/:studentId/status` · `GET /students/:studentId/placement-options` · `POST /students/:studentId/placement` · `DELETE /students/:studentId/placement` · `POST /students/:studentId/mentor-assignment` · `POST /students/:studentId/mentor-assignment/reassign` · `GET /mentors` · `GET /mentors/available` · `GET /mentors/overview` · `GET /mentors/workload` · `PATCH /mentors/:mentorId/status` · `PATCH /mentors/:mentorId/capacity` · `GET /mentors/:mentorId` · `GET /mentors/:mentorId/assigned-students` · `GET /companies` · `GET /companies/:companyId` · `PATCH /companies/:companyId` · `PATCH /companies/:companyId/status` · `GET /defense-committee/members` · `POST /defense-committee/members` · `PATCH /defense-committee/members/:userId/lifecycle` · `GET /defense-rooms` · `POST /defense-rooms` · `PUT /defense-rooms/:roomId/panel` · `POST /defense-schedules` · `GET /defense-rubric` · `POST /defense-rubric` · `PATCH /defense-rubric/:criterionId` · `GET /defense-scores` · `PATCH /defense-scores/:evaluationId/unlock` · `GET /attendance/report-summary` · `GET /attendance/monthly-roster` · `GET /attendance/students/:studentId/summary` · `GET /attendance/:attendanceId` · `GET /attendance` |
| `/department-head/placements` | `GET /students` · `GET /students/:studentIdentifier` · `GET /opportunities` · `GET /opportunities/:capacityId` · `GET /records` · `GET /records/:placementId` · `GET /applications` · `GET /application-years` · `GET /applications/summary` · `GET /applications/by-student` · `GET /applications/:applicationId` · `GET /runs` · `POST /runs` · `GET /runs/:runId` · `DELETE /runs/:runId` · `POST /runs/:runId/reverse-finalization` · `POST /runs/:runId/match` · `PATCH /runs/:runId/status` · `PATCH /runs/:runId/review` |
| `/companies` (`companies` module) | `GET /me/onboarding-status` · `GET /me` · `POST /me/complete-profile` · `PATCH /me` · `GET /me/verification-status` · `GET /me/internship-access` · `GET /me/reports` · `GET /me/settings` · `PATCH /me/settings` · `POST /me/capacities` · `GET /me/capacities` · `GET /me/capacities/:capacityId` · `PATCH /me/capacities/:capacityId` · `DELETE /me/capacities/:capacityId` · `POST /me/capacities/:capacityId/submit` · `POST /me/capacities/:capacityId/resubmit` · `GET /me/capacities/:capacityId/history` · `GET /me/capacities/:capacityId/criteria` · `PUT /me/capacities/:capacityId/criteria/academic` · `POST /me/capacities/:capacityId/criteria/skills` · `PATCH /me/capacities/:capacityId/criteria/skills/:skillId` · `DELETE /me/capacities/:capacityId/criteria/skills/:skillId` · `POST /me/capacities/:capacityId/criteria/certifications` · `PATCH /me/capacities/:capacityId/criteria/certifications/:certificationId` · `DELETE /me/capacities/:capacityId/criteria/certifications/:certificationId` · `POST /me/capacities/:capacityId/criteria/courses` · `PATCH /me/capacities/:capacityId/criteria/courses/:courseId` · `DELETE /me/capacities/:capacityId/criteria/courses/:courseId` · `PUT /me/capacities/:capacityId/criteria/work-modality` · `PUT /me/capacities/:capacityId/criteria/allocation-preference` · `GET /me/placements` · `GET /me/placements/:placementId` · `GET /me/placements/:placementId/history` · `GET /me/placements/:placementId/letter` · `GET /me/placements/:placementId/letter/download` · `GET /me/notifications` · `PATCH /me/notifications/read-all` · `PATCH /me/notifications/:notificationId/read` · `POST /me/supervisors` · `GET /me/supervisors` · `GET /me/supervisors/:supervisorId` · `PATCH /me/supervisors/:supervisorId` · `PATCH /me/supervisors/:supervisorId/deactivate` · `PATCH /me/supervisors/:supervisorId/reactivate` · `POST /me/assignments` · `POST /me/assignments/group` · `GET /me/assignments` · `GET /me/assignments/history` · `GET /me/assignments/by-supervisor/:supervisorId` · `GET /me/assignments/by-student/:studentId` · `PATCH /me/assignments/:placementId/reassign` · `GET /approved-capacities` · `GET /approved-capacities/:capacityId/criteria` · `GET /capacities/pending` · `GET /capacities` · `PATCH /capacities/:capacityId/review` · `GET /capacities/:capacityId/criteria` · `PATCH /capacities/:capacityId/criteria/allocation-policy` · `GET /` · `POST /:companyId/representatives` · `POST /:companyId/representatives/:userId/resend-invitation` · `PATCH /:companyId/partnership` · `GET /:companyId` |
| `/companies` (opportunities, `department-head` module) | `GET /:companyId/opportunities` · `POST /:companyId/opportunities` · `GET /:companyId/opportunities/:opportunityId` · `PATCH /:companyId/opportunities/:opportunityId` · `PATCH /:companyId/opportunities/:opportunityId/status` |
| `/student` | `GET /companies/filters` · `GET /companies` · `GET /companies/:capacityId` · `GET /companies/:capacityId/criteria` · `POST /resumes` · `GET /resumes/:resumeId` · `POST /documents` · `GET /documents/:documentId` · `GET /eligibility` · `GET /applications` · `GET /applications/:applicationId` · `POST /applications` · `PATCH /applications/:applicationId/withdraw` · `GET /placement` · `GET /placement/mentor` · `GET /placement/supervisor` · `GET /placement/run-status` · `GET /placement/assignment-letter` · `GET /placements/:placementId` · `GET /placements/:placementId/assignment-letter` · `GET /tasks` · `GET /tasks/:taskId` · `PATCH /tasks/:taskId/progress` · `GET /reports/context` · `POST /reports/weekly-template-pdf` · `POST /report-files` · `GET /report-files/:fileId` · `GET /reports` · `GET /reports/:reportId` · `POST /reports` · `PATCH /reports/:reportId` · `PATCH /reports/:reportId/resubmit` · `GET /feedback` · `GET /dashboard` · `GET /schedule/milestones` · `GET /schedule` · `GET /schedule/:scheduleId` · `GET /grades` · `GET /grades/evaluations` · `GET /grades/evaluations/:evaluationId` · `GET /grades/departmental` · `GET /grades/departmental/:gradeId` · `POST /appeals/evidence` · `GET /appeals/evidence/:fileId` · `GET /appeals` · `POST /appeals` · `GET /appeals/:appealId` · `PATCH /appeals/:appealId` · `DELETE /appeals/:appealId` · `GET /notifications` · `GET /notifications/unread-count` · `PATCH /notifications/read-all` · `PATCH /notifications/:notificationId/read` · `DELETE /notifications` · `DELETE /notifications/:notificationId` |
| `/mentor` | `GET /dashboard` · `GET /dashboard/assigned-students-count` · `GET /dashboard/pending-reports-count` · `GET /dashboard/next-visit` · `GET /visits/upcoming` · `GET /progress` · `GET /progress/:studentId` · `POST /progress/:studentId/feedback` · `POST /progress/:studentId/info-request` · `GET /visits` · `GET /visits/students` · `POST /visits` · `PATCH /visits/:visitId` · `PATCH /visits/:visitId/complete` · `GET /messages/stream` · `GET /messages/contacts` · `POST /messages/presence` · `POST /messages/conversations` · `GET /messages/conversations/:conversationId/messages` · `POST /messages/conversations/:conversationId/messages` · `POST /messages/conversations/:conversationId/typing` · `PATCH /messages/:messageId` · `POST /messages/:messageId/delete` · `POST /messages/:messageId/forward` · `POST /messages/upload` · `GET /messages/attachments/:fileName` · `GET /attendance` · `GET /reports` · `POST /reports/:reportId/comments` · `PATCH /reports/:reportId/review` · `PATCH /reports/:reportId/final-action` · `GET /reports/:reportId/pdf` · `GET /notifications` · `PATCH /notifications/read-all` · `PATCH /notifications/:notificationId/read` · `GET /defense-schedule` |
| `/grading` | `GET /weights` · `PUT /weights` · `GET /mentor/evaluations` · `PUT /mentor/evaluations/:placementId` · `GET /departmental` · `POST /departmental/:placementId/calculate` · `PATCH /departmental/:gradeId/publish` · `PATCH /departmental/:gradeId/unpublish` |
| `/supervisor` (portal) | `GET /dashboard` · `GET /dashboard/assigned-students-count` · `GET /dashboard/pending-task-reviews-count` · `GET /dashboard/absence-warnings` · `GET /dashboard/upcoming-visits` · `GET /dashboard/unread-messages-count` · `GET /students` · `GET /students/:studentId` · `GET /students/:studentId/attendance-summary` · `POST /tasks/attachments` · `GET /tasks/projects` · `GET /tasks` · `POST /tasks` · `GET /tasks/:taskId` · `PATCH /tasks/:taskId` · `PATCH /tasks/:taskId/cancel` · `DELETE /tasks/:taskId` · `PATCH /tasks/:taskId/review` · `GET /evaluations` · `GET /evaluations/:studentId` · `PATCH /evaluations/:studentId/draft` · `POST /evaluations/:studentId/submit` · `PATCH /evaluations/:studentId/monthly/:monthNumber/draft` · `POST /evaluations/:studentId/monthly/:monthNumber/submit` · `GET /final-reports` · `GET /final-reports/:studentId` · `PATCH /final-reports/:studentId/draft` · `POST /final-reports/:studentId/submit` · `GET /attendance` · `GET /attendance/sheet` · `GET /attendance/monthly-sheet` · `GET /attendance/monthly-matrix` · `GET /attendance/summaries` · `POST /attendance` · `PATCH /attendance/:attendanceId` · `GET /visits` · `PATCH /visits/:visitId/respond` · `GET /messages/stream` · `GET /messages/contacts` · `POST /messages/presence` · `POST /messages/conversations` · `GET /messages/conversations/:conversationId/messages` · `POST /messages/conversations/:conversationId/messages` · `POST /messages/conversations/:conversationId/typing` · `PATCH /messages/:messageId` · `POST /messages/:messageId/delete` · `POST /messages/:messageId/forward` · `POST /messages/upload` · `GET /notifications/stream` · `GET /notifications/unread-count` · `GET /notifications` · `POST /notifications/read-all` · `PATCH /notifications/:notificationId/read` |
| `/supervisor` (cross-role) | `GET /attachments/:attachmentId` · `GET /messages/attachments/:fileName` · `GET /mentor/students/:studentId/progress` · `GET /department-head/attendance/flagged` · `POST /student/tasks/attachments` · `GET /student/tasks` · `POST /student/tasks/:taskId/submissions` · `GET /student/evaluation` · `GET /student/attendance` |
| `/defense-committee` | `GET /access` · `GET /rooms` · `GET /schedules` · `GET /schedules/:scheduleId/deliverables` · `PATCH /schedules/:scheduleId/attendance` · `GET /rubric` · `PUT /schedules/:scheduleId/evaluation` |
| `/health` | `GET /health` |
