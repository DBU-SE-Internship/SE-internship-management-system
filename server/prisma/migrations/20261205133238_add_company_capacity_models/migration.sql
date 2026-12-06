-- CreateEnum
CREATE TYPE "CapacityStatus" AS ENUM ('DRAFT', 'SUBMITTED', 'APPROVED', 'REVISION_REQUESTED');

-- CreateEnum
CREATE TYPE "Semester" AS ENUM ('FIRST', 'SECOND', 'SUMMER');

-- CreateEnum
CREATE TYPE "CapacityHistoryAction" AS ENUM ('CREATED', 'DRAFT_UPDATED', 'SUBMITTED', 'APPROVED', 'REVISION_REQUESTED', 'RESUBMITTED');

-- CreateTable
CREATE TABLE "company_capacities" (
    "id" TEXT NOT NULL,
    "companyId" TEXT NOT NULL,
    "academicYear" TEXT NOT NULL,
    "semester" "Semester" NOT NULL,
    "totalCapacity" INTEGER NOT NULL,
    "remainingSlots" INTEGER NOT NULL,
    "status" "CapacityStatus" NOT NULL DEFAULT 'DRAFT',
    "createdById" TEXT NOT NULL,
    "submittedAt" TIMESTAMP(3),
    "reviewedById" TEXT,
    "reviewedAt" TIMESTAMP(3),
    "reviewFeedback" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "company_capacities_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "company_capacity_histories" (
    "id" TEXT NOT NULL,
    "capacityId" TEXT NOT NULL,
    "actorId" TEXT,
    "action" "CapacityHistoryAction" NOT NULL,
    "fromStatus" "CapacityStatus",
    "toStatus" "CapacityStatus" NOT NULL,
    "totalCapacitySnapshot" INTEGER NOT NULL,
    "feedback" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "company_capacity_histories_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "company_capacities_companyId_idx" ON "company_capacities"("companyId");

-- CreateIndex
CREATE INDEX "company_capacities_status_idx" ON "company_capacities"("status");

-- CreateIndex
CREATE INDEX "company_capacities_academicYear_semester_idx" ON "company_capacities"("academicYear", "semester");

-- CreateIndex
CREATE INDEX "company_capacity_histories_capacityId_idx" ON "company_capacity_histories"("capacityId");

-- CreateIndex
CREATE INDEX "company_capacity_histories_actorId_idx" ON "company_capacity_histories"("actorId");

-- CreateIndex
CREATE INDEX "company_capacity_histories_action_idx" ON "company_capacity_histories"("action");

-- AddForeignKey
ALTER TABLE "company_capacities" ADD CONSTRAINT "company_capacities_companyId_fkey" FOREIGN KEY ("companyId") REFERENCES "companies"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "company_capacities" ADD CONSTRAINT "company_capacities_createdById_fkey" FOREIGN KEY ("createdById") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "company_capacities" ADD CONSTRAINT "company_capacities_reviewedById_fkey" FOREIGN KEY ("reviewedById") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "company_capacity_histories" ADD CONSTRAINT "company_capacity_histories_capacityId_fkey" FOREIGN KEY ("capacityId") REFERENCES "company_capacities"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "company_capacity_histories" ADD CONSTRAINT "company_capacity_histories_actorId_fkey" FOREIGN KEY ("actorId") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;
