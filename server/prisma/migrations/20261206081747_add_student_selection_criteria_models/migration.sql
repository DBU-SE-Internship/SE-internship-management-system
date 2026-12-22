-- CreateEnum
CREATE TYPE "CriteriaRequirementType" AS ENUM ('MANDATORY', 'PREFERRED');

-- CreateEnum
CREATE TYPE "WorkModality" AS ENUM ('ON_SITE', 'HYBRID', 'REMOTE');

-- CreateEnum
CREATE TYPE "AllocationPreferenceType" AS ENUM ('NONE', 'FEMALE_RESERVED_SLOTS');

-- CreateEnum
CREATE TYPE "PolicyAuthorizationStatus" AS ENUM ('NOT_APPLICABLE', 'PENDING_APPROVAL', 'APPROVED', 'REJECTED');

-- CreateEnum
CREATE TYPE "CriteriaChangeSection" AS ENUM ('ACADEMIC_ELIGIBILITY', 'TECHNICAL_SKILLS', 'CERTIFICATIONS', 'PREREQUISITE_COURSES', 'WORK_MODALITY', 'ALLOCATION_PREFERENCE');

-- CreateEnum
CREATE TYPE "CriteriaChangeAction" AS ENUM ('CREATED', 'UPDATED', 'REMOVED', 'POLICY_APPROVED', 'POLICY_REJECTED', 'PRESERVED_ON_RESUBMIT');

-- CreateTable
CREATE TABLE "company_capacity_criteria" (
    "id" TEXT NOT NULL,
    "capacityId" TEXT NOT NULL,
    "minimumCgpa" DOUBLE PRECISION,
    "gradingScaleMax" DOUBLE PRECISION NOT NULL DEFAULT 4.0,
    "academicEligibilityNote" TEXT,
    "workModality" "WorkModality",
    "allocationPreferenceType" "AllocationPreferenceType" NOT NULL DEFAULT 'NONE',
    "reservedSlotsCount" INTEGER,
    "allocationPolicyCode" TEXT,
    "allocationPolicyJustification" TEXT,
    "allocationAuthorizationStatus" "PolicyAuthorizationStatus" NOT NULL DEFAULT 'NOT_APPLICABLE',
    "allocationAuthorizedById" TEXT,
    "allocationAuthorizedAt" TIMESTAMP(3),
    "allocationAuthorizationNote" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "company_capacity_criteria_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "company_capacity_skills" (
    "id" TEXT NOT NULL,
    "capacityId" TEXT NOT NULL,
    "skillName" TEXT NOT NULL,
    "category" TEXT,
    "requirementType" "CriteriaRequirementType" NOT NULL DEFAULT 'MANDATORY',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "company_capacity_skills_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "company_capacity_certifications" (
    "id" TEXT NOT NULL,
    "capacityId" TEXT NOT NULL,
    "certificationName" TEXT NOT NULL,
    "issuingOrganization" TEXT,
    "requirementType" "CriteriaRequirementType" NOT NULL DEFAULT 'MANDATORY',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "company_capacity_certifications_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "company_capacity_prerequisite_courses" (
    "id" TEXT NOT NULL,
    "capacityId" TEXT NOT NULL,
    "courseCode" TEXT,
    "courseName" TEXT NOT NULL,
    "requirementType" "CriteriaRequirementType" NOT NULL DEFAULT 'MANDATORY',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "company_capacity_prerequisite_courses_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "company_capacity_criteria_histories" (
    "id" TEXT NOT NULL,
    "capacityId" TEXT NOT NULL,
    "actorId" TEXT,
    "section" "CriteriaChangeSection" NOT NULL,
    "action" "CriteriaChangeAction" NOT NULL,
    "capacityStatusAtChange" "CapacityStatus" NOT NULL,
    "summary" TEXT NOT NULL,
    "previousValue" JSONB,
    "newValue" JSONB,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "company_capacity_criteria_histories_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "company_capacity_criteria_capacityId_key" ON "company_capacity_criteria"("capacityId");

-- CreateIndex
CREATE INDEX "company_capacity_criteria_workModality_idx" ON "company_capacity_criteria"("workModality");

-- CreateIndex
CREATE INDEX "company_capacity_criteria_allocationAuthorizationStatus_idx" ON "company_capacity_criteria"("allocationAuthorizationStatus");

-- CreateIndex
CREATE INDEX "company_capacity_skills_capacityId_requirementType_idx" ON "company_capacity_skills"("capacityId", "requirementType");

-- CreateIndex
CREATE UNIQUE INDEX "company_capacity_skills_capacityId_skillName_key" ON "company_capacity_skills"("capacityId", "skillName");

-- CreateIndex
CREATE INDEX "company_capacity_certifications_capacityId_requirementType_idx" ON "company_capacity_certifications"("capacityId", "requirementType");

-- CreateIndex
CREATE UNIQUE INDEX "company_capacity_certifications_capacityId_certificationNam_key" ON "company_capacity_certifications"("capacityId", "certificationName");

-- CreateIndex
CREATE INDEX "company_capacity_prerequisite_courses_capacityId_requiremen_idx" ON "company_capacity_prerequisite_courses"("capacityId", "requirementType");

-- CreateIndex
CREATE UNIQUE INDEX "company_capacity_prerequisite_courses_capacityId_courseName_key" ON "company_capacity_prerequisite_courses"("capacityId", "courseName");

-- CreateIndex
CREATE INDEX "company_capacity_criteria_histories_capacityId_createdAt_idx" ON "company_capacity_criteria_histories"("capacityId", "createdAt");

-- CreateIndex
CREATE INDEX "company_capacity_criteria_histories_actorId_idx" ON "company_capacity_criteria_histories"("actorId");

-- CreateIndex
CREATE INDEX "company_capacity_criteria_histories_section_idx" ON "company_capacity_criteria_histories"("section");

-- AddForeignKey
ALTER TABLE "company_capacity_criteria" ADD CONSTRAINT "company_capacity_criteria_capacityId_fkey" FOREIGN KEY ("capacityId") REFERENCES "company_capacities"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "company_capacity_criteria" ADD CONSTRAINT "company_capacity_criteria_allocationAuthorizedById_fkey" FOREIGN KEY ("allocationAuthorizedById") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "company_capacity_skills" ADD CONSTRAINT "company_capacity_skills_capacityId_fkey" FOREIGN KEY ("capacityId") REFERENCES "company_capacities"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "company_capacity_certifications" ADD CONSTRAINT "company_capacity_certifications_capacityId_fkey" FOREIGN KEY ("capacityId") REFERENCES "company_capacities"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "company_capacity_prerequisite_courses" ADD CONSTRAINT "company_capacity_prerequisite_courses_capacityId_fkey" FOREIGN KEY ("capacityId") REFERENCES "company_capacities"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "company_capacity_criteria_histories" ADD CONSTRAINT "company_capacity_criteria_histories_capacityId_fkey" FOREIGN KEY ("capacityId") REFERENCES "company_capacities"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "company_capacity_criteria_histories" ADD CONSTRAINT "company_capacity_criteria_histories_actorId_fkey" FOREIGN KEY ("actorId") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;
