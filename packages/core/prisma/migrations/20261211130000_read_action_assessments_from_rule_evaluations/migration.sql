-- An action assessment is no longer stored: it is read from the evaluation of
-- the action's rule. Run the action assessments backfill
-- (apps/server/scripts/backfill-action-assessments-20261211.ts) beforehand, or
-- the assessments it copies are lost.
--
-- An action is now linked to its rule by its Rule row only: the model's
-- `meta.id` column goes away, and the Rule row link becomes the required
-- `ruleId`. Every action must be linked first (the Notion sync sets the link
-- from the rule name), or making the column required fails.

-- Destructive and irreversible: take a backup, and make sure the code reading
-- action assessments from rule evaluations is live before applying. Instances
-- still running the previous code fail their action reads until replaced.
DROP TABLE "ngc"."ActionAssessment";

-- AlterTable
ALTER TABLE "ngc"."Action" DROP COLUMN "ruleId";
ALTER TABLE "ngc"."Action" RENAME COLUMN "ruleIdV2" TO "ruleId";
ALTER TABLE "ngc"."Action" ALTER COLUMN "ruleId" SET NOT NULL;

-- RenameForeignKey
ALTER TABLE "ngc"."Action" RENAME CONSTRAINT "Action_ruleIdV2_fkey" TO "Action_ruleId_fkey";
