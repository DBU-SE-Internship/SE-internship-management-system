# SEIMS Installation and Deployment Guide

> **Project:** Software Engineering Internship Management System (SEIMS)  
> **Architecture:** Decoupled Modular Monolith (`client/` Next.js 16 + `server/` Express v5 + PostgreSQL)  
> **ORM & Auth:** Prisma ORM v6 + Better Auth  
> **Target Deliverable:** `docs/technical/installation-deployment-guide.md`

---

## 1. System Overview & Prerequisites

SEIMS consists of two independent Node.js applications backed by a PostgreSQL database:

| Component | Directory | Stack | Default Local Port |
| :--- | :--- | :--- | :---: |
| **Backend API (`server`)** | `server/` | Node.js, Express v5, TypeScript, Prisma ORM, Better Auth | `5000` |
| **Frontend Web App (`client`)** | `client/` | Next.js 16 (App Router), React 19, TypeScript, Tailwind CSS v4 | `3000` |
| **Database** | — | PostgreSQL (`seims_db`, schema `public`) | `5432` |

### Required Software & Tools
- **Node.js:** `v20.x` LTS or later (matches `.github/workflows/ci.yml` Node 20 target)
- **npm:** `v10.x` or later (bundled with Node.js)
- **PostgreSQL:** `v15` or `v16` (local service or Docker container)
- **Git:** `v2.40+`

---

## 2. Repository Cloning & Project Setup

```bash
git clone <repository-url>
cd SE-internship-management-system
```

Verify the top-level structure contains `client/`, `server/`, and `docs/`.

---

## 3. Environment Variables Configuration

### 3.1 Backend (`server/.env`)
Create `server/.env` from the provided template:

```bash
# macOS / Linux
cp server/.env.example server/.env

# Windows PowerShell
Copy-Item server\.env.example server\.env
```

All required and optional backend variables validated by `server/src/config/env.ts` and used in the codebase:

| Variable | Required | Default (Dev) | Purpose |
| :--- | :---: | :--- | :--- |
| `PORT` | No | `5000` | HTTP port for the Express API server |
| `NODE_ENV` | No | `development` | Runtime mode (`development`, `test`, or `production`) |
| `DATABASE_URL` | **Yes** | — | PostgreSQL connection string (`postgresql://<USER>:<PASSWORD>@<HOST>:<PORT>/<DB>?schema=public`) |
| `BETTER_AUTH_SECRET` | **Yes** | — | Secret key for signing Better Auth sessions/tokens (**minimum 32 characters**) |
| `BETTER_AUTH_URL` | No | `http://localhost:5000` | Public base URL of the backend auth server |
| `CLIENT_URL` | No | `http://localhost:3000` | Allowed CORS origin and trusted Better Auth client origin |
| `SEIMS_ALLOW_GENDER_ALLOCATION` | No | `false` | Optional feature flag controlling gender-based capacity allocation policy |
| `PLACEMENT_APPLICATIONS_PERSISTED` | No | — | Optional flag used by placement matching services/tests |

> [!CAUTION]
> Never commit `server/.env` or expose real database passwords, `BETTER_AUTH_SECRET` values, or private tokens in documentation or version control. Generate a fresh secret for every environment:
> ```bash
> node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
> ```

### 3.2 Frontend (`client/.env.local`)
If the backend runs on a non-default host/port, create `client/.env.local`:

| Variable | Required | Default | Purpose |
| :--- | :---: | :--- | :--- |
| `NEXT_PUBLIC_API_URL` | No | `http://localhost:5000` | Base URL used by `client/lib/api-client.ts`, `client/lib/auth-client.ts`, and feature API modules |

---

## 4. PostgreSQL Database Setup

1. Ensure the PostgreSQL service is running on port `5432`.
2. Create the `seims_db` database (via `psql` or pgAdmin):

```sql
CREATE DATABASE seims_db;
```

3. Update `DATABASE_URL` in `server/.env` with your PostgreSQL username, password, host, port, and database name:

```env
DATABASE_URL="postgresql://<DB_USER>:<DB_PASSWORD>@localhost:5432/seims_db?schema=public"
```

---

## 5. Dependency Installation

### 5.1 Backend (`server/`)
```bash
cd server
npm ci        # or: npm install
```

### 5.2 Frontend (`client/`)
```bash
cd client
npm ci        # or: npm install
```

---

## 6. Prisma Database Initialization, Migration & Seeding

From the `server/` directory:

1. **Validate the Prisma schema & generate the Prisma Client:**
   ```bash
   npx prisma validate
   npm run prisma:generate
   ```

2. **Apply database migrations (development):**
   ```bash
   npx prisma migrate dev
   ```
   *(If initializing a fresh local database where historical incremental migrations conflict, sync the schema directly using `npx prisma db push`.)*

3. **Seed initial accounts and sample data:**
   ```bash
   npm run prisma:seed
   ```
   This runs `server/prisma/seed.ts` and provisions demo accounts via Better Auth. Optional `SEED_*` environment variables (e.g., `SEED_DH_EMAIL`, `SEED_DH_PASSWORD`, `SEED_DH_IDENTIFIER`) can override the default seeded Department Head values.

4. *(Optional)* **Inspect the database in Prisma Studio:**
   ```bash
   npm run prisma:studio
   ```

---

## 7. Running the Application Locally

Start the backend and frontend in separate terminals:

### Terminal 1 — Backend API (`http://localhost:5000`)
```bash
cd server
npm run dev
```

### Terminal 2 — Frontend App (`http://localhost:3000`)
```bash
cd client
npm run dev
```

---

## 8. Application Verification Steps

1. **Backend Health Check:**
   ```bash
   curl http://localhost:5000/api/health
   ```
   Expected `200 OK` response:
   ```json
   {
     "success": true,
     "data": {
       "status": "ok",
       "service": "SEIMS Backend API",
       "timestamp": "..."
     }
   }
   ```
2. **Frontend Availability:** Open `http://localhost:3000` in your browser and confirm the login/portal page renders without console or CORS errors.
3. **Database Connectivity:** Verify tables exist in `seims_db` via pgAdmin or `npx prisma studio` (55 application tables + `_prisma_migrations`).
4. **Code Quality & Type Checks (matching `.github/workflows/ci.yml`):**
   ```bash
   # Backend
   cd server
   npm run lint
   npm run type-check
   npm run build

   # Frontend
   cd client
   npm run lint
   npm run type-check
   npm run build
   ```

---

## 9. Production Deployment Architecture & Procedure

### 9.1 Deployment Architecture
SEIMS deploys as two decoupled Node.js services behind an HTTPS reverse proxy (e.g., Nginx / Caddy) connected to a managed PostgreSQL instance:

```text
[ Browser / Clients ]
        │ HTTPS (443)
        ▼
[ Reverse Proxy (TLS Termination) ]
   ├──► https://app.example.com  ──► Next.js Server (`client`: port 3000)
   └──► https://api.example.com  ──► Express API    (`server`: port 5000)
                                          │
                                          ▼
                                 [ PostgreSQL 15/16 ]
```

### 9.2 Backend Build & Deployment (`server/`)
1. Install production + build dependencies:
   ```bash
   cd server
   npm ci
   ```
2. Generate Prisma Client and apply pending migrations **non-destructively**:
   ```bash
   npm run prisma:generate
   npx prisma migrate deploy
   ```
3. Compile TypeScript (`dist/src/server.js`):
   ```bash
   npm run build
   ```
4. Start the production server under a process manager (e.g., PM2 or systemd):
   ```bash
   NODE_ENV=production npm start
   ```
   *(Executes `node dist/src/server.js` as configured in `server/package.json`.)*

### 9.3 Frontend Build & Deployment (`client/`)
1. Set `NEXT_PUBLIC_API_URL` to the production HTTPS API URL (e.g., `https://api.example.com`).
2. Install dependencies and build the Next.js production bundle:
   ```bash
   cd client
   npm ci
   npm run build
   ```
3. Start the Next.js production server:
   ```bash
   npm start
   ```

---

## 10. Production Configuration & Security Precautions

1. **Strong `BETTER_AUTH_SECRET`:** Use a cryptographically random secret of at least 32 characters (64+ hex characters recommended). Never reuse development secrets in production.
2. **HTTPS / TLS Everywhere:** Terminate TLS at the reverse proxy and set `BETTER_AUTH_URL` and `CLIENT_URL` to `https://` URLs so session cookies are transmitted securely.
3. **Strict CORS Origin:** Set `CLIENT_URL` to the exact production frontend origin (`https://app.example.com`); avoid wildcards since `credentials: true` is enabled in `server/src/app.ts`.
4. **Production Error Masking:** Set `NODE_ENV=production` so `errorHandler` hides internal error stack/messages on `500` responses and Prisma disables verbose query logging.
5. **Rate Limiting:** `loginRateLimiter` (20 attempts / 15 min per IP) and `passwordResetRateLimiter` (10 requests / 15 min per IP) are active; ensure the reverse proxy forwards `X-Forwarded-For` appropriately if running behind a proxy.
6. **Least-Privilege Database Access & Backups:** Use a dedicated PostgreSQL role for the application (not the `postgres` superuser) and schedule automated daily `pg_dump` backups.
7. **File Upload Storage:** Uploaded documents (reports, appeal evidence, task attachments, chat files) are stored on local disk by default; ensure persistent volume mounts and regular backups in production.

---

## 11. Troubleshooting Common Setup Issues

| Symptom / Error | Likely Cause | Resolution |
| :--- | :--- | :--- |
| `Error: P1001: Can't reach database server at localhost:5432` | PostgreSQL service is stopped or `DATABASE_URL` host/port is wrong | Start the PostgreSQL service and verify `DATABASE_URL` in `server/.env` |
| `❌ Invalid environment variables: BETTER_AUTH_SECRET` | Missing `server/.env` or `BETTER_AUTH_SECRET` < 32 chars | Copy `server/.env.example` to `server/.env` and set a 32+ character secret |
| `'next' is not recognized` or `Cannot find module '...'` | Dependencies not installed in `client/` (or after switching branches) | Run `npm install` (or `npm ci`) inside `client/` |
| `Error: P3018` during `prisma migrate dev` on existing DB | Incremental migration history out of sync with current schema | On a local dev DB, run `npx prisma db push --force-reset` followed by `npm run prisma:seed` |
| CORS / cookie authentication fails in browser | `CLIENT_URL` mismatch (e.g., `127.0.0.1` vs `localhost`) | Ensure `CLIENT_URL` in `server/.env` matches the exact browser origin |
| `EADDRINUSE: address already in use :::5000` or `:3000` | Another process is already listening on port `5000` or `3000` | Stop the conflicting process or change `PORT` in `server/.env` |
