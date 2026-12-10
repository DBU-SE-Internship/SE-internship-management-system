-- CreateTable
CREATE TABLE "departmental_grades" (
    "id" TEXT NOT NULL,
    "placementId" TEXT NOT NULL,
    "studentId" TEXT NOT NULL,
    "supervisorScore" DOUBLE PRECISION,
    "supervisorMaxScore" DOUBLE PRECISION,
    "mentorScore" DOUBLE PRECISION,
    "mentorMaxScore" DOUBLE PRECISION,
    "defenseScore" DOUBLE PRECISION,
    "defenseMaxScore" DOUBLE PRECISION,
    "totalScore" DOUBLE PRECISION NOT NULL,
    "totalMaxScore" DOUBLE PRECISION NOT NULL DEFAULT 100,
    "letterGrade" TEXT,
    "remarks" TEXT,
    "isPublished" BOOLEAN NOT NULL DEFAULT false,
    "publishedAt" TIMESTAMP(3),
    "publishedById" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "departmental_grades_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "departmental_grades_placementId_key" ON "departmental_grades"("placementId");

-- CreateIndex
CREATE INDEX "departmental_grades_studentId_isPublished_idx" ON "departmental_grades"("studentId", "isPublished");

-- CreateIndex
CREATE INDEX "departmental_grades_publishedById_idx" ON "departmental_grades"("publishedById");

-- AddForeignKey
ALTER TABLE "departmental_grades" ADD CONSTRAINT "departmental_grades_placementId_fkey" FOREIGN KEY ("placementId") REFERENCES "placements"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "departmental_grades" ADD CONSTRAINT "departmental_grades_studentId_fkey" FOREIGN KEY ("studentId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "departmental_grades" ADD CONSTRAINT "departmental_grades_publishedById_fkey" FOREIGN KEY ("publishedById") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;
