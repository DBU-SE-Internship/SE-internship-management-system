CREATE TYPE "StudentMentorAssignmentStatus" AS ENUM ('ACTIVE', 'ENDED');

CREATE TABLE "student_mentor_assignments" (
    "id" TEXT NOT NULL,
    "studentId" TEXT NOT NULL,
    "mentorId" TEXT NOT NULL,
    "assignedById" TEXT NOT NULL,
    "status" "StudentMentorAssignmentStatus" NOT NULL DEFAULT 'ACTIVE',
    "assignedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "endedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "student_mentor_assignments_pkey" PRIMARY KEY ("id")
);

WITH ranked_placements AS (
    SELECT
        p."id" AS "placementId",
        p."studentId",
        p."mentorId",
        p."assignedById",
        p."status"::TEXT AS "placementStatus",
        p."createdAt",
        p."updatedAt",
        ROW_NUMBER() OVER (
            PARTITION BY p."studentId"
            ORDER BY
                CASE WHEN p."status" IN ('ASSIGNED', 'ACTIVE') THEN 0 ELSE 1 END,
                p."updatedAt" DESC,
                p."createdAt" DESC,
                p."id" DESC
        ) AS "assignmentRank"
    FROM "placements" p
    INNER JOIN "users" s
        ON s."id" = p."studentId"
        AND s."role" = 'STUDENT'
        AND s."portalType" = 'INSIDER'
    INNER JOIN "student_profiles" sp ON sp."userId" = s."id"
    INNER JOIN "users" m
        ON m."id" = p."mentorId"
        AND m."role" = 'MENTOR'
        AND m."portalType" = 'INSIDER'
    INNER JOIN "mentor_profiles" mp ON mp."userId" = m."id"
    WHERE p."mentorId" IS NOT NULL
)
INSERT INTO "student_mentor_assignments" (
    "id",
    "studentId",
    "mentorId",
    "assignedById",
    "status",
    "assignedAt",
    "endedAt",
    "createdAt",
    "updatedAt"
)
SELECT
    'legacy-placement-' || "placementId",
    "studentId",
    "mentorId",
    "assignedById",
    CASE
        WHEN "placementStatus" IN ('ASSIGNED', 'ACTIVE') AND "assignmentRank" = 1
            THEN 'ACTIVE'::"StudentMentorAssignmentStatus"
        ELSE 'ENDED'::"StudentMentorAssignmentStatus"
    END,
    "createdAt",
    CASE
        WHEN "placementStatus" IN ('ASSIGNED', 'ACTIVE') AND "assignmentRank" = 1
            THEN NULL
        ELSE "updatedAt"
    END,
    "createdAt",
    "updatedAt"
FROM ranked_placements;

CREATE INDEX "student_mentor_assignments_studentId_status_idx"
    ON "student_mentor_assignments"("studentId", "status");
CREATE INDEX "student_mentor_assignments_mentorId_status_idx"
    ON "student_mentor_assignments"("mentorId", "status");
CREATE INDEX "student_mentor_assignments_assignedById_idx"
    ON "student_mentor_assignments"("assignedById");
CREATE UNIQUE INDEX "student_mentor_assignments_one_active_per_student_key"
    ON "student_mentor_assignments"("studentId")
    WHERE "status" = 'ACTIVE';

ALTER TABLE "student_mentor_assignments"
    ADD CONSTRAINT "student_mentor_assignments_studentId_fkey"
    FOREIGN KEY ("studentId") REFERENCES "users"("id")
    ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "student_mentor_assignments"
    ADD CONSTRAINT "student_mentor_assignments_mentorId_fkey"
    FOREIGN KEY ("mentorId") REFERENCES "users"("id")
    ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "student_mentor_assignments"
    ADD CONSTRAINT "student_mentor_assignments_assignedById_fkey"
    FOREIGN KEY ("assignedById") REFERENCES "users"("id")
    ON DELETE RESTRICT ON UPDATE CASCADE;
