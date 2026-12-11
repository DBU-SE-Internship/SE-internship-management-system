-- CreateEnum
CREATE TYPE "SupervisorServiceStatus" AS ENUM ('ACTIVE', 'INACTIVE');

-- CreateTable
CREATE TABLE "industry_supervisor_profiles" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "companyId" TEXT NOT NULL,
    "fullName" TEXT NOT NULL,
    "corporateEmail" TEXT NOT NULL,
    "technicalPosition" TEXT NOT NULL,
    "department" TEXT NOT NULL,
    "serviceStatus" "SupervisorServiceStatus" NOT NULL DEFAULT 'ACTIVE',
    "deactivatedAt" TIMESTAMP(3),
    "reactivatedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "industry_supervisor_profiles_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "industry_supervisor_profiles_userId_key" ON "industry_supervisor_profiles"("userId");

-- CreateIndex
CREATE INDEX "industry_supervisor_profiles_companyId_serviceStatus_idx" ON "industry_supervisor_profiles"("companyId", "serviceStatus");

-- CreateIndex
CREATE INDEX "industry_supervisor_profiles_corporateEmail_idx" ON "industry_supervisor_profiles"("corporateEmail");

-- AddForeignKey
ALTER TABLE "industry_supervisor_profiles" ADD CONSTRAINT "industry_supervisor_profiles_userId_fkey" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "industry_supervisor_profiles" ADD CONSTRAINT "industry_supervisor_profiles_companyId_fkey" FOREIGN KEY ("companyId") REFERENCES "companies"("id") ON DELETE CASCADE ON UPDATE CASCADE;
