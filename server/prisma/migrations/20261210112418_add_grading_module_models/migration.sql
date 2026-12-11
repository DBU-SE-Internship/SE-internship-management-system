-- CreateTable
CREATE TABLE "grading_weight_configs" (
    "id" TEXT NOT NULL,
    "academicYear" TEXT,
    "mentorWeight" DOUBLE PRECISION NOT NULL DEFAULT 25,
    "defenseWeight" DOUBLE PRECISION NOT NULL DEFAULT 25,
    "supervisorWeight" DOUBLE PRECISION NOT NULL DEFAULT 50,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "updatedById" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "grading_weight_configs_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "mentor_evaluations" (
    "id" TEXT NOT NULL,
    "placementId" TEXT NOT NULL,
    "mentorId" TEXT NOT NULL,
    "studentId" TEXT NOT NULL,
    "awardedScore" DOUBLE PRECISION NOT NULL,
    "maxScore" DOUBLE PRECISION NOT NULL DEFAULT 100,
    "comment" TEXT,
    "status" "EvaluationStatus" NOT NULL DEFAULT 'DRAFT',
    "submittedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "mentor_evaluations_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "grading_weight_configs_academicYear_key" ON "grading_weight_configs"("academicYear");

-- CreateIndex
CREATE UNIQUE INDEX "mentor_evaluations_placementId_key" ON "mentor_evaluations"("placementId");

-- CreateIndex
CREATE INDEX "mentor_evaluations_mentorId_status_idx" ON "mentor_evaluations"("mentorId", "status");

-- CreateIndex
CREATE INDEX "mentor_evaluations_studentId_idx" ON "mentor_evaluations"("studentId");

-- AddForeignKey
ALTER TABLE "grading_weight_configs" ADD CONSTRAINT "grading_weight_configs_updatedById_fkey" FOREIGN KEY ("updatedById") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "mentor_evaluations" ADD CONSTRAINT "mentor_evaluations_placementId_fkey" FOREIGN KEY ("placementId") REFERENCES "placements"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "mentor_evaluations" ADD CONSTRAINT "mentor_evaluations_mentorId_fkey" FOREIGN KEY ("mentorId") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "mentor_evaluations" ADD CONSTRAINT "mentor_evaluations_studentId_fkey" FOREIGN KEY ("studentId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;
