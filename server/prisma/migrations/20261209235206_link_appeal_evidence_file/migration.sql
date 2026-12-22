-- AlterTable
ALTER TABLE "appeals" ADD COLUMN     "evidenceFileId" TEXT;

-- CreateIndex
CREATE INDEX "appeals_evidenceFileId_idx" ON "appeals"("evidenceFileId");

-- AddForeignKey
ALTER TABLE "appeals" ADD CONSTRAINT "appeals_evidenceFileId_fkey" FOREIGN KEY ("evidenceFileId") REFERENCES "appeal_evidence_files"("id") ON DELETE SET NULL ON UPDATE CASCADE;
