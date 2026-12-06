# SEIMS Form Validation & Security Hardening Plan

> **Scope:** Main Login Page (`/login`) & Department Head Registration Pages (`/department-head/register`)  
> **Stack:** React Hook Form + Zod (`@hookform/resolvers/zod`) on Client; Zod (`validate` middleware) on Server  
> **Standards:** `docs/TECH_STACK.md`, `docs/API_CONVENTIONS.md`, `AGENTS.md` §6.E  

---

## 1. Security Threats & Mitigations

| Threat / Risk | Mitigation (Client & Server) |
| :--- | :--- |
| **Client-Side Validation Bypass** | Client Zod schemas provide UX feedback only. Every endpoint re-validates payloads server-side via `validate({ body })` before reaching controllers. |
| **Oversized Payload / DoS** | Enforce explicit `.max(...)` character bounds on every string field (`email` $\le$ 254, `name` $\le$ 100, `address` $\le$ 255, `password` $\le$ 128). |
| **XSS / Unsafe URL Schemes** | Restrict `website` URLs to `http://` or `https://` only (rejects `javascript:` or `data:` URIs). |
| **Mass Assignment / Privilege Escalation** | Zod schemas parse and strip unknown keys so attackers cannot inject `role`, `status`, `portalType`, or `companyId`. |
| **Brute-Force / Credential Stuffing** | Add rate limiting on `POST /api/portal-auth/login` and return generic `401` messages (*"Invalid email or password"*) to prevent user enumeration. |
| **Malformed Formats & Normalization** | Normalize emails to lowercase, IDs/TINs to uppercase, trim whitespace, and enforce regex patterns (`DBU\d{7}`, 4-digit `batch`, Ethiopian/E.164 phone format). |

---

## 2. Phased Implementation Plan

### Phase 1: Dependencies, UI `forwardRef` Readiness & Backend Schema Hardening
1. **Install Approved Validation Packages (`client/`):**
   - Install `react-hook-form`, `@hookform/resolvers`, and `zod` (all approved in `docs/TECH_STACK.md`).
2. **UI Primitive `forwardRef` Support (`client/components/ui/`):**
   - Update `Input` (`input.tsx`) and `Select` (`select.tsx`) to use `React.forwardRef` so `react-hook-form`'s `{...register('field')}` binds natively.
3. **Harden Backend Zod Schemas (`server/src/modules/`):**
   - `auth/auth.validation.ts`: Add `.max(254)` on email, `.max(128)` on password.
   - `users/users.validation.ts`: Add `.max(...)` bounds on all text fields, phone number format validation, and `http(s)://` protocol validation on `website`.

### Phase 2: Main Login Page Validation & Rate Limiting (`/login`)
1. **Client Schema (`client/features/auth/schemas/auth.schema.ts`):**
   - Define `loginSchema` (`email`, `password`) matching `portalLoginSchema`.
2. **Refactor `LoginForm.tsx`:**
   - Replace manual `useState` validation with `useForm<PortalLoginPayload>({ resolver: zodResolver(loginSchema) })`.
   - Display inline field-level errors (`errors.email?.message`, `errors.password?.message`) alongside server error alerts.
3. **Login Rate Limiting (`server/`):**
   - Add a rate limiter middleware on `POST /api/portal-auth/login` to throttle repeated failed login attempts.

### Phase 3: Department Head Registration Forms (`/department-head/register`)
1. **Client Schemas (`client/features/department-head/schemas/registration.schema.ts`):**
   - `registerStudentSchema`: `studentId` (`^DBU\d{7}$`), `firstName`, `middleName?`, `lastName`, `gender?`, `email`, `phoneNumber?`, `department`, `program`, `batch` (`^\d{4}$`), `enrollmentStatus`.
   - `registerMentorSchema`: `title`, `firstName`, `middleName?`, `lastName`, `email`, `phoneNumber?`.
   - `registerCompanySchema`: `companyName`, `industrySector`, `tinNumber`, `city`, `region`, `specificAddress`, `website?` (`https?://`), `companyEmail?`, `repFirstName`, `repMiddleName?`, `repLastName`, `repEmail`, `repPhoneNumber?`.
2. **Refactor All 3 Forms to `react-hook-form` + `zodResolver`:**
   - `StudentRegistrationForm.tsx`
   - `MentorRegistrationForm.tsx`
   - `CompanyRegistrationForm.tsx`
   - Map backend `422 VALIDATION_ERROR` `details[]` (if any) back to form fields via `setError(...)`.

### Phase 4: Verification & Security Testing
1. **Backend Security & Validation Tests:**
   - Test oversized strings, invalid `javascript:` website URLs, invalid `DBU` student IDs, mass-assignment field stripping, and login rate limiting.
2. **Full Check Suite:**
   - `cd server && npm run type-check && npm test`
   - `cd client && npx tsc --noEmit && npm run lint`
