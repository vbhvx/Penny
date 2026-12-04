-- AlterTable
ALTER TABLE "users" ADD COLUMN "onboardedAt" TIMESTAMP(3);

-- Accounts that existed before onboarding skip it.
UPDATE "users" SET "onboardedAt" = "createdAt";
