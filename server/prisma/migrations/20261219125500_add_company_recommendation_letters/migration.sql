-- CreateTable
CREATE TABLE "company_recommendation_templates" (
    "id" TEXT NOT NULL,
    "companyId" TEXT NOT NULL,
    "templateFilePath" TEXT,
    "templateFileName" TEXT,
    "templateMimeType" TEXT,
    "logoFilePath" TEXT,
    "logoFileName" TEXT,
    "logoMimeType" TEXT,
    "signatureFilePath" TEXT,
    "signatureFileName" TEXT,
    "signatureMimeType" TEXT,
    "signerName" TEXT,
    "signerTitle" TEXT,
    "defaultRecommendation" TEXT NOT NULL DEFAULT '',
    "fieldLayout" JSONB NOT NULL,
    "updatedById" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "company_recommendation_templates_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "issued_recommendation_letters" (
    "id" TEXT NOT NULL,
    "placementId" TEXT NOT NULL,
    "companyId" TEXT NOT NULL,
    "studentId" TEXT NOT NULL,
    "issuedById" TEXT NOT NULL,
    "studentName" TEXT NOT NULL,
    "studentIdentifier" TEXT,
    "companyName" TEXT NOT NULL,
    "internshipDetails" TEXT NOT NULL,
    "performanceSummary" TEXT NOT NULL,
    "recommendationStatement" TEXT NOT NULL,
    "issueDateText" TEXT NOT NULL,
    "signerName" TEXT,
    "signerTitle" TEXT,
    "templateFilePath" TEXT,
    "templateFileName" TEXT,
    "templateMimeType" TEXT,
    "logoFilePath" TEXT,
    "logoMimeType" TEXT,
    "signatureFilePath" TEXT,
    "signatureMimeType" TEXT,
    "renderedPdfFilePath" TEXT,
    "fieldLayout" JSONB NOT NULL,
    "issuedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "issued_recommendation_letters_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "company_recommendation_templates_companyId_key" ON "company_recommendation_templates"("companyId");

-- CreateIndex
CREATE UNIQUE INDEX "issued_recommendation_letters_placementId_key" ON "issued_recommendation_letters"("placementId");

-- CreateIndex
CREATE INDEX "issued_recommendation_letters_companyId_issuedAt_idx" ON "issued_recommendation_letters"("companyId", "issuedAt");

-- CreateIndex
CREATE INDEX "issued_recommendation_letters_studentId_issuedAt_idx" ON "issued_recommendation_letters"("studentId", "issuedAt");

-- AddForeignKey
ALTER TABLE "company_recommendation_templates" ADD CONSTRAINT "company_recommendation_templates_companyId_fkey" FOREIGN KEY ("companyId") REFERENCES "companies"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "company_recommendation_templates" ADD CONSTRAINT "company_recommendation_templates_updatedById_fkey" FOREIGN KEY ("updatedById") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "issued_recommendation_letters" ADD CONSTRAINT "issued_recommendation_letters_placementId_fkey" FOREIGN KEY ("placementId") REFERENCES "placements"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "issued_recommendation_letters" ADD CONSTRAINT "issued_recommendation_letters_companyId_fkey" FOREIGN KEY ("companyId") REFERENCES "companies"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "issued_recommendation_letters" ADD CONSTRAINT "issued_recommendation_letters_studentId_fkey" FOREIGN KEY ("studentId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "issued_recommendation_letters" ADD CONSTRAINT "issued_recommendation_letters_issuedById_fkey" FOREIGN KEY ("issuedById") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
