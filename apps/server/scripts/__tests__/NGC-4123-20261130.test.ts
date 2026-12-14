import { PGlite } from '@electric-sql/pglite'
import { readFile, readdir } from 'node:fs/promises'
import { createRequire } from 'node:module'
import path from 'node:path'
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest'
import {
  backfillSimulationStatus,
  readBackfillOptions,
  type SimulationStatusBackfillClient,
} from '../NGC-4123-20261130.ts'

const require = createRequire(import.meta.url)
const coreMain = require.resolve('@nosgestesclimat/core')
const MIGRATIONS_DIR = path.join(
  path.dirname(coreMain),
  '..',
  'prisma',
  'migrations'
)
const STATUS_MIGRATION = '20261130120000_add_simulation_status'
const INDEX_MIGRATION = '20261130130000_add_simulation_status_index'
// The backfill runs before the progression column is dropped, so the suite
// replays the schema as it stands at that point.
const DROP_PROGRESSION_MIGRATION = '20261201130000_drop_simulation_progression'

const readMigration = async (name: string): Promise<string> => {
  const sql = await readFile(
    path.join(MIGRATIONS_DIR, name, 'migration.sql'),
    'utf8'
  )
  // PGlite holds a single connection and cannot build or drop an index
  // concurrently.
  return sql
    .replaceAll('CREATE INDEX CONCURRENTLY', 'CREATE INDEX')
    .replaceAll('DROP INDEX CONCURRENTLY', 'DROP INDEX')
}

const runMigrations = async (
  pg: PGlite,
  include: (name: string) => boolean
): Promise<void> => {
  const names = (await readdir(MIGRATIONS_DIR))
    .filter((name) => name !== 'migration_lock.toml')
    .filter(include)
    .sort()
  for (const name of names) {
    await pg.exec(await readMigration(name))
  }
}

const clientOf = (pg: PGlite): SimulationStatusBackfillClient => ({
  $queryRawUnsafe: async <T>(query: string): Promise<T> =>
    (await pg.query(query)).rows as T,
  $executeRawUnsafe: async (query: string) =>
    (await pg.exec(query))[0]?.affectedRows ?? 0,
})

const seedSimulations = (progressions: number[]): string => `
  INSERT INTO ngc."Simulation"
    (id, date, progression, "computedResults", situation, "foldedSteps", "createdAt", "updatedAt")
  VALUES ${progressions
    .map(
      (progression) =>
        `(gen_random_uuid(), NOW(), ${progression}, '{}'::jsonb, '{}'::jsonb, ARRAY[]::jsonb[], NOW(), NOW())`
    )
    .join(', ')};
`

const statusCounts = async (pg: PGlite): Promise<Record<string, number>> => {
  const rows = (
    await pg.query<{ status: string; count: number }>(
      `SELECT status, count(*)::int AS count FROM ngc."Simulation" GROUP BY status`
    )
  ).rows
  return Object.fromEntries(rows.map(({ status, count }) => [status, count]))
}

describe('20261116170000_add_simulation_status', () => {
  const pg = new PGlite()

  beforeAll(async () => {
    await runMigrations(pg, (name) => name < STATUS_MIGRATION)
    await pg.exec(seedSimulations([0, 0.5, 1]))
  })

  afterAll(async () => {
    await pg.close()
  })

  it('adds the column at the default without backfilling', async () => {
    await pg.exec(await readMigration(STATUS_MIGRATION))

    expect(await statusCounts(pg)).toEqual({ not_started: 3 })

    const [column] = (
      await pg.query<{ column_default: string | null }>(
        `SELECT column_default FROM information_schema.columns
         WHERE table_schema='ngc' AND table_name='Simulation' AND column_name='status'`
      )
    ).rows
    expect(column.column_default).toContain('not_started')
  })

  it('is idempotent when the type and column already exist', async () => {
    await pg.exec(await readMigration(STATUS_MIGRATION))

    expect(await statusCounts(pg)).toEqual({ not_started: 3 })
  })

  it('builds the status index idempotently', async () => {
    await pg.exec(await readMigration(INDEX_MIGRATION))
    await pg.exec(await readMigration(INDEX_MIGRATION))

    const indexes = (
      await pg.query<{ indexname: string }>(
        `SELECT indexname FROM pg_indexes
         WHERE schemaname='ngc' AND tablename='Simulation' AND indexname='Simulation_status_idx'`
      )
    ).rows
    expect(indexes).toHaveLength(1)
  })
})

describe('backfillSimulationStatus', () => {
  const pg = new PGlite()
  const client = clientOf(pg)

  beforeAll(async () => {
    await runMigrations(pg, (name) => name < DROP_PROGRESSION_MIGRATION)
  })

  beforeEach(async () => {
    await pg.exec(`DELETE FROM ngc."Simulation"`)
    // One row already correct (0), five to backfill (0.5 and four 1s).
    await pg.exec(seedSimulations([0, 0.5, 1, 1, 1, 1]))
  })

  afterAll(async () => {
    await pg.close()
  })

  it('reports the rows to backfill and writes nothing in dry mode', async () => {
    const result = await backfillSimulationStatus({ client })

    expect(result).toEqual({ dry: true, matched: 5 })
    expect(await statusCounts(pg)).toEqual({ not_started: 6 })
  })

  it('maps progression to status', async () => {
    const result = await backfillSimulationStatus({ dry: false, client })

    expect(result).toEqual({ dry: false, matched: 5 })
    expect(await statusCounts(pg)).toEqual({
      not_started: 1,
      answering_major_questions: 1,
      full_result_seen: 4,
    })
  })

  it('rewrites the rows a batch at a time', async () => {
    const batches: [number, number][] = []
    const result = await backfillSimulationStatus({
      dry: false,
      batchSize: 2,
      client,
      onBatch: (affected, total) => batches.push([affected, total]),
    })

    expect(result.matched).toBe(5)
    expect(batches).toEqual([
      [2, 2],
      [2, 4],
      [1, 5],
    ])
  })

  it('is idempotent: a second run rewrites nothing', async () => {
    await backfillSimulationStatus({ dry: false, client })
    const second = await backfillSimulationStatus({ dry: false, client })

    expect(second).toEqual({ dry: false, matched: 0 })
  })

  it('rejects a non-positive batch size', async () => {
    await expect(
      backfillSimulationStatus({ dry: false, batchSize: 0, client })
    ).rejects.toThrow('positive integer')
  })
})

describe('readBackfillOptions', () => {
  it('defaults to a dry run with the default batch size', () => {
    expect(readBackfillOptions([])).toEqual({ dry: true, batchSize: 2000 })
  })

  it('applies with --no-dry and reads --batch-size', () => {
    expect(readBackfillOptions(['--no-dry', '--batch-size', '500'])).toEqual({
      dry: false,
      batchSize: 500,
    })
  })

  it('rejects passing both --dry and --no-dry', () => {
    expect(() => readBackfillOptions(['--dry', '--no-dry'])).toThrow('not both')
  })

  it('rejects a non-integer batch size', () => {
    expect(() => readBackfillOptions(['--batch-size', 'abc'])).toThrow(
      'positive integer'
    )
  })
})
