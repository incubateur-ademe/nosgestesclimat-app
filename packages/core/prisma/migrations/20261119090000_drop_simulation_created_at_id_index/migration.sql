-- One statement per file on purpose: Prisma sends a migration file as a single
-- query, and PostgreSQL runs a multi-statement query in one implicit
-- transaction block, where every CONCURRENTLY command is refused with error
-- 25001. 20261118120000 only works for the same reason.
--
-- The index is partial on `progression`, which 20261119100000 later drops: it
-- has to be rebuilt on `status` before the materialized view is rebuilt, so the
-- refresh does not scan every completed simulation ever stored.
DROP INDEX CONCURRENTLY IF EXISTS "ngc"."Simulation_createdAt_id_idx";
