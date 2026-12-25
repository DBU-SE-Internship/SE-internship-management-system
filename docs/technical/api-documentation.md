# SEIMS Backend API Documentation

> **Project:** Software Engineering Internship Management System (SEIMS)  
> **Runtime:** Node.js + Express v5 + TypeScript  
> **Base URL:** `http://localhost:5000` (API prefix `/api`)  
> **Authentication:** Better Auth (HTTP-only session cookies)  
> **Validation:** Zod (`server/src/shared/middleware/validate.ts`)  
> **Verified Against:** Implemented routes, controllers, middleware, and Zod schemas (355 module endpoints + Better Auth & Health endpoints)

---

## 1. Architecture & Global Endpoints

### 1.1 Entrypoint & Middleware Stack (`server/src/app.ts`)
1. **CORS:** Configured for `env.CLIENT_URL` (default `http://localhost:3000`) with `credentials: true`.
2. **Better Auth Wildcard Handler:** `ALL /api/auth/*splat` is mounted **before** `express.json()` and handled directly by `toNodeHandler(auth)`.
3. **Body Parsers:** `express.json()` and `express.urlencoded({ extended: true })` (raw binary parsers `express.raw(...)` are used on file-upload routes).
4. **Central API Router:** All domain modules are mounted under `/api` via `server/src/routes.ts`.
5. **404 & Error Handler:** Unmatched routes hit `notFoundHandler` (`404 NOT_FOUND`); all errors pass through `errorHandler`.

### 1.2 Health Check Endpoint
- **Method & Path:** `GET /api/health`
- **Auth:** Public (no authentication required)
- **Response (`200 OK`):**
```json
{
  "success": true,
  "data": {
    "status": "ok",
    "service": "SEIMS Backend API",
    "timestamp": "2026-12-18T17:00:00.000Z"
  }
}
```

### 1.3 Better Auth Wildcard Endpoint
- **Method & Path:** `ALL /api/auth/*splat`
- **Purpose:** Handled natively by Better Auth (`better-auth/node`) for session cookies, sign-in/sign-out, and auth callbacks.
- **Portal-Specific Auth:** Application-level login, password change, and password reset workflows are exposed under `/api/portal-auth/*` (see Section 4.1).

---

## 2. Authentication, Authorization & Middleware

| Middleware | File | Behavior & Failure Response |
| :--- | :--- | :--- |
| `authenticateSession` | `shared/middleware/auth.middleware.ts` | Resolves Better Auth session from request cookies/headers (`auth.api.getSession`). Attaches `req.user` and `req.session`. Returns `401 UNAUTHENTICATED` if missing/invalid, or `403 FORBIDDEN` if `status === "INACTIVE"` or `accessExpiresAt <= now`. |
| `requireActiveAccount` | `shared/middleware/auth.middleware.ts` | Blocks `INACTIVE` and `PENDING_PASSWORD_CHANGE` users (`403 FORBIDDEN`) until initial password setup is completed. |
| `requireRole(roles)` | `shared/middleware/rbac.middleware.ts` | Restricts access to one of the 7 roles: `DEPARTMENT_HEAD`, `STUDENT`, `MENTOR`, `COMPANY_REP`, `SUPERVISOR`, `DEFENSE_COMMITTEE`, `SYSTEM_ADMIN`. Returns `403 FORBIDDEN` otherwise. |
| `requirePortal(portal)` | `shared/middleware/rbac.middleware.ts` | Enforces portal segregation: `INSIDER` (University) vs `OUTSIDER` (Industry Partners). Returns `403 FORBIDDEN` on mismatch. |
| `requireCompanyAccess` | `shared/middleware/company-access.middleware.ts` | Allows `DEPARTMENT_HEAD` for any company, or `ACTIVE` `COMPANY_REP` only for their own `companyId`. |
| `requireVerifiedCompanyAccess` | `modules/companies/companies.middleware.ts` | Blocks `COMPANY_REP` / `SUPERVISOR` unless user is `ACTIVE`, company profile is completed & verified, and partnership is `ACTIVE` and not MoU-expired (`403 FORBIDDEN`). |
| `validate({ params, query, body })` | `shared/middleware/validate.ts` | Validates request inputs with Zod; throws `ZodError` handled as `422 VALIDATION_ERROR`. |
| `loginRateLimiter` / `passwordResetRateLimiter` | `shared/middleware/rateLimiter.ts` | In-memory IP rate limits: 20 req / 15 min for login, 10 req / 15 min for password reset (`429 TOO_MANY_REQUESTS` with `Retry-After` header). |

---

## 3. Standard Response & Error Formats

### 3.1 Success Envelope (`ApiResponse.success` / `ApiResponse.created`)
```json
{
  "success": true,
  "message": "Optional operation message",
  "data": {}
}
```

### 3.2 Paginated List Envelope (`ApiResponse.paginated`)
```json
{
  "success": true,
  "data": [],
  "pagination": {
    "page": 1,
    "limit": 10,
    "totalItems": 42,
    "totalPages": 5,
    "hasNextPage": true,
    "hasPrevPage": false
  }
}
```

### 3.3 Error Envelope (`errorHandler` & `AppError`)
```json
{
  "success": false,
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Input validation failed. Please check the submitted fields.",
    "details": [
      { "field": "email", "message": "Please provide a valid email address" }
    ]
  }
}
```

### 3.4 HTTP Status Codes & Error Codes Used in Implementation
| Status | Error Code(s) | Cause |
| :---: | :--- | :--- |
| `400` | `BAD_REQUEST`, `VALIDATION_ERROR`, `INVALID_STATE`, `SIGNATURE_REQUIRED`, `INVALID_FILE_TYPE` | Invalid request state, invalid file type, or domain validation failure |
| `401` | `UNAUTHENTICATED` | Missing, invalid, or expired session / invalid login credentials |
| `403` | `FORBIDDEN` | Insufficient role/portal, inactive/pending account, unverified company, or ownership mismatch |
| `404` | `NOT_FOUND` | Route or target database record not found (including Prisma `P2025`) |
| `409` | `CONFLICT`, `INVALID_STATUS_TRANSITION` | Duplicate unique field (`P2002`), state conflict, or concurrent modification |
| `413` | `FILE_TOO_LARGE` | Uploaded file or ZIP archive exceeds size/count limit |
| `422` | `VALIDATION_ERROR` | Zod schema validation failure or rubric/grade precondition error |
| `429` | `TOO_MANY_REQUESTS` | Rate limit exceeded on login or password reset |
| `500` | `INTERNAL_SERVER_ERROR` | Unhandled server or database exception |
| `503` | `SERVICE_UNAVAILABLE` | Dependent placement persistence unavailable |

---

## 4. API Endpoints by Module

| # | Module | Base Path | Endpoints |
| :---: | :--- | :--- | :---: |
| 1 | Portal Authentication | `/api/portal-auth` | 10 |
| 2 | User & Stakeholder Provisioning | `/api/users` | 3 |
| 3 | Companies & Company Representative Portal | `/api/companies` | 78 |
| 4 | Department Head Management | `/api/department-head` | 79 |
| 5 | Academic Mentor Portal | `/api/mentor` | 37 |
| 6 | Student Portal | `/api/student` | 54 |
| 7 | Industry Supervisor & Cross-Role Supervision | `/api/supervisor` | 69 |
| 8 | Defense Committee | `/api/defense-committee` | 7 |
| 9 | Grading & Consolidation | `/api/grading` | 8 |
| 10 | System Administration | `/api/admin` | 10 |

### 4.1 Portal Authentication (`/api/portal-auth`)

Portal login, logout, session inspection, password change, and password reset endpoints wrapping Better Auth.

| Method | Endpoint | Purpose & Expected Behavior | Auth / Roles / Middleware | Success | Handler |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `POST` | `/api/portal-auth/login` | Login | Rate Limit: 20 req / 15 min | 200 OK | `loginHandler` |
| `POST` | `/api/portal-auth/logout` | Logout | authenticateSession | 200 OK | `logoutHandler` |
| `GET` | `/api/portal-auth/me` | Get me | authenticateSession | 200 OK | `getMeHandler` |
| `GET` | `/api/portal-auth/profile` | Get profile | authenticateSession | 200 OK | `getProfileHandler` |
| `PATCH` | `/api/portal-auth/profile` | Update profile | authenticateSession | 200 OK | `updateProfileHandler` |
| `GET` | `/api/portal-auth/sessions` | List sessions | authenticateSession | 200 OK | `listSessionsHandler` |
| `POST` | `/api/portal-auth/sessions/revoke-others` | Revoke other sessions | authenticateSession | 200 OK | `revokeOtherSessionsHandler` |
| `POST` | `/api/portal-auth/change-password` | Change password | authenticateSession | 200 OK | `changePasswordHandler` |
| `POST` | `/api/portal-auth/forgot-password` | Forgot password | Rate Limit: 10 req / 15 min | 200 OK | `forgotPasswordHandler` |
| `POST` | `/api/portal-auth/reset-password` | Reset password | Public | 200 OK | `resetPasswordHandler` |

#### Request Validation Schemas — Portal Authentication (`/api/portal-auth`)

##### `POST /api/portal-auth/login`
- **BODY** (`portalLoginSchema`):
```ts
export const portalLoginSchema = z.object({
  email: z
    .string()
    .trim()
    .min(1, 'Email is required')
    .max(254, 'Email address is too long')
    .email('Please provide a valid email address')
    .transform((value) => value.toLowerCase()),
  password: z
    .string()
    .min(1, 'Password is required')
    .max(128, 'Password cannot exceed 128 characters'),
});
```
##### `PATCH /api/portal-auth/profile`
- **BODY** (`updateProfileSchema`):
```ts
export const updateProfileSchema = z.object({
  phoneNumber: z
    .union([
      z.literal(''),
      z
        .string()
        .trim()
        .regex(
          ETHIOPIAN_PHONE_REGEX,
          'Phone number must start with +2519, +2517, 09, or 07 followed by 8 digits'
        ),
    ])
    .nullable()
    .optional()
    .transform((value) =>
      value && value.trim().length > 0 ? value.trim() : null
    ),
});
```
##### `POST /api/portal-auth/change-password`
- **BODY** (`changePasswordSchema`):
```ts
export const changePasswordSchema = z
  .object({
    currentPassword: z
      .string()
      .min(1, 'Current password is required')
      .max(128, 'Password cannot exceed 128 characters'),
    newPassword: z
      .string()
      .min(8, 'New password must be at least 8 characters')
      .max(128, 'New password cannot exceed 128 characters')
      .regex(/[A-Z]/, 'New password must contain at least one uppercase letter')
      .regex(/[a-z]/, 'New password must contain at least one lowercase letter')
      .regex(/[0-9]/, 'New password must contain at least one number'),
    confirmPassword: z
      .string()
      .min(1, 'Please confirm your new password')
      .max(128, 'Password cannot exceed 128 characters'),
  })
  .refine((data) => data.newPassword === data.confirmPassword, {
    message: 'Passwords do not match',
    path: ['confirmPassword'],
  })
  .refine((data) => data.currentPassword !== data.newPassword, {
    message: 'New password must be different from your current password',
    path: ['newPassword'],
  });
```
##### `POST /api/portal-auth/forgot-password`
- **BODY** (`forgotPasswordSchema`):
```ts
export const forgotPasswordSchema = z.object({
  email: z
    .string()
    .trim()
    .min(1, 'Email is required')
    .max(254, 'Email address is too long')
    .email('Please provide a valid email address')
    .transform((value) => value.toLowerCase()),
});
```
##### `POST /api/portal-auth/reset-password`
- **BODY** (`resetPasswordSchema`):
```ts
export const resetPasswordSchema = z
  .object({
    token: z.string().trim().min(1, 'Reset token is required'),
    newPassword: z
      .string()
      .min(8, 'New password must be at least 8 characters')
      .max(128, 'New password cannot exceed 128 characters')
      .regex(/[A-Z]/, 'New password must contain at least one uppercase letter')
      .regex(/[a-z]/, 'New password must contain at least one lowercase letter')
      .regex(/[0-9]/, 'New password must contain at least one number'),
    confirmPassword: z
      .string()
      .min(1, 'Please confirm your new password')
      .max(128, 'Password cannot exceed 128 characters'),
  })
  .refine((data) => data.newPassword === data.confirmPassword, {
    message: 'Passwords do not match',
    path: ['confirmPassword'],
  });
```

### 4.2 User & Stakeholder Provisioning (`/api/users`)

Closed, delegated onboarding endpoints used by the Department Head to provision Students, Academic Mentors, and Partner Companies with their initial Company Representative.

| Method | Endpoint | Purpose & Expected Behavior | Auth / Roles / Middleware | Success | Handler |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `POST` | `/api/users/students` | Register student | authenticateSession; Roles: DEPARTMENT_HEAD | 201 Created | `registerStudentHandler` |
| `POST` | `/api/users/mentors` | Register mentor | authenticateSession; Roles: DEPARTMENT_HEAD | 201 Created | `registerMentorHandler` |
| `POST` | `/api/users/companies` | Register company | authenticateSession; Roles: DEPARTMENT_HEAD | 201 Created | `registerCompanyHandler` |

#### Request Validation Schemas — User & Stakeholder Provisioning (`/api/users`)

##### `POST /api/users/students`
- **BODY** (`registerStudentSchema`):
```ts
export const registerStudentSchema = z.object({
  studentId: z
    .string()
    .trim()
    .min(1, 'Student ID is required')
    .max(20, 'Student ID is too long')
    .regex(/^DBU\d{7}$/, 'Student ID must be in format DBU1601321 (DBU + 7 digits)')
    .transform((val) => val.toUpperCase()),
  firstName: z
    .string()
    .trim()
    .min(1, 'First name is required')
    .max(100, 'First name is too long'),
  middleName: z
    .string({ required_error: 'Middle name is required' })
    .trim()
    .min(1, 'Middle name is required')
    .max(100, 'Middle name is too long'),
  lastName: z
    .string()
    .trim()
    .min(1, 'Last name is required')
    .max(100, 'Last name is too long'),
  gender: z.enum(['MALE', 'FEMALE'], {
    required_error: 'Gender is required',
  }),
  email: z
    .string()
    .trim()
    .max(254, 'Email address is too long')
    .email('Please provide a valid email address')
    .transform((val) => val.toLowerCase()),
  phoneNumber: optionalPhoneSchema,
  department: z.enum(['SE', 'CS', 'DS', 'IS', 'IT'], {
    required_error: 'Department is required',
  }),
  program: z.enum(['REGULAR', 'EXTENSION'], {
    required_error: 'Program is required',
  }),
  batch: z
    .string()
    .trim()
    .regex(/^\d{4}$/, 'Batch must be a 4-digit year, e.g. 2015'),
  enrollmentStatus: z.enum(
    ['ACTIVE', 'INACTIVE', 'GRADUATED', 'SUSPENDED', 'WITHDRAWN'],
    { required_error: 'Enrollment status is required' }
  ),
  cgpa: z
    .number({
      required_error: 'CGPA is required',
      invalid_type_error: 'CGPA must be a number',
    })
    .min(0, 'CGPA must be between 0.00 and 4.00')
    .max(4, 'CGPA must be between 0.00 and 4.00'),
});
```
##### `POST /api/users/mentors`
- **BODY** (`registerMentorSchema`):
```ts
export const registerMentorSchema = z.object({
  title: z.enum(['Dr', 'Prof', 'Mr', 'Ms', 'Mrs'], {
    required_error: 'Title is required',
  }),
  firstName: z
    .string()
    .trim()
    .min(1, 'First name is required')
    .max(100, 'First name is too long'),
  middleName: z
    .string({ required_error: 'Middle name is required' })
    .trim()
    .min(1, 'Middle name is required')
    .max(100, 'Middle name is too long'),
  lastName: z
    .string()
    .trim()
    .min(1, 'Last name is required')
    .max(100, 'Last name is too long'),
  email: z
    .string()
    .trim()
    .max(254, 'Email address is too long')
    .email('Please provide a valid email address')
    .transform((val) => val.toLowerCase()),
  phoneNumber: optionalPhoneSchema,
});
```
##### `POST /api/users/companies`
- **BODY** (`registerCompanySchema`):
```ts
export const registerCompanySchema = z.object({
  companyName: z
    .string()
    .trim()
    .min(2, 'Company name is required')
    .max(150, 'Company name is too long'),
  industrySector: z
    .string()
    .trim()
    .min(2, 'Industry sector is required')
    .max(100, 'Industry sector is too long'),
  tinNumber: z
    .string()
    .trim()
    .min(1, 'TIN / business registration number is required')
    .max(50, 'TIN number is too long')
    .transform((val) => val.toUpperCase()),
  city: z
    .string()
    .trim()
    .min(2, 'City is required')
    .max(100, 'City is too long'),
  region: z
    .string()
    .trim()
    .min(2, 'Region is required')
    .max(100, 'Region is too long'),
  specificAddress: z
    .string()
    .trim()
    .min(2, 'Specific address is required')
    .max(255, 'Specific address is too long'),
  website: optionalWebsiteSchema,
  companyEmail: optionalEmailSchema,
  mouReferenceNumber: z
    .string()
    .trim()
    .optional()
    .transform((val) => (val && val.length > 0 ? val : undefined)),
  partnershipStatus: z.enum(['PENDING', 'ACTIVE']).optional(),
  mouStartDate: z
    .string()
    .trim()
    .datetime({ message: 'MoU start date must be a valid ISO-8601 date' })
    .optional(),
  mouEndDate: z
    .string()
    .trim()
    .datetime({ message: 'MoU end date must be a valid ISO-8601 date' })
    .optional(),
  repFirstName: z
    .string()
    .trim()
    .min(1, "Representative's first name is required")
    .max(100, 'First name is too long'),
  repMiddleName: z
    .string()
    .trim()
    .max(100, 'Middle name is too long')
    .optional()
    .transform((val) => val || undefined),
  repLastName: z
    .string()
    .trim()
    .min(1, "Representative's last name is required")
    .max(100, 'Last name is too long'),
  repEmail: z
    .string()
    .trim()
    .max(254, 'Email address is too long')
    .email('Please provide a valid representative email address')
    .transform((val) => val.toLowerCase()),
  repPhoneNumber: optionalPhoneSchema,
  repJobTitle: z
    .string()
    .trim()
    .optional()
    .transform((val) => (val && val.length > 0 ? val : undefined)),
  repDepartment: z
    .string()
    .trim()
    .optional()
    .transform((val) => (val && val.length > 0 ? val : undefined)),
});
```

### 4.3 Companies & Company Representative Portal (`/api/companies`)

Company onboarding, profile completion, partnership verification, capacity announcements, selection criteria, placements, industry supervisor provisioning, student-supervisor assignments, and Department Head capacity review.

| Method | Endpoint | Purpose & Expected Behavior | Auth / Roles / Middleware | Success | Handler |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `GET` | `/api/companies/me/onboarding-status` | Get company onboarding status | authenticateSession; Portal: OUTSIDER; Roles: COMPANY_REP | 200 OK | `getCompanyOnboardingStatusHandler` |
| `GET` | `/api/companies/me` | Get my company profile | authenticateSession; Portal: OUTSIDER; Roles: COMPANY_REP | 200 OK | `getMyCompanyProfileHandler` |
| `POST` | `/api/companies/me/complete-profile` | Complete my company profile | authenticateSession; Portal: OUTSIDER; Roles: COMPANY_REP | 200 OK | `completeMyCompanyProfileHandler` |
| `PATCH` | `/api/companies/me` | Update my company profile | authenticateSession; Portal: OUTSIDER; Roles: COMPANY_REP | 200 OK | `updateMyCompanyProfileHandler` |
| `GET` | `/api/companies/me/verification-status` | Get my company verification status | authenticateSession; Portal: OUTSIDER; Roles: COMPANY_REP | 200 OK | `getMyCompanyVerificationStatusHandler` |
| `GET` | `/api/companies/me/internship-access` | Check internship access | authenticateSession; requireVerifiedCompanyAccess; Portal: OUTSIDER; Roles: COMPANY_REP | 200 OK | `checkInternshipAccessHandler` |
| `GET` | `/api/companies/me/reports` | Get my company reports | authenticateSession; requireVerifiedCompanyAccess; Portal: OUTSIDER; Roles: COMPANY_REP | 200 OK | `getMyCompanyReportsHandler` |
| `POST` | `/api/companies/me/capacities` | Create capacity | authenticateSession; requireVerifiedCompanyAccess; Portal: OUTSIDER; Roles: COMPANY_REP | 201 Created | `createCapacityHandler` |
| `GET` | `/api/companies/me/capacities` | List my capacities | authenticateSession; requireVerifiedCompanyAccess; Portal: OUTSIDER; Roles: COMPANY_REP | 200 OK | `listMyCapacitiesHandler` |
| `GET` | `/api/companies/me/capacities/:capacityId` | Get my capacity by id | authenticateSession; requireVerifiedCompanyAccess; Portal: OUTSIDER; Roles: COMPANY_REP | 200 OK | `getMyCapacityByIdHandler` |
| `PATCH` | `/api/companies/me/capacities/:capacityId` | Update my capacity draft | authenticateSession; requireVerifiedCompanyAccess; Portal: OUTSIDER; Roles: COMPANY_REP | 200 OK | `updateMyCapacityDraftHandler` |
| `DELETE` | `/api/companies/me/capacities/:capacityId` | Delete my capacity draft | authenticateSession; requireVerifiedCompanyAccess; Portal: OUTSIDER; Roles: COMPANY_REP | 200 OK | `deleteMyCapacityDraftHandler` |
| `POST` | `/api/companies/me/capacities/:capacityId/submit` | Submit my capacity | authenticateSession; requireVerifiedCompanyAccess; Portal: OUTSIDER; Roles: COMPANY_REP | 200 OK | `submitMyCapacityHandler` |
| `POST` | `/api/companies/me/capacities/:capacityId/resubmit` | Resubmit my capacity | authenticateSession; requireVerifiedCompanyAccess; Portal: OUTSIDER; Roles: COMPANY_REP | 200 OK | `resubmitMyCapacityHandler` |
| `GET` | `/api/companies/me/capacities/:capacityId/history` | Get my capacity history | authenticateSession; requireVerifiedCompanyAccess; Portal: OUTSIDER; Roles: COMPANY_REP | 200 OK | `getMyCapacityHistoryHandler` |
| `GET` | `/api/companies/me/capacities/:capacityId/criteria` | Get my capacity criteria | authenticateSession; requireVerifiedCompanyAccess; Portal: OUTSIDER; Roles: COMPANY_REP | 200 OK | `getMyCapacityCriteriaHandler` |
| `PUT` | `/api/companies/me/capacities/:capacityId/criteria/academic` | Update academic eligibility | authenticateSession; requireVerifiedCompanyAccess; Portal: OUTSIDER; Roles: COMPANY_REP | 200 OK | `updateAcademicEligibilityHandler` |
| `POST` | `/api/companies/me/capacities/:capacityId/criteria/skills` | Add technical skills | authenticateSession; requireVerifiedCompanyAccess; Portal: OUTSIDER; Roles: COMPANY_REP | 201 Created | `addTechnicalSkillsHandler` |
| `PATCH` | `/api/companies/me/capacities/:capacityId/criteria/skills/:skillId` | Update technical skill | authenticateSession; requireVerifiedCompanyAccess; Portal: OUTSIDER; Roles: COMPANY_REP | 200 OK | `updateTechnicalSkillHandler` |
| `DELETE` | `/api/companies/me/capacities/:capacityId/criteria/skills/:skillId` | Remove technical skill | authenticateSession; requireVerifiedCompanyAccess; Portal: OUTSIDER; Roles: COMPANY_REP | 200 OK | `removeTechnicalSkillHandler` |
| `POST` | `/api/companies/me/capacities/:capacityId/criteria/certifications` | Add certifications | authenticateSession; requireVerifiedCompanyAccess; Portal: OUTSIDER; Roles: COMPANY_REP | 201 Created | `addCertificationsHandler` |
| `PATCH` | `/api/companies/me/capacities/:capacityId/criteria/certifications/:certificationId` | Update certification | authenticateSession; requireVerifiedCompanyAccess; Portal: OUTSIDER; Roles: COMPANY_REP | 200 OK | `updateCertificationHandler` |
| `DELETE` | `/api/companies/me/capacities/:capacityId/criteria/certifications/:certificationId` | Remove certification | authenticateSession; requireVerifiedCompanyAccess; Portal: OUTSIDER; Roles: COMPANY_REP | 200 OK | `removeCertificationHandler` |
| `POST` | `/api/companies/me/capacities/:capacityId/criteria/courses` | Add prerequisite courses | authenticateSession; requireVerifiedCompanyAccess; Portal: OUTSIDER; Roles: COMPANY_REP | 201 Created | `addPrerequisiteCoursesHandler` |
| `PATCH` | `/api/companies/me/capacities/:capacityId/criteria/courses/:courseId` | Update prerequisite course | authenticateSession; requireVerifiedCompanyAccess; Portal: OUTSIDER; Roles: COMPANY_REP | 200 OK | `updatePrerequisiteCourseHandler` |
| `DELETE` | `/api/companies/me/capacities/:capacityId/criteria/courses/:courseId` | Remove prerequisite course | authenticateSession; requireVerifiedCompanyAccess; Portal: OUTSIDER; Roles: COMPANY_REP | 200 OK | `removePrerequisiteCourseHandler` |
| `PUT` | `/api/companies/me/capacities/:capacityId/criteria/work-modality` | Update work modality | authenticateSession; requireVerifiedCompanyAccess; Portal: OUTSIDER; Roles: COMPANY_REP | 200 OK | `updateWorkModalityHandler` |
| `PUT` | `/api/companies/me/capacities/:capacityId/criteria/allocation-preference` | Update allocation preference | authenticateSession; requireVerifiedCompanyAccess; Portal: OUTSIDER; Roles: COMPANY_REP | 200 OK | `updateAllocationPreferenceHandler` |
| `GET` | `/api/companies/me/placements` | List my company placements | authenticateSession; requireVerifiedCompanyAccess; Portal: OUTSIDER; Roles: COMPANY_REP | 200 OK | `listMyCompanyPlacementsHandler` |
| `GET` | `/api/companies/me/placements/filter-options` | Get my company placement filter options | authenticateSession; requireVerifiedCompanyAccess; Portal: OUTSIDER; Roles: COMPANY_REP | 200 OK | `getMyCompanyPlacementFilterOptionsHandler` |
| `GET` | `/api/companies/me/recommendations/template` | Get my company recommendation template | authenticateSession; requireVerifiedCompanyAccess; Portal: OUTSIDER; Roles: COMPANY_REP | 200 OK | `getMyCompanyRecommendationTemplateHandler` |
| `PATCH` | `/api/companies/me/recommendations/template` | Update my company recommendation template | authenticateSession; requireVerifiedCompanyAccess; Portal: OUTSIDER; Roles: COMPANY_REP | 200 OK | `updateMyCompanyRecommendationTemplateHandler` |
| `POST` | `/api/companies/me/recommendations/assets/:assetKind` | Upload my company recommendation asset | authenticateSession; requireVerifiedCompanyAccess; Portal: OUTSIDER; Roles: COMPANY_REP; Raw Binary Body | 200 OK | `uploadMyCompanyRecommendationAssetHandler` |
| `DELETE` | `/api/companies/me/recommendations/assets/:assetKind` | Remove my company recommendation asset | authenticateSession; requireVerifiedCompanyAccess; Portal: OUTSIDER; Roles: COMPANY_REP | 200 OK | `removeMyCompanyRecommendationAssetHandler` |
| `GET` | `/api/companies/me/recommendations/assets/:assetKind` | Get my company recommendation template asset file | authenticateSession; requireVerifiedCompanyAccess; Portal: OUTSIDER; Roles: COMPANY_REP | 200 OK (Binary/File Stream), 200 OK | `getMyCompanyRecommendationTemplateAssetFileHandler` |
| `GET` | `/api/companies/me/recommendations/eligible-students` | List eligible completed placements | authenticateSession; requireVerifiedCompanyAccess; Portal: OUTSIDER; Roles: COMPANY_REP | 200 OK | `listEligibleCompletedPlacementsHandler` |
| `GET` | `/api/companies/me/recommendations/:placementId` | Get my company recommendation workspace | authenticateSession; requireVerifiedCompanyAccess; Portal: OUTSIDER; Roles: COMPANY_REP | 200 OK | `getMyCompanyRecommendationWorkspaceHandler` |
| `POST` | `/api/companies/me/recommendations/:placementId/issue` | Issue my company recommendation letter | authenticateSession; requireVerifiedCompanyAccess; Portal: OUTSIDER; Roles: COMPANY_REP | 201 Created | `issueMyCompanyRecommendationLetterHandler` |
| `GET` | `/api/companies/me/recommendations/:placementId/download` | Download my company issued recommendation pdf | authenticateSession; requireVerifiedCompanyAccess; Portal: OUTSIDER; Roles: COMPANY_REP | 200 OK (Binary/File Stream), 200 OK | `downloadMyCompanyIssuedRecommendationPdfHandler` |
| `GET` | `/api/companies/me/recommendations/:placementId/assets/:assetKind` | Get issued recommendation asset | authenticateSession; requireVerifiedCompanyAccess; Portal: OUTSIDER; Roles: COMPANY_REP | 200 OK (Binary/File Stream), 200 OK | `getIssuedRecommendationAssetHandler` |
| `GET` | `/api/companies/me/placements/:placementId` | Get my company placement by id | authenticateSession; requireVerifiedCompanyAccess; Portal: OUTSIDER; Roles: COMPANY_REP | 200 OK | `getMyCompanyPlacementByIdHandler` |
| `GET` | `/api/companies/me/placements/:placementId/history` | Get my company placement history | authenticateSession; requireVerifiedCompanyAccess; Portal: OUTSIDER; Roles: COMPANY_REP | 200 OK | `getMyCompanyPlacementHistoryHandler` |
| `GET` | `/api/companies/me/placements/:placementId/letter` | Get my company placement letter meta | authenticateSession; requireVerifiedCompanyAccess; Portal: OUTSIDER; Roles: COMPANY_REP | 200 OK | `getMyCompanyPlacementLetterMetaHandler` |
| `GET` | `/api/companies/me/placements/:placementId/letter/download` | Download my company placement letter | authenticateSession; requireVerifiedCompanyAccess; Portal: OUTSIDER; Roles: COMPANY_REP | 200 OK (Binary/File Stream), 200 OK | `downloadMyCompanyPlacementLetterHandler` |
| `GET` | `/api/companies/me/notifications` | List my company placement notifications | authenticateSession; requireVerifiedCompanyAccess; Portal: OUTSIDER; Roles: COMPANY_REP | 200 OK | `listMyCompanyPlacementNotificationsHandler` |
| `PATCH` | `/api/companies/me/notifications/read-all` | Mark all company placement notifications read | authenticateSession; requireVerifiedCompanyAccess; Portal: OUTSIDER; Roles: COMPANY_REP | 200 OK | `markAllCompanyPlacementNotificationsReadHandler` |
| `PATCH` | `/api/companies/me/notifications/:notificationId/read` | Mark company placement notification read | authenticateSession; requireVerifiedCompanyAccess; Portal: OUTSIDER; Roles: COMPANY_REP | 200 OK | `markCompanyPlacementNotificationReadHandler` |
| `POST` | `/api/companies/me/supervisors` | Register my company supervisor | authenticateSession; requireVerifiedCompanyAccess; Portal: OUTSIDER; Roles: COMPANY_REP | 201 Created | `registerMyCompanySupervisorHandler` |
| `GET` | `/api/companies/me/supervisors` | List my company supervisors | authenticateSession; requireVerifiedCompanyAccess; Portal: OUTSIDER; Roles: COMPANY_REP | 200 OK | `listMyCompanySupervisorsHandler` |
| `GET` | `/api/companies/me/supervisors/:supervisorId` | Get my company supervisor by id | authenticateSession; requireVerifiedCompanyAccess; Portal: OUTSIDER; Roles: COMPANY_REP | 200 OK | `getMyCompanySupervisorByIdHandler` |
| `PATCH` | `/api/companies/me/supervisors/:supervisorId` | Update my company supervisor | authenticateSession; requireVerifiedCompanyAccess; Portal: OUTSIDER; Roles: COMPANY_REP | 200 OK | `updateMyCompanySupervisorHandler` |
| `PATCH` | `/api/companies/me/supervisors/:supervisorId/deactivate` | Deactivate my company supervisor | authenticateSession; requireVerifiedCompanyAccess; Portal: OUTSIDER; Roles: COMPANY_REP | 200 OK | `deactivateMyCompanySupervisorHandler` |
| `PATCH` | `/api/companies/me/supervisors/:supervisorId/reactivate` | Reactivate my company supervisor | authenticateSession; requireVerifiedCompanyAccess; Portal: OUTSIDER; Roles: COMPANY_REP | 200 OK | `reactivateMyCompanySupervisorHandler` |
| `POST` | `/api/companies/me/supervisors/:supervisorId/reset-password` | Reset my company supervisor password | authenticateSession; requireVerifiedCompanyAccess; Portal: OUTSIDER; Roles: COMPANY_REP | 200 OK | `resetMyCompanySupervisorPasswordHandler` |
| `POST` | `/api/companies/me/assignments` | Assign student to supervisor | authenticateSession; requireVerifiedCompanyAccess; Portal: OUTSIDER; Roles: COMPANY_REP | 201 Created | `assignStudentToSupervisorHandler` |
| `POST` | `/api/companies/me/assignments/group` | Assign students group | authenticateSession; requireVerifiedCompanyAccess; Portal: OUTSIDER; Roles: COMPANY_REP | 201 Created | `assignStudentsGroupHandler` |
| `GET` | `/api/companies/me/assignments` | List company assignments | authenticateSession; requireVerifiedCompanyAccess; Portal: OUTSIDER; Roles: COMPANY_REP | 200 OK | `listCompanyAssignmentsHandler` |
| `GET` | `/api/companies/me/assignments/history` | List company assignment history | authenticateSession; requireVerifiedCompanyAccess; Portal: OUTSIDER; Roles: COMPANY_REP | 200 OK | `listCompanyAssignmentHistoryHandler` |
| `GET` | `/api/companies/me/assignments/by-supervisor/:supervisorId` | List assignments by supervisor | authenticateSession; requireVerifiedCompanyAccess; Portal: OUTSIDER; Roles: COMPANY_REP | 200 OK | `listAssignmentsBySupervisorHandler` |
| `GET` | `/api/companies/me/assignments/by-student/:studentId` | List assignments by student | authenticateSession; requireVerifiedCompanyAccess; Portal: OUTSIDER; Roles: COMPANY_REP | 200 OK | `listAssignmentsByStudentHandler` |
| `PATCH` | `/api/companies/me/assignments/:placementId/reassign` | Reassign student supervisor | authenticateSession; requireVerifiedCompanyAccess; Portal: OUTSIDER; Roles: COMPANY_REP | 200 OK | `reassignStudentSupervisorHandler` |
| `GET` | `/api/companies/approved-capacities` | List approved capacities | authenticateSession; requireApplicationCycleAccessForStudent (if STUDENT); Portal: INSIDER; Roles: STUDENT, DEPARTMENT_HEAD, MENTOR | 200 OK | `listApprovedCapacitiesHandler` |
| `GET` | `/api/companies/approved-capacities/:capacityId/criteria` | Get approved capacity criteria | authenticateSession; requireApplicationCycleAccessForStudent (if STUDENT); Portal: INSIDER; Roles: STUDENT, DEPARTMENT_HEAD, MENTOR | 200 OK | `getApprovedCapacityCriteriaHandler` |
| `GET` | `/api/companies/capacities/pending` | List pending review capacities | authenticateSession; Portal: INSIDER; Roles: DEPARTMENT_HEAD | 200 OK | `listPendingReviewCapacitiesHandler` |
| `GET` | `/api/companies/capacities` | List department head review capacities | authenticateSession; Portal: INSIDER; Roles: DEPARTMENT_HEAD | 200 OK | `listDepartmentHeadReviewCapacitiesHandler` |
| `PATCH` | `/api/companies/capacities/:capacityId/review` | Review capacity | authenticateSession; Portal: INSIDER; Roles: DEPARTMENT_HEAD | 200 OK | `reviewCapacityHandler` |
| `GET` | `/api/companies/capacities/:capacityId/criteria` | Get department head capacity criteria | authenticateSession; Portal: INSIDER; Roles: DEPARTMENT_HEAD | 200 OK | `getDepartmentHeadCapacityCriteriaHandler` |
| `PATCH` | `/api/companies/capacities/:capacityId/criteria/allocation-policy` | Authorize allocation policy | authenticateSession; Portal: INSIDER; Roles: DEPARTMENT_HEAD | 200 OK | `authorizeAllocationPolicyHandler` |
| `GET` | `/api/companies` | List companies | authenticateSession; Portal: INSIDER; Roles: DEPARTMENT_HEAD | 200 OK | `listCompaniesHandler` |
| `POST` | `/api/companies/:companyId/representatives` | Register existing company rep | authenticateSession; Portal: INSIDER; Roles: DEPARTMENT_HEAD | 201 Created | `registerExistingCompanyRepHandler` |
| `POST` | `/api/companies/:companyId/representatives/:userId/resend-invitation` | Resend company rep invitation | authenticateSession; Portal: INSIDER; Roles: DEPARTMENT_HEAD | 200 OK | `resendCompanyRepInvitationHandler` |
| `PATCH` | `/api/companies/:companyId/partnership` | Update partnership verification | authenticateSession; Portal: INSIDER; Roles: DEPARTMENT_HEAD | 200 OK | `updatePartnershipVerificationHandler` |
| `GET` | `/api/companies/:companyId` | Get company profile by id | authenticateSession; Roles: DEPARTMENT_HEAD, COMPANY_REP | 200 OK | `getCompanyProfileByIdHandler` |
| `GET` | `/api/companies/:companyId/opportunities` | List company capacities | authenticateSession; requireCompanyAccess | 200 OK | `listCompanyCapacitiesHandler` |
| `POST` | `/api/companies/:companyId/opportunities` | Create company capacity | authenticateSession; requireCompanyAccess | 201 Created | `createCompanyCapacityHandler` |
| `GET` | `/api/companies/:companyId/opportunities/:opportunityId` | Get company capacity | authenticateSession; requireCompanyAccess | 200 OK | `getCompanyCapacityHandler` |
| `PATCH` | `/api/companies/:companyId/opportunities/:opportunityId` | Update company capacity | authenticateSession; requireCompanyAccess; Portal: INSIDER; Roles: DEPARTMENT_HEAD | 200 OK | `updateCompanyCapacityHandler` |
| `PATCH` | `/api/companies/:companyId/opportunities/:opportunityId/status` | Update company capacity status | authenticateSession; requireCompanyAccess; Portal: INSIDER; Roles: DEPARTMENT_HEAD | 200 OK | `updateCompanyCapacityStatusHandler` |

#### Request Validation Schemas — Companies & Company Representative Portal (`/api/companies`)

##### `POST /api/companies/me/complete-profile`
- **BODY** (`completeCompanyProfileSchema`):
```ts
export const completeCompanyProfileSchema = z.object({
  name: requiredNoDigitTextSchema('Company name', 2, 150),
  tinNumber: requiredTinNumberSchema(),
  industrySector: requiredNoDigitTextSchema('Industry sector', 2, 100),
  city: requiredNoDigitTextSchema('City', 2, 100),
  region: requiredNoDigitTextSchema('Region', 2, 100),
  address: requiredMeaningfulTextSchema('Office address', 2, 255),
  website: requiredWebsiteUrlSchema(),
  contactEmail: z
    .string()
    .trim()
    .max(254, 'Company contact email cannot exceed 254 characters')
    .email('Please provide a valid company contact email')
    .transform((val) => val.toLowerCase()),
  contactPhone: requiredPhoneSchema('Company contact phone number'),
  description: optionalMeaningfulTextUndefined('Company overview', 2000),
  companySize: optionalTextSchema,
  repPhoneNumber: optionalPhoneUndefined('Representative phone number'),
  repJobTitle: optionalNoDigitTextUndefined('Job title', 100),
  repDepartment: optionalNoDigitTextUndefined('Department', 100),
});
```
##### `PATCH /api/companies/me`
- **BODY** (`updateCompanyProfileSchema`):
```ts
export const updateCompanyProfileSchema = z
  .object({
    name: requiredNoDigitTextSchema('Company name', 2, 150).optional(),
    tinNumber: requiredTinNumberSchema().optional(),
    industrySector: requiredNoDigitTextSchema('Industry sector', 2, 100).optional(),
    city: requiredNoDigitTextSchema('City', 2, 100).optional(),
    region: requiredNoDigitTextSchema('Region', 2, 100).optional(),
    address: requiredMeaningfulTextSchema('Office address', 2, 255).optional(),
    website: optionalUrlSchema,
    contactEmail: optionalEmailSchema,
    contactPhone: requiredPhoneSchema('Contact phone number').optional(),
    description: optionalMeaningfulTextUndefined('Company overview', 2000),
    companySize: optionalTextSchema,
    repPhoneNumber: optionalPhoneUndefined('Representative phone number'),
    repJobTitle: optionalNoDigitTextUndefined('Job title', 100),
    repDepartment: optionalNoDigitTextUndefined('Department', 100),
  })
  .strict()
  .refine((data) => Object.values(data).some((value) => value !== undefined), {
    message: 'At least one profile field must be provided for update.',
  });
```
##### `GET /api/companies/me/reports`
- **QUERY** (`getCompanyReportsQuerySchema`):
```ts
export const getCompanyReportsQuerySchema = z.object({
  academicYear: z
    .string()
    .trim()
    .max(20)
    .optional()
    .transform((val) => (val && val.length > 0 ? val : undefined)),
  placementStatus: z
    .enum(['ASSIGNED', 'ACTIVE', 'COMPLETED', 'TERMINATED'])
    .optional(),
  supervisorId: z
    .string()
    .trim()
    .max(64)
    .optional()
    .transform((val) => (val && val.length > 0 ? val : undefined)),
  search: z
    .string()
    .trim()
    .max(120)
    .optional()
    .transform((val) => (val && val.length > 0 ? val : undefined)),
});
```
##### `POST /api/companies/me/capacities`
- **BODY** (`createCapacitySchema`):
```ts
export const createCapacitySchema = z
  .object({
    academicYear: academicYearSchema,
    semester: semesterSchema,
    totalCapacity: totalCapacitySchema,
    status: z.enum(['DRAFT', 'APPROVED']).default('DRAFT'),
  })
  .strict();
```
##### `GET /api/companies/me/capacities`
- **QUERY** (`listCapacitiesQuerySchema`):
```ts
export const listCapacitiesQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(10),
  status: z
    .enum(['DRAFT', 'SUBMITTED', 'APPROVED', 'REVISION_REQUESTED'])
    .optional(),
  academicYear: optionalAcademicYearSchema,
  semester: z.enum(['FIRST', 'SECOND', 'SUMMER']).optional(),
});
```
##### `GET /api/companies/me/capacities/:capacityId`
- **PARAMS** (`capacityIdParamsSchema`):
```ts
export const capacityIdParamsSchema = z.object({
  capacityId: z.string().trim().min(1, 'Capacity announcement ID is required'),
});
```
##### `PATCH /api/companies/me/capacities/:capacityId`
- **PARAMS** (`capacityIdParamsSchema`):
```ts
export const capacityIdParamsSchema = z.object({
  capacityId: z.string().trim().min(1, 'Capacity announcement ID is required'),
});
```
- **BODY** (`updateCapacityDraftSchema`):
```ts
export const updateCapacityDraftSchema = z
  .object({
    academicYear: academicYearSchema.optional(),
    semester: semesterSchema.optional(),
    totalCapacity: totalCapacitySchema.optional(),
  })
  .strict()
  .refine((data) => Object.values(data).some((value) => value !== undefined), {
    message: 'At least one field must be provided to update the draft.',
  });
```
##### `DELETE /api/companies/me/capacities/:capacityId`
- **PARAMS** (`capacityIdParamsSchema`):
```ts
export const capacityIdParamsSchema = z.object({
  capacityId: z.string().trim().min(1, 'Capacity announcement ID is required'),
});
```
##### `POST /api/companies/me/capacities/:capacityId/submit`
- **PARAMS** (`capacityIdParamsSchema`):
```ts
export const capacityIdParamsSchema = z.object({
  capacityId: z.string().trim().min(1, 'Capacity announcement ID is required'),
});
```
##### `POST /api/companies/me/capacities/:capacityId/resubmit`
- **PARAMS** (`capacityIdParamsSchema`):
```ts
export const capacityIdParamsSchema = z.object({
  capacityId: z.string().trim().min(1, 'Capacity announcement ID is required'),
});
```
- **BODY** (`resubmitCapacitySchema`):
```ts
export const resubmitCapacitySchema = z
  .object({
    note: optionalMeaningfulTextUndefined('Revision note', 500),
  })
  .strict()
  .optional();
```
##### `GET /api/companies/me/capacities/:capacityId/history`
- **PARAMS** (`capacityIdParamsSchema`):
```ts
export const capacityIdParamsSchema = z.object({
  capacityId: z.string().trim().min(1, 'Capacity announcement ID is required'),
});
```
##### `GET /api/companies/me/capacities/:capacityId/criteria`
- **PARAMS** (`capacityIdParamsSchema`):
```ts
export const capacityIdParamsSchema = z.object({
  capacityId: z.string().trim().min(1, 'Capacity announcement ID is required'),
});
```
##### `PUT /api/companies/me/capacities/:capacityId/criteria/academic`
- **PARAMS** (`capacityIdParamsSchema`):
```ts
export const capacityIdParamsSchema = z.object({
  capacityId: z.string().trim().min(1, 'Capacity announcement ID is required'),
});
```
- **BODY** (`updateAcademicEligibilitySchema`):
```ts
export const updateAcademicEligibilitySchema = z
  .object({
    minimumCgpa: z
      .number({
        invalid_type_error: 'Minimum CGPA must be a number or null',
      })
      .min(
        UNIVERSITY_GRADING_SCALE_MIN,
        `Minimum CGPA cannot be less than ${UNIVERSITY_GRADING_SCALE_MIN.toFixed(2)}`
      )
      .max(
        UNIVERSITY_GRADING_SCALE_MAX,
        `Minimum CGPA cannot exceed the university grading scale maximum of ${UNIVERSITY_GRADING_SCALE_MAX.toFixed(2)}`
      )
      .refine(
        (value) => Math.abs(value * 100 - Math.round(value * 100)) < 1e-6,
        'Minimum CGPA may have at most 2 decimal places'
      )
      .nullable(),
    academicEligibilityNote: optionalMeaningfulTextNullable(
      'Academic eligibility note',
      500
    ),
  })
  .strict();
```
##### `POST /api/companies/me/capacities/:capacityId/criteria/skills`
- **PARAMS** (`capacityIdParamsSchema`):
```ts
export const capacityIdParamsSchema = z.object({
  capacityId: z.string().trim().min(1, 'Capacity announcement ID is required'),
});
```
- **BODY** (`addSkillsSchema`):
```ts
export const addSkillsSchema = z.union([
  skillInputSchema,
  z
    .object({
      skills: z
        .array(skillInputSchema)
        .min(1, 'At least one technical skill is required')
        .max(30, 'Cannot add more than 30 skills in a single request'),
    })
    .strict(),
]);
```
##### `PATCH /api/companies/me/capacities/:capacityId/criteria/skills/:skillId`
- **PARAMS** (`skillIdParamsSchema`):
```ts
export const skillIdParamsSchema = z.object({
  capacityId: z.string().trim().min(1, 'Capacity announcement ID is required'),
  skillId: z.string().trim().min(1, 'Skill ID is required'),
});
```
- **BODY** (`updateSkillSchema`):
```ts
export const updateSkillSchema = z
  .object({
    skillName: requiredNoDigitTextSchema('Skill name', 1, 100).optional(),
    category: optionalNoDigitTextNullable('Skill category', 60, 2),
    requirementType: requirementTypeSchema.optional(),
  })
  .strict()
  .refine((data) => Object.values(data).some((val) => val !== undefined), {
    message: 'At least one skill field must be provided for update.',
  });
```
##### `DELETE /api/companies/me/capacities/:capacityId/criteria/skills/:skillId`
- **PARAMS** (`skillIdParamsSchema`):
```ts
export const skillIdParamsSchema = z.object({
  capacityId: z.string().trim().min(1, 'Capacity announcement ID is required'),
  skillId: z.string().trim().min(1, 'Skill ID is required'),
});
```
##### `POST /api/companies/me/capacities/:capacityId/criteria/certifications`
- **PARAMS** (`capacityIdParamsSchema`):
```ts
export const capacityIdParamsSchema = z.object({
  capacityId: z.string().trim().min(1, 'Capacity announcement ID is required'),
});
```
- **BODY** (`addCertificationsSchema`):
```ts
export const addCertificationsSchema = z.union([
  certificationInputSchema,
  z
    .object({
      certifications: z
        .array(certificationInputSchema)
        .min(1, 'At least one certification is required')
        .max(20, 'Cannot add more than 20 certifications in a single request'),
    })
    .strict(),
]);
```
##### `PATCH /api/companies/me/capacities/:capacityId/criteria/certifications/:certificationId`
- **PARAMS** (`certificationIdParamsSchema`):
```ts
export const certificationIdParamsSchema = z.object({
  capacityId: z.string().trim().min(1, 'Capacity announcement ID is required'),
  certificationId: z.string().trim().min(1, 'Certification ID is required'),
});
```
- **BODY** (`updateCertificationSchema`):
```ts
export const updateCertificationSchema = z
  .object({
    certificationName: requiredNoDigitTextSchema('Certification name', 2, 150).optional(),
    issuingOrganization: optionalNoDigitTextNullable('Issuing organization', 120, 2),
    requirementType: requirementTypeSchema.optional(),
  })
  .strict()
  .refine((data) => Object.values(data).some((val) => val !== undefined), {
    message: 'At least one certification field must be provided for update.',
  });
```
##### `DELETE /api/companies/me/capacities/:capacityId/criteria/certifications/:certificationId`
- **PARAMS** (`certificationIdParamsSchema`):
```ts
export const certificationIdParamsSchema = z.object({
  capacityId: z.string().trim().min(1, 'Capacity announcement ID is required'),
  certificationId: z.string().trim().min(1, 'Certification ID is required'),
});
```
##### `POST /api/companies/me/capacities/:capacityId/criteria/courses`
- **PARAMS** (`capacityIdParamsSchema`):
```ts
export const capacityIdParamsSchema = z.object({
  capacityId: z.string().trim().min(1, 'Capacity announcement ID is required'),
});
```
- **BODY** (`addPrerequisiteCoursesSchema`):
```ts
export const addPrerequisiteCoursesSchema = z.union([
  prerequisiteCourseInputSchema,
  z
    .object({
      courses: z
        .array(prerequisiteCourseInputSchema)
        .min(1, 'At least one prerequisite course is required')
        .max(25, 'Cannot add more than 25 courses in a single request'),
    })
    .strict(),
]);
```
##### `PATCH /api/companies/me/capacities/:capacityId/criteria/courses/:courseId`
- **PARAMS** (`courseIdParamsSchema`):
```ts
export const courseIdParamsSchema = z.object({
  capacityId: z.string().trim().min(1, 'Capacity announcement ID is required'),
  courseId: z.string().trim().min(1, 'Prerequisite course ID is required'),
});
```
- **BODY** (`updatePrerequisiteCourseSchema`):
```ts
export const updatePrerequisiteCourseSchema = z
  .object({
    courseCode: optionalCourseCodeNullable(),
    courseName: requiredNoDigitTextSchema('Course name', 2, 150).optional(),
    requirementType: requirementTypeSchema.optional(),
  })
  .strict()
  .refine((data) => Object.values(data).some((val) => val !== undefined), {
    message: 'At least one prerequisite course field must be provided for update.',
  });
```
##### `DELETE /api/companies/me/capacities/:capacityId/criteria/courses/:courseId`
- **PARAMS** (`courseIdParamsSchema`):
```ts
export const courseIdParamsSchema = z.object({
  capacityId: z.string().trim().min(1, 'Capacity announcement ID is required'),
  courseId: z.string().trim().min(1, 'Prerequisite course ID is required'),
});
```
##### `PUT /api/companies/me/capacities/:capacityId/criteria/work-modality`
- **PARAMS** (`capacityIdParamsSchema`):
```ts
export const capacityIdParamsSchema = z.object({
  capacityId: z.string().trim().min(1, 'Capacity announcement ID is required'),
});
```
- **BODY** (`updateWorkModalitySchema`):
```ts
export const updateWorkModalitySchema = z
  .object({
    workModality: workModalitySchema,
  })
  .strict();
```
##### `PUT /api/companies/me/capacities/:capacityId/criteria/allocation-preference`
- **PARAMS** (`capacityIdParamsSchema`):
```ts
export const capacityIdParamsSchema = z.object({
  capacityId: z.string().trim().min(1, 'Capacity announcement ID is required'),
});
```
- **BODY** (`updateAllocationPreferenceSchema`):
```ts
export const updateAllocationPreferenceSchema = z
  .object({
    allocationPreferenceType: z.enum(['NONE', 'FEMALE_RESERVED_SLOTS'], {
      required_error:
        'Allocation preference type must be NONE or FEMALE_RESERVED_SLOTS',
    }),
    reservedSlotsCount: z
      .number({
        invalid_type_error: 'Reserved slots count must be a whole integer',
      })
      .int('Reserved slots count must be a whole integer')
      .min(1, 'Reserved slots count must be at least 1')
      .nullable()
      .optional(),
    allocationPolicyCode: optionalTrimmedString(64, 'Allocation policy code'),
    allocationPolicyJustification: optionalMeaningfulTextNullable(
      'Allocation policy justification',
      500
    ),
  })
  .strict()
  .superRefine((data, ctx) => {
    if (data.allocationPreferenceType === 'FEMALE_RESERVED_SLOTS') {
      if (data.reservedSlotsCount === undefined || data.reservedSlotsCount === null) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['reservedSlotsCount'],
          message:
            'Reserved slots count is required when requesting female reserved slots.',
        });
      }
      if (!data.allocationPolicyCode) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['allocationPolicyCode'],
          message:
            'A university policy code is required to request gender-related allocation preferences.',
        });
      }
      if (
        !data.allocationPolicyJustification ||
        data.allocationPolicyJustification.length < 10
      ) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['allocationPolicyJustification'],
          message:
            'Please provide a policy justification of at least 10 characters for university review.',
        });
      }
    } else if (
      data.reservedSlotsCount !== undefined &&
      data.reservedSlotsCount !== null
    ) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['reservedSlotsCount'],
        message: 'Reserved slots count must be omitted or null when preference is NONE.',
      });
    }
  });
```
##### `GET /api/companies/me/placements`
- **QUERY** (`listCompanyPlacementsQuerySchema`):
```ts
export const listCompanyPlacementsQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(50).default(10),
  academicYear: z.string().trim().max(20).optional(),
  status: z
    .enum(['ASSIGNED', 'ACTIVE', 'COMPLETED', 'TERMINATED'])
    .optional(),
  supervisorAssignment: z.enum(['ASSIGNED', 'UNASSIGNED']).optional(),
  search: z.string().trim().max(120).optional(),
});
```
##### `PATCH /api/companies/me/recommendations/template`
- **BODY** (`updateRecommendationTemplateSchema`):
```ts
export const updateRecommendationTemplateSchema = z
  .object({
    signerName: optionalPersonNameSchema('Signer name', 2, 120).nullable().optional(),
    signerTitle: optionalNoDigitTextNullable('Signer title', 120, 2),
    defaultRecommendation: z
      .string()
      .trim()
      .max(3000, 'Default recommendation statement cannot exceed 3000 characters')
      .optional(),
    fieldLayout: recommendationFieldLayoutSchema.optional(),
  })
  .strict();
```
##### `POST /api/companies/me/recommendations/assets/:assetKind`
- **PARAMS** (`assetKindParamsSchema`):
```ts
export const assetKindParamsSchema = z.object({
  assetKind: z.enum(['template', 'logo', 'signature']),
});
```
##### `DELETE /api/companies/me/recommendations/assets/:assetKind`
- **PARAMS** (`assetKindParamsSchema`):
```ts
export const assetKindParamsSchema = z.object({
  assetKind: z.enum(['template', 'logo', 'signature']),
});
```
##### `GET /api/companies/me/recommendations/assets/:assetKind`
- **PARAMS** (`assetKindParamsSchema`):
```ts
export const assetKindParamsSchema = z.object({
  assetKind: z.enum(['template', 'logo', 'signature']),
});
```
##### `GET /api/companies/me/recommendations/:placementId`
- **PARAMS** (`placementIdParamsSchema`):
```ts
export const placementIdParamsSchema = z.object({
  placementId: z.string().trim().min(1, 'Placement ID is required'),
});
```
##### `POST /api/companies/me/recommendations/:placementId/issue`
- **PARAMS** (`placementIdParamsSchema`):
```ts
export const placementIdParamsSchema = z.object({
  placementId: z.string().trim().min(1, 'Placement ID is required'),
});
```
- **BODY** (`issueRecommendationLetterSchema`):
```ts
export const issueRecommendationLetterSchema = z
  .object({
    recommendationStatement: z
      .string({ required_error: 'Recommendation statement is required' })
      .trim()
      .min(10, 'Recommendation statement must be at least 10 characters')
      .max(3500, 'Recommendation statement cannot exceed 3500 characters'),
    performanceSummary: z
      .string()
      .trim()
      .min(2, 'Performance summary must be at least 2 characters')
      .max(1500, 'Performance summary cannot exceed 1500 characters')
      .optional(),
    internshipDetails: z
      .string()
      .trim()
      .min(2, 'Internship details must be at least 2 characters')
      .max(1000, 'Internship details cannot exceed 1000 characters')
      .optional(),
    issueDateText: z
      .string()
      .trim()
      .min(2, 'Issue date must be at least 2 characters')
      .max(60, 'Issue date cannot exceed 60 characters')
      .optional(),
    signerName: optionalPersonNameSchema('Signer name', 2, 120).nullable().optional(),
    signerTitle: optionalNoDigitTextNullable('Signer title', 120, 2),
    fieldLayout: recommendationFieldLayoutSchema.optional(),
  })
  .strict();
```
##### `GET /api/companies/me/recommendations/:placementId/download`
- **PARAMS** (`placementIdParamsSchema`):
```ts
export const placementIdParamsSchema = z.object({
  placementId: z.string().trim().min(1, 'Placement ID is required'),
});
```
##### `GET /api/companies/me/recommendations/:placementId/assets/:assetKind`
- **PARAMS** (`placementIdParamsSchema`):
```ts
export const placementIdParamsSchema = z.object({
  placementId: z.string().trim().min(1, 'Placement ID is required'),
});
```
##### `GET /api/companies/me/placements/:placementId`
- **PARAMS** (`placementIdParamsSchema`):
```ts
export const placementIdParamsSchema = z.object({
  placementId: z.string().trim().min(1, 'Placement ID is required'),
});
```
##### `GET /api/companies/me/placements/:placementId/history`
- **PARAMS** (`placementIdParamsSchema`):
```ts
export const placementIdParamsSchema = z.object({
  placementId: z.string().trim().min(1, 'Placement ID is required'),
});
```
##### `GET /api/companies/me/placements/:placementId/letter`
- **PARAMS** (`placementIdParamsSchema`):
```ts
export const placementIdParamsSchema = z.object({
  placementId: z.string().trim().min(1, 'Placement ID is required'),
});
```
##### `GET /api/companies/me/placements/:placementId/letter/download`
- **PARAMS** (`placementIdParamsSchema`):
```ts
export const placementIdParamsSchema = z.object({
  placementId: z.string().trim().min(1, 'Placement ID is required'),
});
```
##### `GET /api/companies/me/notifications`
- **QUERY** (`listCompanyNotificationsQuerySchema`):
```ts
export const listCompanyNotificationsQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(50).default(10),
  unreadOnly: z
    .enum(['true', 'false'])
    .optional()
    .transform((val) => val === 'true'),
});
```
##### `PATCH /api/companies/me/notifications/:notificationId/read`
- **PARAMS** (`notificationIdParamsSchema`):
```ts
export const notificationIdParamsSchema = z.object({
  notificationId: z.string().trim().min(1, 'Notification ID is required'),
});
```
##### `POST /api/companies/me/supervisors`
- **BODY** (`registerSupervisorSchema`):
```ts
export const registerSupervisorSchema = z
  .object({
    fullName: requiredPersonNameSchema('Full name', 2, 120),
    corporateEmail: z
      .string({ required_error: 'Corporate email is required' })
      .trim()
      .max(254, 'Corporate email cannot exceed 254 characters')
      .email('Please provide a valid corporate email address')
      .transform((val) => val.toLowerCase()),
    technicalPosition: requiredNoDigitTextSchema('Technical position', 2, 100),
    department: requiredNoDigitTextSchema('Department or team', 2, 100),
    phoneNumber: optionalEthiopianPhoneNullable('Phone number'),
  })
  .strict();
```
##### `GET /api/companies/me/supervisors`
- **QUERY** (`listSupervisorsQuerySchema`):
```ts
export const listSupervisorsQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(50).default(10),
  serviceStatus: z.enum(['ACTIVE', 'INACTIVE']).optional(),
  accountStatus: z
    .enum(['ACTIVE', 'INACTIVE', 'PENDING_PASSWORD_CHANGE'])
    .optional(),
  search: z.string().trim().max(120).optional(),
});
```
##### `GET /api/companies/me/supervisors/:supervisorId`
- **PARAMS** (`supervisorIdParamsSchema`):
```ts
export const supervisorIdParamsSchema = z.object({
  supervisorId: z.string().trim().min(1, 'Supervisor ID is required'),
});
```
##### `PATCH /api/companies/me/supervisors/:supervisorId`
- **PARAMS** (`supervisorIdParamsSchema`):
```ts
export const supervisorIdParamsSchema = z.object({
  supervisorId: z.string().trim().min(1, 'Supervisor ID is required'),
});
```
- **BODY** (`updateSupervisorSchema`):
```ts
export const updateSupervisorSchema = z
  .object({
    fullName: requiredPersonNameSchema('Full name', 2, 120).optional(),
    corporateEmail: z
      .string()
      .trim()
      .max(254, 'Corporate email cannot exceed 254 characters')
      .email('Please provide a valid corporate email address')
      .transform((val) => val.toLowerCase())
      .optional(),
    technicalPosition: requiredNoDigitTextSchema('Technical position', 2, 100).optional(),
    department: requiredNoDigitTextSchema('Department or team', 2, 100).optional(),
    phoneNumber: optionalEthiopianPhoneNullable('Phone number'),
  })
  .strict()
  .refine((data) => Object.values(data).some((val) => val !== undefined), {
    message: 'At least one supervisor field must be provided for update.',
  });
```
##### `PATCH /api/companies/me/supervisors/:supervisorId/deactivate`
- **PARAMS** (`supervisorIdParamsSchema`):
```ts
export const supervisorIdParamsSchema = z.object({
  supervisorId: z.string().trim().min(1, 'Supervisor ID is required'),
});
```
##### `PATCH /api/companies/me/supervisors/:supervisorId/reactivate`
- **PARAMS** (`supervisorIdParamsSchema`):
```ts
export const supervisorIdParamsSchema = z.object({
  supervisorId: z.string().trim().min(1, 'Supervisor ID is required'),
});
```
##### `POST /api/companies/me/supervisors/:supervisorId/reset-password`
- **PARAMS** (`supervisorIdParamsSchema`):
```ts
export const supervisorIdParamsSchema = z.object({
  supervisorId: z.string().trim().min(1, 'Supervisor ID is required'),
});
```
##### `POST /api/companies/me/assignments`
- **BODY** (`assignStudentToSupervisorSchema`):
```ts
export const assignStudentToSupervisorSchema = z
  .object({
    placementId: z
      .string({ required_error: 'Placement ID is required' })
      .trim()
      .min(1, 'Placement ID is required'),
    supervisorId: z
      .string({ required_error: 'Supervisor ID is required' })
      .trim()
      .min(1, 'Supervisor ID is required'),
    technicalArea: optionalNoDigitTextNullable('Technical area', 120, 2),
  })
  .strict();
```
##### `POST /api/companies/me/assignments/group`
- **BODY** (`groupAssignStudentsSchema`):
```ts
export const groupAssignStudentsSchema = z
  .object({
    placementIds: z
      .array(z.string().trim().min(1, 'Placement ID cannot be empty'))
      .min(1, 'Select at least one officially placed student')
      .max(50, 'Cannot assign more than 50 students in a single batch'),
    supervisorId: z
      .string({ required_error: 'Supervisor ID is required' })
      .trim()
      .min(1, 'Supervisor ID is required'),
    technicalArea: optionalNoDigitTextNullable('Technical area', 120, 2),
  })
  .strict()
  .superRefine((data, ctx) => {
    if (new Set(data.placementIds).size !== data.placementIds.length) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['placementIds'],
        message: 'Duplicate placement IDs are not allowed in a group assignment.',
      });
    }
  });
```
##### `GET /api/companies/me/assignments`
- **QUERY** (`listAssignmentsQuerySchema`):
```ts
export const listAssignmentsQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(50).default(10),
  status: z.enum(['ACTIVE', 'ENDED', 'ALL']).default('ACTIVE'),
  supervisorId: z.string().trim().max(64).optional(),
  studentId: z.string().trim().max(64).optional(),
  academicYear: z.string().trim().max(20).optional(),
  search: z.string().trim().max(120).optional(),
});
```
##### `GET /api/companies/me/assignments/history`
- **QUERY** (`listAssignmentsQuerySchema`):
```ts
export const listAssignmentsQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(50).default(10),
  status: z.enum(['ACTIVE', 'ENDED', 'ALL']).default('ACTIVE'),
  supervisorId: z.string().trim().max(64).optional(),
  studentId: z.string().trim().max(64).optional(),
  academicYear: z.string().trim().max(20).optional(),
  search: z.string().trim().max(120).optional(),
});
```
##### `GET /api/companies/me/assignments/by-supervisor/:supervisorId`
- **PARAMS** (`assignmentSupervisorParamsSchema`):
```ts
export const assignmentSupervisorParamsSchema = z.object({
  supervisorId: z.string().trim().min(1, 'Supervisor ID is required'),
});
```
##### `GET /api/companies/me/assignments/by-student/:studentId`
- **PARAMS** (`assignmentStudentParamsSchema`):
```ts
export const assignmentStudentParamsSchema = z.object({
  studentId: z.string().trim().min(1, 'Student ID is required'),
});
```
##### `PATCH /api/companies/me/assignments/:placementId/reassign`
- **PARAMS** (`assignmentPlacementParamsSchema`):
```ts
export const assignmentPlacementParamsSchema = z.object({
  placementId: z.string().trim().min(1, 'Placement ID is required'),
});
```
- **BODY** (`reassignStudentSupervisorSchema`):
```ts
export const reassignStudentSupervisorSchema = z
  .object({
    supervisorId: z
      .string({ required_error: 'Replacement supervisor ID is required' })
      .trim()
      .min(1, 'Replacement supervisor ID is required'),
    technicalArea: optionalNoDigitTextNullable('Technical area', 120, 2),
    reassignmentReason: optionalMeaningfulTextNullable('Reassignment reason', 500),
  })
  .strict();
```
##### `GET /api/companies/approved-capacities`
- **QUERY** (`listApprovedCapacitiesQuerySchema`):
```ts
export const listApprovedCapacitiesQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(10),
  academicYear: optionalAcademicYearSchema,
  semester: z.enum(['FIRST', 'SECOND', 'SUMMER']).optional(),
  industrySector: z
    .string()
    .trim()
    .optional()
    .transform((val) => (val && val.length > 0 ? val : undefined)),
  city: z
    .string()
    .trim()
    .optional()
    .transform((val) => (val && val.length > 0 ? val : undefined)),
  search: z
    .string()
    .trim()
    .optional()
    .transform((val) => (val && val.length > 0 ? val : undefined)),
});
```
##### `GET /api/companies/approved-capacities/:capacityId/criteria`
- **PARAMS** (`capacityIdParamsSchema`):
```ts
export const capacityIdParamsSchema = z.object({
  capacityId: z.string().trim().min(1, 'Capacity announcement ID is required'),
});
```
##### `GET /api/companies/capacities/pending`
- **QUERY** (`listReviewCapacitiesQuerySchema`):
```ts
export const listReviewCapacitiesQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(10),
  status: z
    .enum(['SUBMITTED', 'APPROVED', 'REVISION_REQUESTED'])
    .optional(),
  academicYear: optionalAcademicYearSchema,
  semester: z.enum(['FIRST', 'SECOND', 'SUMMER']).optional(),
  companyId: z
    .string()
    .trim()
    .optional()
    .transform((val) => (val && val.length > 0 ? val : undefined)),
});
```
##### `GET /api/companies/capacities`
- **QUERY** (`listReviewCapacitiesQuerySchema`):
```ts
export const listReviewCapacitiesQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(10),
  status: z
    .enum(['SUBMITTED', 'APPROVED', 'REVISION_REQUESTED'])
    .optional(),
  academicYear: optionalAcademicYearSchema,
  semester: z.enum(['FIRST', 'SECOND', 'SUMMER']).optional(),
  companyId: z
    .string()
    .trim()
    .optional()
    .transform((val) => (val && val.length > 0 ? val : undefined)),
});
```
##### `PATCH /api/companies/capacities/:capacityId/review`
- **PARAMS** (`capacityIdParamsSchema`):
```ts
export const capacityIdParamsSchema = z.object({
  capacityId: z.string().trim().min(1, 'Capacity announcement ID is required'),
});
```
- **BODY** (`reviewCapacitySchema`):
```ts
export const reviewCapacitySchema = z
  .object({
    decision: z.enum(['APPROVED', 'REVISION_REQUESTED'], {
      required_error: 'Review decision must be APPROVED or REVISION_REQUESTED',
    }),
    reviewFeedback: z
      .string()
      .trim()
      .max(1000, 'Review feedback cannot exceed 1000 characters')
      .optional()
      .transform((val) => (val && val.length > 0 ? val : undefined)),
  })
  .strict()
  .superRefine((data, ctx) => {
    if (
      data.decision === 'REVISION_REQUESTED' &&
      (!data.reviewFeedback || data.reviewFeedback.length < 5)
    ) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['reviewFeedback'],
        message:
          'Review feedback (at least 5 characters) is required when requesting revisions.',
      });
    }
  });
```
##### `GET /api/companies/capacities/:capacityId/criteria`
- **PARAMS** (`capacityIdParamsSchema`):
```ts
export const capacityIdParamsSchema = z.object({
  capacityId: z.string().trim().min(1, 'Capacity announcement ID is required'),
});
```
##### `PATCH /api/companies/capacities/:capacityId/criteria/allocation-policy`
- **PARAMS** (`capacityIdParamsSchema`):
```ts
export const capacityIdParamsSchema = z.object({
  capacityId: z.string().trim().min(1, 'Capacity announcement ID is required'),
});
```
- **BODY** (`authorizeAllocationPolicySchema`):
```ts
export const authorizeAllocationPolicySchema = z
  .object({
    decision: z.enum(['APPROVED', 'REJECTED'], {
      required_error: 'Authorization decision must be APPROVED or REJECTED',
    }),
    note: optionalTrimmedString(500, 'Authorization note'),
  })
  .strict()
  .superRefine((data, ctx) => {
    if (data.decision === 'REJECTED' && (!data.note || data.note.length < 5)) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['note'],
        message:
          'A clear note of at least 5 characters is required when rejecting an allocation preference.',
      });
    }
  });
```
##### `GET /api/companies`
- **QUERY** (`listCompaniesQuerySchema`):
```ts
export const listCompaniesQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(10),
  search: optionalTextSchema,
  partnershipStatus: z.enum(['PENDING', 'ACTIVE', 'SUSPENDED', 'EXPIRED']).optional(),
  verificationStatus: z
    .enum(['UNVERIFIED', 'PENDING_VERIFICATION', 'VERIFIED', 'REJECTED'])
    .optional(),
});
```
##### `POST /api/companies/:companyId/representatives`
- **PARAMS** (`companyIdParamsSchema`):
```ts
export const companyIdParamsSchema = z.object({
  companyId: z.string().trim().min(1, 'Company ID is required'),
});
```
- **BODY** (`registerExistingCompanyRepSchema`):
```ts
export const registerExistingCompanyRepSchema = z.object({
  repFirstName: requiredPersonNameSchema("Representative's first name", 1, 100),
  repMiddleName: optionalPersonNameSchema("Representative's middle name", 1, 100),
  repLastName: requiredPersonNameSchema("Representative's last name", 1, 100),
  repEmail: z
    .string()
    .trim()
    .max(254, 'Representative email cannot exceed 254 characters')
    .email('Please provide a valid representative email address')
    .transform((val) => val.toLowerCase()),
  repPhoneNumber: optionalPhoneUndefined('Representative phone number'),
  repJobTitle: optionalNoDigitTextUndefined('Job title', 100),
  repDepartment: optionalNoDigitTextUndefined('Department', 100),
});
```
##### `POST /api/companies/:companyId/representatives/:userId/resend-invitation`
- **PARAMS** (`companyRepParamsSchema`):
```ts
export const companyRepParamsSchema = z.object({
  companyId: z.string().trim().min(1, 'Company ID is required'),
  userId: z.string().trim().min(1, 'Representative user ID is required'),
});
```
##### `PATCH /api/companies/:companyId/partnership`
- **PARAMS** (`companyIdParamsSchema`):
```ts
export const companyIdParamsSchema = z.object({
  companyId: z.string().trim().min(1, 'Company ID is required'),
});
```
- **BODY** (`updatePartnershipVerificationSchema`):
```ts
export const updatePartnershipVerificationSchema = z
  .object({
    partnershipStatus: z.enum(['PENDING', 'ACTIVE', 'SUSPENDED', 'EXPIRED']).optional(),
    verificationStatus: z
      .enum(['UNVERIFIED', 'PENDING_VERIFICATION', 'VERIFIED', 'REJECTED'])
      .optional(),
    verificationNote: optionalTextSchema,
    mouReferenceNumber: optionalTextSchema,
    mouStartDate: optionalDateSchema,
    mouEndDate: optionalDateSchema,
    mouFileUrl: optionalTextSchema,
  })
  .refine(
    (data) =>
      data.partnershipStatus !== undefined ||
      data.verificationStatus !== undefined ||
      data.mouReferenceNumber !== undefined ||
      data.mouStartDate !== undefined ||
      data.mouEndDate !== undefined ||
      data.mouFileUrl !== undefined,
    { message: 'At least one partnership or verification field must be provided.' }
  )
  .refine(
    (data) => {
      if (data.mouStartDate && data.mouEndDate) {
        return new Date(data.mouEndDate).getTime() > new Date(data.mouStartDate).getTime();
      }
      return true;
    },
    {
      message: 'MoU end date must be after MoU start date.',
      path: ['mouEndDate'],
    }
  );
```
##### `GET /api/companies/:companyId`
- **PARAMS** (`companyIdParamsSchema`):
```ts
export const companyIdParamsSchema = z.object({
  companyId: z.string().trim().min(1, 'Company ID is required'),
});
```
##### `GET /api/companies/:companyId/opportunities`
- **PARAMS** (`companyParamsSchema`):
```ts
export const companyParamsSchema = companyIdParamSchema;
```
- **QUERY** (`companyCapacityListQuerySchema`):
```ts
export const companyCapacityListQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(10),
  academicYear: z.string().trim().min(1).max(32).optional(),
  status: z
    .enum(['DRAFT', 'SUBMITTED', 'APPROVED', 'REVISION_REQUESTED', 'CLOSED'])
    .optional(),
  search: z.string().trim().max(100).optional(),
});
```
##### `POST /api/companies/:companyId/opportunities`
- **PARAMS** (`companyParamsSchema`):
```ts
export const companyParamsSchema = companyIdParamSchema;
```
- **BODY** (`createCompanyCapacitySchema`):
```ts
export const createCompanyCapacitySchema = z
  .object(companyCapacityFields)
  .superRefine((capacity, context) => {
    if (
      (capacity.maleCapacity === undefined) !==
      (capacity.femaleCapacity === undefined)
    ) {
      context.addIssue({
        code: z.ZodIssueCode.custom,
        path: [
          capacity.maleCapacity === undefined ? 'maleCapacity' : 'femaleCapacity',
        ],
        message: 'Enter both male and female capacity values.',
      });
    } else if (
      capacity.maleCapacity !== undefined &&
      capacity.femaleCapacity !== undefined &&
      capacity.maleCapacity + capacity.femaleCapacity !== capacity.capacity
    ) {
      context.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['capacity'],
        message: 'Total capacity must equal male capacity plus female capacity.',
      });
    }
  });
```
##### `GET /api/companies/:companyId/opportunities/:opportunityId`
- **PARAMS** (`opportunityParamsSchema`):
```ts
export const opportunityParamsSchema = companyIdParamSchema.extend({
  opportunityId: z.string().trim().min(1, 'Opportunity ID is required'),
});
```
##### `PATCH /api/companies/:companyId/opportunities/:opportunityId`
- **PARAMS** (`opportunityParamsSchema`):
```ts
export const opportunityParamsSchema = companyIdParamSchema.extend({
  opportunityId: z.string().trim().min(1, 'Opportunity ID is required'),
});
```
- **BODY** (`updateCompanyCapacitySchema`):
```ts
export const updateCompanyCapacitySchema = z.object({
  title: companyCapacityFields.title,
  description: companyCapacityFields.description,
  specialization: z.string().trim().max(120).optional(),
  internshipType: z.enum(['ACADEMIC', 'PAID']).optional(),
  availablePositions: companyCapacityFields.availablePositions.optional(),
  academicYear: companyCapacityFields.academicYear,
  capacity: companyCapacityFields.capacity,
  maleCapacity: z.number().int().nonnegative().nullable().optional(),
  femaleCapacity: z.number().int().nonnegative().nullable().optional(),
  minimumGpa: z.number().finite().min(0).max(4).nullable().optional(),
  requiredSkills: companyCapacityFields.requiredSkills.optional(),
  applicationDeadline: companyCapacityFields.applicationDeadline,
  duration: companyCapacityFields.duration,
  location: companyCapacityFields.location,
}).superRefine((capacity, context) => {
  const maleCapacity = capacity.maleCapacity;
  const femaleCapacity = capacity.femaleCapacity;
  if ((maleCapacity === undefined) !== (femaleCapacity === undefined)) {
    context.addIssue({
      code: z.ZodIssueCode.custom,
      path: [maleCapacity === undefined ? 'maleCapacity' : 'femaleCapacity'],
      message: 'Enter both male and female capacity values.',
    });
  } else if (maleCapacity !== undefined && femaleCapacity !== undefined) {
    if ((maleCapacity === null) !== (femaleCapacity === null)) {
      context.addIssue({
        code: z.ZodIssueCode.custom,
        path: [maleCapacity === null ? 'maleCapacity' : 'femaleCapacity'],
        message: 'Enter both male and female capacity values.',
      });
    } else if (
      maleCapacity !== null &&
      femaleCapacity !== null &&
      maleCapacity + femaleCapacity !== capacity.capacity
    ) {
      context.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['capacity'],
        message: 'Total capacity must equal male capacity plus female capacity.',
      });
    }
  }
});
```
##### `PATCH /api/companies/:companyId/opportunities/:opportunityId/status`
- **PARAMS** (`opportunityParamsSchema`):
```ts
export const opportunityParamsSchema = companyIdParamSchema.extend({
  opportunityId: z.string().trim().min(1, 'Opportunity ID is required'),
});
```
- **BODY** (`updateCapacityStatusSchema`):
```ts
export const updateCapacityStatusSchema = z.object({
  status: z.enum(['DRAFT', 'SUBMITTED', 'APPROVED', 'REVISION_REQUESTED', 'CLOSED']),
});
```

### 4.4 Department Head Management (`/api/department-head`)

Administrative endpoints for application cycles, student/mentor management, manual placement adjustments, automated placement runs, attendance oversight, supervision visits, appeals review, defense committee/room/rubric management, reports, and notifications.

| Method | Endpoint | Purpose & Expected Behavior | Auth / Roles / Middleware | Success | Handler |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `GET` | `/api/department-head/application-cycle` | Get internship application cycle | authenticateSession; Roles: DEPARTMENT_HEAD | 200 OK | `getInternshipApplicationCycleHandler` |
| `GET` | `/api/department-head/dashboard/analytics` | Get department head dashboard analytics | authenticateSession; Roles: DEPARTMENT_HEAD | 200 OK | `getDepartmentHeadDashboardAnalyticsHandler` |
| `PUT` | `/api/department-head/application-cycle` | Update internship application cycle | authenticateSession; Roles: DEPARTMENT_HEAD | 200 OK | `updateInternshipApplicationCycleHandler` |
| `GET` | `/api/department-head/reports/overview` | Get department head reports overview | authenticateSession; Roles: DEPARTMENT_HEAD | 200 OK | `getDepartmentHeadReportsOverviewHandler` |
| `GET` | `/api/department-head/reports/submissions` | List department head report submissions | authenticateSession; Roles: DEPARTMENT_HEAD | 200 OK | `listDepartmentHeadReportSubmissionsHandler` |
| `GET` | `/api/department-head/reports/submissions/mentor/archive` | Download department head mentor report archive | authenticateSession; Roles: DEPARTMENT_HEAD | 200 OK | `downloadDepartmentHeadMentorReportArchiveHandler` |
| `GET` | `/api/department-head/reports/submissions/mentor/:reportId/file` | Download department head mentor report attachment | authenticateSession; Roles: DEPARTMENT_HEAD | 200 OK | `downloadDepartmentHeadMentorReportAttachmentHandler` |
| `GET` | `/api/department-head/reports/submissions/supervisor/archive` | Download department head supervisor report archive | authenticateSession; Roles: DEPARTMENT_HEAD | 200 OK | `downloadDepartmentHeadSupervisorReportArchiveHandler` |
| `GET` | `/api/department-head/reports/submissions/supervisor/:reportId/file` | Download department head supervisor report attachment | authenticateSession; Roles: DEPARTMENT_HEAD | 200 OK | `downloadDepartmentHeadSupervisorReportAttachmentHandler` |
| `GET` | `/api/department-head/reports` | Get department head report | authenticateSession; Roles: DEPARTMENT_HEAD | 200 OK | `getDepartmentHeadReportHandler` |
| `GET` | `/api/department-head/notifications` | List department head notifications | authenticateSession; Roles: DEPARTMENT_HEAD | 200 OK | `listDepartmentHeadNotificationsHandler` |
| `PATCH` | `/api/department-head/notifications/read-all` | Mark all department head notifications as read | authenticateSession; Roles: DEPARTMENT_HEAD | 200 OK | `markAllDepartmentHeadNotificationsAsReadHandler` |
| `PATCH` | `/api/department-head/notifications/:notificationId/read` | Mark department head notification as read | authenticateSession; Roles: DEPARTMENT_HEAD | 200 OK | `markDepartmentHeadNotificationAsReadHandler` |
| `GET` | `/api/department-head/appeals/overview` | Get department head appeals overview | authenticateSession; Roles: DEPARTMENT_HEAD | 200 OK | `getDepartmentHeadAppealsOverviewHandler` |
| `GET` | `/api/department-head/appeals` | List department head appeals | authenticateSession; Roles: DEPARTMENT_HEAD | 200 OK | `listDepartmentHeadAppealsHandler` |
| `GET` | `/api/department-head/appeals/:appealId/evidence` | Get department head appeal evidence | authenticateSession; Roles: DEPARTMENT_HEAD | 200 OK (Binary/File Stream), 200 OK | `getDepartmentHeadAppealEvidenceHandler` |
| `PATCH` | `/api/department-head/appeals/:appealId/review` | Review department head appeal | authenticateSession; Roles: DEPARTMENT_HEAD | 200 OK | `reviewDepartmentHeadAppealHandler` |
| `GET` | `/api/department-head/appeals/:appealId` | Get department head appeal by id | authenticateSession; Roles: DEPARTMENT_HEAD | 200 OK | `getDepartmentHeadAppealByIdHandler` |
| `GET` | `/api/department-head/students` | List department head students | authenticateSession; Roles: DEPARTMENT_HEAD | 200 OK | `listDepartmentHeadStudentsHandler` |
| `GET` | `/api/department-head/students/:studentId` | Get department head student profile | authenticateSession; Roles: DEPARTMENT_HEAD | 200 OK | `getDepartmentHeadStudentProfileHandler` |
| `PATCH` | `/api/department-head/students/:studentId/status` | Update student account status | authenticateSession; Roles: DEPARTMENT_HEAD | 200 OK | `updateStudentAccountStatusHandler` |
| `GET` | `/api/department-head/students/:studentId/placement-options` | List student placement options | authenticateSession; Roles: DEPARTMENT_HEAD | 200 OK | `listStudentPlacementOptionsHandler` |
| `POST` | `/api/department-head/students/:studentId/placement` | Assign student placement | authenticateSession; Roles: DEPARTMENT_HEAD | 200 OK | `assignStudentPlacementHandler` |
| `DELETE` | `/api/department-head/students/:studentId/placement` | Unassign student placement | authenticateSession; Roles: DEPARTMENT_HEAD | 200 OK | `unassignStudentPlacementHandler` |
| `POST` | `/api/department-head/students/:studentId/mentor-assignment` | Create student mentor assignment | authenticateSession; Roles: DEPARTMENT_HEAD | 201 Created | `createStudentMentorAssignmentHandler` |
| `POST` | `/api/department-head/students/:studentId/mentor-assignment/reassign` | Reassign student mentor assignment | authenticateSession; Roles: DEPARTMENT_HEAD | 201 Created | `reassignStudentMentorAssignmentHandler` |
| `GET` | `/api/department-head/mentors` | List academic mentors | authenticateSession; Roles: DEPARTMENT_HEAD | 200 OK | `listAcademicMentorsHandler` |
| `GET` | `/api/department-head/mentors/available` | List available mentors | authenticateSession; Roles: DEPARTMENT_HEAD | 200 OK | `listAvailableMentorsHandler` |
| `GET` | `/api/department-head/mentors/overview` | Get mentor management overview | authenticateSession; Roles: DEPARTMENT_HEAD | 200 OK | `getMentorManagementOverviewHandler` |
| `GET` | `/api/department-head/mentors/workload` | List mentor workloads | authenticateSession; Roles: DEPARTMENT_HEAD | 200 OK | `listMentorWorkloadsHandler` |
| `PATCH` | `/api/department-head/mentors/:mentorId/status` | Update mentor account status | authenticateSession; Roles: DEPARTMENT_HEAD | 200 OK | `updateMentorAccountStatusHandler` |
| `PATCH` | `/api/department-head/mentors/:mentorId/capacity` | Update mentor capacity | authenticateSession; Roles: DEPARTMENT_HEAD | 200 OK | `updateMentorCapacityHandler` |
| `GET` | `/api/department-head/mentors/:mentorId` | Get academic mentor | authenticateSession; Roles: DEPARTMENT_HEAD | 200 OK | `getAcademicMentorHandler` |
| `GET` | `/api/department-head/mentors/:mentorId/assigned-students` | Get mentor assigned students | authenticateSession; Roles: DEPARTMENT_HEAD | 200 OK | `getMentorAssignedStudentsHandler` |
| `GET` | `/api/department-head/companies` | List managed companies | authenticateSession; Roles: DEPARTMENT_HEAD | 200 OK | `listManagedCompaniesHandler` |
| `GET` | `/api/department-head/companies/:companyId` | Get managed company | authenticateSession; Roles: DEPARTMENT_HEAD | 200 OK | `getManagedCompanyHandler` |
| `PATCH` | `/api/department-head/companies/:companyId` | Update managed company profile | authenticateSession; Roles: DEPARTMENT_HEAD | 200 OK | `updateManagedCompanyProfileHandler` |
| `PATCH` | `/api/department-head/companies/:companyId/status` | Update managed company status | authenticateSession; Roles: DEPARTMENT_HEAD | 200 OK | `updateManagedCompanyStatusHandler` |
| `GET` | `/api/department-head/defense-committee/members` | List eligible evaluators | authenticateSession; Roles: DEPARTMENT_HEAD | 200 OK | `listEligibleEvaluatorsHandler` |
| `POST` | `/api/department-head/defense-committee/members` | Create external evaluator | authenticateSession; Roles: DEPARTMENT_HEAD | 201 Created | `createExternalEvaluatorHandler` |
| `PATCH` | `/api/department-head/defense-committee/members/:userId/lifecycle` | Update external evaluator lifecycle | authenticateSession; Roles: DEPARTMENT_HEAD | 200 OK | `updateExternalEvaluatorLifecycleHandler` |
| `GET` | `/api/department-head/defense-rooms` | List defense rooms | authenticateSession; Roles: DEPARTMENT_HEAD | 200 OK | `listDefenseRoomsHandler` |
| `POST` | `/api/department-head/defense-rooms` | Create defense room | authenticateSession; Roles: DEPARTMENT_HEAD | 201 Created | `createDefenseRoomHandler` |
| `PUT` | `/api/department-head/defense-rooms/:roomId/panel` | Assign defense panel | authenticateSession; Roles: DEPARTMENT_HEAD | 200 OK | `assignDefensePanelHandler` |
| `POST` | `/api/department-head/defense-schedules` | Create defense schedule | authenticateSession; Roles: DEPARTMENT_HEAD | 201 Created | `createDefenseScheduleHandler` |
| `GET` | `/api/department-head/defense-rubric` | List rubric criteria | authenticateSession; Roles: DEPARTMENT_HEAD | 200 OK | `listRubricCriteriaHandler` |
| `POST` | `/api/department-head/defense-rubric` | Create rubric criterion | authenticateSession; Roles: DEPARTMENT_HEAD | 201 Created | `createRubricCriterionHandler` |
| `PATCH` | `/api/department-head/defense-rubric/:criterionId` | Update rubric criterion | authenticateSession; Roles: DEPARTMENT_HEAD | 200 OK | `updateRubricCriterionHandler` |
| `GET` | `/api/department-head/defense-scores` | List consolidated scores | authenticateSession; Roles: DEPARTMENT_HEAD | 200 OK | `listConsolidatedScoresHandler` |
| `PATCH` | `/api/department-head/defense-scores/:evaluationId/unlock` | Unlock defense evaluation | authenticateSession; Roles: DEPARTMENT_HEAD | 200 OK | `unlockDefenseEvaluationHandler` |
| `GET` | `/api/department-head/attendance/report-summary` | Get department head attendance report summary | authenticateSession; Roles: DEPARTMENT_HEAD | 200 OK | `getDepartmentHeadAttendanceReportSummaryHandler` |
| `GET` | `/api/department-head/attendance/monthly-roster` | Get department head monthly attendance roster | authenticateSession; Roles: DEPARTMENT_HEAD | 200 OK | `getDepartmentHeadMonthlyAttendanceRosterHandler` |
| `GET` | `/api/department-head/attendance/students/:studentId/summary` | Get department head student attendance summary | authenticateSession; Roles: DEPARTMENT_HEAD | 200 OK | `getDepartmentHeadStudentAttendanceSummaryHandler` |
| `GET` | `/api/department-head/attendance/:attendanceId` | Get department head attendance record | authenticateSession; Roles: DEPARTMENT_HEAD | 200 OK | `getDepartmentHeadAttendanceRecordHandler` |
| `GET` | `/api/department-head/attendance` | List department head attendance | authenticateSession; Roles: DEPARTMENT_HEAD | 200 OK | `listDepartmentHeadAttendanceHandler` |
| `GET` | `/api/department-head/placements/students` | List placement students | authenticateSession; Roles: DEPARTMENT_HEAD | 200 OK | `listPlacementStudentsHandler` |
| `GET` | `/api/department-head/placements/students/:studentIdentifier` | Get placement student | authenticateSession; Roles: DEPARTMENT_HEAD | 200 OK | `getPlacementStudentHandler` |
| `GET` | `/api/department-head/placements/opportunities` | List placement opportunities | authenticateSession; Roles: DEPARTMENT_HEAD | 200 OK | `listPlacementOpportunitiesHandler` |
| `GET` | `/api/department-head/placements/opportunities/:capacityId` | Get placement opportunity | authenticateSession; Roles: DEPARTMENT_HEAD | 200 OK | `getPlacementOpportunityHandler` |
| `GET` | `/api/department-head/placements/records` | List placements | authenticateSession; Roles: DEPARTMENT_HEAD | 200 OK | `listPlacementsHandler` |
| `GET` | `/api/department-head/placements/records/:placementId` | Get placement | authenticateSession; Roles: DEPARTMENT_HEAD | 200 OK | `getPlacementHandler` |
| `GET` | `/api/department-head/placements/applications` | List placement applications | authenticateSession; Roles: DEPARTMENT_HEAD | 200 OK | `listPlacementApplicationsHandler` |
| `GET` | `/api/department-head/placements/application-years` | List placement academic years | authenticateSession; Roles: DEPARTMENT_HEAD | 200 OK | `listPlacementAcademicYearsHandler` |
| `GET` | `/api/department-head/placements/applications/summary` | Get placement application summary | authenticateSession; Roles: DEPARTMENT_HEAD | 200 OK | `getPlacementApplicationSummaryHandler` |
| `GET` | `/api/department-head/placements/applications/by-student` | List placement application student groups | authenticateSession; Roles: DEPARTMENT_HEAD | 200 OK | `listPlacementApplicationStudentGroupsHandler` |
| `GET` | `/api/department-head/placements/applications/:applicationId` | Get placement application | authenticateSession; Roles: DEPARTMENT_HEAD | 200 OK | `getPlacementApplicationHandler` |
| `GET` | `/api/department-head/placements/runs` | List placement runs | authenticateSession; Roles: DEPARTMENT_HEAD | 200 OK | `listPlacementRunsHandler` |
| `POST` | `/api/department-head/placements/runs` | Create placement run | authenticateSession; Roles: DEPARTMENT_HEAD | 201 Created | `createPlacementRunHandler` |
| `GET` | `/api/department-head/placements/runs/:runId` | Get placement run | authenticateSession; Roles: DEPARTMENT_HEAD | 200 OK | `getPlacementRunHandler` |
| `DELETE` | `/api/department-head/placements/runs/:runId` | Delete placement run | authenticateSession; Roles: DEPARTMENT_HEAD | 200 OK | `deletePlacementRunHandler` |
| `POST` | `/api/department-head/placements/runs/:runId/reverse-finalization` | Reverse finalized placement run | authenticateSession; Roles: DEPARTMENT_HEAD | 200 OK | `reverseFinalizedPlacementRunHandler` |
| `POST` | `/api/department-head/placements/runs/:runId/match` | Generate placement run | authenticateSession; Roles: DEPARTMENT_HEAD | 200 OK | `generatePlacementRunHandler` |
| `PATCH` | `/api/department-head/placements/runs/:runId/status` | Update placement run status | authenticateSession; Roles: DEPARTMENT_HEAD | 200 OK | `updatePlacementRunStatusHandler` |
| `PATCH` | `/api/department-head/placements/runs/:runId/review` | Review placement run | authenticateSession; Roles: DEPARTMENT_HEAD | 200 OK | `reviewPlacementRunHandler` |
| `GET` | `/api/department-head/visits/visits/options` | ] | authenticateSession; Roles: DEPARTMENT_HEAD | 200 OK | `]` |
| `GET` | `/api/department-head/visits/visits` | } | authenticateSession; Roles: DEPARTMENT_HEAD | 200 OK | `}` |
| `POST` | `/api/department-head/visits/visits` | 'validation_error' | authenticateSession; Roles: DEPARTMENT_HEAD | 200 OK | `'VALIDATION_ERROR'` |
| `PATCH` | `/api/department-head/visits/visits/:visitId/reschedule` | 'validation_error' | authenticateSession; Roles: DEPARTMENT_HEAD | 200 OK | `'VALIDATION_ERROR'` |
| `PATCH` | `/api/department-head/visits/visits/:visitId/cancel` | } | authenticateSession; Roles: DEPARTMENT_HEAD | 200 OK | `}` |

#### Request Validation Schemas — Department Head Management (`/api/department-head`)

##### `GET /api/department-head/dashboard/analytics`
- **QUERY** (`departmentHeadDashboardAnalyticsQuerySchema`):
```ts
export const departmentHeadDashboardAnalyticsQuerySchema = z.object({
  batch: z.string().trim().min(1).max(32).optional(),
});
```
##### `PUT /api/department-head/application-cycle`
- **BODY** (`updateInternshipApplicationCycleSchema`):
```ts
export const updateInternshipApplicationCycleSchema = z
  .object({
    isOpen: z.boolean(),
    eligibleBatches: z
      .array(z.string().trim().min(1).max(64))
      .max(1, 'Select only one eligible student batch.')
  })
  .superRefine((settings, context) => {
    if (new Set(settings.eligibleBatches).size !== settings.eligibleBatches.length) {
      context.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['eligibleBatches'],
        message: 'A student batch can only be selected once.',
      });
    }

    if (settings.isOpen && settings.eligibleBatches.length === 0) {
      context.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['eligibleBatches'],
        message: 'Select at least one eligible batch before opening the cycle.',
      });
    }
  });
```
##### `GET /api/department-head/reports/overview`
- **QUERY** (`departmentHeadReportsOverviewQuerySchema`):
```ts
export const departmentHeadReportsOverviewQuerySchema = z.object({
  academicYear: z.string().trim().min(1).max(32).optional(),
});
```
##### `GET /api/department-head/reports/submissions`
- **QUERY** (`reportSubmissionsQuerySchema`):
```ts
export const reportSubmissionsQuerySchema = reportSubmissionFiltersSchema.extend({
  source: z.enum(['MENTOR', 'SUPERVISOR']).default('MENTOR'),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
});
```
##### `GET /api/department-head/reports/submissions/mentor/archive`
- **QUERY** (`reportSubmissionsArchiveQuerySchema`):
```ts
export const reportSubmissionsArchiveQuerySchema =
  reportSubmissionFiltersSchema.extend({
    academicYear: z.string().trim().min(1).max(32),
  });
```
##### `GET /api/department-head/reports/submissions/mentor/:reportId/file`
- **PARAMS** (`reportSubmissionParamsSchema`):
```ts
export const reportSubmissionParamsSchema = z.object({
  reportId: z.string().trim().min(1).max(128),
});
```
##### `GET /api/department-head/reports/submissions/supervisor/archive`
- **QUERY** (`reportSubmissionsArchiveQuerySchema`):
```ts
export const reportSubmissionsArchiveQuerySchema =
  reportSubmissionFiltersSchema.extend({
    academicYear: z.string().trim().min(1).max(32),
  });
```
##### `GET /api/department-head/reports/submissions/supervisor/:reportId/file`
- **PARAMS** (`reportSubmissionParamsSchema`):
```ts
export const reportSubmissionParamsSchema = z.object({
  reportId: z.string().trim().min(1).max(128),
});
```
##### `GET /api/department-head/reports`
- **QUERY** (`departmentHeadReportQuerySchema`):
```ts
export const departmentHeadReportQuerySchema = z
  .object({
    reportType: z.enum(DEPARTMENT_HEAD_REPORT_TYPES),
    page: z.coerce.number().int().min(1).default(1),
    limit: z.coerce.number().int().min(1).max(100).default(20),
    academicYear: z.string().trim().min(1).max(32).optional(),
    student: z.string().trim().min(1).max(120).optional(),
    company: z.string().trim().min(1).max(160).optional(),
    mentor: z.string().trim().min(1).max(120).optional(),
    status: z.string().trim().min(1).max(32).optional(),
    from: z.string().date().optional(),
    to: z.string().date().optional(),
  })
  .superRefine((filters, context) => {
    validateDateRange(filters, context);
    if (
      filters.status &&
      !reportStatusOptions[filters.reportType].includes(filters.status)
    ) {
      context.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['status'],
        message: `Status is not supported for the ${filters.reportType.toLowerCase()} report.`,
      });
    }
  });
```
##### `PATCH /api/department-head/notifications/:notificationId/read`
- **PARAMS** (`departmentHeadNotificationIdParamSchema`):
```ts
export const departmentHeadNotificationIdParamSchema = z.object({
  notificationId: z.string().trim().min(1, 'Notification ID is required.'),
});
```
##### `GET /api/department-head/appeals`
- **QUERY** (`departmentHeadAppealListQuerySchema`):
```ts
export const departmentHeadAppealListQuerySchema = z.object({
  status: z.enum(DEPARTMENT_HEAD_APPEAL_STATUSES).optional(),
  category: z.enum(DEPARTMENT_HEAD_APPEAL_CATEGORIES).optional(),
  search: z.string().trim().max(100).optional(),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(10),
});
```
##### `GET /api/department-head/appeals/:appealId/evidence`
- **PARAMS** (`appealIdParamSchema`):
```ts
export const appealIdParamSchema = z.object({
  appealId: z.string().trim().min(1, 'Appeal ID is required.'),
});
```
##### `PATCH /api/department-head/appeals/:appealId/review`
- **PARAMS** (`appealIdParamSchema`):
```ts
export const appealIdParamSchema = z.object({
  appealId: z.string().trim().min(1, 'Appeal ID is required.'),
});
```
- **BODY** (`updateAppealReviewSchema`):
```ts
export const updateAppealReviewSchema = z
  .object({
    status: z.enum(['UNDER_REVIEW', 'RESOLVED', 'DISMISSED']),
    resolutionNote: z.string().trim().optional(),
  })
  .superRefine((value, context) => {
    if (
      (value.status === 'RESOLVED' || value.status === 'DISMISSED') &&
      (!value.resolutionNote || value.resolutionNote.length < 5)
    ) {
      context.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['resolutionNote'],
        message: 'A resolution note of at least 5 characters is required.',
      });
    }
  });
```
##### `GET /api/department-head/appeals/:appealId`
- **PARAMS** (`appealIdParamSchema`):
```ts
export const appealIdParamSchema = z.object({
  appealId: z.string().trim().min(1, 'Appeal ID is required.'),
});
```
##### `GET /api/department-head/students`
- **QUERY** (`studentListQuerySchema`):
```ts
export const studentListQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(10),
  search: z.string().trim().max(100).optional(),
  academicYear: z.string().trim().min(1).max(32).optional(),
  mentorAssignmentStatus: z
    .enum(['ALL', 'ASSIGNED', 'NOT_ASSIGNED'])
    .default('ALL'),
});
```
##### `GET /api/department-head/students/:studentId`
- **PARAMS** (`studentParamsSchema`):
```ts
export const studentParamsSchema = z.object({
  studentId: z.string().trim().min(1, 'Student ID is required').max(64),
});
```
##### `PATCH /api/department-head/students/:studentId/status`
- **PARAMS** (`studentParamsSchema`):
```ts
export const studentParamsSchema = z.object({
  studentId: z.string().trim().min(1, 'Student ID is required').max(64),
});
```
- **BODY** (`updateUserAccountStatusSchema`):
```ts
export const updateUserAccountStatusSchema = z.object({
  status: z.enum(['ACTIVE', 'INACTIVE']),
});
```
##### `GET /api/department-head/students/:studentId/placement-options`
- **PARAMS** (`studentParamsSchema`):
```ts
export const studentParamsSchema = z.object({
  studentId: z.string().trim().min(1, 'Student ID is required').max(64),
});
```
##### `POST /api/department-head/students/:studentId/placement`
- **PARAMS** (`studentParamsSchema`):
```ts
export const studentParamsSchema = z.object({
  studentId: z.string().trim().min(1, 'Student ID is required').max(64),
});
```
- **BODY** (`assignStudentPlacementSchema`):
```ts
export const assignStudentPlacementSchema = z.object({
  capacityId: z.string().trim().min(1, 'Internship capacity is required').max(64),
});
```
##### `DELETE /api/department-head/students/:studentId/placement`
- **PARAMS** (`studentParamsSchema`):
```ts
export const studentParamsSchema = z.object({
  studentId: z.string().trim().min(1, 'Student ID is required').max(64),
});
```
##### `POST /api/department-head/students/:studentId/mentor-assignment`
- **PARAMS** (`studentParamsSchema`):
```ts
export const studentParamsSchema = z.object({
  studentId: z.string().trim().min(1, 'Student ID is required').max(64),
});
```
- **BODY** (`createStudentMentorAssignmentSchema`):
```ts
export const createStudentMentorAssignmentSchema = z.object({
  mentorId: z.string().trim().min(1, 'Mentor ID is required').max(64),
});
```
##### `POST /api/department-head/students/:studentId/mentor-assignment/reassign`
- **PARAMS** (`studentParamsSchema`):
```ts
export const studentParamsSchema = z.object({
  studentId: z.string().trim().min(1, 'Student ID is required').max(64),
});
```
- **BODY** (`createStudentMentorAssignmentSchema`):
```ts
export const createStudentMentorAssignmentSchema = z.object({
  mentorId: z.string().trim().min(1, 'Mentor ID is required').max(64),
});
```
##### `GET /api/department-head/mentors`
- **QUERY** (`mentorListQuerySchema`):
```ts
export const mentorListQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(10),
  search: z.string().trim().max(100).optional(),
  status: z.enum(['ACTIVE', 'INACTIVE', 'PENDING_PASSWORD_CHANGE']).optional(),
});
```
##### `GET /api/department-head/mentors/available`
- **QUERY** (`availableMentorListQuerySchema`):
```ts
export const availableMentorListQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(10),
  search: z.string().trim().max(100).optional(),
});
```
##### `GET /api/department-head/mentors/workload`
- **QUERY** (`mentorWorkloadQuerySchema`):
```ts
export const mentorWorkloadQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(10),
  search: z.string().trim().max(100).optional(),
  accountStatus: z.enum(['ACTIVE', 'INACTIVE', 'PENDING_PASSWORD_CHANGE']).optional(),
});
```
##### `PATCH /api/department-head/mentors/:mentorId/status`
- **PARAMS** (`mentorParamsSchema`):
```ts
export const mentorParamsSchema = z.object({
  mentorId: z.string().trim().min(1, 'Mentor ID is required'),
});
```
- **BODY** (`updateUserAccountStatusSchema`):
```ts
export const updateUserAccountStatusSchema = z.object({
  status: z.enum(['ACTIVE', 'INACTIVE']),
});
```
##### `PATCH /api/department-head/mentors/:mentorId/capacity`
- **PARAMS** (`mentorParamsSchema`):
```ts
export const mentorParamsSchema = z.object({
  mentorId: z.string().trim().min(1, 'Mentor ID is required'),
});
```
- **BODY** (`updateMentorCapacitySchema`):
```ts
export const updateMentorCapacitySchema = z.object({
  capacityEnabled: z.boolean(),
  maximumStudents: z.number().int().positive().max(2_147_483_647).optional(),
});
```
##### `GET /api/department-head/mentors/:mentorId`
- **PARAMS** (`mentorParamsSchema`):
```ts
export const mentorParamsSchema = z.object({
  mentorId: z.string().trim().min(1, 'Mentor ID is required'),
});
```
##### `GET /api/department-head/mentors/:mentorId/assigned-students`
- **PARAMS** (`mentorParamsSchema`):
```ts
export const mentorParamsSchema = z.object({
  mentorId: z.string().trim().min(1, 'Mentor ID is required'),
});
```
- **QUERY** (`mentorAssignedStudentsQuerySchema`):
```ts
export const mentorAssignedStudentsQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(10),
  search: z.string().trim().max(100).optional(),
  academicYear: z.string().trim().min(1).max(32).optional(),
  status: z.enum(['ACTIVE', 'ENDED']).optional(),
  currentOnly: z
    .enum(['true', 'false'])
    .transform((value) => value === 'true')
    .optional(),
});
```
##### `GET /api/department-head/companies`
- **QUERY** (`companyListQuerySchema`):
```ts
export const companyListQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(10),
  search: z.string().trim().max(100).optional(),
  status: z.enum(['PENDING', 'ACTIVE', 'SUSPENDED', 'EXPIRED']).optional(),
});
```
##### `GET /api/department-head/companies/:companyId`
- **PARAMS** (`companyParamsSchema`):
```ts
export const companyParamsSchema = companyIdParamSchema;
```
##### `PATCH /api/department-head/companies/:companyId`
- **PARAMS** (`companyParamsSchema`):
```ts
export const companyParamsSchema = companyIdParamSchema;
```
- **BODY** (`updateCompanyProfileSchema`):
```ts
export const updateCompanyProfileSchema = z.object({
  name: z.string().trim().min(2).max(160),
  industrySector: z.string().trim().min(2).max(120),
  tinNumber: z.string().trim().max(64).nullable(),
  address: z.string().trim().min(2).max(300),
  city: z.string().trim().max(100).nullable(),
  region: z.string().trim().max(100).nullable(),
  website: z.string().trim().url().max(255).nullable(),
  contactEmail: z.string().trim().email().max(255).nullable(),
  contactPhone: z.string().trim().max(32).nullable(),
});
```
##### `PATCH /api/department-head/companies/:companyId/status`
- **PARAMS** (`companyParamsSchema`):
```ts
export const companyParamsSchema = companyIdParamSchema;
```
- **BODY** (`updateCompanyStatusSchema`):
```ts
export const updateCompanyStatusSchema = z.object({
  status: z.enum(['ACTIVE', 'SUSPENDED']),
});
```
##### `POST /api/department-head/defense-committee/members`
- **BODY** (`createExternalEvaluatorSchema`):
```ts
export const createExternalEvaluatorSchema = z.object({
  title: z.enum(['Dr', 'Prof', 'Mr', 'Ms', 'Mrs'], {
    required_error: 'Title is required',
  }),
  firstName: z
    .string()
    .trim()
    .min(1, 'First name is required')
    .max(100, 'First name is too long'),
  middleName: z
    .string()
    .trim()
    .min(1, 'Middle name is required')
    .max(100, 'Middle name is too long'),
  lastName: z
    .string()
    .trim()
    .min(1, 'Last name is required')
    .max(100, 'Last name is too long'),
  email: z
    .string()
    .trim()
    .max(254, 'Email address is too long')
    .email('Please provide a valid email address')
    .transform((val) => val.toLowerCase()),
  phoneNumber: optionalEthiopianPhoneSchema,
  accessExpiresAt: optionalExpirySchema,
});
```
##### `PATCH /api/department-head/defense-committee/members/:userId/lifecycle`
- **PARAMS** (`evaluatorParamsSchema`):
```ts
export const evaluatorParamsSchema = z.object({
  userId: z.string().trim().min(1, 'User ID is required'),
});
```
- **BODY** (`updateExternalEvaluatorLifecycleSchema`):
```ts
export const updateExternalEvaluatorLifecycleSchema = z.object({
  status: z.enum(['ACTIVE', 'INACTIVE', 'PENDING_PASSWORD_CHANGE']).optional(),
  accessExpiresAt: optionalExpirySchema,
});
```
##### `POST /api/department-head/defense-rooms`
- **BODY** (`createDefenseRoomSchema`):
```ts
export const createDefenseRoomSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, 'Room name is required')
    .max(100, 'Room name is too long'),
  buildingLocation: z
    .string()
    .trim()
    .min(1, 'Building or campus location is required')
    .max(150, 'Location is too long'),
  date: z.string().datetime({ message: 'Defense date must be a valid ISO datetime' }),
  sessionWindow: z
    .string()
    .trim()
    .min(1, 'Session window is required')
    .max(100, 'Session window is too long'),
});
```
##### `PUT /api/department-head/defense-rooms/:roomId/panel`
- **PARAMS** (`roomParamsSchema`):
```ts
export const roomParamsSchema = z.object({
  roomId: z.string().trim().min(1, 'Room ID is required'),
});
```
- **BODY** (`assignDefensePanelSchema`):
```ts
export const assignDefensePanelSchema = z.object({
  members: z
    .array(
      z.object({
        userId: z.string().trim().min(1, 'Evaluator ID is required'),
        panelRole: z.enum(['CHAIR', 'MEMBER', 'SECRETARY']).default('MEMBER'),
        accessExpiresAt: optionalExpirySchema,
      })
    )
    .min(1, 'At least one panel member is required'),
});
```
##### `POST /api/department-head/defense-schedules`
- **BODY** (`createDefenseScheduleSchema`):
```ts
export const createDefenseScheduleSchema = z
  .object({
    roomId: z.string().trim().min(1, 'Defense room is required'),
    studentId: z.string().trim().min(1, 'Student is required'),
    projectTitle: z
      .string()
      .trim()
      .min(3, 'Project title must be at least 3 characters')
      .max(200, 'Project title is too long'),
    scheduledStartTime: z
      .string()
      .datetime({ message: 'Start time must be a valid ISO datetime' }),
    scheduledEndTime: z
      .string()
      .datetime({ message: 'End time must be a valid ISO datetime' }),
  })
  .refine(
    (data) => new Date(data.scheduledEndTime) > new Date(data.scheduledStartTime),
    {
      message: 'End time must be after start time',
      path: ['scheduledEndTime'],
    }
  );
```
##### `POST /api/department-head/defense-rubric`
- **BODY** (`createRubricCriterionSchema`):
```ts
export const createRubricCriterionSchema = z.object({
  name: z.string().trim().min(2, 'Criterion name is required').max(120),
  description: z.string().trim().min(2, 'Description is required').max(500),
  maxScore: z.number().positive('Max score must be greater than 0').max(100),
  displayOrder: z.number().int().min(0).optional(),
});
```
##### `PATCH /api/department-head/defense-rubric/:criterionId`
- **PARAMS** (`criterionParamsSchema`):
```ts
export const criterionParamsSchema = z.object({
  criterionId: z.string().trim().min(1, 'Criterion ID is required'),
});
```
- **BODY** (`updateRubricCriterionSchema`):
```ts
export const updateRubricCriterionSchema = z.object({
  name: z.string().trim().min(2).max(120).optional(),
  description: z.string().trim().min(2).max(500).optional(),
  maxScore: z.number().positive().max(100).optional(),
  displayOrder: z.number().int().min(0).optional(),
  isActive: z.boolean().optional(),
});
```
##### `PATCH /api/department-head/defense-scores/:evaluationId/unlock`
- **PARAMS** (`evaluationParamsSchema`):
```ts
export const evaluationParamsSchema = z.object({
  evaluationId: z.string().trim().min(1, 'Evaluation ID is required'),
});
```
##### `GET /api/department-head/attendance/report-summary`
- **QUERY** (`attendanceManagementFilterQuerySchema`):
```ts
export const attendanceManagementFilterQuerySchema = z
  .object(attendanceFilterFields)
  .superRefine(validateDateRange);
```
##### `GET /api/department-head/attendance/monthly-roster`
- **QUERY** (`attendanceMonthlyRosterQuerySchema`):
```ts
export const attendanceMonthlyRosterQuerySchema = z.object({
  month: z
    .string()
    .trim()
    .regex(/^\d{4}-(0[1-9]|1[0-2])$/, 'Month must be in YYYY-MM format.'),
  search: z.string().trim().max(120).optional(),
});
```
##### `GET /api/department-head/attendance/students/:studentId/summary`
- **PARAMS** (`attendanceStudentIdParamsSchema`):
```ts
export const attendanceStudentIdParamsSchema = z.object({
  studentId: z.string().trim().min(1).max(64),
});
```
- **QUERY** (`studentAttendanceSummaryQuerySchema`):
```ts
export const studentAttendanceSummaryQuerySchema = z
  .object({
    from: isoDateSchema.optional(),
    to: isoDateSchema.optional(),
  })
  .superRefine((filters, context) => {
    if (filters.from && filters.to && filters.from > filters.to) {
      context.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['from'],
        message: 'Start date cannot be after end date.',
      });
    }
  });
```
##### `GET /api/department-head/attendance/:attendanceId`
- **PARAMS** (`attendanceIdParamsSchema`):
```ts
export const attendanceIdParamsSchema = z.object({
  attendanceId: z.string().trim().min(1).max(64),
});
```
##### `GET /api/department-head/attendance`
- **QUERY** (`attendanceManagementListQuerySchema`):
```ts
export const attendanceManagementListQuerySchema = z
  .object({
    page: z.coerce.number().int().min(1).default(1),
    limit: z.coerce.number().int().min(1).max(100).default(20),
    order: z.enum(['asc', 'desc']).default('desc'),
    ...attendanceFilterFields,
  })
  .superRefine(validateDateRange);
```
##### `GET /api/department-head/placements/students`
- **QUERY** (`placementStudentListQuerySchema`):
```ts
export const placementStudentListQuerySchema = z.object({
  ...paginationFields,
  search: z.string().trim().max(100).optional(),
  enrollmentStatus: z
    .enum(['ACTIVE', 'INACTIVE', 'GRADUATED', 'SUSPENDED', 'WITHDRAWN'])
    .optional(),
});
```
##### `GET /api/department-head/placements/students/:studentIdentifier`
- **PARAMS** (`studentIdentifierParamSchema`):
```ts
export const studentIdentifierParamSchema = z.object({
  studentIdentifier: z.string().trim().min(1),
});
```
##### `GET /api/department-head/placements/opportunities`
- **QUERY** (`placementOpportunityListQuerySchema`):
```ts
export const placementOpportunityListQuerySchema = z.object({
  ...paginationFields,
  search: z.string().trim().max(120).optional(),
  academicYear: academicYearSchema.optional(),
  status: z
    .enum(['DRAFT', 'SUBMITTED', 'APPROVED', 'REVISION_REQUESTED', 'CLOSED'])
    .optional(),
});
```
##### `GET /api/department-head/placements/opportunities/:capacityId`
- **PARAMS** (`capacityIdParamSchema`):
```ts
export const capacityIdParamSchema = z.object({
  capacityId: z.string().trim().min(1),
});
```
##### `GET /api/department-head/placements/records`
- **QUERY** (`placementListQuerySchema`):
```ts
export const placementListQuerySchema = z.object({
  ...paginationFields,
  academicYear: academicYearSchema.optional(),
  status: z.enum(['ASSIGNED', 'ACTIVE', 'COMPLETED', 'TERMINATED']).optional(),
});
```
##### `GET /api/department-head/placements/records/:placementId`
- **PARAMS** (`placementIdParamSchema`):
```ts
export const placementIdParamSchema = z.object({
  placementId: z.string().trim().min(1),
});
```
##### `GET /api/department-head/placements/applications`
- **QUERY** (`placementApplicationListQuerySchema`):
```ts
export const placementApplicationListQuerySchema = z.object({
  ...paginationFields,
  academicYear: academicYearSchema.optional(),
  status: z.enum(['PENDING', 'APPROVED', 'REJECTED', 'WITHDRAWN']).optional(),
});
```
##### `GET /api/department-head/placements/applications/summary`
- **QUERY** (`placementApplicationSummaryQuerySchema`):
```ts
export const placementApplicationSummaryQuerySchema = z.object({
  academicYear: academicYearSchema,
});
```
##### `GET /api/department-head/placements/applications/by-student`
- **QUERY** (`placementApplicationStudentGroupsQuerySchema`):
```ts
export const placementApplicationStudentGroupsQuerySchema = z.object({
  ...paginationFields,
  academicYear: academicYearSchema,
  status: z.enum(['PENDING', 'APPROVED', 'REJECTED', 'WITHDRAWN']).optional(),
  participation: z.enum(['APPLIED', 'NOT_APPLIED']).default('APPLIED'),
});
```
##### `GET /api/department-head/placements/applications/:applicationId`
- **PARAMS** (`applicationIdParamSchema`):
```ts
export const applicationIdParamSchema = z.object({
  applicationId: z.string().trim().min(1),
});
```
##### `GET /api/department-head/placements/runs`
- **QUERY** (`placementRunListQuerySchema`):
```ts
export const placementRunListQuerySchema = z.object({
  ...paginationFields,
  academicYear: academicYearSchema.optional(),
  status: placementRunStatusSchema.optional(),
  reviewStatus: placementRunReviewStatusSchema.optional(),
});
```
##### `POST /api/department-head/placements/runs`
- **BODY** (`createPlacementRunSchema`):
```ts
export const createPlacementRunSchema = z.object({
  academicYear: academicYearSchema,
});
```
##### `GET /api/department-head/placements/runs/:runId`
- **PARAMS** (`placementRunIdParamSchema`):
```ts
export const placementRunIdParamSchema = z.object({
  runId: z.string().trim().min(1),
});
```
##### `DELETE /api/department-head/placements/runs/:runId`
- **PARAMS** (`placementRunIdParamSchema`):
```ts
export const placementRunIdParamSchema = z.object({
  runId: z.string().trim().min(1),
});
```
##### `POST /api/department-head/placements/runs/:runId/reverse-finalization`
- **PARAMS** (`placementRunIdParamSchema`):
```ts
export const placementRunIdParamSchema = z.object({
  runId: z.string().trim().min(1),
});
```
##### `POST /api/department-head/placements/runs/:runId/match`
- **PARAMS** (`placementRunIdParamSchema`):
```ts
export const placementRunIdParamSchema = z.object({
  runId: z.string().trim().min(1),
});
```
##### `PATCH /api/department-head/placements/runs/:runId/status`
- **PARAMS** (`placementRunIdParamSchema`):
```ts
export const placementRunIdParamSchema = z.object({
  runId: z.string().trim().min(1),
});
```
- **BODY** (`updatePlacementRunStatusSchema`):
```ts
export const updatePlacementRunStatusSchema = z.object({
  status: z.literal('FAILED'),
});
```
##### `PATCH /api/department-head/placements/runs/:runId/review`
- **PARAMS** (`placementRunIdParamSchema`):
```ts
export const placementRunIdParamSchema = z.object({
  runId: z.string().trim().min(1),
});
```
- **BODY** (`reviewPlacementRunSchema`):
```ts
export const reviewPlacementRunSchema = z.object({
  status: z.enum(['APPROVED', 'REJECTED']),
  note: z.string().trim().max(2000).optional(),
});
```

### 4.5 Academic Mentor Portal (`/api/mentor`)

Academic Mentor endpoints for dashboard metrics, student progress monitoring, supervision visits, direct messaging (with SSE & attachments), attendance overview, report review & PDF export, defense schedule, notifications, and mentor evaluations.

| Method | Endpoint | Purpose & Expected Behavior | Auth / Roles / Middleware | Success | Handler |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `GET` | `/api/mentor/dashboard` | Get dashboard summary | authenticateSession; Portal: INSIDER; Roles: MENTOR | 200 OK | `getDashboardSummaryHandler` |
| `GET` | `/api/mentor/dashboard/assigned-students-count` | Get assigned student count | authenticateSession; Portal: INSIDER; Roles: MENTOR | 200 OK | `getAssignedStudentCountHandler` |
| `GET` | `/api/mentor/dashboard/pending-reports-count` | Get pending weekly reports count | authenticateSession; Portal: INSIDER; Roles: MENTOR | 200 OK | `getPendingWeeklyReportsCountHandler` |
| `GET` | `/api/mentor/dashboard/next-visit` | Get next supervision visit | authenticateSession; Portal: INSIDER; Roles: MENTOR | 200 OK | `getNextSupervisionVisitHandler` |
| `GET` | `/api/mentor/visits/upcoming` | Get upcoming supervision visits | authenticateSession; Portal: INSIDER; Roles: MENTOR | 200 OK | `getUpcomingSupervisionVisitsHandler` |
| `GET` | `/api/mentor/progress` | Get student progress overview | authenticateSession; Portal: INSIDER; Roles: MENTOR | 200 OK | `getStudentProgressOverviewHandler` |
| `GET` | `/api/mentor/progress/:studentId` | Get student progress detail | authenticateSession; Portal: INSIDER; Roles: MENTOR | 200 OK | `getStudentProgressDetailHandler` |
| `POST` | `/api/mentor/progress/:studentId/feedback` | Submit progress feedback | authenticateSession; Portal: INSIDER; Roles: MENTOR | 201 Created | `submitProgressFeedbackHandler` |
| `POST` | `/api/mentor/progress/:studentId/info-request` | Request additional progress info | authenticateSession; Portal: INSIDER; Roles: MENTOR | 201 Created | `requestAdditionalProgressInfoHandler` |
| `GET` | `/api/mentor/visits` | List supervision visits | authenticateSession; Portal: INSIDER; Roles: MENTOR | 200 OK | `listSupervisionVisitsHandler` |
| `GET` | `/api/mentor/visits/students` | Get visit schedulable students | authenticateSession; Portal: INSIDER; Roles: MENTOR | 200 OK | `getVisitSchedulableStudentsHandler` |
| `POST` | `/api/mentor/visits` | Create supervision visit | authenticateSession; Portal: INSIDER; Roles: MENTOR | 201 Created | `createSupervisionVisitHandler` |
| `PATCH` | `/api/mentor/visits/:visitId` | Update supervision visit | authenticateSession; Portal: INSIDER; Roles: MENTOR | 200 OK | `updateSupervisionVisitHandler` |
| `PATCH` | `/api/mentor/visits/:visitId/complete` | Complete supervision visit | authenticateSession; Portal: INSIDER; Roles: MENTOR | 200 OK | `completeSupervisionVisitHandler` |
| `GET` | `/api/mentor/messages/stream` | Chat events stream | authenticateSession; Portal: INSIDER; Roles: MENTOR | 200 OK (SSE Stream) | `chatEventsStreamHandler` |
| `GET` | `/api/mentor/messages/contacts` | List chat contacts | authenticateSession; Portal: INSIDER; Roles: MENTOR | 200 OK | `listChatContactsHandler` |
| `POST` | `/api/mentor/messages/presence` | Heartbeat presence | authenticateSession; Portal: INSIDER; Roles: MENTOR | 200 OK | `heartbeatPresenceHandler` |
| `POST` | `/api/mentor/messages/conversations` | Open conversation | authenticateSession; Portal: INSIDER; Roles: MENTOR | 200 OK | `openConversationHandler` |
| `GET` | `/api/mentor/messages/conversations/:conversationId/messages` | Get conversation messages | authenticateSession; Portal: INSIDER; Roles: MENTOR | 200 OK | `getConversationMessagesHandler` |
| `POST` | `/api/mentor/messages/conversations/:conversationId/messages` | Send message | authenticateSession; Portal: INSIDER; Roles: MENTOR | 201 Created | `sendMessageHandler` |
| `POST` | `/api/mentor/messages/conversations/:conversationId/typing` | Typing indicator | authenticateSession; Portal: INSIDER; Roles: MENTOR | 200 OK | `typingIndicatorHandler` |
| `PATCH` | `/api/mentor/messages/:messageId` | Edit message | authenticateSession; Portal: INSIDER; Roles: MENTOR | 200 OK | `editMessageHandler` |
| `POST` | `/api/mentor/messages/:messageId/delete` | Delete message | authenticateSession; Portal: INSIDER; Roles: MENTOR | 200 OK | `deleteMessageHandler` |
| `POST` | `/api/mentor/messages/:messageId/forward` | Forward message | authenticateSession; Portal: INSIDER; Roles: MENTOR | 201 Created | `forwardMessageHandler` |
| `POST` | `/api/mentor/messages/upload` | Upload chat attachment | authenticateSession; Portal: INSIDER; Roles: MENTOR; Raw Binary Body | 201 Created | `uploadChatAttachmentHandler` |
| `GET` | `/api/mentor/messages/attachments/:fileName` | Download chat attachment | authenticateSession; Portal: INSIDER; Roles: MENTOR | 200 OK | `downloadChatAttachmentHandler` |
| `GET` | `/api/mentor/attendance` | Get mentor attendance overview | authenticateSession; Portal: INSIDER; Roles: MENTOR | 200 OK | `getMentorAttendanceOverviewHandler` |
| `GET` | `/api/mentor/reports` | List mentor reports | authenticateSession; Portal: INSIDER; Roles: MENTOR | 200 OK | `listMentorReportsHandler` |
| `POST` | `/api/mentor/reports/:reportId/comments` | Add report comment | authenticateSession; Portal: INSIDER; Roles: MENTOR | 201 Created | `addReportCommentHandler` |
| `PATCH` | `/api/mentor/reports/:reportId/review` | Review mentor report | authenticateSession; Portal: INSIDER; Roles: MENTOR | 200 OK | `reviewMentorReportHandler` |
| `PATCH` | `/api/mentor/reports/:reportId/final-action` | Final report action | authenticateSession; Portal: INSIDER; Roles: MENTOR | 200 OK | `finalReportActionHandler` |
| `GET` | `/api/mentor/reports/:reportId/pdf` | Download report pdf | authenticateSession; Portal: INSIDER; Roles: MENTOR | 200 OK (Binary/File Stream), 200 OK | `downloadReportPdfHandler` |
| `GET` | `/api/mentor/notifications` | List mentor notifications | authenticateSession; Portal: INSIDER; Roles: MENTOR | 200 OK | `listMentorNotificationsHandler` |
| `PATCH` | `/api/mentor/notifications/read-all` | Mark all mentor notifications read | authenticateSession; Portal: INSIDER; Roles: MENTOR | 200 OK | `markAllMentorNotificationsReadHandler` |
| `PATCH` | `/api/mentor/notifications/:notificationId/read` | Mark mentor notification read | authenticateSession; Portal: INSIDER; Roles: MENTOR | 200 OK | `markMentorNotificationReadHandler` |
| `GET` | `/api/mentor/defense-schedule` | List mentor defense schedule | authenticateSession; Portal: INSIDER; Roles: MENTOR | 200 OK | `listMentorDefenseScheduleHandler` |
| `PUT` | `/api/mentor/evaluations/:studentId` | Save mentor evaluation | authenticateSession; Portal: INSIDER; Roles: MENTOR | 200 OK | `saveMentorEvaluationHandler` |

#### Request Validation Schemas — Academic Mentor Portal (`/api/mentor`)

##### `GET /api/mentor/progress`
- **QUERY** (`progressListQuerySchema`):
```ts
export const progressListQuerySchema = z.object({
  status: z.enum(['ALL', 'ON_TRACK', 'DELAYED', 'INSUFFICIENT']).optional(),
  search: z.string().trim().max(100).optional(),
});
```
##### `GET /api/mentor/progress/:studentId`
- **PARAMS** (`studentIdParamSchema`):
```ts
export const studentIdParamSchema = z.object({
  studentId: z.string().trim().min(1, 'Student ID is required.'),
});
```
##### `POST /api/mentor/progress/:studentId/feedback`
- **PARAMS** (`studentIdParamSchema`):
```ts
export const studentIdParamSchema = z.object({
  studentId: z.string().trim().min(1, 'Student ID is required.'),
});
```
- **BODY** (`createProgressFeedbackSchema`):
```ts
export const createProgressFeedbackSchema = z.object({
  comment: z
    .string()
    .trim()
    .min(5, 'Feedback must be at least 5 characters.')
    .max(1000, 'Feedback cannot exceed 1000 characters.'),
  rating: z.enum(['EXCELLENT', 'SATISFACTORY', 'NEEDS_IMPROVEMENT']).default('SATISFACTORY'),
});
```
##### `POST /api/mentor/progress/:studentId/info-request`
- **PARAMS** (`studentIdParamSchema`):
```ts
export const studentIdParamSchema = z.object({
  studentId: z.string().trim().min(1, 'Student ID is required.'),
});
```
- **BODY** (`createInfoRequestSchema`):
```ts
export const createInfoRequestSchema = z.object({
  target: z.enum(['STUDENT', 'SUPERVISOR']),
  message: z
    .string()
    .trim()
    .min(5, 'Request message must be at least 5 characters.')
    .max(1000, 'Request message cannot exceed 1000 characters.'),
});
```
##### `GET /api/mentor/visits`
- **QUERY** (`visitsListQuerySchema`):
```ts
export const visitsListQuerySchema = z.object({
  status: z
    .enum([
      'ALL',
      'SCHEDULED',
      'CONFIRMED',
      'RESCHEDULE_REQUESTED',
      'COMPLETED',
      'CANCELLED',
    ])
    .optional(),
  studentId: z.string().trim().min(1).optional(),
});
```
##### `POST /api/mentor/visits`
- **BODY** (`createSupervisionVisitSchema`):
```ts
export const createSupervisionVisitSchema = z.object({
  studentId: z.string().trim().min(1, 'Assigned student is required.'),
  scheduledAt: z.string().trim().min(1, 'Visit date and time is required.'),
  purpose: z
    .string()
    .trim()
    .min(5, 'Purpose must be at least 5 characters.')
    .max(500, 'Purpose cannot exceed 500 characters.'),
  location: z
    .string()
    .trim()
    .min(2, 'Location must be at least 2 characters.')
    .max(250, 'Location cannot exceed 250 characters.'),
});
```
##### `PATCH /api/mentor/visits/:visitId`
- **PARAMS** (`visitIdParamSchema`):
```ts
export const visitIdParamSchema = z.object({
  visitId: z.string().trim().min(1, 'Visit ID is required.'),
});
```
- **BODY** (`updateSupervisionVisitSchema`):
```ts
export const updateSupervisionVisitSchema = z
  .object({
    action: z.enum(['RESCHEDULE', 'CANCEL']),
    scheduledAt: z.string().trim().optional(),
    purpose: z.string().trim().min(5).max(500).optional(),
    location: z.string().trim().min(2).max(250).optional(),
  })
  .superRefine((val, ctx) => {
    if (val.action === 'RESCHEDULE' && !val.scheduledAt) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['scheduledAt'],
        message: 'New date and time is required to reschedule a visit.',
      });
    }
  });
```
##### `PATCH /api/mentor/visits/:visitId/complete`
- **PARAMS** (`visitIdParamSchema`):
```ts
export const visitIdParamSchema = z.object({
  visitId: z.string().trim().min(1, 'Visit ID is required.'),
});
```
- **BODY** (`completeSupervisionVisitSchema`):
```ts
export const completeSupervisionVisitSchema = z.object({
  observations: z
    .string()
    .trim()
    .min(10, 'Observations must be at least 10 characters.')
    .max(3000, 'Observations cannot exceed 3000 characters.'),
  recommendations: z
    .string()
    .trim()
    .min(5, 'Recommendations must be at least 5 characters.')
    .max(3000, 'Recommendations cannot exceed 3000 characters.'),
});
```
##### `POST /api/mentor/messages/conversations`
- **BODY** (`openConversationSchema`):
```ts
export const openConversationSchema = z.object({
  peerId: z.string().trim().min(1, 'Recipient user ID is required.'),
  placementId: z.string().trim().min(1).optional(),
});
```
##### `GET /api/mentor/messages/conversations/:conversationId/messages`
- **PARAMS** (`conversationIdParamSchema`):
```ts
export const conversationIdParamSchema = z.object({
  conversationId: z.string().trim().min(1, 'Conversation ID is required.'),
});
```
##### `POST /api/mentor/messages/conversations/:conversationId/messages`
- **PARAMS** (`conversationIdParamSchema`):
```ts
export const conversationIdParamSchema = z.object({
  conversationId: z.string().trim().min(1, 'Conversation ID is required.'),
});
```
- **BODY** (`sendMessageSchema`):
```ts
export const sendMessageSchema = z.object({
  content: z.string().max(4000).optional(),
  replyToId: z.string().trim().min(1).optional(),
  attachment: z
    .object({
      attachmentName: z.string().trim().min(1),
      attachmentUrl: z.string().trim().min(1),
      attachmentType: z.string().trim().min(1),
      attachmentSize: z.number().int().positive(),
    })
    .optional(),
});
```
##### `POST /api/mentor/messages/conversations/:conversationId/typing`
- **PARAMS** (`conversationIdParamSchema`):
```ts
export const conversationIdParamSchema = z.object({
  conversationId: z.string().trim().min(1, 'Conversation ID is required.'),
});
```
- **BODY** (`typingIndicatorSchema`):
```ts
export const typingIndicatorSchema = z.object({
  isTyping: z.boolean(),
});
```
##### `PATCH /api/mentor/messages/:messageId`
- **PARAMS** (`messageIdParamSchema`):
```ts
export const messageIdParamSchema = z.object({
  messageId: z.string().trim().min(1, 'Message ID is required.'),
});
```
- **BODY** (`editMessageSchema`):
```ts
export const editMessageSchema = z.object({
  content: z
    .string()
    .trim()
    .min(1, 'Message content cannot be empty.')
    .max(4000, 'Message cannot exceed 4000 characters.'),
});
```
##### `POST /api/mentor/messages/:messageId/delete`
- **PARAMS** (`messageIdParamSchema`):
```ts
export const messageIdParamSchema = z.object({
  messageId: z.string().trim().min(1, 'Message ID is required.'),
});
```
- **BODY** (`deleteMessageSchema`):
```ts
export const deleteMessageSchema = z.object({
  mode: z.enum(['FOR_ME', 'FOR_BOTH']),
});
```
##### `POST /api/mentor/messages/:messageId/forward`
- **PARAMS** (`messageIdParamSchema`):
```ts
export const messageIdParamSchema = z.object({
  messageId: z.string().trim().min(1, 'Message ID is required.'),
});
```
- **BODY** (`forwardMessageSchema`):
```ts
export const forwardMessageSchema = z.object({
  targetPeerId: z.string().trim().min(1, 'Target recipient is required.'),
});
```
##### `GET /api/mentor/attendance`
- **QUERY** (`attendanceQuerySchema`):
```ts
export const attendanceQuerySchema = z.object({
  studentId: z.string().trim().min(1).optional(),
  status: z.enum(['ALL', 'PRESENT', 'ABSENT', 'LATE', 'EXCUSED']).optional(),
  dateFrom: z.string().trim().optional(),
  dateTo: z.string().trim().optional(),
});
```
##### `GET /api/mentor/reports`
- **QUERY** (`reportsListQuerySchema`):
```ts
export const reportsListQuerySchema = z.object({
  category: z.enum(['ALL', 'WEEKLY', 'MIDTERM', 'FINAL']).optional(),
  status: z
    .enum([
      'ALL',
      'SUBMITTED',
      'REVISION_REQUESTED',
      'APPROVED',
      'SUBMITTED_TO_DEPARTMENT',
    ])
    .optional(),
  studentId: z.string().trim().min(1).optional(),
});
```
##### `POST /api/mentor/reports/:reportId/comments`
- **PARAMS** (`reportIdParamSchema`):
```ts
export const reportIdParamSchema = z.object({
  reportId: z.string().trim().min(1, 'Report ID is required.'),
});
```
- **BODY** (`addReportCommentSchema`):
```ts
export const addReportCommentSchema = z.object({
  comment: z
    .string()
    .trim()
    .min(3, 'Comment must be at least 3 characters.')
    .max(2000, 'Comment cannot exceed 2000 characters.'),
});
```
##### `PATCH /api/mentor/reports/:reportId/review`
- **PARAMS** (`reportIdParamSchema`):
```ts
export const reportIdParamSchema = z.object({
  reportId: z.string().trim().min(1, 'Report ID is required.'),
});
```
- **BODY** (`reviewReportSchema`):
```ts
export const reviewReportSchema = z
  .object({
    action: z.enum(['APPROVE', 'REQUEST_REVISION', 'REOPEN']),
    comment: z.string().trim().max(2000).optional(),
  })
  .superRefine((val, ctx) => {
    if (
      val.action === 'REQUEST_REVISION' &&
      (!val.comment || val.comment.trim().length < 5)
    ) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['comment'],
        message: 'Revision feedback (at least 5 characters) is required.',
      });
    }
  });
```
##### `PATCH /api/mentor/reports/:reportId/final-action`
- **PARAMS** (`reportIdParamSchema`):
```ts
export const reportIdParamSchema = z.object({
  reportId: z.string().trim().min(1, 'Report ID is required.'),
});
```
- **BODY** (`finalReportActionSchema`):
```ts
export const finalReportActionSchema = z
  .object({
    action: z.enum(['SIGN', 'SUBMIT_TO_DEPARTMENT']),
    signatureName: z.string().trim().max(150).optional(),
  })
  .superRefine((val, ctx) => {
    if (
      val.action === 'SIGN' &&
      (!val.signatureName || val.signatureName.trim().length < 3)
    ) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['signatureName'],
        message: 'Please type your full name to digitally sign the final report.',
      });
    }
  });
```
##### `GET /api/mentor/reports/:reportId/pdf`
- **PARAMS** (`reportIdParamSchema`):
```ts
export const reportIdParamSchema = z.object({
  reportId: z.string().trim().min(1, 'Report ID is required.'),
});
```
##### `GET /api/mentor/notifications`
- **QUERY** (`notificationsQuerySchema`):
```ts
export const notificationsQuerySchema = z.object({
  category: z
    .enum(['ALL', 'REPORT', 'ATTENDANCE', 'VISIT', 'MESSAGE', 'ACTIVITY', 'DEFENSE'])
    .optional(),
  unreadOnly: z
    .enum(['true', 'false'])
    .optional()
    .transform((v) => v === 'true'),
});
```
##### `PATCH /api/mentor/notifications/:notificationId/read`
- **PARAMS** (`notificationIdParamSchema`):
```ts
export const notificationIdParamSchema = z.object({
  notificationId: z.string().trim().min(1, 'Invalid notification ID.').max(200),
});
```
##### `PUT /api/mentor/evaluations/:studentId`
- **PARAMS** (`studentIdParamSchema`):
```ts
export const studentIdParamSchema = z.object({
  studentId: z.string().trim().min(1, 'Student ID is required.'),
});
```
- **BODY** (`saveMentorEvaluationSchema`):
```ts
export const saveMentorEvaluationSchema = z.object({
  awardedScore: z
    .number()
    .min(0, 'Score must be at least 0.')
    .max(25, 'Mentor evaluation score cannot exceed 25.'),
  comment: z.string().trim().max(2000).optional(),
  action: z.enum(['SAVE_DRAFT', 'SUBMIT']),
});
```

### 4.6 Student Portal (`/api/student`)

Student self-service endpoints for dashboard, defense schedules, company discovery, resume/document uploads, internship applications, placements, weekly/final reports, assigned tasks, appeals, grades, messaging, and notifications.

| Method | Endpoint | Purpose & Expected Behavior | Auth / Roles / Middleware | Success | Handler |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `GET` | `/api/student/dashboard` | Get student dashboard | authenticateSession; requireActiveAccount; Portal: INSIDER; Roles: STUDENT | 200 OK | `getStudentDashboardHandler` |
| `GET` | `/api/student/schedule` | Get student schedule | authenticateSession; requireActiveAccount; Portal: INSIDER; Roles: STUDENT | 200 OK | `getStudentScheduleHandler` |
| `GET` | `/api/student/schedule/:scheduleId` | Get student schedule by id | authenticateSession; requireActiveAccount; Portal: INSIDER; Roles: STUDENT | 200 OK | `getStudentScheduleByIdHandler` |
| `GET` | `/api/student/companies/filters` | Get company filters | authenticateSession; requireActiveAccount; Portal: INSIDER; Roles: STUDENT | 200 OK | `getCompanyFiltersHandler` |
| `GET` | `/api/student/companies` | List available companies | authenticateSession; requireActiveAccount; Portal: INSIDER; Roles: STUDENT | 200 OK | `listAvailableCompaniesHandler` |
| `GET` | `/api/student/companies/:capacityId` | Get available company by id | authenticateSession; requireActiveAccount; Portal: INSIDER; Roles: STUDENT | 200 OK | `getAvailableCompanyByIdHandler` |
| `GET` | `/api/student/companies/:capacityId/criteria` | Get available company criteria | authenticateSession; requireActiveAccount; Portal: INSIDER; Roles: STUDENT | 200 OK | `getAvailableCompanyCriteriaHandler` |
| `GET` | `/api/student/eligibility` | Get student eligibility | authenticateSession; requireActiveAccount; Portal: INSIDER; Roles: STUDENT | 200 OK | `getStudentEligibilityHandler` |
| `GET` | `/api/student/applications` | List student applications | authenticateSession; requireActiveAccount; Portal: INSIDER; Roles: STUDENT | 200 OK | `listStudentApplicationsHandler` |
| `GET` | `/api/student/applications/:applicationId` | Get student application by id | authenticateSession; requireActiveAccount; Portal: INSIDER; Roles: STUDENT | 200 OK | `getStudentApplicationByIdHandler` |
| `POST` | `/api/student/applications` | Submit application | authenticateSession; requireActiveAccount; Portal: INSIDER; Roles: STUDENT | 201 Created | `submitApplicationHandler` |
| `PATCH` | `/api/student/applications/:applicationId/withdraw` | Withdraw application | authenticateSession; requireActiveAccount; Portal: INSIDER; Roles: STUDENT | 200 OK | `withdrawApplicationHandler` |
| `GET` | `/api/student/placement` | Get my placement | authenticateSession; requireActiveAccount; Portal: INSIDER; Roles: STUDENT | 200 OK | `getMyPlacementHandler` |
| `GET` | `/api/student/placement/mentor` | Get my assigned mentor | authenticateSession; requireActiveAccount; Portal: INSIDER; Roles: STUDENT | 200 OK | `getMyAssignedMentorHandler` |
| `GET` | `/api/student/placement/supervisor` | Get my assigned supervisor | authenticateSession; requireActiveAccount; Portal: INSIDER; Roles: STUDENT | 200 OK | `getMyAssignedSupervisorHandler` |
| `GET` | `/api/student/placement/run-status` | Get my placement run status | authenticateSession; requireActiveAccount; Portal: INSIDER; Roles: STUDENT | 200 OK | `getMyPlacementRunStatusHandler` |
| `GET` | `/api/student/placement/assignment-letter` | Download my assignment letter | authenticateSession; requireActiveAccount; Portal: INSIDER; Roles: STUDENT | 200 OK | `downloadMyAssignmentLetterHandler` |
| `GET` | `/api/student/placements/:placementId` | Get placement by id | authenticateSession; requireActiveAccount; Portal: INSIDER; Roles: STUDENT | 200 OK, 200 OK (Binary/File Stream) | `getPlacementByIdHandler` |
| `GET` | `/api/student/placements/:placementId/assignment-letter` | Download placement assignment letter | authenticateSession; requireActiveAccount; Portal: INSIDER; Roles: STUDENT | 200 OK | `downloadPlacementAssignmentLetterHandler` |
| `GET` | `/api/student/reports/context` | Get student report context | authenticateSession; requireActiveAccount; Portal: INSIDER; Roles: STUDENT | 200 OK | `getStudentReportContextHandler` |
| `POST` | `/api/student/reports/weekly-template-pdf` | Download weekly template pdf | authenticateSession; requireActiveAccount; Portal: INSIDER; Roles: STUDENT | 200 OK (Binary/File Stream), 200 OK | `downloadWeeklyTemplatePdfHandler` |
| `POST` | `/api/student/report-files` | Upload report file | authenticateSession; requireActiveAccount; Portal: INSIDER; Roles: STUDENT; Raw Binary Body | 201 Created | `uploadReportFileHandler` |
| `GET` | `/api/student/report-files/:fileId` | Download report file | authenticateSession; requireActiveAccount; Portal: INSIDER; Roles: STUDENT | 200 OK (Binary/File Stream), 200 OK | `downloadReportFileHandler` |
| `GET` | `/api/student/reports` | List reports | authenticateSession; requireActiveAccount; Portal: INSIDER; Roles: STUDENT | 200 OK | `listReportsHandler` |
| `GET` | `/api/student/reports/:reportId` | Get report by id | authenticateSession; requireActiveAccount; Portal: INSIDER; Roles: STUDENT | 200 OK | `getReportByIdHandler` |
| `POST` | `/api/student/reports` | Submit report | authenticateSession; requireActiveAccount; Portal: INSIDER; Roles: STUDENT | 201 Created | `submitReportHandler` |
| `PATCH` | `/api/student/reports/:reportId` | Update report | authenticateSession; requireActiveAccount; Portal: INSIDER; Roles: STUDENT | 200 OK | `updateReportHandler` |
| `PATCH` | `/api/student/reports/:reportId/resubmit` | Resubmit report | authenticateSession; requireActiveAccount; Portal: INSIDER; Roles: STUDENT | 200 OK | `resubmitReportHandler` |
| `GET` | `/api/student/feedback` | Get student feedback overview | authenticateSession; requireActiveAccount; Portal: INSIDER; Roles: STUDENT | 200 OK | `getStudentFeedbackOverviewHandler` |
| `GET` | `/api/student/tasks` | List student tasks | authenticateSession; requireActiveAccount; Portal: INSIDER; Roles: STUDENT | 200 OK | `listStudentTasksHandler` |
| `GET` | `/api/student/tasks/:taskId` | Get student task by id | authenticateSession; requireActiveAccount; Portal: INSIDER; Roles: STUDENT | 200 OK | `getStudentTaskByIdHandler` |
| `PATCH` | `/api/student/tasks/:taskId/progress` | Update student task progress | authenticateSession; requireActiveAccount; Portal: INSIDER; Roles: STUDENT | 200 OK | `updateStudentTaskProgressHandler` |
| `POST` | `/api/student/appeals/evidence` | Upload appeal evidence | authenticateSession; requireActiveAccount; Portal: INSIDER; Roles: STUDENT; Raw Binary Body | 201 Created | `uploadAppealEvidenceHandler` |
| `GET` | `/api/student/appeals/evidence/:fileId` | Download appeal evidence | authenticateSession; requireActiveAccount; Portal: INSIDER; Roles: STUDENT | 200 OK (Binary/File Stream), 200 OK | `downloadAppealEvidenceHandler` |
| `GET` | `/api/student/appeals` | List student appeals | authenticateSession; requireActiveAccount; Portal: INSIDER; Roles: STUDENT | 200 OK | `listStudentAppealsHandler` |
| `POST` | `/api/student/appeals` | Submit appeal | authenticateSession; requireActiveAccount; Portal: INSIDER; Roles: STUDENT | 201 Created | `submitAppealHandler` |
| `GET` | `/api/student/appeals/:appealId` | Get student appeal by id | authenticateSession; requireActiveAccount; Portal: INSIDER; Roles: STUDENT | 200 OK | `getStudentAppealByIdHandler` |
| `PATCH` | `/api/student/appeals/:appealId` | Update student appeal | authenticateSession; requireActiveAccount; Portal: INSIDER; Roles: STUDENT | 200 OK | `updateStudentAppealHandler` |
| `DELETE` | `/api/student/appeals/:appealId` | Delete student appeal | authenticateSession; requireActiveAccount; Portal: INSIDER; Roles: STUDENT | 200 OK | `deleteStudentAppealHandler` |
| `GET` | `/api/student/grades` | Get student grades overview | authenticateSession; requireActiveAccount; Portal: INSIDER; Roles: STUDENT | 200 OK | `getStudentGradesOverviewHandler` |
| `GET` | `/api/student/grades/evaluations` | List student finalized evaluations | authenticateSession; requireActiveAccount; Portal: INSIDER; Roles: STUDENT | 200 OK | `listStudentFinalizedEvaluationsHandler` |
| `GET` | `/api/student/grades/evaluations/:evaluationId` | Get student finalized evaluation by id | authenticateSession; requireActiveAccount; Portal: INSIDER; Roles: STUDENT | 200 OK | `getStudentFinalizedEvaluationByIdHandler` |
| `GET` | `/api/student/grades/departmental` | Get student published departmental grade | authenticateSession; requireActiveAccount; Portal: INSIDER; Roles: STUDENT | 200 OK | `getStudentPublishedDepartmentalGradeHandler` |
| `GET` | `/api/student/grades/departmental/:gradeId` | Get student published departmental grade by id | authenticateSession; requireActiveAccount; Portal: INSIDER; Roles: STUDENT | 200 OK | `getStudentPublishedDepartmentalGradeByIdHandler` |
| `GET` | `/api/student/messages/contacts` | } | authenticateSession; requireActiveAccount; Portal: INSIDER; Roles: STUDENT | 200 OK | `}` |
| `POST` | `/api/student/messages/conversations` | 'validation_error' | authenticateSession; requireActiveAccount; Portal: INSIDER; Roles: STUDENT | 200 OK | `'VALIDATION_ERROR'` |
| `GET` | `/api/student/messages/conversations/:conversationId/messages` | } | authenticateSession; requireActiveAccount; Portal: INSIDER; Roles: STUDENT | 200 OK | `}` |
| `POST` | `/api/student/messages/conversations/:conversationId/messages` | authenticateSession; requireActiveAccount; Portal: INSIDER; Roles: STUDENT | 200 OK | `next) => {
    try {
      const studentId = req.user!.id;
      const { conversationId } = req.params;
      const content = String((req.body as { content?: string })?.content ?? '').trim(` |
| `GET` | `/api/student/notifications` | List student notifications | authenticateSession; requireActiveAccount; Portal: INSIDER; Roles: STUDENT | 200 OK | `listStudentNotificationsHandler` |
| `GET` | `/api/student/notifications/unread-count` | Get unread notification count | authenticateSession; requireActiveAccount; Portal: INSIDER; Roles: STUDENT | 200 OK | `getUnreadNotificationCountHandler` |
| `PATCH` | `/api/student/notifications/read-all` | Mark all notifications read | authenticateSession; requireActiveAccount; Portal: INSIDER; Roles: STUDENT | 200 OK | `markAllNotificationsReadHandler` |
| `PATCH` | `/api/student/notifications/:notificationId/read` | Mark notification read | authenticateSession; requireActiveAccount; Portal: INSIDER; Roles: STUDENT | 200 OK | `markNotificationReadHandler` |
| `DELETE` | `/api/student/notifications` | Clear all notifications | authenticateSession; requireActiveAccount; Portal: INSIDER; Roles: STUDENT | 200 OK | `clearAllNotificationsHandler` |
| `DELETE` | `/api/student/notifications/:notificationId` | Clear notification | authenticateSession; requireActiveAccount; Portal: INSIDER; Roles: STUDENT | 200 OK | `clearNotificationHandler` |

#### Request Validation Schemas — Student Portal (`/api/student`)

##### `GET /api/student/schedule/:scheduleId`
- **PARAMS** (`scheduleIdParamSchema`):
```ts
export const scheduleIdParamSchema = z.object({
  scheduleId: z.string().trim().min(1, 'Defense schedule ID is required.'),
});
```
##### `GET /api/student/companies`
- **QUERY** (`companySearchQuerySchema`):
```ts
export const companySearchQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(10),
  search: z.string().trim().max(120).optional(),
  industrySector: z.string().trim().max(100).optional(),
  academicYear: z.string().trim().max(20).optional(),
  minSlots: z.coerce.number().int().min(1).max(500).optional(),
  sortBy: z
    .enum(['companyName', 'remainingSlots', 'academicYear', 'createdAt'])
    .default('createdAt'),
  order: z.enum(['asc', 'desc']).default('desc'),
});
```
##### `GET /api/student/companies/:capacityId`
- **PARAMS** (`capacityIdParamSchema`):
```ts
export const capacityIdParamSchema = z.object({
  capacityId: z.string().trim().min(1, 'Capacity ID is required.'),
});
```
##### `GET /api/student/companies/:capacityId/criteria`
- **PARAMS** (`capacityIdParamSchema`):
```ts
export const capacityIdParamSchema = z.object({
  capacityId: z.string().trim().min(1, 'Capacity ID is required.'),
});
```
##### `GET /api/student/applications`
- **QUERY** (`applicationFilterQuerySchema`):
```ts
export const applicationFilterQuerySchema = z.object({
  status: z
    .enum(['PENDING', 'APPROVED', 'REJECTED', 'WITHDRAWN'])
    .optional(),
});
```
##### `GET /api/student/applications/:applicationId`
- **PARAMS** (`applicationIdParamSchema`):
```ts
export const applicationIdParamSchema = z.object({
  applicationId: z.string().trim().min(1, 'Application ID is required.'),
});
```
##### `POST /api/student/applications`
- **BODY** (`submitApplicationSchema`):
```ts
export const submitApplicationSchema = z.object({
  capacityId: z.string().trim().min(1, 'Company capacity selection is required.'),
  priority: z.coerce
    .number()
    .int('Priority must be a whole number.')
    .min(1, 'Priority must be at least 1 (1st choice).')
    .max(5, 'Priority cannot exceed 5.')
    .default(1),
  preferredPosition: z
    .string()
    .trim()
    .max(120, 'Preferred position must not exceed 120 characters.')
    .optional()
    .transform((value) => (value && value.length > 0 ? value : undefined)),
});
```
##### `PATCH /api/student/applications/:applicationId/withdraw`
- **PARAMS** (`applicationIdParamSchema`):
```ts
export const applicationIdParamSchema = z.object({
  applicationId: z.string().trim().min(1, 'Application ID is required.'),
});
```
##### `GET /api/student/placements/:placementId`
- **PARAMS** (`placementIdParamSchema`):
```ts
export const placementIdParamSchema = z.object({
  placementId: z.string().trim().min(1, 'Placement ID is required.'),
});
```
##### `GET /api/student/placements/:placementId/assignment-letter`
- **PARAMS** (`placementIdParamSchema`):
```ts
export const placementIdParamSchema = z.object({
  placementId: z.string().trim().min(1, 'Placement ID is required.'),
});
```
##### `POST /api/student/reports/weekly-template-pdf`
- **BODY** (`weeklyTemplatePdfSchema`):
```ts
export const weeklyTemplatePdfSchema = z.object({
  weekNumber: z.coerce.number().int().min(1).max(52).optional(),
  title: optionalTrimmedText(180, 'Report title'),
  summary: optionalTrimmedText(4000, 'Abstract'),
  weekStartDate: optionalDateString,
  weekEndDate: optionalDateString,
  mondayActivity: optionalTrimmedText(1500, 'Monday activity'),
  tuesdayActivity: optionalTrimmedText(1500, 'Tuesday activity'),
  wednesdayActivity: optionalTrimmedText(1500, 'Wednesday activity'),
  thursdayActivity: optionalTrimmedText(1500, 'Thursday activity'),
  fridayActivity: optionalTrimmedText(1500, 'Friday activity'),
  saturdayActivity: optionalTrimmedText(1500, 'Saturday activity'),
  sundayActivity: optionalTrimmedText(1500, 'Sunday activity'),
});
```
##### `GET /api/student/report-files/:fileId`
- **PARAMS** (`reportFileIdParamSchema`):
```ts
export const reportFileIdParamSchema = z.object({
  fileId: z.string().trim().min(1, 'File ID is required.'),
});
```
##### `GET /api/student/reports`
- **QUERY** (`reportFilterQuerySchema`):
```ts
export const reportFilterQuerySchema = z.object({
  reportType: z.enum(['WEEKLY', 'FINAL']).optional(),
  status: z.enum(['SUBMITTED', 'REVISION_REQUESTED', 'APPROVED']).optional(),
});
```
##### `GET /api/student/reports/:reportId`
- **PARAMS** (`reportIdParamSchema`):
```ts
export const reportIdParamSchema = z.object({
  reportId: z.string().trim().min(1, 'Report ID is required.'),
});
```
##### `POST /api/student/reports`
- **BODY** (`submitReportSchema`):
```ts
export const submitReportSchema = reportBodyBaseSchema
  .extend({
    reportType: z.enum(['WEEKLY', 'FINAL']),
    weekNumber: z.coerce
      .number()
      .int('Week number must be a whole number.')
      .min(1, 'Week number must be at least 1.')
      .max(52, 'Week number cannot exceed 52.')
      .optional(),
  })
  .superRefine((data, ctx) => {
    if (data.reportType === 'WEEKLY' && data.weekNumber === undefined) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['weekNumber'],
        message: 'Week number is required for weekly internship reports.',
      });
    }
    if (
      data.weekStartDate &&
      data.weekEndDate &&
      new Date(data.weekEndDate).getTime() < new Date(data.weekStartDate).getTime()
    ) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['weekEndDate'],
        message: 'Week end date cannot be earlier than week start date.',
      });
    }
  });
```
##### `PATCH /api/student/reports/:reportId`
- **PARAMS** (`reportIdParamSchema`):
```ts
export const reportIdParamSchema = z.object({
  reportId: z.string().trim().min(1, 'Report ID is required.'),
});
```
- **BODY** (`updateReportSchema`):
```ts
export const updateReportSchema = reportBodyBaseSchema
  .extend({
    fileUrl: z
      .string()
      .trim()
      .min(1, 'Uploaded report document (fileUrl) is required.')
      .max(300, 'File URL is too long.')
      .refine(
        (value) => value.startsWith('/api/student/report-files/'),
        'Invalid report document URL.'
      )
      .optional(),
    weekNumber: z.coerce
      .number()
      .int('Week number must be a whole number.')
      .min(1, 'Week number must be at least 1.')
      .max(52, 'Week number cannot exceed 52.')
      .optional(),
  })
  .superRefine((data, ctx) => {
    if (
      data.weekStartDate &&
      data.weekEndDate &&
      new Date(data.weekEndDate).getTime() < new Date(data.weekStartDate).getTime()
    ) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['weekEndDate'],
        message: 'Week end date cannot be earlier than week start date.',
      });
    }
  });
```
##### `PATCH /api/student/reports/:reportId/resubmit`
- **PARAMS** (`reportIdParamSchema`):
```ts
export const reportIdParamSchema = z.object({
  reportId: z.string().trim().min(1, 'Report ID is required.'),
});
```
- **BODY** (`resubmitReportSchema`):
```ts
export const resubmitReportSchema = reportBodyBaseSchema.superRefine(
  (data, ctx) => {
    if (
      data.weekStartDate &&
      data.weekEndDate &&
      new Date(data.weekEndDate).getTime() < new Date(data.weekStartDate).getTime()
    ) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['weekEndDate'],
        message: 'Week end date cannot be earlier than week start date.',
      });
    }
  }
);
```
##### `GET /api/student/tasks`
- **QUERY** (`studentTaskFilterQuerySchema`):
```ts
export const studentTaskFilterQuerySchema = z.object({
  taskType: z.enum(['WORKPLACE', 'ACADEMIC_REVIEW']).optional(),
  status: z
    .enum(['PENDING', 'IN_PROGRESS', 'SUBMITTED', 'COMPLETED'])
    .optional(),
});
```
##### `GET /api/student/tasks/:taskId`
- **PARAMS** (`taskIdParamSchema`):
```ts
export const taskIdParamSchema = z.object({
  taskId: z.string().trim().min(1, 'Task ID is required.'),
});
```
##### `PATCH /api/student/tasks/:taskId/progress`
- **PARAMS** (`taskIdParamSchema`):
```ts
export const taskIdParamSchema = z.object({
  taskId: z.string().trim().min(1, 'Task ID is required.'),
});
```
- **BODY** (`updateStudentTaskProgressSchema`):
```ts
export const updateStudentTaskProgressSchema = z
  .object({
    status: z.enum(['PENDING', 'IN_PROGRESS', 'SUBMITTED', 'COMPLETED']),
    studentNote: z
      .string()
      .trim()
      .max(4000, 'Completion note must not exceed 4000 characters.')
      .optional()
      .transform((value) => (value && value.length > 0 ? value : undefined)),
    attachmentUrl: z
      .string()
      .trim()
      .max(1000, 'Artifact URL must not exceed 1000 characters.')
      .optional()
      .transform((value) => (value && value.length > 0 ? value : undefined))
      .refine(
        (value) => !value || isValidArtifactUrl(value),
        'Artifact URL must be a valid http(s):// URL or internal file path.'
      ),
  })
  .strict();
```
##### `GET /api/student/appeals/evidence/:fileId`
- **PARAMS** (`evidenceFileIdParamSchema`):
```ts
export const evidenceFileIdParamSchema = z.object({
  fileId: z.string().trim().min(1, 'Evidence file ID is required.'),
});
```
##### `GET /api/student/appeals`
- **QUERY** (`appealListQuerySchema`):
```ts
export const appealListQuerySchema = z.object({
  status: z.enum(APPEAL_STATUSES).optional(),
  category: z.enum(APPEAL_CATEGORIES).optional(),
});
```
##### `POST /api/student/appeals`
- **BODY** (`createAppealSchema`):
```ts
export const createAppealSchema = z.object({
  category: z.enum(APPEAL_CATEGORIES, {
    required_error: 'Appeal category is required.',
    invalid_type_error: 'Invalid appeal category.',
  }),
  subject: z
    .string()
    .trim()
    .min(1, 'Appeal subject is required.')
    .max(200, 'Subject must not exceed 200 characters.'),
  description: z
    .string()
    .trim()
    .min(1, 'Appeal description is required.')
    .max(4000, 'Description must not exceed 4000 characters.'),
  evidenceUrl: optionalEvidenceUrlSchema,
});
```
##### `GET /api/student/appeals/:appealId`
- **PARAMS** (`appealIdParamSchema`):
```ts
export const appealIdParamSchema = z.object({
  appealId: z.string().trim().min(1, 'Appeal ID is required.'),
});
```
##### `PATCH /api/student/appeals/:appealId`
- **PARAMS** (`appealIdParamSchema`):
```ts
export const appealIdParamSchema = z.object({
  appealId: z.string().trim().min(1, 'Appeal ID is required.'),
});
```
- **BODY** (`updateAppealSchema`):
```ts
export const updateAppealSchema = z
  .object({
    category: z.enum(APPEAL_CATEGORIES).optional(),
    subject: z
      .string()
      .trim()
      .min(1, 'Appeal subject cannot be empty.')
      .max(200, 'Subject must not exceed 200 characters.')
      .optional(),
    description: z
      .string()
      .trim()
      .min(1, 'Appeal description cannot be empty.')
      .max(4000, 'Description must not exceed 4000 characters.')
      .optional(),
    evidenceUrl: optionalEvidenceUrlSchema.nullable(),
  })
  .refine(
    (value) =>
      value.category !== undefined ||
      value.subject !== undefined ||
      value.description !== undefined ||
      value.evidenceUrl !== undefined,
    { message: 'At least one appeal field must be provided for update.' }
  );
```
##### `DELETE /api/student/appeals/:appealId`
- **PARAMS** (`appealIdParamSchema`):
```ts
export const appealIdParamSchema = z.object({
  appealId: z.string().trim().min(1, 'Appeal ID is required.'),
});
```
##### `GET /api/student/grades/evaluations/:evaluationId`
- **PARAMS** (`evaluationIdParamSchema`):
```ts
export const evaluationIdParamSchema = z.object({
  evaluationId: z.string().trim().min(1, 'Evaluation ID is required.'),
});
```
##### `GET /api/student/grades/departmental/:gradeId`
- **PARAMS** (`gradeIdParamSchema`):
```ts
export const gradeIdParamSchema = z.object({
  gradeId: z.string().trim().min(1, 'Departmental grade ID is required.'),
});
```
##### `GET /api/student/notifications`
- **QUERY** (`notificationListQuerySchema`):
```ts
export const notificationListQuerySchema = z.object({
  type: z.enum(NOTIFICATION_TYPES).optional(),
  unreadOnly: z.enum(['true', 'false']).optional(),
  limit: z.coerce.number().int().min(1).max(100).optional(),
});
```
##### `PATCH /api/student/notifications/:notificationId/read`
- **PARAMS** (`notificationIdParamSchema`):
```ts
export const notificationIdParamSchema = z.object({
  notificationId: z
    .string()
    .trim()
    .min(1, 'Notification ID is required.'),
});
```
##### `DELETE /api/student/notifications/:notificationId`
- **PARAMS** (`notificationIdParamSchema`):
```ts
export const notificationIdParamSchema = z.object({
  notificationId: z
    .string()
    .trim()
    .min(1, 'Notification ID is required.'),
});
```

### 4.7 Industry Supervisor & Cross-Role Supervision (`/api/supervisor`)

Workplace Supervisor portal endpoints (dashboard, assigned students, tasks, evaluations, monthly reports, final reports, attendance, visits, chat, notifications) plus shared attachment/report/progress endpoints for Students, Mentors, and Department Head.

| Method | Endpoint | Purpose & Expected Behavior | Auth / Roles / Middleware | Success | Handler |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `GET` | `/api/supervisor/attachments/:attachmentId` | Download task attachment | authenticateSession; requireActiveAccount; Portal: INSIDER; Roles: STUDENT; Portal: OUTSIDER; Roles: SUPERVISOR; Roles: SUPERVISOR, STUDENT, MENTOR, DEPARTMENT_HEAD, | 200 OK (Binary/File Stream), 200 OK | `downloadTaskAttachmentHandler` |
| `GET` | `/api/supervisor/messages/attachments/:fileName` | Download supervisor chat attachment | authenticateSession; requireActiveAccount; Portal: INSIDER; Roles: STUDENT; Portal: OUTSIDER; Roles: SUPERVISOR; Roles: SUPERVISOR, MENTOR | 200 OK (Binary/File Stream), 200 OK | `downloadSupervisorChatAttachmentHandler` |
| `GET` | `/api/supervisor/mentor/students/:studentId/progress` | Get mentor student progress | authenticateSession; requireActiveAccount; Portal: INSIDER; Roles: STUDENT; Portal: OUTSIDER; Roles: SUPERVISOR; Roles: MENTOR | 200 OK | `getMentorStudentProgressHandler` |
| `GET` | `/api/supervisor/department-head/attendance/flagged` | Get flagged attendance for department head | authenticateSession; requireActiveAccount; Portal: INSIDER; Roles: STUDENT; Portal: OUTSIDER; Roles: SUPERVISOR; Roles: DEPARTMENT_HEAD | 200 OK | `getFlaggedAttendanceForDepartmentHeadHandler` |
| `GET` | `/api/supervisor/department-head/monthly-reports` | List department head monthly reports | authenticateSession; requireActiveAccount; Portal: INSIDER; Roles: STUDENT; Portal: OUTSIDER; Roles: SUPERVISOR; Roles: DEPARTMENT_HEAD | 200 OK | `listDepartmentHeadMonthlyReportsHandler` |
| `GET` | `/api/supervisor/department-head/monthly-reports/:studentId/:monthNumber` | Get department head monthly report detail | authenticateSession; requireActiveAccount; Portal: INSIDER; Roles: STUDENT; Portal: OUTSIDER; Roles: SUPERVISOR; Roles: DEPARTMENT_HEAD | 200 OK, 200 OK (Binary/File Stream) | `getDepartmentHeadMonthlyReportDetailHandler` |
| `GET` | `/api/supervisor/department-head/monthly-reports/:studentId/:monthNumber/pdf` | Download department head monthly report pdf | authenticateSession; requireActiveAccount; Portal: INSIDER; Roles: STUDENT; Portal: OUTSIDER; Roles: SUPERVISOR; Roles: DEPARTMENT_HEAD | 200 OK | `downloadDepartmentHeadMonthlyReportPdfHandler` |
| `GET` | `/api/supervisor/final-reports/submitted` | List submitted final reports for department head | authenticateSession; requireActiveAccount; Portal: INSIDER; Roles: STUDENT; Portal: OUTSIDER; Roles: SUPERVISOR; Roles: DEPARTMENT_HEAD | 200 OK, 200 OK (Binary/File Stream) | `listSubmittedFinalReportsForDepartmentHeadHandler` |
| `GET` | `/api/supervisor/department-head/final-reports/:studentId/pdf` | Download department head final report pdf | authenticateSession; requireActiveAccount; Portal: INSIDER; Roles: STUDENT; Portal: OUTSIDER; Roles: SUPERVISOR; Roles: DEPARTMENT_HEAD | 200 OK | `downloadDepartmentHeadFinalReportPdfHandler` |
| `POST` | `/api/supervisor/student/tasks/attachments` | Upload task attachment | authenticateSession; requireActiveAccount; Portal: INSIDER; Roles: STUDENT; Raw Binary Body | 201 | `uploadTaskAttachmentHandler` |
| `GET` | `/api/supervisor/student/tasks` | List student assigned tasks | authenticateSession; requireActiveAccount; Portal: INSIDER; Roles: STUDENT | 200 OK | `listStudentAssignedTasksHandler` |
| `POST` | `/api/supervisor/student/tasks/:taskId/submissions` | Submit student task | authenticateSession; requireActiveAccount; Portal: INSIDER; Roles: STUDENT | 201 | `submitStudentTaskHandler` |
| `GET` | `/api/supervisor/student/evaluation` | Get student evaluation view | authenticateSession; requireActiveAccount; Portal: INSIDER; Roles: STUDENT | 200 OK | `getStudentEvaluationViewHandler` |
| `GET` | `/api/supervisor/student/attendance` | Get student own attendance | authenticateSession; requireActiveAccount; Portal: INSIDER; Roles: STUDENT | 200 OK | `getStudentOwnAttendanceHandler` |
| `GET` | `/api/supervisor/dashboard` | Get dashboard summary | authenticateSession; requireActiveAccount; Portal: OUTSIDER; Roles: SUPERVISOR | 200 OK | `getDashboardSummaryHandler` |
| `GET` | `/api/supervisor/dashboard/assigned-students-count` | Get assigned student count | authenticateSession; requireActiveAccount; Portal: OUTSIDER; Roles: SUPERVISOR | 200 OK | `getAssignedStudentCountHandler` |
| `GET` | `/api/supervisor/dashboard/pending-task-reviews-count` | Get pending task reviews count | authenticateSession; requireActiveAccount; Portal: OUTSIDER; Roles: SUPERVISOR | 200 OK | `getPendingTaskReviewsCountHandler` |
| `GET` | `/api/supervisor/dashboard/absence-warnings` | Get absence warnings | authenticateSession; requireActiveAccount; Portal: OUTSIDER; Roles: SUPERVISOR | 200 OK | `getAbsenceWarningsHandler` |
| `GET` | `/api/supervisor/dashboard/upcoming-visits` | Get upcoming visits | authenticateSession; requireActiveAccount; Portal: OUTSIDER; Roles: SUPERVISOR | 200 OK | `getUpcomingVisitsHandler` |
| `GET` | `/api/supervisor/dashboard/unread-messages-count` | Get unread messages count | authenticateSession; requireActiveAccount; Portal: OUTSIDER; Roles: SUPERVISOR | 200 OK | `getUnreadMessagesCountHandler` |
| `GET` | `/api/supervisor/students` | List assigned students | authenticateSession; requireActiveAccount; Portal: OUTSIDER; Roles: SUPERVISOR | 200 OK | `listAssignedStudentsHandler` |
| `GET` | `/api/supervisor/students/:studentId` | Get assigned student details | authenticateSession; requireActiveAccount; Portal: OUTSIDER; Roles: SUPERVISOR | 200 OK | `getAssignedStudentDetailsHandler` |
| `GET` | `/api/supervisor/students/:studentId/attendance-summary` | Get student attendance summary | authenticateSession; requireActiveAccount; Portal: OUTSIDER; Roles: SUPERVISOR | 200 OK | `getStudentAttendanceSummaryHandler` |
| `POST` | `/api/supervisor/tasks/attachments` | Upload task attachment | authenticateSession; requireActiveAccount; Portal: OUTSIDER; Roles: SUPERVISOR; Raw Binary Body | 201 | `uploadTaskAttachmentHandler` |
| `GET` | `/api/supervisor/tasks/projects` | List supervisor projects | authenticateSession; requireActiveAccount; Portal: OUTSIDER; Roles: SUPERVISOR | 200 OK | `listSupervisorProjectsHandler` |
| `GET` | `/api/supervisor/tasks` | List supervisor tasks | authenticateSession; requireActiveAccount; Portal: OUTSIDER; Roles: SUPERVISOR | 200 OK | `listSupervisorTasksHandler` |
| `POST` | `/api/supervisor/tasks` | Create task | authenticateSession; requireActiveAccount; Portal: OUTSIDER; Roles: SUPERVISOR | 200 OK | `createTaskHandler` |
| `GET` | `/api/supervisor/tasks/:taskId` | Get supervisor task details | authenticateSession; requireActiveAccount; Portal: OUTSIDER; Roles: SUPERVISOR | 200 OK | `getSupervisorTaskDetailsHandler` |
| `PATCH` | `/api/supervisor/tasks/:taskId` | Update task | authenticateSession; requireActiveAccount; Portal: OUTSIDER; Roles: SUPERVISOR | 200 OK | `updateTaskHandler` |
| `PATCH` | `/api/supervisor/tasks/:taskId/cancel` | Cancel task | authenticateSession; requireActiveAccount; Portal: OUTSIDER; Roles: SUPERVISOR | 200 OK | `cancelTaskHandler` |
| `DELETE` | `/api/supervisor/tasks/:taskId` | Delete task | authenticateSession; requireActiveAccount; Portal: OUTSIDER; Roles: SUPERVISOR | 200 OK | `deleteTaskHandler` |
| `PATCH` | `/api/supervisor/tasks/:taskId/review` | Review task submission | authenticateSession; requireActiveAccount; Portal: OUTSIDER; Roles: SUPERVISOR | 200 OK | `reviewTaskSubmissionHandler` |
| `GET` | `/api/supervisor/evaluations` | List supervisor evaluations | authenticateSession; requireActiveAccount; Portal: OUTSIDER; Roles: SUPERVISOR | 200 OK | `listSupervisorEvaluationsHandler` |
| `GET` | `/api/supervisor/evaluations/:studentId` | Get supervisor evaluation detail | authenticateSession; requireActiveAccount; Portal: OUTSIDER; Roles: SUPERVISOR | 200 OK | `getSupervisorEvaluationDetailHandler` |
| `PATCH` | `/api/supervisor/evaluations/:studentId/draft` | Save supervisor evaluation draft | authenticateSession; requireActiveAccount; Portal: OUTSIDER; Roles: SUPERVISOR | 200 OK | `saveSupervisorEvaluationDraftHandler` |
| `POST` | `/api/supervisor/evaluations/:studentId/submit` | Submit supervisor evaluation | authenticateSession; requireActiveAccount; Portal: OUTSIDER; Roles: SUPERVISOR | 200 OK | `submitSupervisorEvaluationHandler` |
| `PATCH` | `/api/supervisor/evaluations/:studentId/monthly/:monthNumber/draft` | Save monthly evaluation draft | authenticateSession; requireActiveAccount; Portal: OUTSIDER; Roles: SUPERVISOR | 200 OK | `saveMonthlyEvaluationDraftHandler` |
| `POST` | `/api/supervisor/evaluations/:studentId/monthly/:monthNumber/submit` | Submit monthly evaluation | authenticateSession; requireActiveAccount; Portal: OUTSIDER; Roles: SUPERVISOR | 200 OK | `submitMonthlyEvaluationHandler` |
| `GET` | `/api/supervisor/evaluations/:studentId/monthly/:monthNumber/pdf` | Download supervisor monthly report pdf | authenticateSession; requireActiveAccount; Portal: OUTSIDER; Roles: SUPERVISOR | 200 OK | `downloadSupervisorMonthlyReportPdfHandler` |
| `GET` | `/api/supervisor/attendance` | List attendance history | authenticateSession; requireActiveAccount; Portal: OUTSIDER; Roles: SUPERVISOR | 200 OK | `listAttendanceHistoryHandler` |
| `GET` | `/api/supervisor/attendance/sheet` | Get daily attendance sheet | authenticateSession; requireActiveAccount; Portal: OUTSIDER; Roles: SUPERVISOR | 200 OK | `getDailyAttendanceSheetHandler` |
| `GET` | `/api/supervisor/attendance/monthly-sheet` | Get dbu monthly attendance sheet | authenticateSession; requireActiveAccount; Portal: OUTSIDER; Roles: SUPERVISOR | 200 OK | `getDbuMonthlyAttendanceSheetHandler` |
| `GET` | `/api/supervisor/attendance/monthly-matrix` | Get monthly attendance matrix | authenticateSession; requireActiveAccount; Portal: OUTSIDER; Roles: SUPERVISOR | 200 OK | `getMonthlyAttendanceMatrixHandler` |
| `GET` | `/api/supervisor/attendance/summaries` | Get attendance summaries | authenticateSession; requireActiveAccount; Portal: OUTSIDER; Roles: SUPERVISOR | 200 OK | `getAttendanceSummariesHandler` |
| `POST` | `/api/supervisor/attendance` | Record attendance | authenticateSession; requireActiveAccount; Portal: OUTSIDER; Roles: SUPERVISOR | 200 OK | `recordAttendanceHandler` |
| `PATCH` | `/api/supervisor/attendance/:attendanceId` | Update attendance | authenticateSession; requireActiveAccount; Portal: OUTSIDER; Roles: SUPERVISOR | 200 OK | `updateAttendanceHandler` |
| `GET` | `/api/supervisor/visits` | List supervision visits | authenticateSession; requireActiveAccount; Portal: OUTSIDER; Roles: SUPERVISOR | 200 OK | `listSupervisionVisitsHandler` |
| `PATCH` | `/api/supervisor/visits/:visitId/respond` | Respond to visit | authenticateSession; requireActiveAccount; Portal: OUTSIDER; Roles: SUPERVISOR | 200 OK | `respondToVisitHandler` |
| `GET` | `/api/supervisor/messages/stream` | Stream supervisor chat events | authenticateSession; requireActiveAccount; Portal: OUTSIDER; Roles: SUPERVISOR | 200 OK (SSE Stream) | `streamSupervisorChatEventsHandler` |
| `GET` | `/api/supervisor/messages/contacts` | List supervisor chat contacts | authenticateSession; requireActiveAccount; Portal: OUTSIDER; Roles: SUPERVISOR | 200 OK | `listSupervisorChatContactsHandler` |
| `POST` | `/api/supervisor/messages/presence` | Heartbeat supervisor presence | authenticateSession; requireActiveAccount; Portal: OUTSIDER; Roles: SUPERVISOR | 200 OK | `heartbeatSupervisorPresenceHandler` |
| `POST` | `/api/supervisor/messages/conversations` | Open supervisor conversation | authenticateSession; requireActiveAccount; Portal: OUTSIDER; Roles: SUPERVISOR | 200 OK | `openSupervisorConversationHandler` |
| `GET` | `/api/supervisor/messages/conversations/:conversationId/messages` | List supervisor conversation messages | authenticateSession; requireActiveAccount; Portal: OUTSIDER; Roles: SUPERVISOR | 200 OK | `listSupervisorConversationMessagesHandler` |
| `POST` | `/api/supervisor/messages/conversations/:conversationId/messages` | Send supervisor message | authenticateSession; requireActiveAccount; Portal: OUTSIDER; Roles: SUPERVISOR | 201 | `sendSupervisorMessageHandler` |
| `POST` | `/api/supervisor/messages/conversations/:conversationId/typing` | Send supervisor typing | authenticateSession; requireActiveAccount; Portal: OUTSIDER; Roles: SUPERVISOR | 200 OK | `sendSupervisorTypingHandler` |
| `PATCH` | `/api/supervisor/messages/:messageId` | Edit supervisor message | authenticateSession; requireActiveAccount; Portal: OUTSIDER; Roles: SUPERVISOR | 200 OK | `editSupervisorMessageHandler` |
| `POST` | `/api/supervisor/messages/:messageId/delete` | Delete supervisor message | authenticateSession; requireActiveAccount; Portal: OUTSIDER; Roles: SUPERVISOR | 200 OK | `deleteSupervisorMessageHandler` |
| `POST` | `/api/supervisor/messages/:messageId/forward` | Forward supervisor message | authenticateSession; requireActiveAccount; Portal: OUTSIDER; Roles: SUPERVISOR | 201 | `forwardSupervisorMessageHandler` |
| `POST` | `/api/supervisor/messages/upload` | Upload supervisor chat attachment | authenticateSession; requireActiveAccount; Portal: OUTSIDER; Roles: SUPERVISOR; Raw Binary Body | 201 | `uploadSupervisorChatAttachmentHandler` |
| `GET` | `/api/supervisor/final-reports` | List supervisor final reports | authenticateSession; requireActiveAccount; Portal: OUTSIDER; Roles: SUPERVISOR | 200 OK | `listSupervisorFinalReportsHandler` |
| `GET` | `/api/supervisor/final-reports/:studentId` | Get supervisor final report detail | authenticateSession; requireActiveAccount; Portal: OUTSIDER; Roles: SUPERVISOR | 200 OK | `getSupervisorFinalReportDetailHandler` |
| `GET` | `/api/supervisor/final-reports/:studentId/pdf` | Download supervisor final report pdf | authenticateSession; requireActiveAccount; Portal: OUTSIDER; Roles: SUPERVISOR | 200 OK | `downloadSupervisorFinalReportPdfHandler` |
| `PATCH` | `/api/supervisor/final-reports/:studentId/draft` | Save supervisor final report draft | authenticateSession; requireActiveAccount; Portal: OUTSIDER; Roles: SUPERVISOR | 200 OK | `saveSupervisorFinalReportDraftHandler` |
| `POST` | `/api/supervisor/final-reports/:studentId/submit` | Submit supervisor final report | authenticateSession; requireActiveAccount; Portal: OUTSIDER; Roles: SUPERVISOR | 200 OK | `submitSupervisorFinalReportHandler` |
| `GET` | `/api/supervisor/notifications/stream` | Stream supervisor notifications | authenticateSession; requireActiveAccount; Portal: OUTSIDER; Roles: SUPERVISOR | 200 OK (SSE Stream) | `streamSupervisorNotificationsHandler` |
| `GET` | `/api/supervisor/notifications/unread-count` | Get unread notification count | authenticateSession; requireActiveAccount; Portal: OUTSIDER; Roles: SUPERVISOR | 200 OK | `getUnreadNotificationCountHandler` |
| `GET` | `/api/supervisor/notifications` | List supervisor notifications | authenticateSession; requireActiveAccount; Portal: OUTSIDER; Roles: SUPERVISOR | 200 OK | `listSupervisorNotificationsHandler` |
| `POST` | `/api/supervisor/notifications/read-all` | Mark all notifications read | authenticateSession; requireActiveAccount; Portal: OUTSIDER; Roles: SUPERVISOR | 200 OK | `markAllNotificationsReadHandler` |
| `PATCH` | `/api/supervisor/notifications/:notificationId/read` | Mark notification read | authenticateSession; requireActiveAccount; Portal: OUTSIDER; Roles: SUPERVISOR | 200 OK | `markNotificationReadHandler` |

#### Request Validation Schemas — Industry Supervisor & Cross-Role Supervision (`/api/supervisor`)

##### `GET /api/supervisor/attachments/:attachmentId`
- **PARAMS** (`attachmentIdParamsSchema`):
```ts
export const attachmentIdParamsSchema = z
  .object({
    attachmentId: z.string().trim().min(1, 'Attachment ID is required'),
  })
  .strict();
```
##### `GET /api/supervisor/messages/attachments/:fileName`
- **PARAMS** (`chatAttachmentParamsSchema`):
```ts
export const chatAttachmentParamsSchema = z.object({
  fileName: z
    .string()
    .trim()
    .min(1, 'Attachment filename is required')
    .regex(/^[a-zA-Z0-9._-]+$/, 'Invalid attachment filename'),
});
```
##### `GET /api/supervisor/mentor/students/:studentId/progress`
- **PARAMS** (`studentIdParamsSchema`):
```ts
export const studentIdParamsSchema = z
  .object({
    studentId: z.string().trim().min(1, 'Student ID is required'),
  })
  .strict();
```
##### `GET /api/supervisor/department-head/monthly-reports`
- **QUERY** (`listDepartmentHeadMonthlyReportsQuerySchema`):
```ts
export const listDepartmentHeadMonthlyReportsQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(50).default(20),
  search: z.string().trim().max(120).optional(),
  monthNumber: z.coerce
    .number()
    .int()
    .min(1)
    .max(4)
    .optional() as z.ZodType<1 | 2 | 3 | 4 | undefined>,
  studentId: z.string().trim().min(1).optional(),
});
```
##### `GET /api/supervisor/department-head/monthly-reports/:studentId/:monthNumber`
- **PARAMS** (`monthlyEvaluationParamsSchema`):
```ts
export const monthlyEvaluationParamsSchema = z
  .object({
    studentId: z.string().trim().min(1, 'Student ID is required'),
    monthNumber: z.coerce
      .number()
      .int()
      .min(1, 'Month number must be between 1 and 4.')
      .max(4, 'Month number must be between 1 and 4.') as z.ZodType<
      1 | 2 | 3 | 4
    >,
  })
  .strict();
```
##### `GET /api/supervisor/department-head/monthly-reports/:studentId/:monthNumber/pdf`
- **PARAMS** (`monthlyEvaluationParamsSchema`):
```ts
export const monthlyEvaluationParamsSchema = z
  .object({
    studentId: z.string().trim().min(1, 'Student ID is required'),
    monthNumber: z.coerce
      .number()
      .int()
      .min(1, 'Month number must be between 1 and 4.')
      .max(4, 'Month number must be between 1 and 4.') as z.ZodType<
      1 | 2 | 3 | 4
    >,
  })
  .strict();
```
##### `GET /api/supervisor/final-reports/submitted`
- **QUERY** (`listSubmittedReportsQuerySchema`):
```ts
export const listSubmittedReportsQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(50).default(20),
  search: z.string().trim().max(120).optional(),
});
```
##### `GET /api/supervisor/department-head/final-reports/:studentId/pdf`
- **PARAMS** (`studentIdParamsSchema`):
```ts
export const studentIdParamsSchema = z
  .object({
    studentId: z.string().trim().min(1, 'Student ID is required'),
  })
  .strict();
```
##### `GET /api/supervisor/student/tasks`
- **QUERY** (`listStudentTasksQuerySchema`):
```ts
export const listStudentTasksQuerySchema = z
  .object({
    status: taskStatusEnum.optional(),
  })
  .strict();
```
##### `POST /api/supervisor/student/tasks/:taskId/submissions`
- **PARAMS** (`taskIdParamsSchema`):
```ts
export const taskIdParamsSchema = z
  .object({
    taskId: z.string().trim().min(1, 'Task ID is required'),
  })
  .strict();
```
- **BODY** (`submitStudentTaskSchema`):
```ts
export const submitStudentTaskSchema = z
  .object({
    submissionText: z
      .string()
      .trim()
      .min(5, 'Submission notes must be at least 5 characters')
      .max(5000, 'Submission notes must be at most 5000 characters'),
    ...attachmentMetadataShape,
    repositoryUrl: optionalHttpUrlSchema,
    liveDemoUrl: optionalHttpUrlSchema,
  })
  .strict()
  .superRefine((data, ctx) => {
    validateAttachmentFields(data, ctx);
  });
```
##### `GET /api/supervisor/students`
- **QUERY** (`listAssignedStudentsQuerySchema`):
```ts
export const listAssignedStudentsQuerySchema = z
  .object({
    page: z.coerce.number().int().min(1).default(1),
    limit: z.coerce.number().int().min(1).max(100).default(10),
    search: z.string().trim().max(100).optional(),
    status: placementStatusEnum.optional(),
    sortBy: sortByEnum.default('studentName'),
    order: orderEnum.default('asc'),
  })
  .strict();
```
##### `GET /api/supervisor/students/:studentId`
- **PARAMS** (`studentIdParamsSchema`):
```ts
export const studentIdParamsSchema = z
  .object({
    studentId: z.string().trim().min(1, 'Student ID is required'),
  })
  .strict();
```
##### `GET /api/supervisor/students/:studentId/attendance-summary`
- **PARAMS** (`studentIdParamsSchema`):
```ts
export const studentIdParamsSchema = z
  .object({
    studentId: z.string().trim().min(1, 'Student ID is required'),
  })
  .strict();
```
##### `GET /api/supervisor/tasks`
- **QUERY** (`listTasksQuerySchema`):
```ts
export const listTasksQuerySchema = z
  .object({
    page: z.coerce.number().int().min(1).default(1),
    limit: z.coerce.number().int().min(1).max(100).default(10),
    studentId: z.string().trim().min(1).optional(),
    status: taskStatusEnum.optional(),
    hasSubmissions: z
      .preprocess((val) => {
        if (val === 'true' || val === true) return true;
        if (val === 'false' || val === false) return false;
        return undefined;
      }, z.boolean().optional()),
    search: z.string().trim().max(100).optional(),
    sortBy: taskSortByEnum.default('updatedAt'),
    order: orderEnum.default('desc'),
  })
  .strict();
```
##### `POST /api/supervisor/tasks`
- **BODY** (`createTaskSchema`):
```ts
export const createTaskSchema = z
  .object({
    assignmentScope: assignmentScopeEnum.default('SPECIFIC_STUDENT'),
    studentId: z.string().trim().min(1).optional(),
    taskType: taskTypeEnum.default('TASK'),
    projectName: optionalProjectNameSchema,
    title: z
      .string()
      .trim()
      .min(3, 'Title must be at least 3 characters')
      .max(150, 'Title must be at most 150 characters'),
    instructions: z
      .string()
      .trim()
      .min(5, 'Instructions must be at least 5 characters')
      .max(3000, 'Instructions must be at most 3000 characters'),
    dueDate: z
      .string()
      .trim()
      .datetime({ message: 'Due date must be a valid ISO timestamp' })
      .nullable()
      .optional(),
    ...attachmentMetadataShape,
  })
  .strict()
  .superRefine((data, ctx) => {
    if (data.assignmentScope === 'SPECIFIC_STUDENT' && !data.studentId) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['studentId'],
        message: 'Assigned student is required when assigning to a specific student.',
      });
    }
    validateAttachmentFields(data, ctx);
  });
```
##### `GET /api/supervisor/tasks/:taskId`
- **PARAMS** (`taskIdParamsSchema`):
```ts
export const taskIdParamsSchema = z
  .object({
    taskId: z.string().trim().min(1, 'Task ID is required'),
  })
  .strict();
```
##### `PATCH /api/supervisor/tasks/:taskId`
- **PARAMS** (`taskIdParamsSchema`):
```ts
export const taskIdParamsSchema = z
  .object({
    taskId: z.string().trim().min(1, 'Task ID is required'),
  })
  .strict();
```
- **BODY** (`updateTaskSchema`):
```ts
export const updateTaskSchema = z
  .object({
    taskType: taskTypeEnum.optional(),
    projectName: optionalProjectNameSchema,
    title: z
      .string()
      .trim()
      .min(3, 'Title must be at least 3 characters')
      .max(150, 'Title must be at most 150 characters')
      .optional(),
    instructions: z
      .string()
      .trim()
      .min(5, 'Instructions must be at least 5 characters')
      .max(3000, 'Instructions must be at most 3000 characters')
      .optional(),
    dueDate: z
      .string()
      .trim()
      .datetime({ message: 'Due date must be a valid ISO timestamp' })
      .nullable()
      .optional(),
    ...attachmentMetadataShape,
  })
  .strict()
  .superRefine((data, ctx) => {
    if (Object.keys(data).length === 0) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: 'At least one task field must be provided for update.',
      });
    }
    validateAttachmentFields(data, ctx);
  });
```
##### `PATCH /api/supervisor/tasks/:taskId/cancel`
- **PARAMS** (`taskIdParamsSchema`):
```ts
export const taskIdParamsSchema = z
  .object({
    taskId: z.string().trim().min(1, 'Task ID is required'),
  })
  .strict();
```
- **BODY** (`cancelTaskSchema`):
```ts
export const cancelTaskSchema = z
  .object({
    reason: z
      .string()
      .trim()
      .max(500, 'Cancellation reason must be at most 500 characters')
      .optional(),
  })
  .strict();
```
##### `DELETE /api/supervisor/tasks/:taskId`
- **PARAMS** (`taskIdParamsSchema`):
```ts
export const taskIdParamsSchema = z
  .object({
    taskId: z.string().trim().min(1, 'Task ID is required'),
  })
  .strict();
```
##### `PATCH /api/supervisor/tasks/:taskId/review`
- **PARAMS** (`taskIdParamsSchema`):
```ts
export const taskIdParamsSchema = z
  .object({
    taskId: z.string().trim().min(1, 'Task ID is required'),
  })
  .strict();
```
- **BODY** (`reviewTaskSchema`):
```ts
export const reviewTaskSchema = z
  .object({
    decision: z.enum(['REVIEWED', 'RETURNED']),
    feedback: z
      .string()
      .trim()
      .min(3, 'Review feedback must be at least 3 characters')
      .max(2000, 'Review feedback must be at most 2000 characters'),
  })
  .strict();
```
##### `GET /api/supervisor/evaluations/:studentId`
- **PARAMS** (`studentIdParamsSchema`):
```ts
export const studentIdParamsSchema = z
  .object({
    studentId: z.string().trim().min(1, 'Student ID is required'),
  })
  .strict();
```
##### `PATCH /api/supervisor/evaluations/:studentId/draft`
- **PARAMS** (`studentIdParamsSchema`):
```ts
export const studentIdParamsSchema = z
  .object({
    studentId: z.string().trim().min(1, 'Student ID is required'),
  })
  .strict();
```
- **BODY** (`saveEvaluationDraftSchema`):
```ts
export const saveEvaluationDraftSchema = evaluationActionSchema;
```
##### `POST /api/supervisor/evaluations/:studentId/submit`
- **PARAMS** (`studentIdParamsSchema`):
```ts
export const studentIdParamsSchema = z
  .object({
    studentId: z.string().trim().min(1, 'Student ID is required'),
  })
  .strict();
```
- **BODY** (`submitEvaluationSchema`):
```ts
export const submitEvaluationSchema = evaluationActionSchema;
```
##### `PATCH /api/supervisor/evaluations/:studentId/monthly/:monthNumber/draft`
- **PARAMS** (`monthlyEvaluationParamsSchema`):
```ts
export const monthlyEvaluationParamsSchema = z
  .object({
    studentId: z.string().trim().min(1, 'Student ID is required'),
    monthNumber: z.coerce
      .number()
      .int()
      .min(1, 'Month number must be between 1 and 4.')
      .max(4, 'Month number must be between 1 and 4.') as z.ZodType<
      1 | 2 | 3 | 4
    >,
  })
  .strict();
```
- **BODY** (`monthlyEvaluationActionSchema`):
```ts
export const monthlyEvaluationActionSchema = z
  .object({
    monthLabel: z.string().trim().min(1).max(60).optional(),
    remark: z.string().trim().max(1000).nullable().optional(),
    signatureName: z.string().trim().min(2).max(120).optional(),
    scores: dbuCriterionScoresSchema,
  })
  .strict();
```
##### `POST /api/supervisor/evaluations/:studentId/monthly/:monthNumber/submit`
- **PARAMS** (`monthlyEvaluationParamsSchema`):
```ts
export const monthlyEvaluationParamsSchema = z
  .object({
    studentId: z.string().trim().min(1, 'Student ID is required'),
    monthNumber: z.coerce
      .number()
      .int()
      .min(1, 'Month number must be between 1 and 4.')
      .max(4, 'Month number must be between 1 and 4.') as z.ZodType<
      1 | 2 | 3 | 4
    >,
  })
  .strict();
```
- **BODY** (`monthlyEvaluationActionSchema`):
```ts
export const monthlyEvaluationActionSchema = z
  .object({
    monthLabel: z.string().trim().min(1).max(60).optional(),
    remark: z.string().trim().max(1000).nullable().optional(),
    signatureName: z.string().trim().min(2).max(120).optional(),
    scores: dbuCriterionScoresSchema,
  })
  .strict();
```
##### `GET /api/supervisor/evaluations/:studentId/monthly/:monthNumber/pdf`
- **PARAMS** (`monthlyEvaluationParamsSchema`):
```ts
export const monthlyEvaluationParamsSchema = z
  .object({
    studentId: z.string().trim().min(1, 'Student ID is required'),
    monthNumber: z.coerce
      .number()
      .int()
      .min(1, 'Month number must be between 1 and 4.')
      .max(4, 'Month number must be between 1 and 4.') as z.ZodType<
      1 | 2 | 3 | 4
    >,
  })
  .strict();
```
##### `GET /api/supervisor/attendance`
- **QUERY** (`listAttendanceQuerySchema`):
```ts
export const listAttendanceQuerySchema = z
  .object({
    page: z.coerce.number().int().min(1).default(1),
    limit: z.coerce.number().int().min(1).max(100).default(15),
    studentId: z.string().trim().min(1).optional(),
    status: attendanceStatusEnum.optional(),
    from: isoDateSchema.optional(),
    to: isoDateSchema.optional(),
    order: orderEnum.default('desc'),
  })
  .strict()
  .superRefine((data, ctx) => {
    if (data.from && data.to && data.from > data.to) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['from'],
        message: 'Start date (from) cannot be after end date (to).',
      });
    }
  });
```
##### `GET /api/supervisor/attendance/sheet`
- **QUERY** (`attendanceSheetQuerySchema`):
```ts
export const attendanceSheetQuerySchema = z
  .object({
    date: isoDateSchema.optional(),
  })
  .strict();
```
##### `GET /api/supervisor/attendance/monthly-sheet`
- **QUERY** (`monthlyAttendanceSheetQuerySchema`):
```ts
export const monthlyAttendanceSheetQuerySchema = z
  .object({
    studentId: z.string().trim().min(1, 'Student ID is required.'),
    period: z.coerce.number().int().min(1).max(24).optional(),
    month: z
      .string()
      .trim()
      .regex(/^\d{4}-(0[1-9]|1[0-2])$/, 'Month must be in YYYY-MM format.')
      .optional(),
  })
  .strict();
```
##### `GET /api/supervisor/attendance/monthly-matrix`
- **QUERY** (`monthlyMatrixQuerySchema`):
```ts
export const monthlyMatrixQuerySchema = z
  .object({
    month: z
      .string()
      .trim()
      .regex(/^\d{4}-(0[1-9]|1[0-2])$/, 'Month must be in YYYY-MM format.')
      .optional(),
    studentId: z.string().trim().min(1).optional(),
    status: attendanceStatusEnum.optional(),
  })
  .strict();
```
##### `POST /api/supervisor/attendance`
- **BODY** (`recordAttendanceSchema`):
```ts
export const recordAttendanceSchema = z
  .union([batchEntriesShape, singleEntryShape])
  .transform((payload) => {
    if ('entries' in payload) {
      return {
        date: payload.date,
        entries: payload.entries,
      };
    }
    return {
      date: payload.date,
      entries: [
        {
          studentId: payload.studentId,
          status: payload.status,
          remark: payload.remark,
        },
      ],
    };
  });
```
##### `PATCH /api/supervisor/attendance/:attendanceId`
- **PARAMS** (`attendanceIdParamsSchema`):
```ts
export const attendanceIdParamsSchema = z
  .object({
    attendanceId: z.string().trim().min(1, 'Attendance ID is required.'),
  })
  .strict();
```
- **BODY** (`updateAttendanceSchema`):
```ts
export const updateAttendanceSchema = z
  .object({
    status: attendanceStatusEnum.optional(),
    remark: optionalRemarkSchema,
  })
  .strict()
  .refine((data) => data.status !== undefined || data.remark !== undefined, {
    message: 'Provide status and/or remark to update attendance.',
  });
```
##### `GET /api/supervisor/visits`
- **QUERY** (`listVisitsQuerySchema`):
```ts
export const listVisitsQuerySchema = z.object({
  status: visitStatusSchema.optional(),
  studentId: z.string().trim().min(1).optional(),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(50).default(20),
});
```
##### `PATCH /api/supervisor/visits/:visitId/respond`
- **PARAMS** (`visitIdParamsSchema`):
```ts
export const visitIdParamsSchema = z.object({
  visitId: z.string().trim().min(1, 'Visit ID is required'),
});
```
- **BODY** (`respondToVisitSchema`):
```ts
export const respondToVisitSchema = z
  .object({
    decision: z.enum(['CONFIRMED', 'RESCHEDULE_REQUESTED']),
    supervisorNote: z.string().trim().max(1000).optional(),
    proposedRescheduleAt: z.string().trim().optional(),
  })
  .superRefine((data, ctx) => {
    if (data.decision === 'RESCHEDULE_REQUESTED') {
      if (!data.proposedRescheduleAt) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['proposedRescheduleAt'],
          message:
            'Proposed reschedule date and time is required when requesting a reschedule.',
        });
        return;
      }

      if (!Number.isFinite(Date.parse(data.proposedRescheduleAt))) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['proposedRescheduleAt'],
          message: 'Proposed reschedule date and time must be a valid ISO date-time.',
        });
      }
    }
  });
```
##### `POST /api/supervisor/messages/conversations`
- **BODY** (`openConversationSchema`):
```ts
export const openConversationSchema = z.object({
  peerId: z.string().trim().min(1, 'Advisor ID is required'),
  placementId: z.string().trim().min(1).optional(),
});
```
##### `GET /api/supervisor/messages/conversations/:conversationId/messages`
- **PARAMS** (`conversationIdParamsSchema`):
```ts
export const conversationIdParamsSchema = z.object({
  conversationId: z.string().trim().min(1, 'Conversation ID is required'),
});
```
- **QUERY** (`listMessagesQuerySchema`):
```ts
export const listMessagesQuerySchema = z.object({
  limit: z.coerce.number().int().min(1).max(100).default(50),
  before: z.string().trim().min(1).optional(),
});
```
##### `POST /api/supervisor/messages/conversations/:conversationId/messages`
- **PARAMS** (`conversationIdParamsSchema`):
```ts
export const conversationIdParamsSchema = z.object({
  conversationId: z.string().trim().min(1, 'Conversation ID is required'),
});
```
- **BODY** (`sendMessageSchema`):
```ts
export const sendMessageSchema = z
  .object({
    content: z.string().trim().max(4000).default(''),
    replyToId: z.string().trim().min(1).optional(),
    attachmentName: z.string().trim().min(1).max(255).optional(),
    attachmentUrl: z.string().trim().min(1).max(500).optional(),
    attachmentType: z.string().trim().min(1).max(120).optional(),
    attachmentSize: z
      .number()
      .int()
      .min(1)
      .max(CHAT_MAX_ATTACHMENT_BYTES)
      .optional(),
  })
  .refine((data) => data.content.length > 0 || Boolean(data.attachmentUrl), {
    message: 'Message must contain text or an attachment.',
    path: ['content'],
  });
```
##### `POST /api/supervisor/messages/conversations/:conversationId/typing`
- **PARAMS** (`conversationIdParamsSchema`):
```ts
export const conversationIdParamsSchema = z.object({
  conversationId: z.string().trim().min(1, 'Conversation ID is required'),
});
```
- **BODY** (`typingIndicatorSchema`):
```ts
export const typingIndicatorSchema = z.object({
  isTyping: z.boolean(),
});
```
##### `PATCH /api/supervisor/messages/:messageId`
- **PARAMS** (`messageIdParamsSchema`):
```ts
export const messageIdParamsSchema = z.object({
  messageId: z.string().trim().min(1, 'Message ID is required'),
});
```
- **BODY** (`editMessageSchema`):
```ts
export const editMessageSchema = z.object({
  content: z
    .string()
    .trim()
    .min(1, 'Message content cannot be empty')
    .max(4000),
});
```
##### `POST /api/supervisor/messages/:messageId/delete`
- **PARAMS** (`messageIdParamsSchema`):
```ts
export const messageIdParamsSchema = z.object({
  messageId: z.string().trim().min(1, 'Message ID is required'),
});
```
- **BODY** (`deleteMessageSchema`):
```ts
export const deleteMessageSchema = z.object({
  scope: z.enum(['FOR_ME', 'FOR_BOTH']),
});
```
##### `POST /api/supervisor/messages/:messageId/forward`
- **PARAMS** (`messageIdParamsSchema`):
```ts
export const messageIdParamsSchema = z.object({
  messageId: z.string().trim().min(1, 'Message ID is required'),
});
```
- **BODY** (`forwardMessageSchema`):
```ts
export const forwardMessageSchema = z.object({
  targetPeerId: z.string().trim().min(1, 'Target advisor ID is required'),
});
```
##### `GET /api/supervisor/final-reports`
- **QUERY** (`listFinalReportsQuerySchema`):
```ts
export const listFinalReportsQuerySchema = z.object({
  search: z.string().trim().max(120).optional(),
  status: z.enum(['NOT_STARTED', 'DRAFT', 'SUBMITTED']).optional(),
});
```
##### `GET /api/supervisor/final-reports/:studentId`
- **PARAMS** (`studentIdParamsSchema`):
```ts
export const studentIdParamsSchema = z
  .object({
    studentId: z.string().trim().min(1, 'Student ID is required'),
  })
  .strict();
```
##### `GET /api/supervisor/final-reports/:studentId/pdf`
- **PARAMS** (`studentIdParamsSchema`):
```ts
export const studentIdParamsSchema = z
  .object({
    studentId: z.string().trim().min(1, 'Student ID is required'),
  })
  .strict();
```
##### `PATCH /api/supervisor/final-reports/:studentId/draft`
- **PARAMS** (`studentIdParamsSchema`):
```ts
export const studentIdParamsSchema = z
  .object({
    studentId: z.string().trim().min(1, 'Student ID is required'),
  })
  .strict();
```
- **BODY** (`saveFinalReportDraftSchema`):
```ts
export const saveFinalReportDraftSchema = z.object({
  completionSummary: z.string().trim().max(5000).default(''),
  tasksOverview: z.string().trim().max(4000).optional(),
  attendanceOverview: z.string().trim().max(4000).optional(),
  strengths: z.string().trim().max(3000).optional(),
  areasForImprovement: z.string().trim().max(3000).optional(),
  recommendation: z.string().trim().max(3000).optional(),
  dbuAssessment: dbuAssessmentDraftSchema.optional(),
});
```
##### `POST /api/supervisor/final-reports/:studentId/submit`
- **PARAMS** (`studentIdParamsSchema`):
```ts
export const studentIdParamsSchema = z
  .object({
    studentId: z.string().trim().min(1, 'Student ID is required'),
  })
  .strict();
```
- **BODY** (`submitFinalReportSchema`):
```ts
export const submitFinalReportSchema = z.object({
  completionSummary: z
    .string()
    .trim()
    .min(20, 'Completion summary must be at least 20 characters.')
    .max(5000),
  tasksOverview: z
    .string()
    .trim()
    .min(10, 'Tasks overview must be at least 10 characters.')
    .max(4000),
  attendanceOverview: z
    .string()
    .trim()
    .min(10, 'Attendance overview must be at least 10 characters.')
    .max(4000),
  strengths: z
    .string()
    .trim()
    .min(10, 'Strengths must be at least 10 characters.')
    .max(3000),
  areasForImprovement: z.string().trim().max(3000).optional(),
  recommendation: z
    .string()
    .trim()
    .min(10, 'Recommendation must be at least 10 characters.')
    .max(3000),
  dbuAssessment: dbuAssessmentSubmitSchema,
});
```
##### `GET /api/supervisor/notifications`
- **QUERY** (`listNotificationsQuerySchema`):
```ts
export const listNotificationsQuerySchema = z.object({
  category: z
    .enum([
      'ASSIGNMENT',
      'STUDENT',
      'TASK',
      'ATTENDANCE',
      'VISIT',
      'MESSAGE',
      'EVALUATION',
      'FINAL_REPORT',
    ])
    .optional(),
  unreadOnly: z
    .union([
      z.boolean(),
      z.enum(['true', 'false']).transform((value) => value === 'true'),
    ])
    .optional()
    .transform((value) => value === true),
});
```
##### `PATCH /api/supervisor/notifications/:notificationId/read`
- **PARAMS** (`notificationIdParamsSchema`):
```ts
export const notificationIdParamsSchema = z.object({
  notificationId: z
    .string()
    .trim()
    .min(1, 'Notification ID is required')
    .max(200),
});
```

### 4.8 Defense Committee (`/api/defense-committee`)

Endpoints for Defense Committee members and eligible Mentors to check defense access, view assigned rooms/schedules/deliverables, record candidate attendance, inspect rubric criteria, and submit defense evaluations.

| Method | Endpoint | Purpose & Expected Behavior | Auth / Roles / Middleware | Success | Handler |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `GET` | `/api/defense-committee/access` | Get defense access | authenticateSession; requireActiveAccount; Portal: INSIDER; Roles: DEFENSE_COMMITTEE, MENTOR | 200 OK | `getDefenseAccessHandler` |
| `GET` | `/api/defense-committee/rooms` | List assigned rooms | authenticateSession; requireActiveAccount; Portal: INSIDER; Roles: DEFENSE_COMMITTEE, MENTOR | 200 OK | `listAssignedRoomsHandler` |
| `GET` | `/api/defense-committee/schedules` | List candidate schedules | authenticateSession; requireActiveAccount; Portal: INSIDER; Roles: DEFENSE_COMMITTEE, MENTOR | 200 OK | `listCandidateSchedulesHandler` |
| `GET` | `/api/defense-committee/schedules/:scheduleId/deliverables` | Get schedule deliverables | authenticateSession; requireActiveAccount; Portal: INSIDER; Roles: DEFENSE_COMMITTEE, MENTOR | 200 OK | `getScheduleDeliverablesHandler` |
| `PATCH` | `/api/defense-committee/schedules/:scheduleId/attendance` | Update candidate attendance | authenticateSession; requireActiveAccount; Portal: INSIDER; Roles: DEFENSE_COMMITTEE, MENTOR | 200 OK | `updateCandidateAttendanceHandler` |
| `GET` | `/api/defense-committee/rubric` | List active rubric | authenticateSession; requireActiveAccount; Portal: INSIDER; Roles: DEFENSE_COMMITTEE, MENTOR | 200 OK | `listActiveRubricHandler` |
| `PUT` | `/api/defense-committee/schedules/:scheduleId/evaluation` | Submit defense evaluation | authenticateSession; requireActiveAccount; Portal: INSIDER; Roles: DEFENSE_COMMITTEE, MENTOR | 200 OK | `submitDefenseEvaluationHandler` |

#### Request Validation Schemas — Defense Committee (`/api/defense-committee`)

##### `GET /api/defense-committee/schedules`
- **QUERY** (`scheduleListQuerySchema`):
```ts
export const scheduleListQuerySchema = z.object({
  date: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/, 'Date filter must be YYYY-MM-DD')
    .optional(),
  status: z
    .enum(['SCHEDULED', 'IN_PROGRESS', 'EVALUATED', 'ABSENT', 'RESCHEDULED'])
    .optional(),
  search: z.string().trim().max(100).optional(),
});
```
##### `GET /api/defense-committee/schedules/:scheduleId/deliverables`
- **PARAMS** (`scheduleParamsSchema`):
```ts
export const scheduleParamsSchema = z.object({
  scheduleId: z.string().trim().min(1, 'Schedule ID is required'),
});
```
##### `PATCH /api/defense-committee/schedules/:scheduleId/attendance`
- **PARAMS** (`scheduleParamsSchema`):
```ts
export const scheduleParamsSchema = z.object({
  scheduleId: z.string().trim().min(1, 'Schedule ID is required'),
});
```
- **BODY** (`updateAttendanceSchema`):
```ts
export const updateAttendanceSchema = z.object({
  attendanceStatus: z.enum(['PRESENT', 'ABSENT', 'RESCHEDULED'], {
    required_error: 'Attendance status is required',
  }),
});
```
##### `PUT /api/defense-committee/schedules/:scheduleId/evaluation`
- **PARAMS** (`scheduleParamsSchema`):
```ts
export const scheduleParamsSchema = z.object({
  scheduleId: z.string().trim().min(1, 'Schedule ID is required'),
});
```
- **BODY** (`submitEvaluationSchema`):
```ts
export const submitEvaluationSchema = z.object({
  scores: z
    .array(
      z.object({
        criterionId: z.string().trim().min(1, 'Criterion ID is required'),
        score: z
          .number({ invalid_type_error: 'Score must be a number' })
          .min(0, 'Score cannot be negative'),
      })
    )
    .min(1, 'At least one criterion score is required'),
  remarks: z.string().trim().max(2000, 'Remarks cannot exceed 2000 characters').optional(),
  isFinalized: z.boolean().default(false),
});
```

### 4.9 Grading & Consolidation (`/api/grading`)

Endpoints for managing grading weight configurations, mentor evaluations, and Department Head final grade calculation and publication.

| Method | Endpoint | Purpose & Expected Behavior | Auth / Roles / Middleware | Success | Handler |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `GET` | `/api/grading/weights` | Get grading weights | authenticateSession; requireActiveAccount; Portal: INSIDER; Roles: DEPARTMENT_HEAD, MENTOR | 200 OK | `getGradingWeightsHandler` |
| `PUT` | `/api/grading/weights` | Update grading weights | authenticateSession; requireActiveAccount; Portal: INSIDER; Roles: DEPARTMENT_HEAD | 200 OK | `updateGradingWeightsHandler` |
| `GET` | `/api/grading/mentor/evaluations` | List mentor evaluations | authenticateSession; requireActiveAccount; Portal: INSIDER; Roles: MENTOR | 200 OK | `listMentorEvaluationsHandler` |
| `PUT` | `/api/grading/mentor/evaluations/:placementId` | Upsert mentor evaluation | authenticateSession; requireActiveAccount; Portal: INSIDER; Roles: MENTOR | 200 OK | `upsertMentorEvaluationHandler` |
| `GET` | `/api/grading/departmental` | List departmental consolidation | authenticateSession; requireActiveAccount; Portal: INSIDER; Roles: DEPARTMENT_HEAD | 200 OK | `listDepartmentalConsolidationHandler` |
| `POST` | `/api/grading/departmental/:placementId/calculate` | Calculate departmental grade | authenticateSession; requireActiveAccount; Portal: INSIDER; Roles: DEPARTMENT_HEAD | 200 OK | `calculateDepartmentalGradeHandler` |
| `PATCH` | `/api/grading/departmental/:gradeId/publish` | Publish departmental grade | authenticateSession; requireActiveAccount; Portal: INSIDER; Roles: DEPARTMENT_HEAD | 200 OK | `publishDepartmentalGradeHandler` |
| `PATCH` | `/api/grading/departmental/:gradeId/unpublish` | Unpublish departmental grade | authenticateSession; requireActiveAccount; Portal: INSIDER; Roles: DEPARTMENT_HEAD | 200 OK | `unpublishDepartmentalGradeHandler` |

#### Request Validation Schemas — Grading & Consolidation (`/api/grading`)

##### `GET /api/grading/weights`
- **QUERY** (`weightsQuerySchema`):
```ts
export const weightsQuerySchema = z.object({
  academicYear: z.string().trim().max(20).optional(),
});
```
##### `PUT /api/grading/weights`
- **BODY** (`updateGradingWeightsSchema`):
```ts
export const updateGradingWeightsSchema = z
  .object({
    academicYear: z
      .string()
      .trim()
      .max(20)
      .nullable()
      .optional()
      .transform((val) => (val === '' ? null : val ?? null)),
    mentorWeight: z.number().min(0, 'Mentor weight cannot be negative').max(100),
    defenseWeight: z.number().min(0, 'Defense weight cannot be negative').max(100),
    supervisorWeight: z
      .number()
      .min(0, 'Supervisor weight cannot be negative')
      .max(100),
  })
  .refine(
    (data) =>
      Math.abs(data.mentorWeight + data.defenseWeight + data.supervisorWeight - 100) <
      0.001,
    {
      message: 'Mentor, Defense, and Supervisor weights must sum to exactly 100%',
      path: ['supervisorWeight'],
    }
  );
```
##### `PUT /api/grading/mentor/evaluations/:placementId`
- **PARAMS** (`placementParamsSchema`):
```ts
export const placementParamsSchema = z.object({
  placementId: z.string().trim().min(1, 'Placement ID is required'),
});
```
- **BODY** (`upsertMentorEvaluationSchema`):
```ts
export const upsertMentorEvaluationSchema = z
  .object({
    awardedScore: z
      .number({ invalid_type_error: 'Awarded score must be a number' })
      .min(0, 'Awarded score cannot be negative'),
    maxScore: z
      .number({ invalid_type_error: 'Max score must be a number' })
      .positive('Max score must be greater than 0')
      .max(100, 'Max score cannot exceed 100')
      .default(100),
    comment: z
      .string()
      .trim()
      .max(2000, 'Comment cannot exceed 2000 characters')
      .optional(),
    submit: z.boolean().default(false),
  })
  .refine((data) => data.awardedScore <= data.maxScore, {
    message: 'Awarded score cannot exceed max score',
    path: ['awardedScore'],
  });
```
##### `POST /api/grading/departmental/:placementId/calculate`
- **PARAMS** (`placementParamsSchema`):
```ts
export const placementParamsSchema = z.object({
  placementId: z.string().trim().min(1, 'Placement ID is required'),
});
```
- **BODY** (`calculateDepartmentalGradeSchema`):
```ts
export const calculateDepartmentalGradeSchema = z.object({
  remarks: z
    .string()
    .trim()
    .max(2000, 'Remarks cannot exceed 2000 characters')
    .optional(),
});
```
##### `PATCH /api/grading/departmental/:gradeId/publish`
- **PARAMS** (`gradeParamsSchema`):
```ts
export const gradeParamsSchema = z.object({
  gradeId: z.string().trim().min(1, 'Grade ID is required'),
});
```
##### `PATCH /api/grading/departmental/:gradeId/unpublish`
- **PARAMS** (`gradeParamsSchema`):
```ts
export const gradeParamsSchema = z.object({
  gradeId: z.string().trim().min(1, 'Grade ID is required'),
});
```

### 4.10 System Administration (`/api/admin`)

System Administrator endpoints for platform analytics, system health, user management, session revocation, audit logs, and academic cycle rollover.

| Method | Endpoint | Purpose & Expected Behavior | Auth / Roles / Middleware | Success | Handler |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `GET` | `/api/admin/health` | Get system health | authenticateSession; Roles: SYSTEM_ADMIN | 200 OK | `getSystemHealthHandler` |
| `GET` | `/api/admin/analytics` | Get platform analytics | authenticateSession; Roles: SYSTEM_ADMIN | 200 OK | `getPlatformAnalyticsHandler` |
| `GET` | `/api/admin/audit-logs` | List audit logs | authenticateSession; Roles: SYSTEM_ADMIN | 200 OK | `listAuditLogsHandler` |
| `GET` | `/api/admin/users` | List admin users | authenticateSession; Roles: SYSTEM_ADMIN | 200 OK | `listAdminUsersHandler` |
| `POST` | `/api/admin/department-heads` | Create department head | authenticateSession; Roles: SYSTEM_ADMIN | 201 Created | `createDepartmentHeadHandler` |
| `PATCH` | `/api/admin/users/:userId/status` | Update admin user status | authenticateSession; Roles: SYSTEM_ADMIN | 200 OK | `updateAdminUserStatusHandler` |
| `GET` | `/api/admin/sessions` | List active sessions | authenticateSession; Roles: SYSTEM_ADMIN | 200 OK | `listActiveSessionsHandler` |
| `POST` | `/api/admin/sessions/:sessionId/revoke` | Revoke admin session | authenticateSession; Roles: SYSTEM_ADMIN | 200 OK | `revokeAdminSessionHandler` |
| `GET` | `/api/admin/cycle-rollover/preview` | Get cycle rollover preview | authenticateSession; Roles: SYSTEM_ADMIN | 200 OK | `getCycleRolloverPreviewHandler` |
| `POST` | `/api/admin/cycle-rollover/execute` | Execute cycle rollover | authenticateSession; Roles: SYSTEM_ADMIN | 200 OK | `executeCycleRolloverHandler` |

#### Request Validation Schemas — System Administration (`/api/admin`)

##### `GET /api/admin/audit-logs`
- **QUERY** (`auditLogsQuerySchema`):
```ts
export const auditLogsQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
  action: z.string().trim().max(64).optional(),
  outcome: z.enum(['SUCCESS', 'FAILURE']).optional(),
  search: z.string().trim().max(120).optional(),
  from: z.string().datetime({ offset: true }).optional(),
  to: z.string().datetime({ offset: true }).optional(),
});
```
##### `GET /api/admin/users`
- **QUERY** (`usersQuerySchema`):
```ts
export const usersQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
  role: z
    .enum([
      ROLES.DEPARTMENT_HEAD,
      ROLES.STUDENT,
      ROLES.MENTOR,
      ROLES.COMPANY_REP,
      ROLES.SUPERVISOR,
      ROLES.DEFENSE_COMMITTEE,
      ROLES.SYSTEM_ADMIN,
    ])
    .optional(),
  portalType: z.enum([PORTAL_TYPES.INSIDER, PORTAL_TYPES.OUTSIDER]).optional(),
  status: z
    .enum([
      USER_STATUSES.ACTIVE,
      USER_STATUSES.INACTIVE,
      USER_STATUSES.PENDING_PASSWORD_CHANGE,
    ])
    .optional(),
  search: z.string().trim().max(120).optional(),
});
```
##### `POST /api/admin/department-heads`
- **BODY** (`createDepartmentHeadSchema`):
```ts
export const createDepartmentHeadSchema = z.object({
  firstName: z
    .string()
    .trim()
    .min(2, 'First name must be at least 2 characters')
    .max(60, 'First name cannot exceed 60 characters')
    .regex(NAME_REGEX, 'First name contains invalid characters'),
  middleName: z
    .string()
    .trim()
    .min(2, 'Middle name must be at least 2 characters')
    .max(60, 'Middle name cannot exceed 60 characters')
    .regex(NAME_REGEX, 'Middle name contains invalid characters'),
  lastName: z
    .string()
    .trim()
    .min(2, 'Last name must be at least 2 characters')
    .max(60, 'Last name cannot exceed 60 characters')
    .regex(NAME_REGEX, 'Last name contains invalid characters'),
  email: z
    .string()
    .trim()
    .min(1, 'Email is required')
    .max(254, 'Email address is too long')
    .email('Please provide a valid email address')
    .transform((v) => v.toLowerCase()),
  identifier: z
    .string()
    .trim()
    .min(3, 'Staff identifier must be at least 3 characters')
    .max(40, 'Staff identifier cannot exceed 40 characters')
    .regex(/^[A-Za-z0-9/_-]+$/, 'Identifier may only contain letters, numbers, /, _, or -'),
  phoneNumber: z
    .union([
      z.literal(''),
      z
        .string()
        .trim()
        .regex(
          ETHIOPIAN_PHONE_REGEX,
          'Phone number must start with +2519, +2517, 09, or 07 followed by 8 digits'
        ),
    ])
    .nullable()
    .optional()
    .transform((v) => (v && v.trim().length > 0 ? v.trim() : null)),
});
```
##### `PATCH /api/admin/users/:userId/status`
- **PARAMS** (`userIdParamSchema`):
```ts
export const userIdParamSchema = z.object({
  userId: z.string().trim().min(1, 'User ID is required'),
});
```
- **BODY** (`updateUserStatusSchema`):
```ts
export const updateUserStatusSchema = z.object({
  status: z.enum([USER_STATUSES.ACTIVE, USER_STATUSES.INACTIVE]),
});
```
##### `GET /api/admin/sessions`
- **QUERY** (`sessionsQuerySchema`):
```ts
export const sessionsQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
  search: z.string().trim().max(120).optional(),
});
```
##### `POST /api/admin/sessions/:sessionId/revoke`
- **PARAMS** (`sessionIdParamSchema`):
```ts
export const sessionIdParamSchema = z.object({
  sessionId: z.string().trim().min(1, 'Session ID is required'),
});
```
##### `GET /api/admin/cycle-rollover/preview`
- **QUERY** (`rolloverPreviewQuerySchema`):
```ts
export const rolloverPreviewQuerySchema = z.object({
  closingBatch: z
    .string()
    .trim()
    .regex(BATCH_YEAR_REGEX, 'Closing batch must be a 4-digit year (e.g., 2022)'),
  academicYear: z
    .string()
    .trim()
    .min(4, 'Academic year is required')
    .max(20, 'Academic year cannot exceed 20 characters'),
});
```
##### `POST /api/admin/cycle-rollover/execute`
- **BODY** (`executeRolloverSchema`):
```ts
export const executeRolloverSchema = z
  .object({
    closingBatch: z
      .string()
      .trim()
      .regex(BATCH_YEAR_REGEX, 'Closing batch must be a 4-digit year (e.g., 2022)'),
    academicYear: z
      .string()
      .trim()
      .min(4, 'Academic year is required')
      .max(20, 'Academic year cannot exceed 20 characters'),
    nextBatch: z
      .string()
      .trim()
      .regex(BATCH_YEAR_REGEX, 'Next batch must be a 4-digit year (e.g., 2023)'),
    confirmText: z.string().trim().min(1, 'Confirmation text is required'),
    deactivateClosingBatchStudents: z.boolean().default(false),
  })
  .refine(
    (data) =>
      data.confirmText === data.closingBatch ||
      data.confirmText === data.academicYear,
    {
      message:
        'Confirmation text must match the closing batch or academic year',
      path: ['confirmText'],
    }
  );
```

---

## 5. Request & Response Examples

### 5.1 Portal Login (`POST /api/portal-auth/login`)
**Request Body:**
```json
{
  "email": "head.se@dbu.edu.et",
  "password": "YourPassword123"
}
```
**Response (`200 OK`, sets Better Auth `Set-Cookie` header):**
```json
{
  "success": true,
  "message": "Signed in successfully",
  "data": {
    "user": {
      "id": "clx...",
      "name": "Department Head (SE)",
      "email": "head.se@dbu.edu.et",
      "identifier": "STAFF/DBU/SE/001",
      "role": "DEPARTMENT_HEAD",
      "portalType": "INSIDER",
      "status": "ACTIVE"
    }
  }
}
```

### 5.2 Provision Student (`POST /api/users/students`)
**Auth:** `DEPARTMENT_HEAD` (`authenticateSession`, `requireRole(["DEPARTMENT_HEAD"])`)
**Request Body:**
```json
{
  "studentId": "DBU1601321",
  "firstName": "Abebe",
  "middleName": "Kebede",
  "lastName": "Tadesse",
  "gender": "MALE",
  "email": "abebe.k@dbu.edu.et",
  "phoneNumber": "+251911223344",
  "department": "SE",
  "program": "REGULAR",
  "batch": "2015",
  "enrollmentStatus": "ACTIVE",
  "cgpa": 3.65
}
```
**Response (`201 Created`):**
```json
{
  "success": true,
  "message": "Student account provisioned successfully",
  "data": {
    "id": "clx...",
    "identifier": "DBU1601321",
    "email": "abebe.k@dbu.edu.et",
    "role": "STUDENT",
    "status": "PENDING_PASSWORD_CHANGE"
  }
}
```

### 5.3 Validation Error Example (`422 Unprocessable Entity`)
```json
{
  "success": false,
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Input validation failed. Please check the submitted fields.",
    "details": [
      {
        "field": "studentId",
        "message": "Student ID must be in format DBU1601321 (DBU + 7 digits)"
      }
    ]
  }
}
```
