-- Rebuilt as a full index in the next migration: CONCURRENTLY cannot run in
-- the implicit transaction block of a multi-statement migration.
DROP INDEX CONCURRENTLY IF EXISTS "ngc"."Simulation_createdAt_id_idx";
