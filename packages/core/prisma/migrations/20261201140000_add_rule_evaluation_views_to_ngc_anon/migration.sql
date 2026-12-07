-- Rule evaluations, read from the anon schema so the warehouse role does not
-- need access to ngc. A rule name, its title and its description are model
-- content, identical for every user: no column is derived from personal data,
-- so nothing is redacted here.

-- CreateView Rule
CREATE OR REPLACE VIEW "ngc_anon"."Rule" AS
SELECT
    "id",
    "name",
    "public",
    "appliesToWaterMetric",
    "title",
    "description"
FROM "ngc"."Rule";

-- CreateView RuleEvaluation
CREATE OR REPLACE VIEW "ngc_anon"."RuleEvaluation" AS
SELECT
    "simulationId",
    "ruleId",
    "applicable",
    "valueNumber",
    "valueBoolean",
    "valueString",
    "createdAt"
FROM "ngc"."RuleEvaluation";

-- CreateView RuleEvaluationMissingVariable
CREATE OR REPLACE VIEW "ngc_anon"."RuleEvaluationMissingVariable" AS
SELECT
    "simulationId",
    "ruleId",
    "missingRuleId",
    "weight"
FROM "ngc"."RuleEvaluationMissingVariable";
