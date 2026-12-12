-- CreateEnum
CREATE TYPE "InternshipApplicationStatus" AS ENUM ('PENDING', 'APPROVED', 'REJECTED', 'WITHDRAWN');

-- CreateEnum
CREATE TYPE "PlacementRunStatus" AS ENUM ('PENDING', 'RUNNING', 'COMPLETED', 'FAILED', 'FINALIZED');

-- CreateEnum
CREATE TYPE "PlacementRunReviewStatus" AS ENUM ('PENDING', 'APPROVED', 'REJECTED');

-- AlterTable
ALTER TABLE "placements" ADD COLUMN     "applicationId" TEXT;

-- CreateTable
CREATE TABLE "internship_applications" (
    "id" TEXT NOT NULL,
    "studentId" TEXT NOT NULL,
    "capacityId" TEXT NOT NULL,
    "priority" INTEGER NOT NULL,
    "preferredPosition" TEXT,
    "preferredLocation" TEXT NOT NULL,
    "skills" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "cgpaSnapshot" DOUBLE PRECISION,
    "resumeUrl" TEXT,
    "resumeFileName" TEXT,
    "previousExperience" TEXT,
    "certificateUrl" TEXT,
    "certificateFileName" TEXT,
    "coverNote" TEXT,
    "status" "InternshipApplicationStatus" NOT NULL DEFAULT 'PENDING',
    "reviewedById" TEXT,
    "reviewedAt" TIMESTAMP(3),
    "reviewNote" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "internship_applications_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "placement_runs" (
    "id" TEXT NOT NULL,
    "academicYear" TEXT NOT NULL,
    "status" "PlacementRunStatus" NOT NULL DEFAULT 'PENDING',
    "createdById" TEXT NOT NULL,
    "provisionalResults" JSONB,
    "reviewStatus" "PlacementRunReviewStatus" NOT NULL DEFAULT 'PENDING',
    "reviewedById" TEXT,
    "reviewedAt" TIMESTAMP(3),
    "reviewNote" TEXT,
    "finalizedResults" JSONB,
    "finalizedById" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "completedAt" TIMESTAMP(3),
    "finalizedAt" TIMESTAMP(3),
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "placement_runs_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "internship_applications_studentId_status_idx" ON "internship_applications"("studentId", "status");

-- CreateIndex
CREATE INDEX "internship_applications_capacityId_status_priority_idx" ON "internship_applications"("capacityId", "status", "priority");

-- CreateIndex
CREATE INDEX "internship_applications_reviewedById_idx" ON "internship_applications"("reviewedById");

-- CreateIndex
CREATE UNIQUE INDEX "internship_applications_studentId_capacityId_key" ON "internship_applications"("studentId", "capacityId");

-- CreateIndex
CREATE INDEX "placement_runs_academicYear_status_idx" ON "placement_runs"("academicYear", "status");

-- CreateIndex
CREATE INDEX "placement_runs_reviewStatus_idx" ON "placement_runs"("reviewStatus");

-- CreateIndex
CREATE INDEX "placement_runs_createdById_createdAt_idx" ON "placement_runs"("createdById", "createdAt");

-- CreateIndex
CREATE UNIQUE INDEX "placements_applicationId_key" ON "placements"("applicationId");

-- AddForeignKey
ALTER TABLE "placements" ADD CONSTRAINT "placements_applicationId_fkey" FOREIGN KEY ("applicationId") REFERENCES "internship_applications"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "internship_applications" ADD CONSTRAINT "internship_applications_studentId_fkey" FOREIGN KEY ("studentId") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "internship_applications" ADD CONSTRAINT "internship_applications_capacityId_fkey" FOREIGN KEY ("capacityId") REFERENCES "company_capacities"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "internship_applications" ADD CONSTRAINT "internship_applications_reviewedById_fkey" FOREIGN KEY ("reviewedById") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "placement_runs" ADD CONSTRAINT "placement_runs_createdById_fkey" FOREIGN KEY ("createdById") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "placement_runs" ADD CONSTRAINT "placement_runs_reviewedById_fkey" FOREIGN KEY ("reviewedById") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "placement_runs" ADD CONSTRAINT "placement_runs_finalizedById_fkey" FOREIGN KEY ("finalizedById") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;
