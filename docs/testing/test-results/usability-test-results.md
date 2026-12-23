# Usability Test Results — Software Engineering Internship Management System (SEIMS)

| Metadata Field | Details |
| :--- | :--- |
| **Document ID** | `SEIMS-UX-001` |
| **GitHub Issue** | `#700` — Perform Usability Testing for SEIMS (Parent: `#696`) |
| **Parent Plan** | `docs/testing/test-plan.md` (`SEIMS-STP-001`) |
| **Reference Docs** | `docs/requirements/SRS.md` §3.1.1, `AGENTS.md` §6.E |
| **Environment** | Google Chrome (live walkthrough across all 6 portals on `http://localhost:3000`) + Static UX Audit of `client/features/` |
| **Execution Date** | 2026-12-22 |
| **Overall Status** | **Executed — Good Overall Usability** *(Minor UX, accessibility & DevTools findings noted)* |

---

## 1. Usability Evaluation Summary

| Usability Criterion | Status | Evidence / Result |
| :--- | :---: | :--- |
| **Role-Tailored Navigation Clarity** | `PASS` | All 6 portals (`DEPARTMENT_HEAD`, `STUDENT`, `COMPANY_REP`, `SUPERVISOR`, `MENTOR`, `DEFENSE_COMMITTEE`) render distinct, role-scoped sidebar navigation items with clear labels and icons. |
| **Loading States (`PageLoader` / `LoadingSpinner`)** | `PASS` | **143** `PageLoader` references and **17** `LoadingSpinner` references across `client/features/`. |
| **Empty States (`<EmptyState />`)** | `PASS` | **160** `EmptyState` references across `client/features/`; clean empty states verified live on Student Tasks, Grades, Appeals, and Mentor Defense/Evaluations. |
| **Form Validation (`react-hook-form` + Zod)** | `PASS` | **51 / 51** `useForm` instances (100%) paired with `zodResolver` across `client/features/`. |
| **Disabled-Action Guidance & Guardrails** | `PASS` | Clear explanatory UI shown for rule-locked actions: `Run Placement` disabled while cycle `OPEN`, `Submit Report` disabled with `"Active Placement Required"` banner, `Recommendation` button disabled before completion, Supervisor attendance locked after final evaluation, Defense rubric disabled until candidate marked `Present`, and finalized defense sheet read-only. |
| **Toast & Mutation Feedback** | `PASS` | Login welcome toast (`"Hi! Welcome Back"`), clear error alerts (`"Sign in failed: Invalid email or password."`), and inline status badges (`Approved`, `Pending`, `Reviewed`, `Submitted`, `Confirmed`, `Locked`) verified live. |
| **Accessibility (Form Labels & IDs)** | `PARTIAL` | Minor DevTools issues: missing `id`/`name` attributes on select search/input fields (`mentor` & `defense-committee` views) and duplicate form field `id` (`count: 6`) on `/defense-committee/candidates`. |
| **Visual / Media Polish & Console Cleanliness** | `PARTIAL` | Next.js aspect-ratio warning on `/images/dbu-logo.png` (`LoginForm.tsx`, `(auth)/layout.tsx`, `app/page.tsx`) and dev-mode instant-navigation console errors across several dashboard routes. |

---

## 2. Live Usability Findings Across All 6 Portals

| ID | Severity | Portal / Route | Finding | Recommendation |
| :--- | :---: | :--- | :--- | :--- |
| **UX-001** | **Minor (P2)** | `/department-head/students` | Initial table load displays `"No matching students"` / `"Try changing your search or filters."` until `Clear filters` is clicked, even though `Total students: 11`. Confusing for first-time users. | Reset default filter state or ensure initial fetch matches displayed defaults (tracked with `DEF-002`). |
| **UX-002** | **Minor (P2)** | `/defense-committee/candidates` vs. `/schedule` vs. `/evaluations` | All three routes render the identical `"Candidate Defense Timetable"` component, making navigation appear redundant; deliverables summary is buried inside detail views. | Differentiate `/candidates` (show deliverables status column directly in list) or consolidate redundant sidebar entries. |
| **UX-003** | **Minor (P2)** | `/defense-committee/candidates` | Browser DevTools reports `Duplicate form field id in the same form (count: 6)`. | Ensure unique `id` attributes on repeated filter/form controls. |
| **UX-004** | **Cosmetic (P3)** | `/mentor/students`, `/mentor/reports`, `/mentor/evaluations`, `/mentor/messages`, `/defense-committee/evaluations/[scheduleId]` | Browser DevTools reports form field elements missing `id` or `name` attributes (minor autofill/a11y issue). | Add explicit `id` and `name` attributes (or associated `<label htmlFor>`). |
| **UX-005** | **Cosmetic (P3)** | `client/features/auth/components/LoginForm.tsx`, `client/app/(auth)/layout.tsx`, `client/app/page.tsx` | Next.js warning: `Image with src "/images/dbu-logo.png" has either width or height modified, but not the other.` | Set `width`/`height` proportionally or add `className="h-auto w-auto"` on the `<Image />` component. |

---

## 3. Portal UX Highlights (Strengths Verified Live)
- **Clear Lifecycle Status Badges:** Consistent color-coded badges (`Active`, `Approved`, `Pending`, `Reviewed`, `Submitted`, `Confirmed`, `Locked`, `Deliverables Incomplete`).
- **Actionable Empty States:** Users are guided on what happens next (e.g., Mentor Defense: *"When the Department Head assigns you to a defense panel room, your schedule and student slots will appear here."*).
- **Direct Cross-Role Context:** Inline `Chat`, `View Placement`, `View Locked Report`, `View Locked Grade`, and `Review & Evaluate` links keep multi-step workflows intuitive.

---

## 4. Remote Branch UX Review: `system-admin` (`origin/feature/system-admin`)
- **Components Audited:** `CycleRolloverWorkspace.tsx` (`6` UX/responsive pattern hits) and `AuditLogsWorkspace.tsx` (`6` UX/responsive pattern hits).
- **Safety UX (`PASS`):** Cycle rollover workflow includes a preview step and explicit confirmation text matching the closing batch or academic year.
- **Live UI Walkthrough:** `PENDING_MERGE` *(Not yet merged into `origin/develop`).*

---

## 5. Sign-Off Checklist (Issue #700)
- [x] Role-based navigation verified across all 6 portals
- [x] Loading, empty state, and Zod form validation reuse audited across `client/features/`
- [x] Disabled-state guidance and status badges verified in live browser
- [x] Accessibility & console warnings documented
- [x] Findings recorded in `docs/testing/test-results/usability-test-results.md`
