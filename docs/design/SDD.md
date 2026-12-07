# Software Design Description (SDD)

## Software Engineering Internship Management System (SEIMS)

| | |
| :--- | :--- |
| **Institution** | Debre Birhan University, College of Computing, Department of Software Engineering |
| **Course** | Component Design (Group 3) |
| **Deliverable** | `docs/design/SDD.md` (Issue #682, parent #681) |
| **Companion documents** | [`UML_DIAGRAMS.md`](./UML_DIAGRAMS.md) (#683) · [`ARCHITECTURE_DIAGRAMS.md`](./ARCHITECTURE_DIAGRAMS.md) (#684) · [`../requirements/SRS.md`](../requirements/SRS.md) (#678) |
| **Design baseline** | `develop` branch, commit `ecb0296` (2026-12-07) |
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
| **Partial** | Present, but uses temporary in-memory data or lacks part of the SRS scope |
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
| `DEPARTMENT_HEAD` | INSIDER | `/department-head` | Provision users and companies, manage mentors and assignments, approve opportunities, set up defense, review/unlock scores, view flagged attendance |
| `STUDENT` | INSIDER | `/student` | Browse opportunities, apply, view placement and letter, submit workplace task work |
| `MENTOR` | INSIDER | `/mentor` | Dashboard, student progress, supervision visits, chat; may sit on defense panels |
| `DEFENSE_COMMITTEE` | INSIDER | `/defense-committee` | Assigned rooms and candidates, attendance, rubric scoring (time-boxed access) |
| `COMPANY_REP` | OUTSIDER | `/company-rep` | Opportunities API for own company; portal UI is a placeholder |
| `SUPERVISOR` | OUTSIDER | `/supervisor` | Tasks, reviews, scores, attendance, weighted evaluation, visit responses, chat |

### 2.3 Implementation Status Summary

| SRS function group (SRS §2.2) | Status |
| :--- | :--- |
| 1. Closed identity & access management | Implemented (DH provisioning, login, forced password change); CR provisioning and email-based reset Planned |
| 2. Industry partnership & capacity management | Implemented (DH side + CR API); CR portal UI Planned |
| 3. Placement & role assignment | Mentor assignment Implemented; student applications Partial; DH placement assignment and CR supervisor assignment Planned |
| 4. Monitoring, tasks & attendance | Workplace tasks and attendance Implemented; student reports Planned |
| 5. Supervision & communication | Visits and chat Implemented; notifications Planned |
| 6. Defense, evaluation & appeals | Defense setup and evaluation Implemented; grade publication and appeals Planned |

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
5. The API runs as a **single instance**: SSE hubs, presence, the login rate limiter and temporary stores are held in process memory.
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
| Closed onboarding (SRS §3.7 rule 1) | Better Auth sign-up blocked by hook; provisioning only in the `users` module behind the DH role |
| Role-scoped data (SRS §3.3.3) | Router-level guards + ownership checks inside services |
| Lifecycle rules (SRS §3.7) | State/Strategy policy objects, status enums, lock flags (`isFinalized`, `EvaluationStatus.SUBMITTED`) |
| Server-side calculations (SRS §3.3.1) | Supervisor evaluation and attendance policies run in the API |
| Auditability (SRS §2.7) | `createdById`, `assignedById`, `approvedById`, `registeredById`, `reviewedById`; `INACTIVE` instead of delete |
| Real-time updates (SRS §2.1.4) | SSE streams for chat (as built); notifications module planned |

### 4.3 Quality Goals

| Priority | Quality attribute | Design response |
| :--- | :--- | :--- |
| P0 | Security & integrity | Layered guards on every protected route; HttpOnly session cookies; Zod validation; locked finalized records |
| P0 | Correctness | Pure policy objects for grading and attendance, with unit tests (`attendance.policy.test.ts`, `visit.state.test.ts`) |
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
| `(dashboard)/department-head` | `/`, `register`, `students[/:id]`, `mentors[/:id]`, `companies[/:id[/opportunities/new\|/:opportunityId]]`, `defense` | DH workspace |
| `(dashboard)/student` | `/`, `companies`, `placement` | Student workspace |
| `(dashboard)/mentor` | `/`, `students[/:id]`, `visits`, `messages` | Mentor workspace |
| `(dashboard)/supervisor` | `/`, `students[/:id]`, `tasks[/create\|/:id]`, `evaluations[/:studentId]`, `attendance`, `visits`, `messages` | Supervisor workspace |
| `(dashboard)/defense-committee` | `/`, `schedule`, `candidates`, `evaluations[/:scheduleId]` | Panel workspace (DC and assigned mentors) |
| `(dashboard)/company-rep` | `/` | Placeholder |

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

Implemented slices: `auth`, `department-head`, `student`, `mentor`, `supervisor`, `defense-committee`. The per-feature folders from `ARCHITECTURE.md` (`appeals`, `attendance`, `companies`, `defense`, `notifications`, `placements`, `reports`, `tasks`, `users`) exist as empty placeholders.

### 5.7 State, Data Fetching & Forms

| Concern | As-built design |
| :--- | :--- |
| Server state | Custom hooks using `useState` / `useEffect` / `useCallback`; each exposes `isLoading`, `error`, data, pagination and `refresh()` |
| Session state | `useSession()` from `lib/auth-client.ts` |
| API calls | `apiClient<T>(endpoint, options)` in `lib/api-client.ts`: prefixes `NEXT_PUBLIC_API_URL` + `/api`, sends JSON with `credentials: 'include'`, throws `Error(error.message)` on non-2xx |
| Binary uploads | Feature API functions send the raw file body with an `x-file-name` header |
| Real-time | `EventSource` on `/api/mentor/messages/stream` or `/api/supervisor/messages/stream` |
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
| `/api/department-head` | `departmentHeadRoutes` | `department-head` |
| `/api/companies` | `companyCapacityRoutes` | `department-head` (opportunities) |
| `/api/mentor` | `mentorRoutes` | `mentor` |
| `/api/supervisor` | `supervisorRoutes` | `supervisor` |
| `/api/defense-committee` | `defenseCommitteeRoutes` | `defense-committee` |
| `/api/student` | `studentRoutes` | `student` |
| `/api/health` | inline | `app.ts` |

`routes.ts` contains commented placeholders for the planned `/placements`, `/reports`, `/tasks`, `/attendance`, `/defense`, `/appeals` and `/notifications` routers.

### 6.3 Module Anatomy

**Standard module** (`auth`, `users`, `defense-committee`, `mentor`):

```text
<module>.routes.ts      Router: guards + validate() + handler per endpoint
<module>.controller.ts  Reads req.user / params / body, calls the service, returns ApiResponse
<module>.service.ts     Business rules and Prisma queries; throws AppError
<module>.validation.ts  Zod schemas and inferred DTO types
<module>.types.ts       DTOs and result types
index.ts                Public boundary (exports the router and public types)
```

**Folder-per-layer module** (`department-head`, `student`): the same layers split into `routes/`, `controllers/`, `services/`, `validations/`, `types/`.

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
| Storage | `server/uploads/supervisor/` (task briefs, submissions, chat) and `uploads/mentor-chat/`; sanitized names with generated IDs. Student résumés/documents are held in the student module's in-memory store |
| Download | Guarded `GET …/attachments/:id` routes stream the file after role and ownership checks |
| Generated documents | The official assignment letter is generated as a PDF by `student/services/placement.service.ts` |

### 6.7 Real-time (SSE)

`mentor/mentor-chat.realtime.ts` and `supervisor/domain/chat.realtime.ts` each keep an in-memory map of user ID → open SSE responses and a presence map. Opening `GET …/messages/stream` registers the response; a `ping` heartbeat is sent every 20 s and marks the user online for 45 s. Services call `emitSseEvent(userId, event, payload)` after a database write. Event types are listed in §10.5.

### 6.8 Testing

Tests use Node's built-in `node:test` runner through `tsx`: integration tests per module (`auth`, `users`, `department-head`, `student`, `mentor`, `defense-committee`) and unit tests for pure rules (`attendance.policy.test.ts`, `visit.state.test.ts`, `company-access.middleware.test.ts`, `department-head.validation.test.ts`).

---

## 7. Database Architecture (PostgreSQL & Prisma)

### 7.1 Overview

| Aspect | Design |
| :--- | :--- |
| DBMS | PostgreSQL 15+ / 16 (`provider = "postgresql"`) |
| Access | Prisma Client only, through the `config/prisma.ts` singleton (Better Auth uses the same client via `prismaAdapter`) |
| Schema source of truth | `server/prisma/schema.prisma` |
| Size | 26 models, 22 enums, snake_case tables via `@@map` |
| Keys | `String @id @default(cuid())` on all models |
| Timestamps | `createdAt @default(now())`, `updatedAt @updatedAt` on domain models; `@db.Date` for attendance days |
| Migrations | 15 versioned migrations (`prisma migrate`) |
| Seeding | `prisma/seed.ts` creates the first Department Head if absent |

### 7.2 Schema Domains

| Domain | Tables | Written mainly by |
| :--- | :--- | :--- |
| Identity & auth | `users`, `sessions`, `accounts`, `verifications` | Better Auth, `users`, `auth`, `department-head` |
| Profiles | `student_profiles`, `mentor_profiles` | `users`, `department-head` |
| Organisation | `companies`, `company_capacities` | `users` (company creation), `department-head` |
| Placement & mentoring | `placements`, `student_mentor_assignments` | `department-head` (assignments); placement creation Planned |
| Workplace tasks | `supervisor_projects`, `supervisor_tasks`, `task_submissions`, `task_evaluations` | `supervisor` |
| Monitoring | `attendances`, `supervisor_evaluations`, `supervisor_final_reports`, `supervision_visits` | `supervisor`, `mentor` |
| Messaging | `conversations`, `direct_messages` | `mentor`, `supervisor` |
| Defense | `defense_rooms`, `defense_panel_members`, `defense_schedules`, `defense_rubric_criteria`, `defense_evaluations`, `defense_evaluation_scores` | `department-head`, `defense-committee` |
| *Planned* | `placement_applications`, academic `tasks`, `reports`, `report_comments`, `appeals`, `notifications` | — |

`Placement` is the central aggregate: tasks, attendance, evaluations, the final report, visits and conversations all reference `placementId`. Full class and ER diagrams are in [`UML_DIAGRAMS.md` §2 and §6](./UML_DIAGRAMS.md).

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
| `20261203160531_company_registration_details` | Company registration fields |
| `20261205150000_add_company_capacities` | Internship opportunities |
| `20261205190000_add_placements`, `20261205190726_add_mentor_capacity_settings` | Placements, mentor capacity |
| `20261206064816_add_supervisor_and_placement_models` | Supervisor tasks, submissions, attendance, evaluations, visits, messaging |
| `20261206100000_update_internship_opportunity_fields`, `20261206115056_add_student_cgpa` | Opportunity fields, CGPA |
| `20261206150300_add_student_mentor_assignments` | Mentor assignment history |
| `20261206170558_add_custom_evaluation_weights_and_project_score`, `20261206183437_add_component_direct_scores` | Weighted supervisor evaluation |
| `20261206233401_add_defense_committee_models` | Defense rooms, panel, schedules, rubric, evaluations |

### 7.8 Temporary In-memory Data

Until their Prisma models exist, two modules hold some data in process memory (lost on restart):

| Module | In-memory data | Persisted equivalent (planned) |
| :--- | :--- | :--- |
| `student` (`services/student-store.ts`) | Opportunity listings shown to students, applications, placements read by the student, uploaded résumés/documents | `company_capacities` (exists), `placement_applications`, `placements` (exists) |
| `mentor` (`mentor-progress.store.ts`) | Student progress reports, mentor feedback, info requests | `reports`, `report_comments` |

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

`POST /api/users/{students|mentors|companies}` (DH only) → uniqueness check (409) → `hashPassword()` (from `better-auth/crypto`) on a temporary password → one transaction creating `User` (`PENDING_PASSWORD_CHANGE`, `createdById`), `Account` and profile (or `Company` + representative `User` linked by `companyId`) → 201 with the temporary password. The DH also creates defense committee members with an optional access expiry. Supervisor provisioning by the CR (AUTH-FR-04) is Planned.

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
| `/api/department-head` | ✓ | | | | | | — |
| `/api/companies/:id/opportunities` (CRUD) | ✓ | | | | ✓ own company | | — |
| `/api/companies/:id/opportunities/:id/status` | ✓ | | | | | | INSIDER |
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
| Unauthorized registration | Sign-up hook blocked; provisioning restricted to DH |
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
| `department-head` | Student/mentor oversight, mentor capacity and assignment, company management, opportunity approval, defense setup, score review/unlock | `student_mentor_assignments`, `mentor_profiles` (capacity), `companies` (status), `company_capacities`, `users` (DC members), `defense_rooms`, `defense_panel_members`, `defense_schedules`, `defense_rubric_criteria`, `defense_evaluations.isFinalized` (unlock) | `users`, profiles, `placements`, `defense_evaluations` | Implemented |
| `student` | Opportunities, eligibility, documents, applications, placement view, assignment letter | In-memory store | `student_profiles`, `companies`, `users` (mentor, supervisor) | Partial |
| `mentor` | Dashboard, progress monitoring, feedback, supervision visits, chat | `supervision_visits`, `conversations`, `direct_messages`; in-memory progress data | `placements` (with related `supervisor_tasks`, `supervisor_evaluations`), `users` | Partial |
| `supervisor` | Workplace tasks and projects, submissions, reviews and scores, weighted evaluation, attendance, visit responses, chat; read views for student, mentor and DH | `supervisor_projects`, `supervisor_tasks`, `task_submissions`, `task_evaluations`, `attendances`, `supervisor_evaluations`, `supervision_visits` (response fields), `conversations`, `direct_messages` | `placements`, `users`, `student_profiles`, `companies` | Implemented |
| `defense-committee` | Panel workspace: rooms, candidates, deliverables, attendance, rubric scoring | `defense_schedules.status`, `defense_evaluations`, `defense_evaluation_scores` | `defense_rooms`, `defense_panel_members`, `defense_rubric_criteria`, `student_mentor_assignments` | Implemented |
| `notifications` | In-app and email notifications | — | — | Planned |

### 9.2 Boundary Rules

1. A module exposes only its router and public types through `index.ts` (or its routes file). Verified on `develop`: no module imports another module's internal files.
2. Modules share data **only through database tables and foreign keys**, never through each other's services.
3. A screen that needs another role's data is served by the **owning** module through a separately guarded route. Examples: `supervisor` serves `/student/tasks`, `/mentor/students/:id/progress` and `/department-head/attendance/flagged`.
4. Cross-cutting concerns (auth, RBAC, validation, errors, envelopes, constants) live only in the shared kernel. The kernel never imports a module.
5. Domain events leave a module through an event bus (`supervisorAttendanceEventBus`), not by calling another module.

### 9.3 Inter-module Dependencies (through data)

```mermaid
flowchart LR
    USERS["users"] -->|"creates users, profiles, companies"| T_U[("users / profiles / companies")]
    DH["department-head"] -->|"assignments, capacities,<br/>defense setup"| T_D[("student_mentor_assignments<br/>company_capacities<br/>defense_*")]
    T_U --> DH
    T_U --> STU["student"]
    T_P[("placements")] --> MEN["mentor"]
    T_P --> SUP["supervisor"]
    T_P --> STU
    SUP -->|"tasks, attendance,<br/>evaluations"| T_W[("supervisor_tasks<br/>attendances<br/>supervisor_evaluations")]
    T_W --> MEN
    MEN -->|"schedules"| T_V[("supervision_visits")]
    SUP -->|"responds"| T_V
    MEN <-->|"conversations / messages"| T_C[("conversations<br/>direct_messages")]
    SUP <--> T_C
    T_D --> DCM["defense-committee"]
    DCM -->|"evaluations"| T_E[("defense_evaluations")]
    T_E --> DH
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

Flow: the client opens an `EventSource` → the module registers the response in its hub → a service writes to the database → it calls `emitSseEvent` for the sender and the recipient → connected clients update their view. Each module pushes only to streams opened through that module (see D-13). Sequence: [`UML_DIAGRAMS.md` §3.10](./UML_DIAGRAMS.md#310-real-time-direct-messaging-over-sse-fr-mn-8x-fr-sp-9x).

### 10.6 Lifecycle Data Flow Across Modules

```mermaid
flowchart LR
    A["users:<br/>DH provisions company + CR,<br/>students, mentors"] --> B["department-head:<br/>opportunity created / approved"]
    B --> C["student:<br/>browse & apply"]
    A --> D["department-head:<br/>mentor assigned"]
    C -.-> E["placement created<br/>(Planned endpoint)"]
    D --> E
    E --> F["supervisor:<br/>tasks · submissions · scores<br/>attendance · evaluation"]
    E --> G["mentor:<br/>progress · visits · chat"]
    F --> G
    F -->|"absence events"| H["department-head:<br/>flagged attendance"]
    F --> I["department-head:<br/>defense rooms, panel, schedule"]
    I --> J["defense-committee:<br/>attendance · rubric scores"]
    J --> K["department-head:<br/>score review / unlock"]
    K -.-> L["grade consolidation<br/>& publication (Planned)"]
```

---

## 11. Architectural & Technical Design Decisions

Each decision below is already implemented or documented as approved; the approval source is given. None is introduced by this SDD.

| ADR | Decision | Alternatives considered | Justification | Approval source |
| :--- | :--- | :--- | :--- | :--- |
| ADR-01 | Decoupled modular monolith with vertical slices | Microservices; layering by file type | One team, one DB, simple deployment; slices give clear ownership and fewer merge conflicts for 10 developers | `ARCHITECTURE.md` §1 |
| ADR-02 | Separate Next.js client and Express API | Next.js API routes only | Clear tier separation; backend usable on its own; team split by tier | `ARCHITECTURE.md`, `TECH_STACK.md` §1 |
| ADR-03 | Backend modules organized per role (`department-head`, `student`, `mentor`, `supervisor`, `defense-committee`) plus `auth` and `users` | Per-feature modules (`companies`, `placements`, …) | Matches how work was assigned (one sub-team per role); still vertical and isolated | As built on `develop` (see D-3 for the doc update) |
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

`SAVE_DRAFT` → `DRAFT`. `PUBLISH` → `SUBMITTED` by a CR, or `APPROVED` directly by the DH. The DH changes status through `PATCH …/status` (DH + INSIDER), which records `approvedById`/`approvedAt` and uses optimistic concurrency. Only `ACTIVE` partner companies accept new opportunities. Capacity cannot be reduced below already allocated slots.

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
| Provisioning by CR | AUTH-FR-04, CR-FR-05 | — | — | Planned |
| Activate / deactivate | AUTH-FR-05, FR-DH-10 | `department-head` (company status, DC lifecycle) | `department-head` | Partial |
| Mentor management & assignment | FR-DH-05, FR-DH-08 | `department-head` | `department-head/mentors`, `students` | Implemented |
| Partnerships & opportunities | FR-DH-11, CR-FR-01…03 | `department-head` | `department-head/companies` | Implemented (DH); CR UI Planned |
| Student opportunities & applications | FR-ST-05…07 | `student` | `student/companies` | Partial (in-memory) |
| Placement & letter | FR-DH-04, FR-ST-08…10, CR-FR-04 | `student` (read) | `student/placement` | Partial (no placement-creation endpoint) |
| Supervisor assignment by CR | CR-FR-06 | — | — | Planned |
| Workplace tasks & scoring | FR-SP 3.x, FR-ST-11, 14 | `supervisor` | `supervisor/tasks` | Implemented |
| Supervisor evaluation | FR-SP 4.x | `supervisor` | `supervisor/evaluations` | Implemented |
| Attendance | FR-SP 5.x, FR-MN 5.x, FR-DH-09 | `supervisor` | `supervisor/attendance` | Implemented |
| Supervisor final report | FR-SP 6.x | Schema only | — | Planned |
| Student reports | FR-ST-12, 13, FR-MN 4.x | `mentor` (in-memory) | — | Planned / Partial |
| Supervision visits | FR-MN 7.x, FR-SP 8.x | `mentor`, `supervisor` | `mentor/visits`, `supervisor/visits` | Implemented |
| Direct messaging | FR-MN 8.x, FR-SP 9.x | `mentor`, `supervisor` | `mentor/messages`, `supervisor/messages` | Implemented |
| Notifications | FR-ST-19, FR-MN 9.x, FR-SP 10.x | — | — | Planned |
| Defense setup | FR-DH-06, 07 | `department-head` | `department-head/defense` | Implemented |
| Defense evaluation | DC-FR-01…06 | `defense-committee` | `defense-committee/*` | Implemented |
| Grades & appeals | FR-ST-16, 17 | — | — | Planned |

---

## 16. Consistency Review: Documentation vs. Implementation

The table lists every point where a planning document differs from the code on `develop`. This SDD documents the code; **it does not decide these items**. For each one, the team either updates the planning document or changes the code through the normal issue/PR process.

| # | Topic | Planning document | Code on `develop` | Decision needed |
| :-: | :--- | :--- | :--- | :--- |
| D-1 | Auth mechanism (SRS TBD-03) | `TECH_STACK.md`, `API_CONVENTIONS.md`: JWT bearer + `bcryptjs` | Better Auth DB sessions, HttpOnly cookies (matches the Auth FRS) | Confirm sessions; update `TECH_STACK.md` / `API_CONVENTIONS.md` |
| D-2 | Login routes (SRS TBD-03) | `ARCHITECTURE.md`: `/insider/login`, `/partner/login` | One `/login` page ("Unified Portal"); `/insider/login` redirects to it; one API `POST /portal-auth/login` (matches the Auth FRS) | Confirm the unified login; update `ARCHITECTURE.md` §4 |
| D-3 | Module organisation | Per-feature modules | Per-role modules; per-feature folders are empty placeholders | Confirm the per-role layout; update `ARCHITECTURE.md` §3–5 |
| D-4 | Real-time transport | Socket.io (`config/socket.ts`) | SSE; Socket.io not installed | Confirm SSE, or schedule Socket.io work |
| D-5 | Upload parsing | Multer | `express.raw()` + local disk | Confirm; update `TECH_STACK.md` |
| D-6 | Express version | v4.x | v5.x | Update docs |
| D-7 | Security headers | `helmet` (SRS §3.3.3) | Not installed; CORS + custom rate limiter | Decide: add `helmet` (needs dependency approval) or amend the SRS hardening line |
| D-8 | Client data layer | TanStack Query, Zustand, Axios, TanStack Table, Recharts | `fetch` `apiClient` + React state hooks; those libraries not installed | Confirm the current approach or schedule adoption |
| D-9 | Route gate file | `client/middleware.ts` | `client/proxy.ts` (Next.js 16 naming) | Update docs |
| D-10 | Zod versions | v3 on both tiers | Server ^3.24, client ^4.6 | Decide whether to align |
| D-11 | Schema | 31 planned tables | 26 models; extra `student_mentor_assignments`, `defense_panel_members`; renamed rubric/score tables; missing applications, academic tasks, reports, appeals, notifications | Update `DATABASE_SCHEMA_PLAN.md`; add the missing models in later phases |
| D-12 | Temporary in-memory data | — | `student` and `mentor` keep some data in memory | Track the migration to Prisma |
| D-13 | Real-time hubs | One real-time manager | Separate SSE hubs in `mentor` and `supervisor`; each pushes only to its own streams | Decide on a shared hub (planned notifications module) |
| D-14 | Email delivery | SMTP onboarding / reset emails | No email sender; provisioning returns the temporary password | Track the email service (Phase 1) |
| D-15 | Session revocation on deactivation (AUTH-FR-05) | Delete all sessions of the user | Sessions are not deleted, but `authenticateSession` rejects `INACTIVE` users on the next request, so access ends immediately | Confirm this satisfies AUTH-FR-05, or add explicit revocation |

---

## 17. Open Items

These come from the SRS TBD list and the approved phase plan (SRS §2.9). They are not new design proposals.

1. Sign-off on SRS TBD-01…06 (D-1 and D-2 above cover TBD-03).
2. Notifications module, as listed in `ARCHITECTURE.md` §3, consuming domain events such as `supervisorAttendanceEventBus`.
3. Company Representative portal: supervisor provisioning (AUTH-FR-04) and student-to-supervisor assignment (CR-FR-06).
4. Placement creation by the DH (FR-DH-04) and persistence of student applications.
5. Student weekly/interim/final reports and comments (Phase 1); supervisor final report UI (Phase 2).
6. Grade consolidation and publication (Phase 2); appeals (Phase 3).
7. Production file storage (`TECH_STACK.md`: local disk in dev, S3 in prod).
8. Enforcing the intended opportunity status transitions (§13.1) in a policy object, as is already done for tasks and visits.

---

## Appendix A: API Endpoint Catalogue

All paths are under `/api`. Guards are listed at router level in §8.9.

| Router | Endpoints |
| :--- | :--- |
| `/auth/*` | Better Auth (sign-in, get-session, sign-out, change-password; sign-up blocked) |
| `/portal-auth` | `POST /login` · `POST /logout` · `GET /me` · `POST /change-password` |
| `/users` | `POST /students` · `POST /mentors` · `POST /companies` |
| `/department-head` | `GET /students` · `GET /students/:studentId` · `POST /students/:studentId/mentor-assignment` · `POST /students/:studentId/mentor-assignment/reassign` · `GET /mentors` · `GET /mentors/available` · `GET /mentors/overview` · `GET /mentors/workload` · `PATCH /mentors/:mentorId/capacity` · `GET /mentors/:mentorId` · `GET /mentors/:mentorId/assigned-students` · `GET /companies` · `GET /companies/:companyId` · `PATCH /companies/:companyId` · `PATCH /companies/:companyId/status` · `GET /defense-committee/members` · `POST /defense-committee/members` · `PATCH /defense-committee/members/:userId/lifecycle` · `GET /defense-rooms` · `POST /defense-rooms` · `PUT /defense-rooms/:roomId/panel` · `POST /defense-schedules` · `GET /defense-rubric` · `POST /defense-rubric` · `PATCH /defense-rubric/:criterionId` · `GET /defense-scores` · `PATCH /defense-scores/:evaluationId/unlock` |
| `/companies` | `GET /:companyId/opportunities` · `POST /:companyId/opportunities` · `GET /:companyId/opportunities/:opportunityId` · `PATCH /:companyId/opportunities/:opportunityId` · `PATCH /:companyId/opportunities/:opportunityId/status` |
| `/student` | `GET /companies/filters` · `GET /companies` · `GET /companies/:capacityId` · `POST /resumes` · `GET /resumes/:resumeId` · `POST /documents` · `GET /documents/:documentId` · `GET /eligibility` · `GET /applications` · `GET /applications/:applicationId` · `POST /applications` · `PATCH /applications/:applicationId/withdraw` · `GET /placement` · `GET /placement/assignment-letter` · `GET /placements/:placementId` · `GET /placements/:placementId/assignment-letter` |
| `/mentor` | `GET /dashboard` · `GET /dashboard/assigned-students-count` · `GET /dashboard/pending-reports-count` · `GET /dashboard/next-visit` · `GET /visits/upcoming` · `GET /progress` · `GET /progress/:studentId` · `POST /progress/:studentId/feedback` · `POST /progress/:studentId/info-request` · `GET /visits` · `GET /visits/students` · `POST /visits` · `PATCH /visits/:visitId` · `PATCH /visits/:visitId/complete` · `GET /messages/stream` · `GET /messages/contacts` · `POST /messages/presence` · `POST /messages/conversations` · `GET /messages/conversations/:conversationId/messages` · `POST /messages/conversations/:conversationId/messages` · `POST /messages/conversations/:conversationId/typing` · `PATCH /messages/:messageId` · `POST /messages/:messageId/delete` · `POST /messages/:messageId/forward` · `POST /messages/upload` · `GET /messages/attachments/:fileName` |
| `/supervisor` (portal) | `GET /dashboard` (+ `/assigned-students-count`, `/pending-task-reviews-count`, `/absence-warnings`, `/upcoming-visits`, `/unread-messages-count`) · `GET /students` · `GET /students/:studentId` · `GET /students/:studentId/attendance-summary` · `POST /tasks/attachments` · `GET /tasks/projects` · `GET /tasks` · `POST /tasks` · `GET /tasks/:taskId` · `PATCH /tasks/:taskId` · `PATCH /tasks/:taskId/cancel` · `DELETE /tasks/:taskId` · `PATCH /tasks/:taskId/review` · `PATCH /tasks/:taskId/score` · `GET /evaluations` · `GET /evaluations/:studentId` · `PATCH /evaluations/:studentId/draft` · `POST /evaluations/:studentId/submit` · `GET /attendance` · `GET /attendance/sheet` · `GET /attendance/summaries` · `POST /attendance` · `PATCH /attendance/:attendanceId` · `GET /visits` · `PATCH /visits/:visitId/respond` · `GET /messages/stream` · `GET /messages/contacts` · `POST /messages/presence` · `POST /messages/conversations` · `GET\|POST /messages/conversations/:conversationId/messages` · `POST /messages/conversations/:conversationId/typing` · `PATCH /messages/:messageId` · `POST /messages/:messageId/delete` · `POST /messages/:messageId/forward` · `POST /messages/upload` |
| `/supervisor` (cross-role) | `GET /attachments/:attachmentId` · `GET /messages/attachments/:fileName` · `POST /student/tasks/attachments` · `GET /student/tasks` · `POST /student/tasks/:taskId/submissions` · `GET /student/evaluation` · `GET /student/attendance` · `GET /mentor/students/:studentId/progress` · `GET /department-head/attendance/flagged` |
| `/defense-committee` | `GET /access` · `GET /rooms` · `GET /schedules` · `GET /schedules/:scheduleId/deliverables` · `PATCH /schedules/:scheduleId/attendance` · `GET /rubric` · `PUT /schedules/:scheduleId/evaluation` |
| `/health` | `GET /health` |
