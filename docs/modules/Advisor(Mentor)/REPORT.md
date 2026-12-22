# Implementation Report & API Contract — Academic Advisor (`MENTOR`)

> **Module:** `mentor` (`server/src/modules/mentor/`)  
> **Actor / Role:** Academic Advisor (`MENTOR`, `INSIDER` portal)  
> **Covered Issues:** `#66` (Assigned Student Count API), `#67` (Pending Weekly Reports Count API), `#68` (Next Supervision Visit Retrieval API)  
> **Functional Requirements:** `FR-1.1`, `FR-1.3`, `FR-1.4`  
> **Conventions:** Follows [API_CONVENTIONS.md](../../API_CONVENTIONS.md) & [DATABASE_SCHEMA_PLAN.md](../../DATABASE_SCHEMA_PLAN.md)

---

## 1. Summary of What Was Implemented (PR 1)

| Component | File | Purpose |
| :--- | :--- | :--- |
| **Types** | `server/src/modules/mentor/mentor.types.ts` | Strict TypeScript DTOs (no `any`) |
| **Validation** | `server/src/modules/mentor/mentor.validation.ts` | Zod query schema (prevents client-side `mentorId` spoofing) |
| **Auth Guard** | `server/src/modules/mentor/mentor.middleware.ts` | Enforces Better Auth session (`401`) and `MENTOR` role (`403`) |
| **Service** | `server/src/modules/mentor/mentor.service.ts` | Mentor-scoped aggregations and next-visit filtering |
| **Controller** | `server/src/modules/mentor/mentor.controller.ts` | Returns standardized `{ success: true, data }` JSON envelopes |
| **Routes** | `server/src/modules/mentor/mentor.routes.ts` | Express router mounted at `/api/mentor` in `server/src/routes.ts` |

### Real vs. Mocked Data
- **Real (PostgreSQL + Better Auth):** User authentication, session cookies, and `MENTOR` role verification (`users`, `sessions`, `accounts`).
- **Temporary Mock Data (`mentor.service.ts`):** `Placement`, `Report`, and `SupervisionVisit` records are temporarily mocked in `mentor.service.ts` because those tables are not yet migrated in `server/prisma/schema.prisma`.

---

## 2. APIs Provided by Mentor Module

All endpoints require an authenticated `MENTOR` session cookie.

| Endpoint | Issue / FR | Description |
| :--- | :--- | :--- |
| `GET /api/mentor/dashboard` | `#64` (`FR-1`) | Aggregated dashboard summary (student counts, pending reports, next visit) |
| `GET /api/mentor/dashboard/assigned-students-count` | `#66` (`FR-1.1`) | Total unique assigned students & active placements for the logged-in mentor |
| `GET /api/mentor/dashboard/pending-reports-count` | `#67` (`FR-1.3`) | Count of `WEEKLY` reports with status `SUBMITTED` awaiting mentor review |
| `GET /api/mentor/dashboard/next-visit` | `#68` (`FR-1.4`) | Earliest upcoming supervision visit (`scheduledAt > now`, excluding `CANCELLED` & `COMPLETED`), or `null` |

### Response Examples (`200 OK`)

**`GET /api/mentor/dashboard`**
```json
{
  "success": true,
  "data": {
    "mentorId": "uM4gpBSCz7yDl3Pgz82rPPF4MNhHFalB",
    "assignedStudentsCount": 5,
    "activePlacementsCount": 4,
    "pendingWeeklyReportsCount": 3,
    "nextVisit": {
      "id": "vis-302",
      "mentorId": "uM4gpBSCz7yDl3Pgz82rPPF4MNhHFalB",
      "studentId": "stu-02",
      "studentName": "Sara Mekonnen",
      "studentIdentifier": "UGR/1428/14",
      "companyName": "Commercial Bank of Ethiopia - Tech Hub",
      "supervisorName": "Tigist Hailu",
      "scheduledAt": "2026-12-05T13:30:13.028Z",
      "purpose": "Midterm internship progress & workplace evaluation",
      "location": "CBE Tech Hub, Room 204",
      "status": "CONFIRMED"
    },
    "lastUpdatedAt": "2026-12-02T13:30:00.000Z"
  }
}
```

**`GET /api/mentor/dashboard/assigned-students-count`**
```json
{
  "success": true,
  "data": {
    "mentorId": "uM4gpBSCz7yDl3Pgz82rPPF4MNhHFalB",
    "assignedStudentsCount": 5,
    "activePlacementsCount": 4
  }
}
```

**`GET /api/mentor/dashboard/pending-reports-count`**
```json
{
  "success": true,
  "data": {
    "mentorId": "uM4gpBSCz7yDl3Pgz82rPPF4MNhHFalB",
    "pendingWeeklyReportsCount": 3
  }
}
```

**`GET /api/mentor/dashboard/next-visit`**
```json
{
  "success": true,
  "data": {
    "id": "vis-302",
    "mentorId": "uM4gpBSCz7yDl3Pgz82rPPF4MNhHFalB",
    "studentId": "stu-02",
    "studentName": "Sara Mekonnen",
    "studentIdentifier": "UGR/1428/14",
    "companyName": "Commercial Bank of Ethiopia - Tech Hub",
    "supervisorName": "Tigist Hailu",
    "scheduledAt": "2026-12-05T13:30:13.028Z",
    "purpose": "Midterm internship progress & workplace evaluation",
    "location": "CBE Tech Hub, Room 204",
    "status": "CONFIRMED"
  }
}
```

### Error Responses

| HTTP Status | `error.code` | Cause |
| :--- | :--- | :--- |
| `401` | `UNAUTHENTICATED` | Missing or expired Better Auth session cookie |
| `403` | `FORBIDDEN` | Authenticated user does not have `role === "MENTOR"` |

---

## 3. Dependencies Needed From Other Modules

Once shared Prisma tables are migrated, `mentor.service.ts` will replace mock data with queries against:

| Owning Module | Table / Model | Fields Required by Mentor Dashboard |
| :--- | :--- | :--- |
| **Placements (`placements`)** | `Placement` | `id`, `studentId`, `mentorId`, `status` (`ASSIGNED` \| `ACTIVE` \| `COMPLETED` \| `TERMINATED`) |
| **Reports (`reports`)** | `Report` | `id`, `placementId`, `reportType` (`WEEKLY`), `status` (`SUBMITTED`) |

---

## 4. Verification Results

- **TypeScript Build:** `npm run build` (`tsc`) passed with 0 errors.
- **Postman Verification:** Tested with real PostgreSQL Better Auth session (`MENTOR`); all 4 endpoints returned `200 OK` with expected JSON envelopes.
