# Authentication Module — Change Report (2026-12-18)

> **Scope:** Changes implemented on December 18, 2026 across the SEIMS Authentication & Account Settings module (`server/src/modules/auth/`, `client/features/auth/`, `/login`, `/settings`, and related layout/navigation wiring).

---

## 1. Login Page Redesign & Prerender Fix (`/login`)

- **Standalone Full-Screen Route**: Moved `/login` from `client/app/(auth)/login` to [client/app/login/page.tsx](../../../client/app/login/page.tsx) so the split-screen login page renders without the `(auth)` header, while `/forgot-password`, `/reset-password`, and `/change-password` remain in `(auth)`.
- **Split-Screen Design (`client/features/auth/components/LoginForm.tsx`)**:
  - **Left Panel (`lg:w-[45%]`)**: DBU Blue (`bg-primary`) panel with the official Debre Berhan University crest (`/images/dbu-logo.png`) on a tight white container, an S-curve SVG wave divider, flat vector illustration, `"Hi! Welcome Back"` heading, and a pill-style **Home** navigation link.
  - **Right Panel (`lg:w-[55%]`)**: Soft bokeh accents, `SIGN IN` card (`max-w-[460px]`), `h-[52px]` email and password inputs with visibility toggle, `Log in` button, and `Forgot Password?` link.
  - **Prerender Fix**: Replaced `{new Date().getFullYear()}` with the static year `2026` to resolve the Next.js Cache Components `blocking-prerender-current-time-client` error during `next build`.
  - **Compliance**: Excluded public self-registration (`Sign up`) and mock anti-bot widgets per `AGENTS.md`.

---

## 2. Landing Page Institutional Header (`/`)

- Updated [client/app/page.tsx](../../../client/app/page.tsx) with a 3-tier DBU-inspired header:
  1. **Top Blue Utility Strip (`bg-primary`)**: Location, contact email (`seims@dbu.edu.et`), and department label with `text-secondary` icons.
  2. **White Institutional Brand Banner (`bg-card`)**: Official DBU crest directly on a white background alongside `"Debre Birhan University"` / `"Software Engineering Internship Management System"` and an angled blue-and-gold motto ribbon.
  3. **Sticky Navigation Bar**: `Home`, `About`, `How It Works`, `Stakeholders` links and the `Sign In` button.

---

## 3. Post-Reset Password Status Fix (All 6 Roles)

- **Issue**: Users in `PENDING_PASSWORD_CHANGE` status (such as newly provisioned students) who reset their password via `/reset-password` were still redirected to `/change-password` on their next login because `user.status` remained `PENDING_PASSWORD_CHANGE`.
- **Fix (`server/src/modules/auth/auth.service.ts` — `resetUserPassword`)**:
  - Looks up the `reset-password:<token>` record in `prisma.verification` before calling `auth.api.resetPassword`.
  - After a successful password reset, if the user's status is `PENDING_PASSWORD_CHANGE`, updates `user.status` to `ACTIVE` (and invokes `markCompanyRepActivatedIfApplicable` for company representatives).
  - Preserves `INACTIVE` status for deactivated accounts and applies uniformly across all 6 roles (`STUDENT`, `DEPARTMENT_HEAD`, `MENTOR`, `COMPANY_REP`, `SUPERVISOR`, `DEFENSE_COMMITTEE`).

---

## 4. Unified Account Profile & Settings (`/settings`)

### Phase 1 — Backend (`server/src/modules/auth/`)
- **`auth.validation.ts`**: Added `updateProfileSchema` (`UpdateProfileDTO`) validating Ethiopian phone numbers (`+2519...`, `+2517...`, `09...`, `07...`, or empty/`null`).
- **`auth.types.ts`**: Added `UserProfileData`, role-specific summary interfaces (`StudentProfileSummary`, `MentorProfileSummary`, `CompanyRepProfileSummary`, `IndustrySupervisorProfileSummary`), and `ActiveSessionSummary`.
- **`auth.service.ts`**: Added `getUserProfile`, `updateUserProfile`, `listUserSessions`, and `revokeOtherUserSessions`.
- **`auth.controller.ts` & `auth.routes.ts`**: Added `authenticateSession`-protected endpoints:
  - `GET /api/portal-auth/profile`
  - `PATCH /api/portal-auth/profile`
  - `GET /api/portal-auth/sessions`
  - `POST /api/portal-auth/sessions/revoke-others`

### Phase 2 — Frontend API, Types & Schemas (`client/features/auth/`)
- **`types/auth.types.ts`**: Added `UserProfileData`, role-specific summary interfaces, `UpdateProfilePayload`, and `ActiveSessionSummary`.
- **`schemas/auth.schema.ts`**: Added `updateProfileSchema` and `changePasswordSchema`.
- **`api/auth.api.ts`**: Added `getMyProfile()`, `updateMyProfile()`, `getActiveSessions()`, and `revokeOtherSessions()` using `apiClient`.

### Phase 3 — UI Components & Route (`client/features/auth/components/` & `client/app/(dashboard)/settings/page.tsx`)
- **`AccountProfileSection.tsx`**: Displays read-only institutional identity, editable phone number form (`react-hook-form` + `zodResolver`), and conditional read-only role-specific profile cards (Student, Mentor, Company Representative, Industry Supervisor, and Defense Committee access expiration).
- **`SecuritySettingsSection.tsx`**: Provides an in-app **Change Password** form (staying on `/settings` with inline feedback) and an **Active Sessions** list with **"Sign out other devices"**.
- **`SettingsWorkspace.tsx` & `app/(dashboard)/settings/page.tsx`**: Tabbed settings workspace (`Profile & Contact` and `Security & Password`) wrapped in `<Suspense>`.

### Phase 4 — Route Protection & Header Navigation
- **`client/proxy.ts`**: Added `'/settings'` to `PROTECTED_PREFIXES` and `'/settings/:path*'` to `config.matcher`.
- **`client/components/layout/dashboard-shell.tsx`**: Added `'/settings': 'Account Settings'` to `ROUTE_TITLES` and allowed `/settings` and `/settings/*` in `isPathAllowedForRole()` for all authenticated roles.
- **`client/components/layout/header.tsx`**: Wired **My Profile** (`/settings?tab=profile`) and **Settings** (`/settings?tab=security`) in the user dropdown menu.

---

## 5. Input & File Upload Validations (Frontend & Backend)

### A. Authentication & Settings Form Validations
- **Backend (`server/src/modules/auth/auth.validation.ts`)**:
  - `portalLoginSchema`, `forgotPasswordSchema`, `resetPasswordSchema`, `changePasswordSchema`, and `updateProfileSchema` (Ethiopian phone format: `+2519...`, `+2517...`, `09...`, `07...`, or empty/`null`).
- **Frontend (`client/features/auth/schemas/auth.schema.ts`)**:
  - `loginSchema`, `forgotPasswordSchema`, `resetPasswordSchema`, `updateProfileSchema`, and `changePasswordSchema` wired with `react-hook-form` + `zodResolver`.

### B. Standardized File Input Validations (`.pdf`, `.pptx`, `.doc`, `.docx`, `.png`, `.jpg`, `.jpeg`)
- **Shared Policies**:
  - Backend: [server/src/shared/constants/fileTypes.ts](../../../server/src/shared/constants/fileTypes.ts) (`ALLOWED_FILE_EXTENSIONS`, `ALLOWED_FILE_EXTENSIONS_SET`, `ALLOWED_FILE_MIME_MAP`, `ALLOWED_FILE_MIME_TYPES_SET`).
  - Frontend: [client/lib/file-validation.ts](../../../client/lib/file-validation.ts) (`ALLOWED_FILE_ACCEPT`, `ALLOWED_FILE_EXTENSIONS`, `validateSelectedFile`).
- **Updated Backend Upload Handlers**:
  - Mentor chat attachments: `server/src/modules/mentor/mentor-chat.service.ts` (removed `.webp`, `.gif`, `.txt`, `.zip`; added `.pptx`).
  - Supervisor chat attachments: `server/src/modules/supervisor/services/messages.service.ts` (removed `.webp`, `.gif`, `.txt`, `.zip`; added extension + MIME validation).
  - Student reports & appeals: `server/src/modules/student/utils/file-upload.ts` (`STUDENT_DOCUMENT_POLICY` expanded to include `.pptx`, `.doc`, `.docx`).
  - Supervisor task attachments: `server/src/modules/supervisor/validations/tasks.validation.ts`.
- **Updated Frontend File Inputs**:
  - `client/features/mentor/components/MentorMessagesView.tsx`
  - `client/features/supervisor/components/SupervisorMessagesView.tsx`
  - `client/features/student/components/ReportFileUploadField.tsx`
  - `client/features/supervisor/components/TaskForm.tsx`
  - `client/features/student/components/TaskSubmissionModal.tsx`

---

## 6. Verification Observed

- **Client**:
  - `npm run build` in `client/` succeeded (exit code 0; 85/85 static pages including `/login` and `/settings` generated).
  - `npx tsc --noEmit` and `npx eslint` passed with 0 errors on all modified/created auth, settings, proxy, and header files.
- **Server**:
  - `npx tsc --noEmit` in `server/` reported 0 errors in `src/modules/auth/*` (pre-existing TypeScript errors remain in `src/lib/auth.ts:119` and `src/modules/department-head/services/placement-runs.service.ts:1253`).
