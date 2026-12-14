-- AlterTable
ALTER TABLE "supervisor_final_reports" ADD COLUMN     "dbuAssessment" JSONB;

-- CreateTable
CREATE TABLE "supervisor_monthly_reports" (
    "id" TEXT NOT NULL,
    "placementId" TEXT NOT NULL,
    "supervisorId" TEXT NOT NULL,
    "studentId" TEXT NOT NULL,
    "monthNumber" INTEGER NOT NULL,
    "monthLabel" TEXT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'DRAFT',
    "scores" JSONB NOT NULL,
    "generalSubtotal" DOUBLE PRECISION NOT NULL,
    "personalSubtotal" DOUBLE PRECISION NOT NULL,
    "professionalSubtotal" DOUBLE PRECISION NOT NULL,
    "totalPercentage" DOUBLE PRECISION NOT NULL,
    "remark" TEXT,
    "submittedToHead" BOOLEAN NOT NULL DEFAULT false,
    "digitalSignature" JSONB,
    "attendanceSnapshot" JSONB,
    "pdfFileName" TEXT,
    "pdfContent" BYTEA,
    "submittedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "supervisor_monthly_reports_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "supervisor_monthly_reports_supervisorId_idx" ON "supervisor_monthly_reports"("supervisorId");

-- CreateIndex
CREATE INDEX "supervisor_monthly_reports_studentId_monthNumber_idx" ON "supervisor_monthly_reports"("studentId", "monthNumber");

-- CreateIndex
CREATE INDEX "supervisor_monthly_reports_status_idx" ON "supervisor_monthly_reports"("status");

-- CreateIndex
CREATE UNIQUE INDEX "supervisor_monthly_reports_placementId_monthNumber_key" ON "supervisor_monthly_reports"("placementId", "monthNumber");

-- AddForeignKey
ALTER TABLE "supervisor_monthly_reports" ADD CONSTRAINT "supervisor_monthly_reports_placementId_fkey" FOREIGN KEY ("placementId") REFERENCES "placements"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "supervisor_monthly_reports" ADD CONSTRAINT "supervisor_monthly_reports_supervisorId_fkey" FOREIGN KEY ("supervisorId") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "supervisor_monthly_reports" ADD CONSTRAINT "supervisor_monthly_reports_studentId_fkey" FOREIGN KEY ("studentId") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
