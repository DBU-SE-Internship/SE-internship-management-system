-- AlterTable
ALTER TABLE "internship_applications" DROP COLUMN IF EXISTS "certificateFileName",
DROP COLUMN IF EXISTS "certificateUrl",
DROP COLUMN IF EXISTS "coverNote",
DROP COLUMN IF EXISTS "preferredLocation",
DROP COLUMN IF EXISTS "previousExperience",
DROP COLUMN IF EXISTS "resumeFileName",
DROP COLUMN IF EXISTS "resumeUrl",
DROP COLUMN IF EXISTS "skills";
