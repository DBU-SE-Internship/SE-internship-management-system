ALTER TABLE "placements" ADD COLUMN "capacityId" TEXT;

UPDATE "placements" AS placement
SET "capacityId" = application."capacityId"
FROM "internship_applications" AS application
WHERE placement."applicationId" = application."id"
  AND placement."capacityId" IS NULL;

UPDATE "placements" AS placement
SET "capacityId" = capacity."id"
FROM "company_capacities" AS capacity
WHERE placement."capacityId" IS NULL
  AND placement."companyId" = capacity."companyId"
  AND placement."academicYear" = capacity."academicYear"
  AND (
    SELECT COUNT(*)
    FROM "company_capacities" AS matching_capacity
    WHERE matching_capacity."companyId" = placement."companyId"
      AND matching_capacity."academicYear" = placement."academicYear"
  ) = 1;

CREATE INDEX "placements_capacityId_status_idx"
  ON "placements"("capacityId", "status");

ALTER TABLE "placements"
  ADD CONSTRAINT "placements_capacityId_fkey"
  FOREIGN KEY ("capacityId") REFERENCES "company_capacities"("id")
  ON DELETE RESTRICT ON UPDATE CASCADE;

UPDATE "company_capacities" AS capacity
SET "remainingSlots" = GREATEST(
  capacity."totalSlots" - assigned."assignedCount",
  0
)
FROM (
  SELECT "capacityId", COUNT(*)::INTEGER AS "assignedCount"
  FROM "placements"
  WHERE "capacityId" IS NOT NULL
    AND "status" IN ('ASSIGNED', 'ACTIVE')
  GROUP BY "capacityId"
) AS assigned
WHERE capacity."id" = assigned."capacityId";
