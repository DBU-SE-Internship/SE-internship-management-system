CREATE TYPE "InternshipType" AS ENUM ('ACADEMIC', 'PAID');

ALTER TABLE "company_capacities"
ADD COLUMN "internshipType" "InternshipType" NOT NULL DEFAULT 'ACADEMIC',
ADD COLUMN "availablePositions" TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[],
ADD COLUMN "maleCapacity" INTEGER,
ADD COLUMN "femaleCapacity" INTEGER,
ADD COLUMN "minimumGpa" DOUBLE PRECISION,
ADD COLUMN "requiredSkills" TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[];
