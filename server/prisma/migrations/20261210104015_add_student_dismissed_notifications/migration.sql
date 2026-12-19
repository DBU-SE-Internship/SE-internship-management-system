-- CreateTable
CREATE TABLE "student_dismissed_notifications" (
    "id" TEXT NOT NULL,
    "recipientId" TEXT NOT NULL,
    "entityType" TEXT NOT NULL,
    "entityId" TEXT NOT NULL,
    "dismissedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "student_dismissed_notifications_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "student_dismissed_notifications_recipientId_idx" ON "student_dismissed_notifications"("recipientId");

-- CreateIndex
CREATE UNIQUE INDEX "student_dismissed_notifications_recipientId_entityType_enti_key" ON "student_dismissed_notifications"("recipientId", "entityType", "entityId");

-- AddForeignKey
ALTER TABLE "student_dismissed_notifications" ADD CONSTRAINT "student_dismissed_notifications_recipientId_fkey" FOREIGN KEY ("recipientId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;
