# SEIMS Database Design

> **System:** Software Engineering Internship Management System (SEIMS)
> **Database Engine:** PostgreSQL 15+ (validated against PostgreSQL 18.6)
> **ORM:** Prisma ORM 6 (`@prisma/client` / `prisma`)
> **Authentication:** Better Auth 1.x with the Prisma adapter
> **Authoritative Source:** `server/prisma/schema.prisma`
> **Issue:** #686 (Parent: #685 — Technical Documentation)

---

## Document Control

| Item | Value |
| :--- | :--- |
| Document | SEIMS Database Design |
| Version | 1.0 |
| Status | Implemented (Auth & Identity domain only) |
| Branch | `docs/database-design-686` |
| Last verified against | `server/prisma/schema.prisma` + generated PostgreSQL DDL + live `seims_db` inspection |
| Review status | Self-verified against schema and database; independent project-lead review pending |
| Related documents | [`DATABASE_SCHEMA_PLAN.md`](../DATABASE_SCHEMA_PLAN.md), [`ARCHITECTURE.md`](../ARCHITECTURE.md), [`TECH_STACK.md`](../TECH_STACK.md) |

---

## 1. Purpose and Scope

This document describes the **implemented** database design of SEIMS: the physical tables, attributes, data types, keys, constraints, indexes, and relationships that currently exist in the Prisma schema and the PostgreSQL database.

The goal is to give developers and maintainers a single, accurate reference for how system data is structured and related, and to serve as the baseline against which future module schemas are added.

**Scope rules applied in this document:**

1. Only entities that are actually defined in `server/prisma/schema.prisma` are documented as existing database structures.
2. Proposed or future entities are **not** presented as existing tables. They are listed separately in [Appendix A](#appendix-a--planned-entities-not-implemented) and explicitly marked as **not implemented**.
3. Column types, nullability, defaults, keys, indexes, and referential actions were verified by generating the exact PostgreSQL DDL that Prisma produces from the schema (see [Appendix B](#appendix-b--generated-postgresql-ddl)).

---

## 2. Implementation Status

The database is currently implemented in a single Prisma schema file: `server/prisma/schema.prisma`.

| Area | Status |
| :--- | :--- |
| Prisma schema | Implemented |
| Prisma-defined enum types | 3 (`Role`, `PortalType`, `UserStatus`) |
| Prisma-defined tables (schema-as-code) | 4 (`users`, `sessions`, `accounts`, `verifications`) |
| Materialized in local PostgreSQL (`seims_db`, schema `public`) | 0 tables / 0 enums at time of writing (schema not yet applied) |
| Foreign keys (Prisma-defined) | 3 |
| Unique constraints (Prisma-defined) | 3 |
| Secondary indexes (Prisma-defined) | 7 |
| Committed migration files | None yet (`server/prisma/migrations/` does not exist) |
| ORM client generation | `prisma generate` |
| Seed data | `server/prisma/seed.ts` (provisions the initial Department Head through Better Auth) |

> **Important:** Only the **Auth & Identity** domain is implemented. All other domains described in `docs/DATABASE_SCHEMA_PLAN.md` (companies, placements, reports, defense, etc.) are **planned** and have **no tables, Prisma models, or foreign keys** in the current database. See [Appendix A](#appendix-a--planned-entities-not-implemented).

### 2.1 Schema application / migration status

No migration files are currently committed under `server/prisma/migrations/`. Until migrations are introduced, `schema.prisma` is the single source of truth and the physical PostgreSQL objects are materialized using the standard Prisma workflow:

```bash
# from server/
npm run prisma:generate        # generate the typed client
npm run prisma:migrate         # prisma migrate dev (creates tables from schema)
# or, for rapid local sync without migration history:
npx prisma db push
npm run prisma:seed            # seed initial Department Head (optional)
```

The verification method used for this document (generating Prisma's target DDL from an empty database) confirms exactly the tables, columns, constraints, and indexes listed below.

> **Defined vs. materialized:** At the time of writing, the checked local development database (`seims_db`, schema `public`) contained **0 tables and 0 enum types** because the schema had not yet been applied. This document therefore describes the **authoritative Prisma-defined schema** — the exact objects the migration above creates — and explicitly distinguishes it from the current materialized state. After running a migration (or `db push`), the materialized database matches the DDL in [Appendix B](#appendix-b--generated-postgresql-ddl).

---

## 3. Database Environment and Conventions

| Convention | Implementation |
| :--- | :--- |
| **Provider** | PostgreSQL (`provider = "postgresql"`) |
| **Connection** | `DATABASE_URL` environment variable (`postgresql://USER:PASSWORD@HOST:PORT/DATABASE?schema=public`) |
| **Default schema** | `public` |
| **Prisma Client access** | Singleton exported from `server/src/config/prisma.ts` |
| **Primary key strategy** | `String @id @default(cuid())` — CUID generated **application-side** by Prisma Client; the database column has no `DEFAULT` |
| **Model → table naming** | Models are `PascalCase`; physical tables are pluralized `snake_case` via `@@map(...)` |
| **Column naming** | camelCase in Prisma; quoted camelCase identifiers in PostgreSQL (e.g. `"createdAt"`, `"emailVerified"`) |
| **Timestamps** | `createdAt` uses `@default(now())` → `DEFAULT CURRENT_TIMESTAMP`; `updatedAt` uses `@updatedAt` and is **application-managed** (no DB default/trigger) |
| **Boolean defaults** | `@default(false)` → `DEFAULT false` |
| **Enum storage** | Native PostgreSQL `ENUM` types, not strings or integers |
| **Auth integration** | Better Auth Prisma adapter; `sessions`, `accounts`, `verifications` follow Better Auth's expected shapes |

---

## 4. Table Inventory

| # | Table | Prisma Model | Domain | Purpose |
| :-: | :--- | :--- | :--- | :--- |
| 1 | `users` | `User` | Auth & Identity | All system actors (6 roles) and their profile/account metadata |
| 2 | `sessions` | `Session` | Auth & Identity | Active authentication sessions (Better Auth) |
| 3 | `accounts` | `Account` | Auth & Identity | Credential and OAuth provider records, including password hash (Better Auth) |
| 4 | `verifications` | `Verification` | Auth & Identity | Verification / password-reset tokens (Better Auth) |

**Enumerations:** `Role`, `PortalType`, `UserStatus` (see [Section 6](#6-enumerations)).

---

## 5. Entity Relationship Diagram (ERD)

The implemented ERD is maintained as a standalone artifact at [`diagrams/ERD.md`](./diagrams/ERD.md) (with Mermaid source in [`diagrams/ERD.mmd`](./diagrams/ERD.mmd)). The implemented diagram is reproduced below.

```mermaid
erDiagram
    USERS ||--o{ SESSIONS : "owns"
    USERS ||--o{ ACCOUNTS : "owns"
    USERS ||--o{ USERS : "provisions (createdById)"

    USERS {
        text id PK "cuid()"
        text name
        text email UK
        boolean emailVerified
        text image
        timestamp createdAt
        timestamp updatedAt
        text identifier UK
        Role role
        PortalType portalType
        UserStatus status
        text phoneNumber
        text companyId "indexed, no FK yet"
        text createdById FK "users.id"
    }

    SESSIONS {
        text id PK "cuid()"
        timestamp expiresAt
        text token UK
        timestamp createdAt
        timestamp updatedAt
        text ipAddress
        text userAgent
        text userId FK "users.id"
    }

    ACCOUNTS {
        text id PK "cuid()"
        text accountId
        text providerId
        text userId FK "users.id"
        text accessToken
        text refreshToken
        text idToken
        timestamp accessTokenExpiresAt
        timestamp refreshTokenExpiresAt
        text scope
        text password
        timestamp createdAt
        timestamp updatedAt
    }

    VERIFICATIONS {
        text id PK "cuid()"
        text identifier "indexed, not FK"
        text value
        timestamp expiresAt
        timestamp createdAt
        timestamp updatedAt
    }
```

> **Reading the diagram:** `||--o{` means *one-to-zero-or-many*. `users.companyId` is shown as a plain indexed string; it is **not** a foreign key because the `Company` model is not yet implemented.

---

## 6. Enumerations

### 6.1 `Role`

Represents the six authenticated system actors.

| Value | Description |
| :--- | :--- |
| `DEPARTMENT_HEAD` | University department head; provisions users and oversees placements |
| `STUDENT` | University student intern |
| `MENTOR` | Academic advisor/mentor |
| `COMPANY_REP` | External company representative (industry partner) |
| `SUPERVISOR` | External industry workplace supervisor |
| `DEFENSE_COMMITTEE` | Defense committee evaluator |

### 6.2 `PortalType`

Segregates the two access portals.

| Value | Description |
| :--- | :--- |
| `INSIDER` | University portal users (Students, Mentors, Department Head, Defense Committee) |
| `OUTSIDER` | Industry partner portal users (Company Reps, Supervisors) |

### 6.3 `UserStatus`

Account lifecycle state.

| Value | Description |
| :--- | :--- |
| `ACTIVE` | Account is active and may authenticate |
| `INACTIVE` | Account is deactivated (preferred over deletion for audit) |
| `PENDING_PASSWORD_CHANGE` | Account provisioned but must change initial password (default for new users) |

> Enum-value changes require a new database migration because PostgreSQL native enums are schema objects.

---

## 7. Entity Descriptions and Relationships

### 7.1 `User` → `users`

Central identity record for every actor. Holds Better Auth core fields plus SEIMS domain fields (`identifier`, `role`, `portalType`, `status`, `phoneNumber`, `companyId`, `createdById`).

**Relationships**

| From | To | Cardinality | Via | Referential action |
| :--- | :--- | :--- | :--- | :--- |
| `User` | `Session` | 1 : 0..N | `sessions.userId` | `ON DELETE CASCADE` |
| `User` | `Account` | 1 : 0..N | `accounts.userId` | `ON DELETE CASCADE` |
| `User` (provisioner) | `User` (provisioned) | 0..1 : 0..N | `users.createdById` (self-FK) | `ON DELETE SET NULL` |

### 7.2 `Session` → `sessions`

Better Auth session records used to authenticate API requests. Each session belongs to exactly one user and is deleted automatically when the owning user is deleted.

### 7.3 `Account` → `accounts`

Better Auth identity-provider records. For email/password login this row stores the hashed password (`password`); OAuth/credential tokens are stored in the nullable token columns. Each account belongs to exactly one user.

### 7.4 `Verification` → `verifications`

Better Auth verification tokens (e.g. password reset). This table is **standalone** — it has no foreign key; `identifier` is a plain indexed string (typically an email address), matching the Better Auth contract.

---

## 8. Data Dictionary

Type legend: **PG Type** is the exact PostgreSQL column type Prisma generates. `TEXT` is used for all Prisma `String` fields. `TIMESTAMP(3)` is `timestamp(3)` without time zone.

### 8.1 `users` (model `User`)

| Column | Prisma Type | PG Type | Nullable | Default | Key / Constraint | Description |
| :--- | :--- | :--- | :---: | :--- | :--- | :--- |
| `id` | `String` | `TEXT` | No | `cuid()` (app-side, no DB default) | **PK** `users_pkey` | Primary identifier |
| `name` | `String` | `TEXT` | No | — | — | Full display name |
| `email` | `String` | `TEXT` | No | — | **UNIQUE** `users_email_key` | Login email |
| `emailVerified` | `Boolean` | `BOOLEAN` | No | `false` | — | Email verification flag |
| `image` | `String?` | `TEXT` | Yes | — | — | Profile image URL |
| `createdAt` | `DateTime` | `TIMESTAMP(3)` | No | `CURRENT_TIMESTAMP` | — | Record creation time |
| `updatedAt` | `DateTime` | `TIMESTAMP(3)` | No | — (app-managed `@updatedAt`) | — | Last update time |
| `identifier` | `String` | `TEXT` | No | — | **UNIQUE** `users_identifier_key` | Student ID / Staff ID / Corporate ID (e.g. `UGR/1234/14`) |
| `role` | `Role` | `"Role"` | No | `STUDENT` | index `users_role_idx` | System role |
| `portalType` | `PortalType` | `"PortalType"` | No | `INSIDER` | index `users_portalType_idx` | Portal segregation |
| `status` | `UserStatus` | `"UserStatus"` | No | `PENDING_PASSWORD_CHANGE` | index `users_status_idx` | Account lifecycle state |
| `phoneNumber` | `String?` | `TEXT` | Yes | — | — | Contact phone |
| `companyId` | `String?` | `TEXT` | Yes | — | index `users_companyId_idx`; **no FK yet** | Intended company reference (Company model not implemented) |
| `createdById` | `String?` | `TEXT` | Yes | — | **FK** `users_createdById_fkey` → `users.id`; `ON DELETE SET NULL` | Provisioner audit trail (self-relation) |

**Indexes:** `users_role_idx (role)`, `users_portalType_idx (portalType)`, `users_status_idx (status)`, `users_companyId_idx (companyId)`.
**Unique indexes:** `users_email_key (email)`, `users_identifier_key (identifier)`.
**Primary key:** `users_pkey (id)`.

### 8.2 `sessions` (model `Session`)

| Column | Prisma Type | PG Type | Nullable | Default | Key / Constraint | Description |
| :--- | :--- | :--- | :---: | :--- | :--- | :--- |
| `id` | `String` | `TEXT` | No | `cuid()` (app-side) | **PK** `sessions_pkey` | Session identifier |
| `expiresAt` | `DateTime` | `TIMESTAMP(3)` | No | — | — | Session expiry time |
| `token` | `String` | `TEXT` | No | — | **UNIQUE** `sessions_token_key` | Session token |
| `createdAt` | `DateTime` | `TIMESTAMP(3)` | No | `CURRENT_TIMESTAMP` | — | Creation time |
| `updatedAt` | `DateTime` | `TIMESTAMP(3)` | No | — (app-managed) | — | Last update time |
| `ipAddress` | `String?` | `TEXT` | Yes | — | — | Client IP address |
| `userAgent` | `String?` | `TEXT` | Yes | — | — | Client user agent |
| `userId` | `String` | `TEXT` | No | — | **FK** `sessions_userId_fkey` → `users.id`; `ON DELETE CASCADE`; index `sessions_userId_idx` | Owning user |

**Primary key:** `sessions_pkey (id)`.
**Unique index:** `sessions_token_key (token)`.
**Index:** `sessions_userId_idx (userId)`.

### 8.3 `accounts` (model `Account`)

| Column | Prisma Type | PG Type | Nullable | Default | Key / Constraint | Description |
| :--- | :--- | :--- | :---: | :--- | :--- | :--- |
| `id` | `String` | `TEXT` | No | `cuid()` (app-side) | **PK** `accounts_pkey` | Account record identifier |
| `accountId` | `String` | `TEXT` | No | — | — | Provider-specific account identifier |
| `providerId` | `String` | `TEXT` | No | — | — | Auth provider (e.g. `credential`) |
| `userId` | `String` | `TEXT` | No | — | **FK** `accounts_userId_fkey` → `users.id`; `ON DELETE CASCADE`; index `accounts_userId_idx` | Owning user |
| `accessToken` | `String?` | `TEXT` | Yes | — | — | OAuth access token |
| `refreshToken` | `String?` | `TEXT` | Yes | — | — | OAuth refresh token |
| `idToken` | `String?` | `TEXT` | Yes | — | — | OIDC ID token |
| `accessTokenExpiresAt` | `DateTime?` | `TIMESTAMP(3)` | Yes | — | — | Access token expiry |
| `refreshTokenExpiresAt` | `DateTime?` | `TIMESTAMP(3)` | Yes | — | — | Refresh token expiry |
| `scope` | `String?` | `TEXT` | Yes | — | — | OAuth scopes |
| `password` | `String?` | `TEXT` | Yes | — | — | Hashed password (credential provider) — never plaintext |
| `createdAt` | `DateTime` | `TIMESTAMP(3)` | No | `CURRENT_TIMESTAMP` | — | Creation time |
| `updatedAt` | `DateTime` | `TIMESTAMP(3)` | No | — (app-managed) | — | Last update time |

**Primary key:** `accounts_pkey (id)`.
**Index:** `accounts_userId_idx (userId)`.

### 8.4 `verifications` (model `Verification`)

| Column | Prisma Type | PG Type | Nullable | Default | Key / Constraint | Description |
| :--- | :--- | :--- | :---: | :--- | :--- | :--- |
| `id` | `String` | `TEXT` | No | `cuid()` (app-side) | **PK** `verifications_pkey` | Verification record identifier |
| `identifier` | `String` | `TEXT` | No | — | index `verifications_identifier_idx` (not unique, not FK) | Identifier being verified (e.g. email) |
| `value` | `String` | `TEXT` | No | — | — | Verification value/token |
| `expiresAt` | `DateTime` | `TIMESTAMP(3)` | No | — | — | Expiry time |
| `createdAt` | `DateTime?` | `TIMESTAMP(3)` | Yes | `CURRENT_TIMESTAMP` | — | Creation time |
| `updatedAt` | `DateTime?` | `TIMESTAMP(3)` | Yes | — (app-managed) | — | Last update time |

**Primary key:** `verifications_pkey (id)`.
**Index:** `verifications_identifier_idx (identifier)`.

---

## 9. Relationships and Cardinalities (Summary)

| Relationship | Cardinality | Nullability | FK Column | On Delete | On Update |
| :--- | :--- | :--- | :--- | :--- | :--- |
| User → Sessions | One-to-many (0..N sessions per user) | Required on session | `sessions.userId` | `CASCADE` | `CASCADE` |
| User → Accounts | One-to-many (0..N accounts per user) | Required on account | `accounts.userId` | `CASCADE` | `CASCADE` |
| User → Provisioned Users | One-to-many (0..N provisioned users per provisioner) | Optional on provisioned user | `users.createdById` | `SET NULL` | `CASCADE` |
| Verification → (none) | Standalone | — | — | — | — |

**Cardinality notation used:** `1 : 0..N` = one parent with zero or many children; `0..1 : 0..N` = an optional parent with zero or many children. A child row cannot exist without its parent when the FK column is required.

> `users.companyId` is **not** part of this table because no foreign key exists yet. It is a forward-looking reference to an as-yet-unimplemented `companies` table.

---

## 10. Constraints and Indexes Summary

### 10.1 Primary keys

| Table | Constraint | Column |
| :--- | :--- | :--- |
| `users` | `users_pkey` | `id` |
| `sessions` | `sessions_pkey` | `id` |
| `accounts` | `accounts_pkey` | `id` |
| `verifications` | `verifications_pkey` | `id` |

### 10.2 Unique constraints

| Table | Constraint | Column(s) | Rationale |
| :--- | :--- | :--- | :--- |
| `users` | `users_email_key` | `email` | One account per email; login identity |
| `users` | `users_identifier_key` | `identifier` | One account per Student/Staff/Corporate ID |
| `sessions` | `sessions_token_key` | `token` | Session token must be unforgeable/unique |

### 10.3 Foreign keys

| Constraint | Table | Column | References | On Delete | On Update |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `users_createdById_fkey` | `users` | `createdById` | `users(id)` | `SET NULL` | `CASCADE` |
| `sessions_userId_fkey` | `sessions` | `userId` | `users(id)` | `CASCADE` | `CASCADE` |
| `accounts_userId_fkey` | `accounts` | `userId` | `users(id)` | `CASCADE` | `CASCADE` |

### 10.4 Secondary (non-unique) indexes

| Index | Table | Column | Purpose |
| :--- | :--- | :--- | :--- |
| `users_role_idx` | `users` | `role` | Filter users by role |
| `users_portalType_idx` | `users` | `portalType` | Portal-based queries |
| `users_status_idx` | `users` | `status` | Account status filtering |
| `users_companyId_idx` | `users` | `companyId` | Company-related lookups (pre-FK) |
| `sessions_userId_idx` | `sessions` | `userId` | Load/revoke a user's sessions |
| `accounts_userId_idx` | `accounts` | `userId` | Load a user's credential/OAuth accounts |
| `verifications_identifier_idx` | `verifications` | `identifier` | Lookups during verification flows |

> Unique constraints are implemented as unique indexes in PostgreSQL (e.g. `users_email_key`), so they also serve lookup performance.

---

## 11. Design Decisions and Rationale

1. **CUID string primary keys.** All tables use `String @id @default(cuid())`. CUIDs are collision-resistant and URL-safe, allow the application to know IDs before insert, and avoid exposing sequential integers. Because generation is application-side, the database columns have **no `DEFAULT`** — rows must always be inserted through Prisma (or supply an explicit ID).
2. **Explicit table mapping.** Models (`PascalCase`) map to plural `snake_case` tables via `@@map` (`User` → `users`), keeping the database conventional while the TypeScript/Prisma layer stays idiomatic.
3. **Better Auth–compatible core tables.** `sessions`, `accounts`, and `verifications` mirror the Better Auth Prisma adapter contract, so authentication is handled by a maintained library rather than custom auth tables. Email/password login is enabled in `server/src/lib/auth.ts`, with hashes stored in `accounts.password`.
4. **Additional domain fields on `User`.** SEIMS-specific fields (`identifier`, `role`, `portalType`, `status`, `phoneNumber`, `companyId`, `createdById`) are declared as Better Auth `additionalFields`, so they are written atomically when an account is provisioned through Better Auth.
5. **Closed, delegated onboarding audit trail.** `createdById` is a self-referencing optional FK recording who provisioned each account (Department Head provisions Students/Mentors/Companies; Company Rep provisions Supervisors). `ON DELETE SET NULL` preserves the provisioned account even if the provisioner record is removed. There is **no public self-registration**.
6. **Dual-portal segregation at the data layer.** `portalType` (`INSIDER` / `OUTSIDER`) is persisted and indexed, enabling portal-based filtering and access checks in addition to `role`.
7. **Secure-by-default account state.** `status` defaults to `PENDING_PASSWORD_CHANGE`, so newly provisioned users must set a password before normal use. The seed script explicitly activates the initial Department Head.
8. **Cascade cleanup of auth artifacts.** Deleting a user cascades to their `sessions` and `accounts`, preventing orphaned tokens/credentials. Session `token` and user `email`/`identifier` are unique to guarantee identity integrity.
9. **Forward-looking `companyId` without a premature FK.** `companyId` is a nullable, indexed string but intentionally **not** a foreign key, because the `Company` model/table does not exist yet. Adding the FK later will require a migration once the companies domain is implemented.
10. **Standalone `verifications` table.** Per the Better Auth contract, verification rows are keyed by an indexed `identifier` string rather than a user FK, allowing verification before a user is fully linked.
11. **Native enums for controlled vocabularies.** `Role`, `PortalType`, and `UserStatus` are PostgreSQL enums, giving database-level validation of allowed values. New values require an enum migration.
12. **Timestamp strategy.** `createdAt` is database-defaulted (`CURRENT_TIMESTAMP`); `updatedAt` is managed by Prisma's `@updatedAt` (no trigger), keeping write logic in one place.
13. **Soft deactivation over hard deletion.** Although cascades exist for auth artifacts, the intended operational policy is to mark users `INACTIVE` rather than delete them, preserving historical/audit references for future domains.

---

## 12. Data Integrity and Security Notes

- **Uniqueness enforced at the database level:** `users.email`, `users.identifier`, and `sessions.token` are unique indexes, not just application checks.
- **Referential integrity:** All three foreign keys are enforced by PostgreSQL; `sessions` and `accounts` cannot reference a non-existent user.
- **Sensitive fields:** `accounts.password` must contain only password hashes (produced by Better Auth). `sessions.token`, `accounts.accessToken`, `accounts.refreshToken`, and `accounts.idToken` are sensitive and must never be logged or returned in API responses.
- **No secrets in the database layer:** `BETTER_AUTH_SECRET`, `DATABASE_URL`, and other secrets live in environment variables (`server/.env`, not committed); see `server/.env.example`.
- **Application-level state rules:** Enum values are constrained by the database, but legal status transitions (e.g. `PENDING_PASSWORD_CHANGE` → `ACTIVE`) are enforced in application/business logic, not by database triggers.
- **Deletion policy:** Prefer `UserStatus.INACTIVE` over row deletion to preserve auditability; cascades are a safety net for auth artifacts, not the primary lifecycle mechanism.

---

## 13. Schema Management and Migration Workflow

1. `schema.prisma` in `server/prisma/` is the **single source of truth**. Do not hand-edit tables in PostgreSQL.
2. Add or change models in `schema.prisma`, then create a migration:
   ```bash
   cd server
   npx prisma migrate dev --name <descriptive_name>
   ```
3. Regenerate the typed client after schema changes: `npm run prisma:generate`.
4. Never destructively alter or remove existing fields/models without explicit team agreement (see `AGENTS.md`, Prime Directive 4).
5. Because no migrations are committed yet, the current schema is applied with the Prisma migrate/`db push` workflow described in [Section 2.1](#21-schema-application--migration-status). Commit migration files alongside the corresponding PR once introduced.
6. Coordinate schema edits across the team because all modules share one `schema.prisma`.

---

## 14. Verification and Consistency

This document was verified against the implementation as follows:

1. Read `server/prisma/schema.prisma` and `server/src/lib/auth.ts` (additional fields, email/password auth).
2. Generated the exact target PostgreSQL DDL from the schema using `prisma migrate diff --from-empty --to-schema-datamodel schema.prisma --script`. The output (see [Appendix B](#appendix-b--generated-postgresql-ddl)) confirms:
   - 3 enum types, 4 tables, 4 primary keys;
   - 3 unique indexes and 7 secondary indexes;
   - 3 foreign keys with the exact `ON DELETE`/`ON UPDATE` actions;
   - All column types, nullability, and defaults.
3. Cross-checked domain intent with `docs/DATABASE_SCHEMA_PLAN.md` (auth domain marked initialized) and `docs/ARCHITECTURE.md`.
4. Inspected the running PostgreSQL instance (`seims_db`) via `information_schema` / `pg_dump`; it contained 0 tables and 0 enums, confirming the schema is defined in Prisma but not yet materialized locally. This document therefore documents the Prisma-defined schema as the authoritative source and states the materialized status explicitly.

If the Prisma schema changes, regenerate the DDL and update this document and the ERD in the same PR.

---

## Appendix A — Planned Entities (NOT Implemented)

> **Warning:** The entities below are **proposed/planned** in [`DATABASE_SCHEMA_PLAN.md`](../DATABASE_SCHEMA_PLAN.md). They **do not** exist in `schema.prisma` or the PostgreSQL database as of this document. They are listed only to make the current-vs-planned boundary explicit. Do **not** treat them as existing tables, and do not reference them from application code until they are implemented and documented here.

| Planned Table | Domain | Status |
| :--- | :--- | :--- |
| `student_profiles` | Profile Extensions | Not implemented |
| `companies` | Companies & Partnerships | Not implemented |
| `company_capacities` | Companies & Partnerships | Not implemented |
| `placement_applications` | Placements & Applications | Not implemented |
| `placements` | Placements & Applications | Not implemented |
| `tasks` | Tasks | Not implemented |
| `reports` | Reports & Feedback | Not implemented |
| `report_comments` | Reports & Feedback | Not implemented |
| `supervisor_reports` | Reports & Feedback | Not implemented |
| `attendances` | Attendance | Not implemented |
| `defense_rooms` | Defense & Evaluation | Not implemented |
| `defense_room_members` | Defense & Evaluation | Not implemented |
| `defense_schedules` | Defense & Evaluation | Not implemented |
| `rubric_criteria` | Defense & Evaluation | Not implemented |
| `defense_evaluations` | Defense & Evaluation | Not implemented |
| `criterion_scores` | Defense & Evaluation | Not implemented |
| `appeals` | Appeals & Notifications | Not implemented |
| `notifications` | Appeals & Notifications | Not implemented |

When any of these are implemented, add their Prisma models, generate the DDL, update this document, and extend the ERD.

---

## Appendix B — Generated PostgreSQL DDL

The following is the DDL Prisma generates from the current `schema.prisma` (verified output). It is provided for reference and for database reviewers.

```sql
-- CreateSchema
CREATE SCHEMA IF NOT EXISTS "public";

-- CreateEnum
CREATE TYPE "Role" AS ENUM ('DEPARTMENT_HEAD', 'STUDENT', 'MENTOR', 'COMPANY_REP', 'SUPERVISOR', 'DEFENSE_COMMITTEE');

-- CreateEnum
CREATE TYPE "PortalType" AS ENUM ('INSIDER', 'OUTSIDER');

-- CreateEnum
CREATE TYPE "UserStatus" AS ENUM ('ACTIVE', 'INACTIVE', 'PENDING_PASSWORD_CHANGE');

-- CreateTable
CREATE TABLE "users" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "emailVerified" BOOLEAN NOT NULL DEFAULT false,
    "image" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "identifier" TEXT NOT NULL,
    "role" "Role" NOT NULL DEFAULT 'STUDENT',
    "portalType" "PortalType" NOT NULL DEFAULT 'INSIDER',
    "status" "UserStatus" NOT NULL DEFAULT 'PENDING_PASSWORD_CHANGE',
    "phoneNumber" TEXT,
    "companyId" TEXT,
    "createdById" TEXT,

    CONSTRAINT "users_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "sessions" (
    "id" TEXT NOT NULL,
    "expiresAt" TIMESTAMP(3) NOT NULL,
    "token" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "ipAddress" TEXT,
    "userAgent" TEXT,
    "userId" TEXT NOT NULL,

    CONSTRAINT "sessions_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "accounts" (
    "id" TEXT NOT NULL,
    "accountId" TEXT NOT NULL,
    "providerId" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "accessToken" TEXT,
    "refreshToken" TEXT,
    "idToken" TEXT,
    "accessTokenExpiresAt" TIMESTAMP(3),
    "refreshTokenExpiresAt" TIMESTAMP(3),
    "scope" TEXT,
    "password" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "accounts_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "verifications" (
    "id" TEXT NOT NULL,
    "identifier" TEXT NOT NULL,
    "value" TEXT NOT NULL,
    "expiresAt" TIMESTAMP(3) NOT NULL,
    "createdAt" TIMESTAMP(3) DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3),

    CONSTRAINT "verifications_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "users_email_key" ON "users"("email");

-- CreateIndex
CREATE UNIQUE INDEX "users_identifier_key" ON "users"("identifier");

-- CreateIndex
CREATE INDEX "users_role_idx" ON "users"("role");

-- CreateIndex
CREATE INDEX "users_portalType_idx" ON "users"("portalType");

-- CreateIndex
CREATE INDEX "users_status_idx" ON "users"("status");

-- CreateIndex
CREATE INDEX "users_companyId_idx" ON "users"("companyId");

-- CreateIndex
CREATE UNIQUE INDEX "sessions_token_key" ON "sessions"("token");

-- CreateIndex
CREATE INDEX "sessions_userId_idx" ON "sessions"("userId");

-- CreateIndex
CREATE INDEX "accounts_userId_idx" ON "accounts"("userId");

-- CreateIndex
CREATE INDEX "verifications_identifier_idx" ON "verifications"("identifier");

-- AddForeignKey
ALTER TABLE "users" ADD CONSTRAINT "users_createdById_fkey" FOREIGN KEY ("createdById") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "sessions" ADD CONSTRAINT "sessions_userId_fkey" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "accounts" ADD CONSTRAINT "accounts_userId_fkey" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;
```

---

## Appendix C — Acceptance Criteria Traceability (Issue #686)

| # | Acceptance Criterion | Where Addressed | Status |
| :-: | :--- | :--- | :--- |
| 1 | Comprehensive database design document in Markdown | This file | Met |
| 2 | All implemented entities and tables documented | §4 Table Inventory, §8 Data Dictionary | Met |
| 3 | Attributes and corresponding data types documented | §8 Data Dictionary | Met |
| 4 | Primary keys, foreign keys, unique constraints, indexes identified | §10 Constraints and Indexes | Met |
| 5 | Relationships documented with cardinalities | §7, §9, ERD | Met |
| 6 | Entity Relationship Diagram prepared | §5, `diagrams/ERD.md`, `diagrams/ERD.mmd` | Met |
| 7 | Data dictionary included | §8 | Met |
| 8 | Important constraints and design decisions explained | §10–§12 | Met |
| 9 | Accurately reflects current Prisma schema and PostgreSQL database | §2.1, §14, Appendix B | Met (Prisma-defined schema documented; materialized state stated) |
| 10 | No proposed/unimplemented entities presented as existing | §2, Appendix A | Met |
| 11 | Document and ERD reviewed for accuracy and completeness | §14 self-verification | Self-verified; independent review pending |
| 12 | All documentation files committed to the repository | Branch `docs/database-design-686` | Met (committed; see Git history) |

---

## Revision History

| Version | Date | Author | Notes |
| :--- | :--- | :--- | :--- |
| 1.0 | 2026-12-08 | @yishaq-official | Initial database design documentation for the implemented Auth & Identity schema (issue #686) |
