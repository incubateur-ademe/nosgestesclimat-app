import { prisma } from '@nosgestesclimat/core/prisma/client'
import { parseArgs } from 'node:util'
import logger, { errorMeta } from '../src/logger.ts'

/**
 * Backfills "Simulation"."status" from the legacy "progression" value, a batch
 * at a time, each batch its own transaction so the WAL stays bounded and a
 * checkpoint can recycle it between batches.
 */

/**
 * The subset of the Prisma client the script uses: declaring it lets the test
 * run the script against its own database.
 */
export interface SimulationStatusBackfillClient {
  $executeRawUnsafe(query: string, ...values: unknown[]): Promise<number>
  $queryRawUnsafe<T = unknown>(query: string, ...values: unknown[]): Promise<T>
}

/** Rows rewritten per statement; each statement is its own transaction. */
const DEFAULT_BATCH_SIZE = 2000

/**
 * The status a progression maps to, the rule the simulation writes apply
 * (simulationStatusFromProgression).
 */
const STATUS_FROM_PROGRESSION_SQL = /* sql */ `CASE
    WHEN "progression" = 1 THEN 'full_result_seen'::"ngc"."SimulationStatus"
    WHEN "progression" = 0 THEN 'not_started'::"ngc"."SimulationStatus"
    ELSE 'answering_major_questions'::"ngc"."SimulationStatus"
  END`

/** The rows whose status differs from the mapping of their progression. */
const MISMATCHED_ROWS_SQL = /* sql */ `
  SELECT "id" FROM "ngc"."Simulation"
  WHERE "status" IS DISTINCT FROM (${STATUS_FROM_PROGRESSION_SQL})
  ORDER BY "id"`

export interface SimulationStatusBackfillResult {
  dry: boolean
  /** Rows needing the backfill (dry) or rows rewritten (apply). */
  matched: number
}

/**
 * Only mismatched rows are touched, so a re-run never rewrites an already-correct
 * row. Batches walk the primary key forward (keyset) rather than rescanning from
 * the start, so the cost stays linear in the number of rows.
 */
export const backfillSimulationStatus = async ({
  dry = true,
  batchSize = DEFAULT_BATCH_SIZE,
  client = prisma,
  onBatch,
}: {
  dry?: boolean
  batchSize?: number
  client?: SimulationStatusBackfillClient
  onBatch?: (affected: number, total: number) => void
} = {}): Promise<SimulationStatusBackfillResult> => {
  const limit = positiveBatchSize(batchSize)

  if (dry) {
    const rows = await client.$queryRawUnsafe<{ count: number }[]>(
      `SELECT count(*)::int AS count FROM (${MISMATCHED_ROWS_SQL}) "mismatched"`
    )
    return { dry, matched: rows[0]?.count ?? 0 }
  }

  let total = 0
  let lastId = '00000000-0000-0000-0000-000000000000'
  for (;;) {
    const rows = await client.$queryRawUnsafe<{ id: string }[]>(
      `SELECT "id" FROM "ngc"."Simulation"
       WHERE "id" > $1 AND "status" IS DISTINCT FROM (${STATUS_FROM_PROGRESSION_SQL})
       ORDER BY "id" LIMIT $2`,
      lastId,
      limit
    )
    if (rows.length === 0) return { dry, matched: total }
    const ids = rows.map((row) => row.id)
    const affected = await client.$executeRawUnsafe(
      `UPDATE "ngc"."Simulation"
       SET "status" = ${STATUS_FROM_PROGRESSION_SQL}
       WHERE "id" = ANY($1::uuid[])`,
      ids
    )
    total += affected
    lastId = ids[ids.length - 1]
    onBatch?.(affected, total)
  }
}

const positiveBatchSize = (batchSize: number): number => {
  if (!Number.isInteger(batchSize) || batchSize <= 0) {
    throw new Error(`batchSize must be a positive integer, got ${batchSize}`)
  }
  return batchSize
}

/**
 * Reads the mode from the command line: --dry (or -d) is the default and
 * --no-dry applies the backfill; --batch-size sets the rows per statement.
 */
export const readBackfillOptions = (
  args: string[]
): { dry: boolean; batchSize: number } => {
  const { values, tokens } = parseArgs({
    args,
    options: {
      dry: { type: 'boolean' },
      d: { type: 'boolean' },
      'batch-size': { type: 'string' },
    },
    allowNegative: true,
    tokens: true,
  })

  const dryTokens = tokens.filter(
    (token) =>
      token.kind === 'option' && (token.name === 'dry' || token.name === 'd')
  )
  if (dryTokens.length > 1) {
    throw new Error('Pass either --dry or --no-dry, not both')
  }

  const rawBatchSize = values['batch-size']
  const batchSize =
    rawBatchSize === undefined ? DEFAULT_BATCH_SIZE : Number(rawBatchSize)

  return {
    dry: values.dry ?? values.d ?? true,
    batchSize: positiveBatchSize(batchSize),
  }
}

/**
 * The process entry point: a dry run reports the rows to backfill, an apply
 * rewrites them. A failed run exits with 1.
 */
const run = async () => {
  try {
    const { dry, batchSize } = readBackfillOptions(process.argv.slice(2))
    const result = await backfillSimulationStatus({
      dry,
      batchSize,
      onBatch: (affected, total) =>
        logger.info('Simulation status backfill batch', { affected, total }),
    })
    logger.info(
      dry
        ? 'Simulation status backfill dry run'
        : 'Simulation status backfill done',
      result
    )
    process.exitCode = 0
  } catch (error) {
    logger.error('Simulation status backfill failed', errorMeta(error))
    process.exitCode = 1
  } finally {
    await prisma.$disconnect()
  }
}

const isMain =
  process.argv[1] && import.meta.url === `file://${process.argv[1]}`

if (isMain) {
  void run()
}
