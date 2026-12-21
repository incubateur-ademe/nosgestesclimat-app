-- Rebuild of the index dropped by the previous migration, matching every
-- completed status so the event computation keeps its index-only scan.
CREATE INDEX CONCURRENTLY "Simulation_createdAt_id_idx"
  ON "ngc"."Simulation" ("createdAt", "id")
  WHERE "status" IN (
    'major_questions_result_seen',
    'answering_minor_questions',
    'full_result_seen'
  );
