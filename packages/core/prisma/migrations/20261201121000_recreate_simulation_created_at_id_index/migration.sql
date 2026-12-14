-- Rebuild of the index dropped by 20261201120000, now partial on `status`
-- instead of `progression`. Kept in a file of its own for the same reason as
-- the drop: CONCURRENTLY cannot run in the implicit transaction block
-- PostgreSQL builds for a multi-statement query.
--
-- CONCURRENTLY as in 20260918111000: the table is written on every autosave,
-- and a plain build takes a SHARE lock that would block those writes for the
-- whole scan.
CREATE INDEX CONCURRENTLY "Simulation_createdAt_id_idx"
  ON "ngc"."Simulation" ("createdAt", "id")
  WHERE "status" = 'full_result_seen';
