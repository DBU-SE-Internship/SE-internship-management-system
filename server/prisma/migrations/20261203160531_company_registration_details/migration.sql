ALTER TABLE "companies"
ADD COLUMN "tinNumber" TEXT,
ADD COLUMN "city" TEXT,
ADD COLUMN "region" TEXT,
ADD COLUMN "website" TEXT;

ALTER TABLE "companies"
ALTER COLUMN "contactEmail" DROP NOT NULL;

CREATE UNIQUE INDEX "companies_tinNumber_key" ON "companies"("tinNumber");
