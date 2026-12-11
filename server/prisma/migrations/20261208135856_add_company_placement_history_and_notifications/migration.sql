-- AlterTable
ALTER TABLE "direct_messages" ADD COLUMN     "attachmentName" TEXT,
ADD COLUMN     "attachmentSize" INTEGER,
ADD COLUMN     "attachmentType" TEXT,
ADD COLUMN     "attachmentUrl" TEXT,
ADD COLUMN     "deletedForAllAt" TIMESTAMP(3),
ADD COLUMN     "deletedForUserIds" TEXT[] DEFAULT ARRAY[]::TEXT[],
ADD COLUMN     "editedAt" TIMESTAMP(3),
ADD COLUMN     "forwardedFromId" TEXT,
ADD COLUMN     "replyToId" TEXT;

-- CreateTable
CREATE TABLE "placement_histories" (
    "id" TEXT NOT NULL,
    "placementId" TEXT NOT NULL,
    "companyId" TEXT NOT NULL,
    "actorId" TEXT,
    "eventType" TEXT NOT NULL,
    "previousStatus" "PlacementStatus",
    "newStatus" "PlacementStatus" NOT NULL,
    "assignedTechnicalArea" TEXT,
    "note" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "placement_histories_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "company_placement_notifications" (
    "id" TEXT NOT NULL,
    "companyId" TEXT NOT NULL,
    "placementId" TEXT NOT NULL,
    "studentId" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "message" TEXT NOT NULL,
    "academicYear" TEXT NOT NULL,
    "assignedTechnicalArea" TEXT,
    "isRead" BOOLEAN NOT NULL DEFAULT false,
    "readAt" TIMESTAMP(3),
    "readById" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "company_placement_notifications_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "placement_histories_placementId_createdAt_idx" ON "placement_histories"("placementId", "createdAt");

-- CreateIndex
CREATE INDEX "placement_histories_companyId_createdAt_idx" ON "placement_histories"("companyId", "createdAt");

-- CreateIndex
CREATE UNIQUE INDEX "company_placement_notifications_placementId_key" ON "company_placement_notifications"("placementId");

-- CreateIndex
CREATE INDEX "company_placement_notifications_companyId_isRead_createdAt_idx" ON "company_placement_notifications"("companyId", "isRead", "createdAt");

-- CreateIndex
CREATE INDEX "company_placement_notifications_studentId_idx" ON "company_placement_notifications"("studentId");

-- AddForeignKey
ALTER TABLE "direct_messages" ADD CONSTRAINT "direct_messages_replyToId_fkey" FOREIGN KEY ("replyToId") REFERENCES "direct_messages"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "placement_histories" ADD CONSTRAINT "placement_histories_placementId_fkey" FOREIGN KEY ("placementId") REFERENCES "placements"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "placement_histories" ADD CONSTRAINT "placement_histories_companyId_fkey" FOREIGN KEY ("companyId") REFERENCES "companies"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "placement_histories" ADD CONSTRAINT "placement_histories_actorId_fkey" FOREIGN KEY ("actorId") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "company_placement_notifications" ADD CONSTRAINT "company_placement_notifications_companyId_fkey" FOREIGN KEY ("companyId") REFERENCES "companies"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "company_placement_notifications" ADD CONSTRAINT "company_placement_notifications_placementId_fkey" FOREIGN KEY ("placementId") REFERENCES "placements"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "company_placement_notifications" ADD CONSTRAINT "company_placement_notifications_studentId_fkey" FOREIGN KEY ("studentId") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "company_placement_notifications" ADD CONSTRAINT "company_placement_notifications_readById_fkey" FOREIGN KEY ("readById") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;
