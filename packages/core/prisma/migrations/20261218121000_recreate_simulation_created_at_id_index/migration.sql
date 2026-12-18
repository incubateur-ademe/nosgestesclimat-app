-- CONCURRENTLY keeps the rebuild from blocking the writes of running simulations.
CREATE INDEX CONCURRENTLY "Simulation_createdAt_id_idx"
  ON "ngc"."Simulation" ("createdAt", "id");
