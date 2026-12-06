-- AlterTable
ALTER TABLE "mentor_profiles" ADD COLUMN     "capacityEnabled" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "maximumStudents" INTEGER;
