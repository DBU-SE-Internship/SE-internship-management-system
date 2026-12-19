CREATE TYPE "PlacementStatus" AS ENUM (
    'ASSIGNED',
    'ACTIVE',
    'COMPLETED',
    'TERMINATED'
);

CREATE TABLE "placements" (
    "id" TEXT NOT NULL,
    "studentId" TEXT NOT NULL,
    "companyId" TEXT NOT NULL,
    "mentorId" TEXT,
    "supervisorId" TEXT,
    "academicYear" TEXT NOT NULL,
    "startDate" TIMESTAMP(3) NOT NULL,
    "endDate" TIMESTAMP(3) NOT NULL,
    "status" "PlacementStatus" NOT NULL DEFAULT 'ASSIGNED',
    "assignmentLetterUrl" TEXT,
    "assignedById" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "placements_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "placements_studentId_idx" ON "placements"("studentId");
CREATE INDEX "placements_companyId_idx" ON "placements"("companyId");
CREATE INDEX "placements_mentorId_idx" ON "placements"("mentorId");
CREATE INDEX "placements_supervisorId_idx" ON "placements"("supervisorId");
CREATE INDEX "placements_status_idx" ON "placements"("status");
CREATE INDEX "placements_mentorId_status_academicYear_idx"
    ON "placements"("mentorId", "status", "academicYear");

ALTER TABLE "placements"
    ADD CONSTRAINT "placements_studentId_fkey"
    FOREIGN KEY ("studentId") REFERENCES "users"("id")
    ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE "placements"
    ADD CONSTRAINT "placements_companyId_fkey"
    FOREIGN KEY ("companyId") REFERENCES "companies"("id")
    ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE "placements"
    ADD CONSTRAINT "placements_mentorId_fkey"
    FOREIGN KEY ("mentorId") REFERENCES "users"("id")
    ON DELETE SET NULL ON UPDATE CASCADE;

ALTER TABLE "placements"
    ADD CONSTRAINT "placements_supervisorId_fkey"
    FOREIGN KEY ("supervisorId") REFERENCES "users"("id")
    ON DELETE SET NULL ON UPDATE CASCADE;

ALTER TABLE "placements"
    ADD CONSTRAINT "placements_assignedById_fkey"
    FOREIGN KEY ("assignedById") REFERENCES "users"("id")
    ON DELETE RESTRICT ON UPDATE CASCADE;
