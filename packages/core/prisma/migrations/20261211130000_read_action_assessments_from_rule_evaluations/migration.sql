-- An action assessment is no longer stored: it is read from the evaluation of
-- the action's rule. The "ActionAssessment" table is left in place (its model
-- is removed from the schema); drop it manually when its data is no longer
-- needed.
--
-- An action is now linked to its rule by its Rule row only: the model's
-- `meta.id` column goes away, and the Rule row link becomes the required
-- `ruleId`. Every action must be linked first (the Notion sync sets the link
-- from the rule name), or making the column required fails.

BEGIN;

-- AlterTable
ALTER TABLE "ngc"."Action" DROP COLUMN "ruleId";
ALTER TABLE "ngc"."Action" RENAME COLUMN "ruleIdV2" TO "ruleId";
ALTER TABLE "ngc"."Action" ALTER COLUMN "ruleId" SET NOT NULL;

-- RenameForeignKey
ALTER TABLE "ngc"."Action" RENAME CONSTRAINT "Action_ruleIdV2_fkey" TO "Action_ruleId_fkey";

COMMIT;
