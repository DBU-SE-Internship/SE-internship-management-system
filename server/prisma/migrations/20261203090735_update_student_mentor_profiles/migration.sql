/*
  Warnings:

  - You are about to drop the column `academicYear` on the `student_profiles` table. All the data in the column will be lost.
  - You are about to drop the column `cgpa` on the `student_profiles` table. All the data in the column will be lost.
  - You are about to drop the column `isEligible` on the `student_profiles` table. All the data in the column will be lost.
  - You are about to drop the column `identifier` on the `users` table. All the data in the column will be lost.
  - You are about to drop the column `name` on the `users` table. All the data in the column will be lost.
  - A unique constraint covering the columns `[studentId]` on the table `student_profiles` will be added. If there are existing duplicate values, this will fail.
  - Added the required column `department` to the `student_profiles` table without a default value. This is not possible if the table is not empty.
  - Added the required column `firstName` to the `student_profiles` table without a default value. This is not possible if the table is not empty.
  - Added the required column `lastName` to the `student_profiles` table without a default value. This is not possible if the table is not empty.
  - Added the required column `program` to the `student_profiles` table without a default value. This is not possible if the table is not empty.
  - Added the required column `studentId` to the `student_profiles` table without a default value. This is not possible if the table is not empty.

*/
-- CreateEnum
CREATE TYPE "Gender" AS ENUM ('MALE', 'FEMALE');

-- CreateEnum
CREATE TYPE "Department" AS ENUM ('SE', 'CS', 'DS', 'IS', 'IT');

-- CreateEnum
CREATE TYPE "Program" AS ENUM ('REGULAR', 'EXTENSION');

-- CreateEnum
CREATE TYPE "EnrollmentStatus" AS ENUM ('ACTIVE', 'INACTIVE', 'GRADUATED', 'SUSPENDED', 'WITHDRAWN');

-- CreateEnum
CREATE TYPE "AcademicTitle" AS ENUM ('Dr', 'Prof', 'Mr', 'Ms', 'Mrs');

-- DropIndex
DROP INDEX "users_identifier_key";

-- AlterTable
ALTER TABLE "student_profiles" DROP COLUMN "academicYear",
DROP COLUMN "cgpa",
DROP COLUMN "isEligible",
ADD COLUMN     "department" "Department" NOT NULL,
ADD COLUMN     "enrollmentStatus" "EnrollmentStatus" NOT NULL DEFAULT 'ACTIVE',
ADD COLUMN     "firstName" TEXT NOT NULL,
ADD COLUMN     "gender" "Gender",
ADD COLUMN     "lastName" TEXT NOT NULL,
ADD COLUMN     "middleName" TEXT,
ADD COLUMN     "program" "Program" NOT NULL,
ADD COLUMN     "studentId" TEXT NOT NULL;

-- AlterTable
ALTER TABLE "users" DROP COLUMN "identifier",
DROP COLUMN "name";

-- CreateTable
CREATE TABLE "mentor_profiles" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "title" "AcademicTitle" NOT NULL,
    "firstName" TEXT NOT NULL,
    "middleName" TEXT,
    "lastName" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "mentor_profiles_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "mentor_profiles_userId_key" ON "mentor_profiles"("userId");

-- CreateIndex
CREATE UNIQUE INDEX "student_profiles_studentId_key" ON "student_profiles"("studentId");

-- CreateIndex
CREATE INDEX "student_profiles_studentId_idx" ON "student_profiles"("studentId");

-- CreateIndex
CREATE INDEX "student_profiles_department_idx" ON "student_profiles"("department");

-- CreateIndex
CREATE INDEX "student_profiles_enrollmentStatus_idx" ON "student_profiles"("enrollmentStatus");

-- AddForeignKey
ALTER TABLE "mentor_profiles" ADD CONSTRAINT "mentor_profiles_userId_fkey" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;
