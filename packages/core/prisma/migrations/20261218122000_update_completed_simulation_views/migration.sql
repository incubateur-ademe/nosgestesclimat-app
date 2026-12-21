-- Adding completed statuses changes what the progression views and the event
-- computation count. The views are replaced below; the materialized view cannot
-- be replaced in place, so it is rebuilt under a temporary name and swapped.
DROP MATERIALIZED VIEW IF EXISTS "ngc"."event_computation_next";

CREATE MATERIALIZED VIEW "ngc"."event_computation_next" AS
WITH sims AS MATERIALIZED (
    SELECT
        e."id" AS "eventId",
        s."id" AS "simulationId"
    FROM "ngc"."Event" e
    LEFT JOIN LATERAL (
        SELECT s."id"
        FROM "ngc"."Simulation" s
        WHERE s."status" IN (
            'major_questions_result_seen',
            'answering_minor_questions',
            'full_result_seen'
        )
          AND s."createdAt" >= e."startDate"
          AND s."createdAt" <= e."endDate"
        -- Keep the planner from flattening the window into a post-join filter.
        OFFSET 0
    ) s ON TRUE
)
SELECT
    "eventId",
    NULL::TEXT AS "organisationId",
    COUNT("simulationId")::INTEGER AS "simulationsCount"
FROM sims
GROUP BY "eventId"

UNION ALL

SELECT
    sims."eventId",
    p."organisationId",
    COUNT(DISTINCT sims."simulationId")::INTEGER AS "simulationsCount"
FROM sims
INNER JOIN "ngc"."SimulationPoll" sp ON sp."simulationId" = sims."simulationId"
INNER JOIN "ngc"."Poll" p ON p."id" = sp."pollId"
WHERE p."organisationId" IS NOT NULL
GROUP BY sims."eventId", p."organisationId";

CREATE UNIQUE INDEX "event_computation_next_eventId_organisationId_key"
  ON "ngc"."event_computation_next" ("eventId", "organisationId");

BEGIN;

CREATE OR REPLACE VIEW "ngc_anon"."Simulation" AS
SELECT
    "id",
    "date",
    CASE
        WHEN "status" IN (
            'major_questions_result_seen',
            'answering_minor_questions',
            'full_result_seen'
        ) THEN 1::REAL
        WHEN "status" = 'not_started' THEN 0::REAL
        ELSE 0.5::REAL
    END AS "progression",
    "model",
    "computedResults",
    "actionChoices",
    "situation",
    "foldedSteps",
    "userId",
    "createdAt",
    "updatedAt",
    "status"
FROM "ngc"."Simulation";

CREATE OR REPLACE VIEW "ngc"."ComputedResultsView" AS
SELECT id,
    date,
    CASE
        WHEN "status" IN (
            'major_questions_result_seen',
            'answering_minor_questions',
            'full_result_seen'
        ) THEN 1::REAL
        WHEN "status" = 'not_started' THEN 0::REAL
        ELSE 0.5::REAL
    END AS "progression",
    "createdAt",
    "updatedAt",
    cast ("computedResults"->'carbone'->>'bilan' as float) as bilanCarbone,
    cast ("computedResults"->'carbone'->'categories'->>'transport' as float) as transportCarbone,
    cast ("computedResults"->'carbone'->'categories'->>'alimentation' as float) as alimentationCarbone,
    cast ("computedResults"->'carbone'->'categories'->>'logement' as float) as logementCarbone,
    cast ("computedResults"->'carbone'->'categories'->>'divers' as float) as diversCarbone,
    cast ("computedResults"->'eau'->>'bilan' as float) / 365 as bilanEauJour,
    cast ("computedResults"->'eau'->'categories'->>'transport' as float) / 365 as transportEauJour,
    cast ("computedResults"->'eau'->'categories'->>'alimentation' as float) / 365 as alimentationEauJour,
    cast ("computedResults"->'eau'->'categories'->>'logement' as float) / 365 as logementEauJour,
    cast ("computedResults"->'eau'->'categories'->>'divers' as float) / 365 as diversEauJour,
    "status"
FROM ngc."Simulation";

DROP VIEW "ngc_anon"."event_computation";
DROP MATERIALIZED VIEW "ngc"."event_computation";
ALTER MATERIALIZED VIEW "ngc"."event_computation_next" RENAME TO "event_computation";
ALTER INDEX "ngc"."event_computation_next_eventId_organisationId_key"
  RENAME TO "event_computation_eventId_organisationId_key";

CREATE VIEW "ngc_anon"."event_computation" AS
SELECT
    "eventId",
    "organisationId",
    "simulationsCount"
FROM "ngc"."event_computation";

COMMIT;
