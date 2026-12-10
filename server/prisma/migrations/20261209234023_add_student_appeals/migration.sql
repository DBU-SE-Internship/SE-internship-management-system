-- CreateEnum
CREATE TYPE "AppealCategory" AS ENUM ('PLACEMENT', 'EVALUATION', 'ATTENDANCE', 'OTHER');

-- CreateEnum
CREATE TYPE "AppealStatus" AS ENUM ('OPEN', 'UNDER_REVIEW', 'RESOLVED', 'DISMISSED');

-- CreateTable
CREATE TABLE "appeals" (
    "id" TEXT NOT NULL,
    "studentId" TEXT NOT NULL,
    "category" "AppealCategory" NOT NULL,
    "subject" TEXT NOT NULL,
    "description" TEXT NOT NULL,
    "evidenceUrl" TEXT,
    "evidenceFileName" TEXT,
    "evidenceMimeType" TEXT,
    "evidenceSizeBytes" INTEGER,
    "status" "AppealStatus" NOT NULL DEFAULT 'OPEN',
    "resolutionNote" TEXT,
    "reviewedById" TEXT,
    "resolvedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "appeals_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "appeal_evidence_files" (
    "id" TEXT NOT NULL,
    "studentId" TEXT NOT NULL,
    "originalName" TEXT NOT NULL,
    "mimeType" TEXT NOT NULL,
    "sizeBytes" INTEGER NOT NULL,
    "content" BYTEA NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "appeal_evidence_files_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "appeals_studentId_status_idx" ON "appeals"("studentId", "status");

-- CreateIndex
CREATE INDEX "appeals_category_status_idx" ON "appeals"("category", "status");

-- CreateIndex
CREATE INDEX "appeals_reviewedById_idx" ON "appeals"("reviewedById");

-- CreateIndex
CREATE INDEX "appeal_evidence_files_studentId_idx" ON "appeal_evidence_files"("studentId");

-- AddForeignKey
ALTER TABLE "appeals" ADD CONSTRAINT "appeals_studentId_fkey" FOREIGN KEY ("studentId") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "appeals" ADD CONSTRAINT "appeals_reviewedById_fkey" FOREIGN KEY ("reviewedById") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "appeal_evidence_files" ADD CONSTRAINT "appeal_evidence_files_studentId_fkey" FOREIGN KEY ("studentId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;
