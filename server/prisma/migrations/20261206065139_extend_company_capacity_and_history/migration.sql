-- CreateEnum
CREATE TYPE "Semester" AS ENUM ('FIRST', 'SECOND', 'SUMMER');

-- CreateEnum
CREATE TYPE "CapacityHistoryAction" AS ENUM ('CREATED', 'DRAFT_UPDATED', 'SUBMITTED', 'APPROVED', 'REVISION_REQUESTED', 'RESUBMITTED');

-- DropForeignKey
ALTER TABLE "company_capacities" DROP CONSTRAINT "company_capacities_companyId_fkey";

-- AlterTable
ALTER TABLE "company_capacities" ADD COLUMN     "reviewFeedback" TEXT,
ADD COLUMN     "reviewedAt" TIMESTAMP(3),
ADD COLUMN     "reviewedById" TEXT,
ADD COLUMN     "semester" "Semester",
ADD COLUMN     "submittedAt" TIMESTAMP(3),
ALTER COLUMN "title" SET DEFAULT 'Internship Capacity',
ALTER COLUMN "description" SET DEFAULT '',
ALTER COLUMN "specialization" SET DEFAULT 'Software Engineering',
ALTER COLUMN "criteria" SET DEFAULT '',
ALTER COLUMN "applicationDeadline" SET DEFAULT CURRENT_TIMESTAMP,
ALTER COLUMN "duration" SET DEFAULT '16 weeks',
ALTER COLUMN "location" SET DEFAULT 'On-site';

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
CREATE INDEX "company_capacity_histories_capacityId_idx" ON "company_capacity_histories"("capacityId");

-- CreateIndex
CREATE INDEX "company_capacity_histories_actorId_idx" ON "company_capacity_histories"("actorId");

-- CreateIndex
CREATE INDEX "company_capacity_histories_action_idx" ON "company_capacity_histories"("action");

-- CreateIndex
CREATE INDEX "company_capacities_academicYear_semester_idx" ON "company_capacities"("academicYear", "semester");

-- AddForeignKey
ALTER TABLE "company_capacities" ADD CONSTRAINT "company_capacities_companyId_fkey" FOREIGN KEY ("companyId") REFERENCES "companies"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "company_capacities" ADD CONSTRAINT "company_capacities_reviewedById_fkey" FOREIGN KEY ("reviewedById") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "company_capacity_histories" ADD CONSTRAINT "company_capacity_histories_capacityId_fkey" FOREIGN KEY ("capacityId") REFERENCES "company_capacities"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "company_capacity_histories" ADD CONSTRAINT "company_capacity_histories_actorId_fkey" FOREIGN KEY ("actorId") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;
