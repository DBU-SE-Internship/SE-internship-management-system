-- AlterTable
ALTER TABLE "supervisor_evaluations" ADD COLUMN     "attendanceWeight" DOUBLE PRECISION NOT NULL DEFAULT 10,
ADD COLUMN     "dailyContributionsWeight" DOUBLE PRECISION NOT NULL DEFAULT 40,
ADD COLUMN     "finalProjectScore" DOUBLE PRECISION,
ADD COLUMN     "finalProjectWeight" DOUBLE PRECISION NOT NULL DEFAULT 50;
