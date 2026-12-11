-- CreateEnum
CREATE TYPE "StudentSupervisorAssignmentStatus" AS ENUM ('ACTIVE', 'ENDED');

-- CreateEnum
CREATE TYPE "SupervisorAssignmentNotificationEvent" AS ENUM ('STUDENT_ASSIGNED_TO_SUPERVISOR', 'STUDENT_REASSIGNED_TO_SUPERVISOR');

-- CreateTable
CREATE TABLE "student_supervisor_assignments" (
    "id" TEXT NOT NULL,
    "placementId" TEXT NOT NULL,
    "studentId" TEXT NOT NULL,
    "supervisorId" TEXT NOT NULL,
    "supervisorProfileId" TEXT,
    "companyId" TEXT NOT NULL,
    "assignedById" TEXT NOT NULL,
    "academicYear" TEXT NOT NULL,
    "technicalArea" TEXT,
    "groupBatchKey" TEXT,
    "status" "StudentSupervisorAssignmentStatus" NOT NULL DEFAULT 'ACTIVE',
    "reassignmentReason" TEXT,
    "assignedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "endedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "student_supervisor_assignments_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "supervisor_assignment_notifications" (
    "id" TEXT NOT NULL,
    "assignmentId" TEXT NOT NULL,
    "placementId" TEXT NOT NULL,
    "companyId" TEXT NOT NULL,
    "supervisorId" TEXT NOT NULL,
    "studentId" TEXT NOT NULL,
    "eventType" "SupervisorAssignmentNotificationEvent" NOT NULL,
    "title" TEXT NOT NULL,
    "message" TEXT NOT NULL,
    "isRead" BOOLEAN NOT NULL DEFAULT false,
    "readAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "supervisor_assignment_notifications_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "student_supervisor_assignments_placementId_status_idx" ON "student_supervisor_assignments"("placementId", "status");

-- CreateIndex
CREATE INDEX "student_supervisor_assignments_companyId_status_idx" ON "student_supervisor_assignments"("companyId", "status");

-- CreateIndex
CREATE INDEX "student_supervisor_assignments_studentId_status_idx" ON "student_supervisor_assignments"("studentId", "status");

-- CreateIndex
CREATE INDEX "student_supervisor_assignments_supervisorId_status_idx" ON "student_supervisor_assignments"("supervisorId", "status");

-- CreateIndex
CREATE INDEX "student_supervisor_assignments_assignedById_idx" ON "student_supervisor_assignments"("assignedById");

-- CreateIndex
CREATE INDEX "student_supervisor_assignments_groupBatchKey_idx" ON "student_supervisor_assignments"("groupBatchKey");

-- CreateIndex
CREATE INDEX "supervisor_assignment_notifications_supervisorId_isRead_cre_idx" ON "supervisor_assignment_notifications"("supervisorId", "isRead", "createdAt");

-- CreateIndex
CREATE INDEX "supervisor_assignment_notifications_companyId_createdAt_idx" ON "supervisor_assignment_notifications"("companyId", "createdAt");

-- CreateIndex
CREATE UNIQUE INDEX "supervisor_assignment_notifications_assignmentId_supervisor_key" ON "supervisor_assignment_notifications"("assignmentId", "supervisorId", "eventType");

-- AddForeignKey
ALTER TABLE "student_supervisor_assignments" ADD CONSTRAINT "student_supervisor_assignments_placementId_fkey" FOREIGN KEY ("placementId") REFERENCES "placements"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "student_supervisor_assignments" ADD CONSTRAINT "student_supervisor_assignments_studentId_fkey" FOREIGN KEY ("studentId") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "student_supervisor_assignments" ADD CONSTRAINT "student_supervisor_assignments_supervisorId_fkey" FOREIGN KEY ("supervisorId") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "student_supervisor_assignments" ADD CONSTRAINT "student_supervisor_assignments_supervisorProfileId_fkey" FOREIGN KEY ("supervisorProfileId") REFERENCES "industry_supervisor_profiles"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "student_supervisor_assignments" ADD CONSTRAINT "student_supervisor_assignments_companyId_fkey" FOREIGN KEY ("companyId") REFERENCES "companies"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "student_supervisor_assignments" ADD CONSTRAINT "student_supervisor_assignments_assignedById_fkey" FOREIGN KEY ("assignedById") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "supervisor_assignment_notifications" ADD CONSTRAINT "supervisor_assignment_notifications_assignmentId_fkey" FOREIGN KEY ("assignmentId") REFERENCES "student_supervisor_assignments"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "supervisor_assignment_notifications" ADD CONSTRAINT "supervisor_assignment_notifications_placementId_fkey" FOREIGN KEY ("placementId") REFERENCES "placements"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "supervisor_assignment_notifications" ADD CONSTRAINT "supervisor_assignment_notifications_companyId_fkey" FOREIGN KEY ("companyId") REFERENCES "companies"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "supervisor_assignment_notifications" ADD CONSTRAINT "supervisor_assignment_notifications_supervisorId_fkey" FOREIGN KEY ("supervisorId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "supervisor_assignment_notifications" ADD CONSTRAINT "supervisor_assignment_notifications_studentId_fkey" FOREIGN KEY ("studentId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- Enforce at most one ACTIVE supervisor assignment per placement while preserving ENDED history
CREATE UNIQUE INDEX "student_supervisor_assignments_one_active_per_placement_idx"
ON "student_supervisor_assignments"("placementId")
WHERE "status" = 'ACTIVE';
