# Grading System Module — Architecture & System Analysis

> **Module Name:** Grading System (`grading`)  
> **Target System:** Software Engineering Internship Management System (SEIMS)  
> **Status:** Design & Planning Only (No Code Implemented)

---

## 1. Existing System Analysis (Related Components)

Before designing the `grading` module, an audit of `server/prisma/schema.prisma`, `server/src/modules/*`, and `client/features/*` found several existing pieces that directly relate to internship grading:

### 1.1 Existing Database Models
1. **`DepartmentalGrade` (`departmental_grades` in `server/prisma/schema.prisma`):**
   - **Already exists!** Columns: `id`, `placementId` (`@unique`), `studentId`, `supervisorScore`, `supervisorMaxScore`, `mentorScore`, `mentorMaxScore`, `defenseScore`, `defenseMaxScore`, `totalScore`, `totalMaxScore` (`@default(100)`), `letterGrade`, `remarks`, `isPublished`, `publishedAt`, `publishedById`, `createdAt`, `updatedAt`.
   - **Current usage:** Only read by the `student` module (`server/src/modules/student/services/grades.service.ts`) and seeded directly in `student-grades.integration.test.ts`. **Nothing in the backend currently calculates or writes to `DepartmentalGrade`.**
2. **`SupervisorEvaluation` (`supervisor_evaluations`):**
   - **Already exists!** Stores the Industry Supervisor's evaluation per `placementId` + `supervisorId` (`finalProjectWeight: 50`, `dailyContributionsWeight: 40`, `attendanceWeight: 10`, `totalMaxScore`, `totalAwardedScore`, `percentage`, `status: DRAFT | SUBMITTED`).
   - Supplies the **Supervisor component (50%)**.
3. **`DefenseEvaluation`, `DefenseEvaluationScore`, `DefenseRubricCriterion`:**
   - **Already exist!** Each panel member (`DEFENSE_COMMITTEE` or assigned `MENTOR`) submits an evaluation per `DefenseSchedule` with `totalScore` and `isFinalized`.
   - Note: A candidate may be graded by **multiple** panel members in the same `DefenseRoom`. The grading engine must aggregate (average) finalized panel evaluations for the candidate's schedule and normalize against the active `DefenseRubricCriterion` maximum score.
   - Supplies the **Defense component (25%)**.

### 1.2 Existing Frontend & Student API Consumers
- **Student Grades API (`server/src/modules/student/routes/grades.routes.ts`):**
  - `GET /api/student/grades`
  - `GET /api/student/grades/departmental` (returns `DepartmentalGrade` where `isPublished: true`)
- **Student Grades UI (`client/features/student/components/StudentGradesView.tsx`):**
  - Already renders `totalScore / totalMaxScore`, `percentage`, `letterGrade`, `publishedAt`, `publisherName`, `remarks`, and itemized `components` (`supervisor`, `mentor`, `defense`) from `DepartmentalGrade`.

### 1.3 Identified Gaps
1. **Missing Mentor Evaluation Model & UI:** `server/src/modules/mentor/` has weekly/final report reviews and supervision visits, but **no** `MentorEvaluation` score model or endpoint for the **25% Mentor** component.
2. **Missing Configurable Weight Policy:** `DepartmentalGrade` stores `mentorMaxScore`, `defenseMaxScore`, and `supervisorMaxScore` per row, but there is no `GradingWeightConfig` table allowing the Department Head to change the `25% / 25% / 50%` split without code changes.
3. **Missing Consolidation & Publishing Pipeline:** No service aggregates Supervisor + Mentor + Defense scores, computes `totalScore` and `letterGrade`, or lets the Department Head review and publish `DepartmentalGrade` records.

---

## 2. Module Architecture (Vertical Slice)

To keep the grading system cleanly isolated from existing modules:

```text
server/src/modules/grading/
├── grading.routes.ts        # Mounted at /api/grading
├── grading.controller.ts    # Request handlers returning ApiResponse envelopes
├── grading.service.ts       # Weight config, mentor scoring, consolidation & publishing
├── grading.validation.ts    # Zod DTOs & bounds validation
└── grading.types.ts         # Explicit TypeScript interfaces

client/features/grading/
├── api/grading.api.ts
├── hooks/useGrading.ts
├── schemas/grading.schema.ts
├── types/grading.types.ts
└── components/
    ├── GradingWeightsCard.tsx          # Dept Head: configure 25/25/50 weights
    ├── GradingConsolidationTable.tsx   # Dept Head: compute, review, override remarks, publish
    └── MentorEvaluationForm.tsx        # Mentor: submit 25% academic mentor evaluation
```

### 2.1 Grade Calculation & Normalization Formula
- **Active Weights (Configurable, Default `25 / 25 / 50`):**
  - `mentorWeight` = `25`
  - `defenseWeight` = `25`
  - `supervisorWeight` = `50`
  - Constraint: `mentorWeight + defenseWeight + supervisorWeight === 100`.
- **Component Normalization:**
  - **Supervisor (50%):**
    $$\text{supervisorScore} = \left(\frac{\text{totalAwardedScore}}{\text{totalMaxScore}}\right) \times \text{supervisorWeight}$$
    *(Requires `SupervisorEvaluation.status === 'SUBMITTED'`.)*
  - **Mentor (25%):**
    $$\text{mentorScore} = \left(\frac{\text{awardedScore}}{\text{maxScore}}\right) \times \text{mentorWeight}$$
    *(Requires `MentorEvaluation.status === 'SUBMITTED'`.)*
  - **Defense (25%):**
    $$\text{defenseAvg} = \frac{1}{N}\sum_{i=1}^{N} \text{finalizedEvaluation}_i.\text{totalScore}$$
    $$\text{defenseScore} = \left(\frac{\text{defenseAvg}}{\text{activeRubricMaxScore}}\right) \times \text{defenseWeight}$$
    *(Requires at least one `DefenseEvaluation` with `isFinalized === true`.)*
- **Total & Letter Grade:**
  - `totalScore = round2(supervisorScore + mentorScore + defenseScore)` out of `100`.
  - Standard university letter grade mapping (`A+`, `A`, `A-`, `B+`, `B`, `B-`, `C+`, `C`, `D`, `F`).

### 2.2 Role Responsibilities & RBAC
- **`DEPARTMENT_HEAD`:** Configures grading weights, triggers grade calculation/recalculation per placement or batch, adds remarks, and publishes/unpublishes `DepartmentalGrade` (which immediately makes results visible in the Student's existing `StudentGradesView`).
- **`MENTOR`:** Submits and updates (while `DRAFT`) their `MentorEvaluation` for their actively assigned interns; locked once `SUBMITTED` (unless unlocked by `DEPARTMENT_HEAD`).
- **`STUDENT`:** Continues viewing published results via the existing `/api/student/grades/departmental` endpoint (no breaking changes).

---

## 3. Database Schema Plan (Grading Module Only)

Because `DepartmentalGrade` (`departmental_grades`) already exists in `server/prisma/schema.prisma` and is consumed by the `student` module, the grading module **reuses `DepartmentalGrade`** as the consolidated output table and adds only two new module-scoped tables:

### 3.1 `GradingWeightConfig` (`grading_weight_configs`)
Stores configurable percentage weights (defaulting to `25%` Mentor, `25%` Defense, `50%` Supervisor).

```prisma
model GradingWeightConfig {
  id               String   @id @default(cuid())
  academicYear     String?  @unique // null = system-wide default policy
  mentorWeight     Float    @default(25)
  defenseWeight    Float    @default(25)
  supervisorWeight Float    @default(50)
  isActive         Boolean  @default(true)
  updatedById      String?
  createdAt        DateTime @default(now())
  updatedAt        DateTime @updatedAt

  updatedBy User? @relation("GradingWeightUpdater", fields: [updatedById], references: [id], onDelete: SetNull)

  @@map("grading_weight_configs")
}
```

### 3.2 `MentorEvaluation` (`mentor_evaluations`)
Stores the Academic Mentor's evaluation for a student placement (the `25%` component).

```prisma
model MentorEvaluation {
  id           String           @id @default(cuid())
  placementId  String           @unique
  mentorId     String
  studentId    String
  awardedScore Float
  maxScore     Float            @default(100)
  comment      String?          @db.Text
  status       EvaluationStatus @default(DRAFT)
  submittedAt  DateTime?
  createdAt    DateTime         @default(now())
  updatedAt    DateTime         @updatedAt

  placement Placement @relation(fields: [placementId], references: [id], onDelete: Cascade)
  mentor    User      @relation("MentorFinalEvaluations", fields: [mentorId], references: [id], onDelete: Restrict)
  student   User      @relation("StudentFinalMentorEvaluations", fields: [studentId], references: [id], onDelete: Cascade)

  @@index([mentorId, status])
  @@index([studentId])
  @@map("mentor_evaluations")
}
```

### 3.3 Existing `DepartmentalGrade` (`departmental_grades` — Reused Without Breaking Changes)
Already present in `server/prisma/schema.prisma`:
- `supervisorScore` / `supervisorMaxScore` ← populated from `SupervisorEvaluation` normalized to `supervisorWeight` (default `50`)
- `mentorScore` / `mentorMaxScore` ← populated from `MentorEvaluation` normalized to `mentorWeight` (default `25`)
- `defenseScore` / `defenseMaxScore` ← populated from finalized `DefenseEvaluation` average normalized to `defenseWeight` (default `25`)
- `totalScore` / `totalMaxScore` (`100`), `letterGrade`, `remarks`, `isPublished`, `publishedAt`, `publishedById`.
