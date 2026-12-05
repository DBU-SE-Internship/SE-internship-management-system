CREATE TYPE "CapacityStatus" AS ENUM (
    'DRAFT',
    'SUBMITTED',
    'APPROVED',
    'REVISION_REQUESTED',
    'CLOSED'
);

CREATE TABLE "company_capacities" (
    "id" TEXT NOT NULL,
    "companyId" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "description" TEXT NOT NULL,
    "specialization" TEXT NOT NULL,
    "academicYear" TEXT NOT NULL,
    "totalSlots" INTEGER NOT NULL,
    "remainingSlots" INTEGER NOT NULL,
    "criteria" TEXT NOT NULL,
    "applicationDeadline" TIMESTAMP(3) NOT NULL,
    "duration" TEXT NOT NULL,
    "location" TEXT NOT NULL,
    "status" "CapacityStatus" NOT NULL DEFAULT 'DRAFT',
    "createdById" TEXT NOT NULL,
    "publishedById" TEXT,
    "approvedById" TEXT,
    "approvedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "company_capacities_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "company_capacities_companyId_academicYear_idx"
    ON "company_capacities"("companyId", "academicYear");
CREATE INDEX "company_capacities_status_academicYear_idx"
    ON "company_capacities"("status", "academicYear");
CREATE INDEX "company_capacities_createdById_idx"
    ON "company_capacities"("createdById");

ALTER TABLE "company_capacities"
    ADD CONSTRAINT "company_capacities_companyId_fkey"
    FOREIGN KEY ("companyId") REFERENCES "companies"("id")
    ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE "company_capacities"
    ADD CONSTRAINT "company_capacities_createdById_fkey"
    FOREIGN KEY ("createdById") REFERENCES "users"("id")
    ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE "company_capacities"
    ADD CONSTRAINT "company_capacities_publishedById_fkey"
    FOREIGN KEY ("publishedById") REFERENCES "users"("id")
    ON DELETE SET NULL ON UPDATE CASCADE;

ALTER TABLE "company_capacities"
    ADD CONSTRAINT "company_capacities_approvedById_fkey"
    FOREIGN KEY ("approvedById") REFERENCES "users"("id")
    ON DELETE SET NULL ON UPDATE CASCADE;
