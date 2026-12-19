ALTER TABLE "users"
ADD COLUMN "name" TEXT,
ADD COLUMN "identifier" TEXT;

UPDATE "users" AS u
SET
  "name" = COALESCE(
    (
      SELECT NULLIF(
        BTRIM(CONCAT_WS(' ', sp."firstName", sp."middleName", sp."lastName")),
        ''
      )
      FROM "student_profiles" AS sp
      WHERE sp."userId" = u."id"
    ),
    (
      SELECT NULLIF(
        BTRIM(CONCAT_WS(' ', mp."title"::TEXT, mp."firstName", mp."middleName", mp."lastName")),
        ''
      )
      FROM "mentor_profiles" AS mp
      WHERE mp."userId" = u."id"
    ),
    NULLIF(SPLIT_PART(u."email", '@', 1), '')
  ),
  "identifier" = COALESCE(
    (
      SELECT NULLIF(sp."studentId", '')
      FROM "student_profiles" AS sp
      WHERE sp."userId" = u."id"
    ),
    'LEGACY-' || u."id"
  );

ALTER TABLE "users"
ALTER COLUMN "name" SET NOT NULL,
ALTER COLUMN "identifier" SET NOT NULL;

CREATE UNIQUE INDEX "users_identifier_key" ON "users"("identifier");
