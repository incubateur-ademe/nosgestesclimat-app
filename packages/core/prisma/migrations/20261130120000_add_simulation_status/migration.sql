-- CreateEnum
-- Idempotent: this migration may run on a database where the type and column
-- already exist. The values match the enum declared in ngc.prisma: `status` is
-- the only lifecycle information stored, so the intermediate states the
-- progression used to encode are no longer distinct.
DO $$ BEGIN
  CREATE TYPE "ngc"."SimulationStatus" AS ENUM ('not_started', 'answering_major_questions', 'full_result_seen');
EXCEPTION
  WHEN duplicate_object THEN NULL;
END $$;

-- AlterTable
ALTER TABLE "ngc"."Simulation" ADD COLUMN IF NOT EXISTS "status" "ngc"."SimulationStatus" NOT NULL DEFAULT 'not_started';

-- The status backfill is a separate batched script
-- (apps/server/scripts/NGC-4123-20261130.ts); the DEFAULT stays until a later
-- migration drops it once the backfill has run.
