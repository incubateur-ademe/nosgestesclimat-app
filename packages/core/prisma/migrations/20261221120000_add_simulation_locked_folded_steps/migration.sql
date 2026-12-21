-- AlterTable
ALTER TABLE "ngc"."Simulation" ADD COLUMN IF NOT EXISTS "lockedFoldedSteps" TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[];
