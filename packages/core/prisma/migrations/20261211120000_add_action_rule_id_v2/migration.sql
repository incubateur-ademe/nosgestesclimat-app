-- AlterTable
ALTER TABLE "ngc"."Action" ADD COLUMN     "ruleIdV2" INTEGER;

-- AddForeignKey
ALTER TABLE "ngc"."Action" ADD CONSTRAINT "Action_ruleIdV2_fkey" FOREIGN KEY ("ruleIdV2") REFERENCES "ngc"."Rule"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

