-- AlterEnum
ALTER TYPE "Role" ADD VALUE 'SYSTEM_ADMIN';

-- AlterTable
ALTER TABLE "supervision_visits" ADD COLUMN     "externalVisitorEmail" TEXT,
ADD COLUMN     "externalVisitorName" TEXT;

-- AlterTable
ALTER TABLE "supervisor_final_reports" ADD COLUMN     "pdfContent" BYTEA,
ADD COLUMN     "pdfFileName" TEXT;

-- CreateTable
CREATE TABLE "system_audit_logs" (
    "id" TEXT NOT NULL,
    "action" TEXT NOT NULL,
    "outcome" TEXT NOT NULL DEFAULT 'SUCCESS',
    "actorId" TEXT,
    "targetUserId" TEXT,
    "ipAddress" TEXT,
    "userAgent" TEXT,
    "metadata" JSONB,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "system_audit_logs_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "system_audit_logs_action_createdAt_idx" ON "system_audit_logs"("action", "createdAt");

-- CreateIndex
CREATE INDEX "system_audit_logs_outcome_createdAt_idx" ON "system_audit_logs"("outcome", "createdAt");

-- CreateIndex
CREATE INDEX "system_audit_logs_actorId_idx" ON "system_audit_logs"("actorId");

-- CreateIndex
CREATE INDEX "system_audit_logs_createdAt_idx" ON "system_audit_logs"("createdAt");
