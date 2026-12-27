-- The ActionAssessment model was removed from the schema in
-- 20261211130000_read_action_assessments_from_rule_evaluations, which left the
-- table in place. Action assessments are now read from rule evaluations
-- instead of being stored, so the table is no longer needed.

-- DropTable
DROP TABLE "ngc"."ActionAssessment";
