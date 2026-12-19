-- AlterEnum
BEGIN;
CREATE TYPE "ReportType_new" AS ENUM ('WEEKLY', 'FINAL');
ALTER TABLE "reports" ALTER COLUMN "reportType" TYPE "ReportType_new" USING ("reportType"::text::"ReportType_new");
ALTER TYPE "ReportType" RENAME TO "ReportType_old";
ALTER TYPE "ReportType_new" RENAME TO "ReportType";
DROP TYPE "ReportType_old";
COMMIT;
