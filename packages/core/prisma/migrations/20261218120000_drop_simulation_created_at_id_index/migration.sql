-- 20261201121000 created this index partial on `full_result_seen`; it is rebuilt
-- for every completed status. CONCURRENTLY cannot run in the implicit
-- transaction block of a multi-statement migration, so the next file recreates.
DROP INDEX CONCURRENTLY IF EXISTS "ngc"."Simulation_createdAt_id_idx";
