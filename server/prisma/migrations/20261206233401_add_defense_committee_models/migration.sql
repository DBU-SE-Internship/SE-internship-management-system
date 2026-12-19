-- CreateEnum
CREATE TYPE "DefenseScheduleStatus" AS ENUM ('SCHEDULED', 'IN_PROGRESS', 'EVALUATED', 'ABSENT', 'RESCHEDULED');

-- CreateEnum
CREATE TYPE "DefensePanelRole" AS ENUM ('CHAIR', 'MEMBER', 'SECRETARY');

-- AlterTable
ALTER TABLE "users" ADD COLUMN     "accessExpiresAt" TIMESTAMP(3);

-- CreateTable
CREATE TABLE "defense_rooms" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "buildingLocation" TEXT NOT NULL,
    "date" TIMESTAMP(3) NOT NULL,
    "sessionWindow" TEXT NOT NULL,
    "createdById" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "defense_rooms_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "defense_panel_members" (
    "id" TEXT NOT NULL,
    "roomId" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "panelRole" "DefensePanelRole" NOT NULL DEFAULT 'MEMBER',
    "accessExpiresAt" TIMESTAMP(3),
    "assignedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "defense_panel_members_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "defense_schedules" (
    "id" TEXT NOT NULL,
    "roomId" TEXT NOT NULL,
    "studentId" TEXT NOT NULL,
    "projectTitle" TEXT NOT NULL,
    "scheduledStartTime" TIMESTAMP(3) NOT NULL,
    "scheduledEndTime" TIMESTAMP(3) NOT NULL,
    "status" "DefenseScheduleStatus" NOT NULL DEFAULT 'SCHEDULED',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "defense_schedules_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "defense_rubric_criteria" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "description" TEXT NOT NULL,
    "maxScore" DOUBLE PRECISION NOT NULL,
    "displayOrder" INTEGER NOT NULL DEFAULT 0,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "defense_rubric_criteria_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "defense_evaluations" (
    "id" TEXT NOT NULL,
    "scheduleId" TEXT NOT NULL,
    "evaluatorId" TEXT NOT NULL,
    "totalScore" DOUBLE PRECISION NOT NULL,
    "remarks" TEXT,
    "isFinalized" BOOLEAN NOT NULL DEFAULT false,
    "submittedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "defense_evaluations_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "defense_evaluation_scores" (
    "id" TEXT NOT NULL,
    "evaluationId" TEXT NOT NULL,
    "criterionId" TEXT NOT NULL,
    "score" DOUBLE PRECISION NOT NULL,

    CONSTRAINT "defense_evaluation_scores_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "defense_rooms_date_idx" ON "defense_rooms"("date");

-- CreateIndex
CREATE INDEX "defense_rooms_createdById_idx" ON "defense_rooms"("createdById");

-- CreateIndex
CREATE INDEX "defense_panel_members_userId_idx" ON "defense_panel_members"("userId");

-- CreateIndex
CREATE UNIQUE INDEX "defense_panel_members_roomId_userId_key" ON "defense_panel_members"("roomId", "userId");

-- CreateIndex
CREATE INDEX "defense_schedules_roomId_scheduledStartTime_idx" ON "defense_schedules"("roomId", "scheduledStartTime");

-- CreateIndex
CREATE INDEX "defense_schedules_studentId_idx" ON "defense_schedules"("studentId");

-- CreateIndex
CREATE INDEX "defense_rubric_criteria_isActive_displayOrder_idx" ON "defense_rubric_criteria"("isActive", "displayOrder");

-- CreateIndex
CREATE INDEX "defense_evaluations_evaluatorId_idx" ON "defense_evaluations"("evaluatorId");

-- CreateIndex
CREATE UNIQUE INDEX "defense_evaluations_scheduleId_evaluatorId_key" ON "defense_evaluations"("scheduleId", "evaluatorId");

-- CreateIndex
CREATE UNIQUE INDEX "defense_evaluation_scores_evaluationId_criterionId_key" ON "defense_evaluation_scores"("evaluationId", "criterionId");

-- AddForeignKey
ALTER TABLE "defense_rooms" ADD CONSTRAINT "defense_rooms_createdById_fkey" FOREIGN KEY ("createdById") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "defense_panel_members" ADD CONSTRAINT "defense_panel_members_roomId_fkey" FOREIGN KEY ("roomId") REFERENCES "defense_rooms"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "defense_panel_members" ADD CONSTRAINT "defense_panel_members_userId_fkey" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "defense_schedules" ADD CONSTRAINT "defense_schedules_roomId_fkey" FOREIGN KEY ("roomId") REFERENCES "defense_rooms"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "defense_schedules" ADD CONSTRAINT "defense_schedules_studentId_fkey" FOREIGN KEY ("studentId") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "defense_evaluations" ADD CONSTRAINT "defense_evaluations_scheduleId_fkey" FOREIGN KEY ("scheduleId") REFERENCES "defense_schedules"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "defense_evaluations" ADD CONSTRAINT "defense_evaluations_evaluatorId_fkey" FOREIGN KEY ("evaluatorId") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "defense_evaluation_scores" ADD CONSTRAINT "defense_evaluation_scores_evaluationId_fkey" FOREIGN KEY ("evaluationId") REFERENCES "defense_evaluations"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "defense_evaluation_scores" ADD CONSTRAINT "defense_evaluation_scores_criterionId_fkey" FOREIGN KEY ("criterionId") REFERENCES "defense_rubric_criteria"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
