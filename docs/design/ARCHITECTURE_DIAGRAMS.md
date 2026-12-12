# System Architecture & Component Diagrams

## Software Engineering Internship Management System (SEIMS)

**Deliverable:** `docs/design/ARCHITECTURE_DIAGRAMS.md` (Issue #684, parent #681)
**Companion documents:** [`SDD.md`](./SDD.md) (#682), [`UML_DIAGRAMS.md`](./UML_DIAGRAMS.md) (#683), [`../ARCHITECTURE.md`](../ARCHITECTURE.md)
**Design baseline:** `develop` branch, commit `2dde0ca` (2026-12-13)
**Notation:** C4-style context and container views plus UML component and deployment views, drawn in Mermaid. Dashed grey elements are planned and not yet implemented.

---

## Table of Contents

1. [System Context](#1-system-context)
2. [Container View](#2-container-view)
3. [Layered Architecture](#3-layered-architecture)
4. [Backend Component Diagram](#4-backend-component-diagram)
5. [Frontend Component Diagram](#5-frontend-component-diagram)
6. [Request Processing Pipeline](#6-request-processing-pipeline)
7. [Authentication & Session Architecture](#7-authentication--session-architecture)
8. [Real-time Architecture](#8-real-time-architecture)
9. [Data & Storage Architecture](#9-data--storage-architecture)
10. [Deployment Diagram](#10-deployment-diagram)
11. [Module Dependency Rules](#11-module-dependency-rules)
12. [Source Package Structure](#12-source-package-structure)
13. [Backend ↔ Frontend Slice Map](#13-backend--frontend-slice-map)

---

## 1. System Context

Who uses SEIMS and which external systems it touches.

```mermaid
flowchart TB
    DH["Department Head<br/>[Person, INSIDER]<br/>Provisions users, approves capacities,<br/>runs placement, assigns mentors,<br/>runs defense, publishes grades, reviews appeals"]
    ST["Student<br/>[Person, INSIDER]<br/>Applies, submits tasks and reports,<br/>views placement and grades, files appeals"]
    MN["Academic Mentor<br/>[Person, INSIDER]<br/>Monitors progress, reviews reports,<br/>schedules visits, evaluates,<br/>sits on defense panels"]
    DC["Defense Committee<br/>[Person, INSIDER]<br/>Scores candidates on rubric"]
    CR["Company Representative<br/>[Person, OUTSIDER]<br/>Publishes capacities, provisions<br/>supervisors, assigns students"]
    SP["Workplace Supervisor<br/>[Person, OUTSIDER]<br/>Tasks, attendance, evaluation,<br/>final report"]

    SEIMS["SEIMS<br/>[Software System]<br/>Internship lifecycle management"]

    MAIL["Email / SMTP service<br/>[External system, planned]"]
    SIS["DBU SIS / LMS<br/>[External, out of scope v1.0]"]

    DH --> SEIMS
    ST --> SEIMS
    MN --> SEIMS
    DC --> SEIMS
    CR --> SEIMS
    SP --> SEIMS
    SEIMS -.->|"credentials, alerts"| MAIL
    SEIMS ~~~ SIS

    classDef sys fill:#007BB8,color:#fff,stroke:#005a87
    classDef ext fill:#f3f3f3,stroke:#999,stroke-dasharray: 5 5,color:#666
    class SEIMS sys
    class MAIL,SIS ext
```

SEIMS v1.0 does not integrate with the SIS, LMS, HR or exam systems (SRS §1.2).

---

## 2. Container View

The deployable and runtime units and how they communicate.

```mermaid
flowchart LR
    U["User's browser"]

    subgraph Client["Web Client [Container: Next.js 16 / React 19]"]
        NX["App Router pages<br/>(auth) + (dashboard)/role"]
        PX["proxy.ts<br/>session-cookie gate"]
        FS1["features/role<br/>api + hooks + components"]
        LB["lib/apiClient (fetch)<br/>lib/authClient (Better Auth React)"]
    end

    subgraph API["API Server [Container: Node.js 20 + Express 5 + TypeScript]"]
        BA["Better Auth handler<br/>/api/auth/*"]
        RT["REST router /api/*<br/>role & auth modules"]
        SSE["SSE streams<br/>/api/mentor/messages/stream<br/>/api/supervisor/messages/stream<br/>/api/supervisor/notifications/stream"]
        KR["Shared kernel<br/>middleware, errors, envelope"]
    end

    DB[("PostgreSQL 15+/16<br/>[Container: Database]<br/>54 tables via Prisma")]
    FILES[("Upload storage<br/>[Container: File system]<br/>server/uploads/, server/data/")]
    MAIL["SMTP<br/>(planned)"]

    U -->|"HTTPS (pages)"| NX
    U -->|"HTTPS JSON + cookie<br/>credentials: include"| RT
    U -->|"HTTPS sign-in/session"| BA
    U -->|"EventSource"| SSE
    NX --> PX
    NX --> FS1 --> LB
    RT --> KR
    BA -->|"Prisma adapter"| DB
    RT -->|"Prisma Client"| DB
    RT -->|"fs read/write"| FILES
    RT -.-> MAIL

    classDef planned fill:#f3f3f3,stroke:#999,stroke-dasharray: 5 5,color:#666
    class MAIL planned
```

| Container | Technology | Responsibility | Default port |
| :--- | :--- | :--- | :--- |
| Web Client | Next.js 16.4, React 19.3, Tailwind CSS 4, React Hook Form, Zod 4, Better Auth React | Role dashboards and forms; calls the API from the browser | 3000 |
| API Server | Node 20, Express 5, TypeScript 5, Better Auth 1.x, Prisma 6, Zod 3 | REST API, authentication, authorization, business rules, SSE, file I/O | 5000 |
| Database | PostgreSQL 15+/16 | Persistent relational data, ACID transactions | 5432 |
| Upload storage | Local disk (`server/uploads/`, `server/data/`) | Task briefs, task submissions, chat attachments; JSON stores for supervisor monthly/final-report assessments and mentor notification read state (SDD §7.8). Student report files and appeal evidence are stored in PostgreSQL | — |

---

## 3. Layered Architecture

```mermaid
flowchart TB
    subgraph L1["1. Presentation (client/)"]
        direction LR
        L1a["Pages & layouts<br/>app/"]
        L1b["Feature components & hooks<br/>features/role/"]
        L1c["Shared UI<br/>components/ui, layout, feedback, auth"]
        L1d["Clients & types<br/>lib/, types/"]
    end
    subgraph L2["2. API / Interface (server/src)"]
        direction LR
        L2a["app.ts<br/>CORS, Better Auth mount, parsers"]
        L2b["routes.ts + module routers"]
        L2c["Middleware<br/>auth, RBAC, validate, rate limit"]
        L2d["Controllers<br/>HTTP to service, ApiResponse"]
    end
    subgraph L3["3. Application / Domain"]
        direction LR
        L3a["Services<br/>use-case orchestration"]
        L3b["Domain policies<br/>State, Strategy, Observer"]
    end
    subgraph L4["4. Data access"]
        direction LR
        L4a["Repositories (supervisor)"]
        L4b["Prisma Client singleton"]
        L4c["Attachment storage (fs)"]
    end
    subgraph L5["5. Infrastructure"]
        direction LR
        L5a[("PostgreSQL")]
        L5b[("server/uploads")]
    end
    L1 -->|"REST + SSE over HTTPS"| L2
    L2 --> L3
    L3 --> L4
    L4 --> L5
```

Each layer depends only on the layer below it. Errors travel upward as `AppError` and are turned into envelopes by `errorHandler` in layer 2.

---

## 4. Backend Component Diagram

UML component view of `server/src`. Each module provides a REST interface (◯, its mount path) and requires the shared kernel. Every implemented module queries the database through `config/prisma`; `auth` also calls the Better Auth API in `lib/auth`.

```mermaid
flowchart TB
    subgraph APP["«subsystem» Express application"]
        direction LR
        SERVER["«component» server.ts"] --> APPTS["«component» app.ts"] --> ROUTES["«component» routes.ts"]
    end

    subgraph MODULES["«subsystem» Modules (each provides a REST interface)"]
        direction LR
        M_AUTH["«component» auth<br/>◯ /api/portal-auth"]
        M_USERS["«component» users<br/>◯ /api/users"]
        M_DH["«component» department-head<br/>◯ /api/department-head<br/>◯ /api/department-head/placements<br/>◯ /api/companies/:id/opportunities"]
        M_CO["«component» companies<br/>◯ /api/companies (CR portal,<br/>capacity review)"]
        M_ST["«component» student<br/>◯ /api/student"]
        M_MN["«component» mentor<br/>◯ /api/mentor"]
        M_SP["«component» supervisor<br/>◯ /api/supervisor"]
        M_DC["«component» defense-committee<br/>◯ /api/defense-committee"]
        M_GR["«component» grading<br/>◯ /api/grading"]
    end

    subgraph PLANNED["«subsystem» Planned modules"]
        direction LR
        M_NOT["«component» notifications<br/>(shared hub + email)"]
    end

    subgraph KERNEL["«subsystem» Shared kernel"]
        direction LR
        MW["«component» shared/middleware<br/>authenticateSession · requireActiveAccount<br/>requireRole · requirePortal · requireCompanyAccess<br/>validate · loginRateLimiter · errorHandler"]
        UT["«component» shared/utils<br/>AppError · ApiResponse<br/>publishNotification · application cycle"]
        CONST["«component» shared/constants<br/>ROLES · PORTAL_TYPES · USER_STATUSES"]
        AUTHLIB["«component» lib/auth<br/>Better Auth"]
        PRISMA["«component» config/prisma"]
        ENV["«component» config/env"]
    end

    DB[("PostgreSQL")]
    FS[("server/uploads")]

    ROUTES -->|"mounts /api/*"| MODULES
    APPTS -->|"/api/auth/*"| AUTHLIB
    MODULES -->|"uses"| KERNEL
    M_SP -->|"attachments, chat files,<br/>JSON assessments"| FS
    M_MN -->|"chat files"| FS
    M_CO -->|"index.ts: provision supervisor"| M_USERS
    M_USERS -->|"index.ts"| M_CO
    M_AUTH -->|"index.ts"| M_CO
    M_ST -->|"index.ts: criteria, eligibility"| M_CO
    M_DH -->|"index.ts: criteria summaries,<br/>record finalized placements"| M_CO
    MODULES -.->|"per-role notifications<br/>to consolidate"| M_NOT
    MW --> AUTHLIB
    AUTHLIB --> PRISMA
    AUTHLIB --> ENV
    PRISMA --> DB

    classDef planned fill:#f3f3f3,stroke:#999,stroke-dasharray: 5 5,color:#666
    class M_NOT planned
```

### 4.1 Supervisor Module — Internal Components

```mermaid
flowchart LR
    subgraph SUP["«component» supervisor"]
        direction LR
        SR["supervisor.routes.ts<br/>guards + sub-routers"]
        subgraph RT["routes/"]
            r1["dashboard"]
            r2["students"]
            r3["tasks"]
            r4["evaluations"]
            r5["attendance"]
            r6["visits"]
            r7["messages"]
            r8["student-tasks"]
            r9["final-reports"]
            r10["notifications"]
        end
        CT["controllers/"]
        SV["services/<br/>class-based, DI"]
        subgraph DM["domain/"]
            d1["task.state<br/>«State»"]
            d2["visit.state<br/>«State»"]
            d3["evaluation.strategy<br/>«Strategy»"]
            d4["attendance.events<br/>«Observer»"]
            d5["attendance.policy"]
            d6["chat.realtime<br/>SSE hub"]
            d7["notifications.events<br/>«Observer» + SSE hub"]
            d8["dbu-evaluation.policy<br/>final-report.builder"]
        end
        subgraph RP["repositories/"]
            p1["I*Repository interfaces"]
            p2["Prisma*Repository classes"]
            p3["attachment-storage"]
            p4["placement.mapper"]
            p5["monthly-evaluation.store<br/>final-report-assessment.store<br/>(JSON files)"]
        end
        GD["shared/placement-access.guard"]
    end
    SR --> RT --> CT --> SV
    SV --> DM
    SV --> p1
    p1 -. implemented by .-> p2
    SV --> GD
    p2 --> PRISMA[("Prisma / PostgreSQL")]
    p3 --> FILES[("uploads/supervisor")]
```

### 4.2 Component Interface Summary

| Component | Provided interface | Required interfaces |
| :--- | :--- | :--- |
| `auth` | `POST /login`, `POST /logout`, `GET /me`, `POST /change-password` | Better Auth API, Prisma, rate limiter |
| `users` | `POST /students`, `/mentors`, `/companies` | Prisma, `better-auth/crypto.hashPassword` |
| `department-head` | Students, mentors, assignments, companies, opportunities, application cycle, placement runs and manual placement, attendance, reports oversight, appeals review, notifications, defense setup and score review | Prisma, `requireCompanyAccess`, `publishNotification`, `companies` index |
| `companies` | CR portal: profile, verification, capacities and criteria, placements and letters, supervisors, assignments, reports, settings, notifications; DH capacity review and representatives; approved capacities for insiders | Prisma, `users` index (supervisor provisioning) |
| `student` | Opportunities, eligibility, documents, applications, placement, assignment letter, tasks, reports, schedule, grades, appeals, notifications | Prisma, `companies` index, `publishNotification`, in-memory résumé store |
| `mentor` | Dashboard, progress, report review, attendance, defense schedule, visits, messages (REST + SSE), notifications | Prisma, in-memory feedback store, JSON read-state file, fs |
| `supervisor` | Dashboard, students, tasks, evaluations (weighted, monthly), final reports, attendance, visits, messages and notifications (REST + SSE); cross-role student/mentor/DH views | Prisma (via repositories), fs, event buses |
| `grading` | Weights, mentor evaluations, departmental grade calculation, publish/unpublish | Prisma |
| `defense-committee` | Access, rooms, schedules, deliverables, attendance, rubric, evaluation | Prisma |
| Shared kernel | Middleware, `AppError`, `ApiResponse`, `publishNotification`, constants, `prisma`, `auth`, `env` | PostgreSQL, environment |

---

## 5. Frontend Component Diagram

```mermaid
flowchart TB
    subgraph APPDIR["«subsystem» app/ (App Router)"]
        ROOT["layout.tsx, page.tsx, not-found.tsx"]
        subgraph AUTHG["(auth)/"]
            LG["login/"]
            IL["insider/login/"]
            CP["change-password/"]
            FP["forgot-password/"]
        end
        subgraph DASH["(dashboard)/ layout.tsx → DashboardShell"]
            P_DH["department-head/*"]
            P_ST["student/*"]
            P_MN["mentor/*"]
            P_SP["supervisor/*"]
            P_DC["defense-committee/*"]
            P_CR["company-rep/*"]
        end
    end

    subgraph FEAT["«subsystem» features/"]
        F_AUTH["auth"]
        F_DH["department-head"]
        F_ST["student"]
        F_MN["mentor"]
        F_SP["supervisor"]
        F_DC["defense-committee"]
        F_CO["companies"]
        F_GR["grading"]
    end

    subgraph SHARED["«subsystem» shared UI"]
        C_UI["components/ui<br/>Button, Input, Card, Badge, Select, PasswordInput"]
        C_FB["components/feedback<br/>Alert, EmptyState, LoadingSpinner"]
        C_LAY["components/layout<br/>DashboardShell, AppSidebar, AppNavbar, nav-config"]
        C_AUTH["components/auth<br/>RoleGuard"]
    end

    subgraph LIB["«subsystem» lib/ + types/"]
        API["apiClient"]
        AC["authClient"]
        TY["types: ApiResponse, Role, PortalType"]
    end

    PROXY["proxy.ts"]
    BACKEND["API Server /api"]

    PROXY -.->|"guards"| DASH
    AUTHG --> F_AUTH
    P_DH --> F_DH
    P_ST --> F_ST
    P_MN --> F_MN
    P_SP --> F_SP
    P_DC --> F_DC
    P_CR --> F_CO
    P_MN --> F_GR
    F_DH --> F_GR
    DASH --> C_LAY
    FEAT --> C_UI & C_FB
    C_AUTH --> AC
    C_LAY --> AC
    FEAT --> API
    F_AUTH --> AC
    API --> TY
    API -->|"fetch + cookies"| BACKEND
    AC -->|"/api/auth/*"| BACKEND
```

Each `features/<slice>/` folder (role slices plus `companies` for the CR portal and `grading`) holds `api/` (calls through `apiClient`), `hooks/` (React state: loading, error, data, pagination), `components/` and `types/`.

---

## 6. Request Processing Pipeline

Order of processing for a protected request (example: `PATCH /api/supervisor/tasks/:taskId/review`).

```mermaid
flowchart TB
    A["Browser apiClient<br/>fetch(..., credentials: include)"] --> B["Express app"]
    B --> C["cors(origin = CLIENT_URL, credentials)"]
    C --> D{"path matches /api/auth/*splat?"}
    D -->|yes| E["toNodeHandler(auth)<br/>Better Auth endpoints"]
    D -->|no| F["express.json() / urlencoded()"]
    F --> G["routes.ts → /supervisor"]
    G --> H["authenticateSession<br/>401 no session · 403 INACTIVE · 403 access expired"]
    H --> I["requireActiveAccount<br/>403 PENDING_PASSWORD_CHANGE"]
    I --> J["requirePortal(OUTSIDER)<br/>403 wrong portal"]
    J --> K["requireRole(SUPERVISOR)<br/>403 wrong role"]
    K --> L["validate({ params, body })<br/>422 VALIDATION_ERROR"]
    L --> M["Controller<br/>reads req.user, calls service"]
    M --> N["Service + domain policy<br/>AppError 404 / 409 / 422"]
    N --> O["Repository → Prisma → PostgreSQL"]
    O --> P["ApiResponse.success(res, data)"]
    H & I & J & K & L & N -.->|"next(err)"| Q["errorHandler<br/>AppError · ZodError · Prisma P2002/P2025 · 500"]
    Q --> R["{ success: false, error: { code, message, details } }"]
    G -.->|"no route"| S["notFoundHandler → 404"]
```

---

## 7. Authentication & Session Architecture

```mermaid
flowchart LR
    subgraph Browser
        LF["LoginForm"]
        CK[("Cookie<br/>better-auth.session_token<br/>HttpOnly · SameSite=Lax · Secure in prod")]
        PXY["proxy.ts<br/>cookie present?"]
    end
    subgraph APIS["API Server"]
        PA["/api/portal-auth/login<br/>rate limit + status/expiry checks"]
        BAH["Better Auth<br/>signInEmail · getSession · signOut · changePassword<br/>hooks: block sign-up, block INACTIVE"]
        AS["authenticateSession<br/>→ req.user (id, role, portalType, status, companyId)"]
        GUARDS["requireActiveAccount · requirePortal · requireRole · requireCompanyAccess"]
    end
    subgraph DBS["PostgreSQL"]
        T1[("users")]
        T2[("accounts<br/>password hash")]
        T3[("sessions<br/>7-day, refreshed daily")]
    end

    LF -->|"email, password"| PA
    PA --> BAH
    BAH --> T2
    BAH --> T3
    PA -->|"Set-Cookie + redirectTo"| CK
    CK --> PXY
    CK -->|"every API call"| AS
    AS --> BAH
    BAH --> T1
    AS --> GUARDS
```

| Concern | Where it is decided |
| :--- | :--- |
| Who you are | Better Auth session (`sessions` table) |
| Account usable? | `users.status`, `users.accessExpiresAt` — checked at login, in the Better Auth hook and in `authenticateSession` |
| Which portal | `users.portalType` + `requirePortal` per router |
| What you may do | `users.role` + `requireRole`; row ownership checked in services (`placement-access.guard`, `requireCompanyAccess`, `assertRoomAccess`) |
| UI visibility only | `proxy.ts` (cookie present) and `<RoleGuard>` (session role); not a security boundary |

---

## 8. Real-time Architecture

### 8.1 As Built (SSE, per module)

```mermaid
flowchart LR
    subgraph Browsers
        BM["Mentor<br/>EventSource"]
        BS["Supervisor<br/>EventSource (chat)"]
        BN["Supervisor header<br/>EventSource (notifications)"]
    end
    subgraph API["API Server process"]
        subgraph MENTOR["mentor module"]
            MC["mentor-chat.controller<br/>GET /messages/stream"]
            MSVC["mentor-chat.service"]
            MH["mentor-chat.realtime<br/>Map userId → Set of Response<br/>presence map (45 s)"]
        end
        subgraph SUPER["supervisor module"]
            SC["messages.controller<br/>GET /messages/stream"]
            SSVC["messages.service"]
            SH["domain/chat.realtime<br/>Map userId → Set of Response<br/>presence map (45 s)"]
            NC["notifications.controller<br/>GET /notifications/stream"]
            NB["domain/notifications.events<br/>supervisorNotificationEventBus"]
            AB["domain/attendance.events<br/>supervisorAttendanceEventBus"]
            NSV["tasks · evaluations · visits ·<br/>final-reports services"]
        end
    end
    DB[("conversations<br/>direct_messages")]

    BM <-->|"text/event-stream<br/>ping every 20 s"| MC
    BS <-->|"text/event-stream<br/>ping every 20 s"| SC
    MC --> MH
    SC --> SH
    MSVC --> DB
    SSVC --> DB
    MSVC -->|"emitSseEvent"| MH
    SSVC -->|"emitSseEvent"| SH
    BN <-->|"text/event-stream<br/>ping"| NC
    NC --> NB
    AB -->|"subscribe: absence warnings"| NB
    NSV -->|"emit"| NB
```

Chat events: `ping`, `message:new`, `message:updated`, `message:deleted`, `read`, `typing`. Notification stream events: `connected`, `ping`, `notification:new`. All three hubs live in process memory, so the design assumes **one API instance**. Other roles (student, mentor, DH, CR) fetch their notifications over REST (SDD §10.5). Each module pushes only to streams opened through that module (SDD deviation D-13).

### 8.2 Planned Consolidation (from approved plan: one real-time manager + notifications module)

The `notifications` table and the shared `publishNotification` helper now exist and are used by `student`, `grading` and `department-head`. The shared hub, the consolidation of the per-role notification endpoints and the email adapter are still planned.

```mermaid
flowchart LR
    SUPM["supervisor"] -->|"publish"| HUB
    MENM["mentor"] -->|"publish"| HUB
    BUS["attendance event bus"] -->|"subscribe"| NOTI
    subgraph NOTI["notifications module (planned)"]
        HUB["Shared real-time hub<br/>one stream per user"]
        MAILA["Email adapter (SMTP)"]
    end
    STORE[("notifications table<br/>(exists)")]
    PUB["publishNotification<br/>(shared/utils, exists)"] --> STORE
    HUB --> B["All role dashboards"]
    NOTI --> STORE
    NOTI --> MAILA

    classDef planned fill:#f3f3f3,stroke:#999,stroke-dasharray: 5 5,color:#666
    class HUB,MAILA planned
```

---

## 9. Data & Storage Architecture

```mermaid
flowchart TB
    subgraph PrismaSchema["server/prisma/schema.prisma — 54 models, 33 migrations"]
        G1["Identity & auth<br/>users, sessions, accounts, verifications"]
        G2["Profiles<br/>student, mentor, company_rep,<br/>industry_supervisor profiles"]
        G3["Organisation<br/>companies, company_audit_logs,<br/>company_capacities + criteria + histories"]
        G4["Applications, placement & assignment<br/>internship_applications, cycle settings,<br/>placement_runs, placements, placement_histories,<br/>student_mentor / student_supervisor assignments,<br/>assignment and CR placement notifications"]
        G5["Workplace tasks<br/>supervisor_projects, supervisor_tasks,<br/>task_submissions, task_evaluations"]
        G6["Monitoring<br/>attendances, supervisor_evaluations,<br/>supervisor_final_reports, supervision_visits"]
        G7["Messaging<br/>conversations, direct_messages"]
        G8["Defense<br/>defense_rooms, defense_panel_members,<br/>defense_schedules, defense_rubric_criteria,<br/>defense_evaluations, defense_evaluation_scores"]
        G9["Reports & academic tasks<br/>reports, report_versions,<br/>report_comments, report_files, tasks"]
        G10["Grading & appeals<br/>grading_weight_configs, mentor_evaluations,<br/>departmental_grades, appeals,<br/>appeal_evidence_files"]
        G11["Notifications<br/>notifications,<br/>student_dismissed_notifications"]
    end
    G1 --> G2
    G1 --> G3
    G3 --> G4
    G2 --> G4
    G4 --> G5
    G4 --> G6
    G4 --> G7
    G1 --> G8
    G4 --> G9
    G4 --> G10
    G8 --> G10
    G1 --> G11

    MEM["Temporary in-memory stores<br/>student: uploaded résumés/documents<br/>mentor: progress feedback, info requests"]
    JSON[("JSON file stores<br/>uploads/supervisor-evaluations<br/>uploads/supervisor-final-reports<br/>data/mentor-notifications.json")]
    FILES[("server/uploads/<br/>supervisor · mentor-chat")]

    classDef temp fill:#fff4e5,stroke:#e6a23c,color:#8a5a00
    class MEM,JSON temp
```

| Store | Contents | Durability |
| :--- | :--- | :--- |
| PostgreSQL | All persistent domain data, including student report files and appeal evidence (`Bytes`) | Durable; migrations via `prisma migrate` |
| `server/uploads/` | Binary attachments (task briefs, submissions, chat); metadata on DB rows | Durable on one host; must move to object storage before running more than one instance (`TECH_STACK.md`: local disk in dev, S3 in prod) |
| JSON files (`server/uploads/supervisor-*`, `server/data/`) | Supervisor monthly evaluations and final-report assessments; mentor notification read state | Durable on one host only; to be moved to Prisma (SDD D-12) |
| In-memory maps | Student résumés/documents, mentor feedback and info requests, SSE clients, presence, rate-limit counters | Lost on restart; to be replaced (SDD D-12) |

---

## 10. Deployment Diagram

### 10.1 Current (development / single host)

```mermaid
flowchart TB
    subgraph DEV["«device» Developer machine / single server"]
        subgraph NODE1["«execution environment» Node.js 20"]
            NEXT["«artifact» client<br/>next dev / next start<br/>:3000"]
        end
        subgraph NODE2["«execution environment» Node.js 20"]
            EXP["«artifact» server<br/>tsx watch src/server.ts<br/>or node dist/src/server.js<br/>:5000"]
            UP[("«artifact» uploads/")]
        end
        subgraph PG["«execution environment» PostgreSQL 15+/16"]
            SEIMSDB[("«database» seims<br/>:5432")]
        end
    end
    BROWSER["«device» Browser"] -->|"HTTP :3000"| NEXT
    BROWSER -->|"HTTP :5000 /api, cookies, SSE"| EXP
    EXP -->|"TCP :5432 (DATABASE_URL)"| SEIMSDB
    EXP --- UP
```

### 10.2 CI Pipeline (GitHub Actions)

```mermaid
flowchart LR
    PUSH["push / PR to main or develop"] --> CI["ci.yml"]
    CI --> BQ["backend-quality<br/>npm ci → prisma validate → prisma generate<br/>→ eslint → tsc --noEmit → build"]
    CI --> FQ["frontend-quality<br/>npm ci → eslint → tsc → next build"]
    PUSH --> CQ["codeql.yml<br/>static security analysis"]
    PUSH --> SEC["security.yml"]
```

### 10.3 Deployment Constraints for Production

These follow from the current design and need no new architecture:

| Constraint | Reason |
| :--- | :--- |
| Run **one** API instance (or add a shared store first) | SSE hubs, presence, rate-limit counters and in-memory stores live in process memory; JSON stores live on the local disk |
| Serve over HTTPS; `NODE_ENV=production` | Enables `Secure` cookies (`__Secure-` prefix) and hides internal error messages |
| `CLIENT_URL` = public client origin; `BETTER_AUTH_URL` = public API origin | CORS and Better Auth trusted origins |
| Persistent volume or object storage for `server/uploads/` | Attachments must survive redeploys |
| Run `prisma migrate deploy` and the seed (first DH) before go-live | SRS §2.1.8 site adaptation |

---

## 11. Module Dependency Rules

```mermaid
flowchart TB
    MODA["module A<br/>(e.g. mentor)"]
    MODB["module B<br/>(e.g. supervisor)"]
    IDX["B/index.ts<br/>public exports only"]
    KER["shared kernel<br/>config · lib · shared"]
    DB[("Database foreign keys")]

    MODA -->|"allowed"| KER
    MODB -->|"allowed"| KER
    MODA -->|"allowed"| IDX
    IDX --> MODB
    MODA -->|"allowed: shared tables"| DB
    MODB --> DB
    MODA -.-x|"forbidden: B/services, B/repositories, …"| MODB
    KER -.-x|"forbidden: kernel must not import modules"| MODA
```

Verified on `develop`: no file in `server/src/modules/<A>/` imports a private file of another module. The allowed `index.ts` calls in use are `users` ↔ `companies`, `auth` → `companies`, `student` → `companies` and `department-head` → `companies` (SDD §9.2). Cross-role screens (mentor progress, DH flagged attendance, student tasks) are served by the **owning** module (`supervisor`) through separately guarded routes, not by importing its services.

---

## 12. Source Package Structure

```text
SE-internship-management-system/
├── .github/workflows/            ci.yml, codeql.yml, security.yml
├── client/
│   ├── app/
│   │   ├── (auth)/               login/, insider/login/, change-password/, forgot-password/
│   │   ├── (dashboard)/          department-head/, student/, mentor/, supervisor/,
│   │   │                         defense-committee/, company-rep/ (all implemented)
│   │   ├── layout.tsx, page.tsx, globals.css, not-found.tsx
│   ├── components/               ui/, layout/, feedback/, auth/, register/, createopportinuty/
│   ├── features/                 auth/, department-head/, student/, mentor/,
│   │                             supervisor/, defense-committee/, companies/, grading/
│   │                             (appeals/, attendance/, defense/, notifications/,
│   │                              placements/, reports/, tasks/, users/ = empty placeholders)
│   ├── lib/                      api-client.ts, auth-client.ts, utils.ts
│   ├── types/                    api.types.ts, auth.types.ts, common.types.ts
│   └── proxy.ts
├── server/
│   ├── prisma/                   schema.prisma, migrations/ (33), seed.ts
│   └── src/
│       ├── app.ts, routes.ts, server.ts
│       ├── config/               env.ts, prisma.ts
│       ├── lib/                  auth.ts
│       ├── shared/               constants/, middleware/, types/, utils/ (incl. notifications.ts)
│       └── modules/
│           ├── auth/             routes, controller, service, validation, types, index
│           ├── users/            routes, controller, service, validation, types, index
│           ├── department-head/  routes/, controllers/, services/, validations/, types/, test/
│           ├── companies/        companies.routes + <feature>.controller/service/validation/types
│           │                     (capacity, criteria, placements, supervisors, assignments,
│           │                      reports-settings)
│           ├── student/          routes/, controllers/, services/, validations/, types/, utils/, test/
│           ├── mentor/           routes, controller, service, chat.*, reports, attendance,
│           │                     defense, notifications, progress.store, validation
│           ├── supervisor/       routes/, controllers/, services/, domain/, repositories/,
│           │                     shared/, types/, validations/
│           ├── defense-committee/ routes, controller, service, validation, types, index
│           ├── grading/          routes, controller, service, validation, types, index
│           ├── notifications/    (placeholder)
│           └── defenseCommite/   (empty duplicate folder, SDD D-3)
└── docs/                         ARCHITECTURE.md, TECH_STACK.md, …, requirements/SRS.md,
                                  design/SDD.md, design/UML_DIAGRAMS.md, design/ARCHITECTURE_DIAGRAMS.md
```

---

## 13. Backend ↔ Frontend Slice Map

| Slice (role) | Backend module | API prefix | Frontend feature | Pages | Status |
| :--- | :--- | :--- | :--- | :--- | :--- |
| Authentication | `auth` | `/api/portal-auth`, `/api/auth/*` | `features/auth` | `(auth)/login`, `insider/login`, `change-password`, `forgot-password` | Implemented |
| Provisioning | `users` | `/api/users` | `features/department-head` (registration) | `department-head/register` | Implemented |
| Department Head | `department-head` (+ `companies` capacity review, `grading`) | `/api/department-head` (incl. `/placements`), `/api/companies`, `/api/grading` | `features/department-head`, `features/grading` (grade card) | `department-head/{students, mentors, companies, placements, application-cycle, attendance, reports, appeals, notifications, defense}` | Implemented |
| Student | `student` (+ `supervisor` student routes, `companies` approved capacities) | `/api/student`, `/api/supervisor/student`, `/api/companies/approved-capacities` | `features/student` | `student/{companies, placement, tasks, reports, schedule, grades, appeals, notifications}` | Implemented (résumé uploads in memory) |
| Mentor | `mentor` (+ `supervisor` mentor route, `grading`) | `/api/mentor`, `/api/supervisor/mentor`, `/api/grading/mentor` | `features/mentor`, `features/grading` | `mentor/{students, reports, evaluations, attendance, visits, messages, defense, notifications}` | Implemented (feedback and info requests in memory) |
| Supervisor | `supervisor` | `/api/supervisor` | `features/supervisor` | `supervisor/{students, tasks, submissions, evaluations, reports, attendance, visits, messages, notifications}` | Implemented |
| Defense Committee | `defense-committee` | `/api/defense-committee` | `features/defense-committee` | `defense-committee/{schedule, candidates, evaluations}` | Implemented |
| Company Rep | `companies` (+ `department-head` opportunities) | `/api/companies/me/*`, `/api/companies/:id/opportunities` | `features/companies` | `company-rep/{register, profile, capacities, students, supervisors, assignments, reports, settings, notifications}` | Implemented (placement history/notifications on finalization Partial, SDD D-16) |
| Grading | `grading` | `/api/grading` | `features/grading` | `mentor/evaluations`, grade card in `department-head/students/:id` | Implemented |
| Notifications (shared module, email) | — (per-role endpoints today) | — | placeholder | — | Planned |
