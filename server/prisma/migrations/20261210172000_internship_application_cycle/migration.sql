CREATE TABLE "internship_application_cycle_settings" (
    "id" TEXT NOT NULL DEFAULT 'global',
    "isOpen" BOOLEAN NOT NULL DEFAULT false,
    "eligibleBatches" TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[],
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "internship_application_cycle_settings_pkey" PRIMARY KEY ("id")
);

INSERT INTO "internship_application_cycle_settings"
    ("id", "isOpen", "eligibleBatches", "createdAt", "updatedAt")
VALUES
    ('global', false, ARRAY[]::TEXT[], CURRENT_TIMESTAMP, CURRENT_TIMESTAMP);
