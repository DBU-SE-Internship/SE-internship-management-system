# SEIMS Entity Relationship Diagram (ERD)

> **Scope:** Implemented database schema only (Auth & Identity domain).
> **Source of truth:** `server/prisma/schema.prisma`
> **Related document:** [`../database-design.md`](../database-design.md)
> **Mermaid source:** [`ERD.mmd`](./ERD.mmd)

This ERD reflects the **currently implemented** PostgreSQL tables. Planned entities (companies, placements, reports, defense, etc.) are intentionally **excluded** because they do not exist in the database yet. See [Appendix A of the database design](../database-design.md#appendix-a--planned-entities-not-implemented).

---

## Implemented ERD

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

---

## Relationship Summary

| Relationship | Cardinality | FK Column | On Delete |
| :--- | :--- | :--- | :--- |
| `User` owns `Session` | 1 : 0..N | `sessions.userId` | `CASCADE` |
| `User` owns `Account` | 1 : 0..N | `accounts.userId` | `CASCADE` |
| `User` provisions `User` | 0..1 : 0..N | `users.createdById` | `SET NULL` |
| `Verification` (standalone) | — | — | — |

> `users.companyId` is an indexed nullable string but **not** a foreign key in the current schema, because the `Company` model is not implemented yet.

---

## Regenerating the ERD

If the schema changes:

1. Update `server/prisma/schema.prisma`.
2. Update the Mermaid block above and in `ERD.mmd`.
3. Regenerate the DDL with:
   ```bash
   cd server
   npx prisma migrate diff --from-empty --to-schema-datamodel prisma/schema.prisma --script
   ```
4. Update `docs/technical/database-design.md` (data dictionary and DDL appendix) in the same PR.
