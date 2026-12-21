import { prisma } from '@nosgestesclimat/core/prisma/client'
import { parseArgs } from 'node:util'
import logger, { errorMeta } from '../src/logger.ts'

/**
 * Backfills "RuleEvaluation" from the stored action assessments: each
 * assessment of an action linked to its Rule row ("Action"."ruleIdV2") becomes
 * the evaluation of that rule for the assessment's simulation. Old simulations
 * keep their personalized actions once reads switch to rule evaluations;
 * re-running the worker cannot do it, since model versions from before the
 * release don't mark action rules public.
 *
 * Runs a batch of simulations at a time, each batch one statement, so its own
 * transaction: the WAL stays bounded and a checkpoint can recycle it between
 * batches. Batching by simulation keeps each batch's reads and writes on a few
 * pages: a simulation's assessments sit together in the table and in the
 * ("simulationId", "actionId") index, its evaluations together in the
 * ("simulationId", "ruleId") key, and the foreign key check on "Simulation"
 * hits one row per simulation.
 */

/**
 * The subset of the Prisma client the script uses: declaring it lets the test
 * run the script against its own database. Raw SQL keeps the script off the
 * Prisma types of the action assessment table, which is dropped after it runs.
 */
export interface ActionAssessmentsBackfillClient {
  $queryRawUnsafe<T = unknown>(query: string): Promise<T>
}

/**
 * Simulations copied per statement; each statement is its own transaction.
 * A simulation has about 50 assessments, so about 2000 rows a batch.
 */
const DEFAULT_BATCH_SIZE = 40

/**
 * Counts all assessments, those of an action linked to its Rule row or not,
 * in one scan of the table.
 */
const ASSESSMENT_COUNTS_SQL = /* sql */ `
  SELECT
    count(*) FILTER (WHERE "action"."ruleIdV2" IS NOT NULL)::int AS "linked",
    count(*) FILTER (WHERE "action"."ruleIdV2" IS NULL)::int AS "unlinked"
  FROM "ngc"."ActionAssessment" "assessment"
  JOIN "ngc"."Action" "action" ON "action"."id" = "assessment"."actionId"`

/**
 * Counts the linked assessments whose simulation already has an evaluation of
 * the action's rule. It starts from the evaluations of action rules, read
 * through the ("ruleId", "createdAt") index: an anti join from the assessments
 * would hash every evaluation of every rule instead.
 */
const EVALUATED_ASSESSMENTS_COUNT_SQL = /* sql */ `
  SELECT count(*)::int AS "evaluated"
  FROM "ngc"."Action" "action"
  JOIN "ngc"."RuleEvaluation" "evaluation"
    ON "evaluation"."ruleId" = "action"."ruleIdV2"
  JOIN "ngc"."ActionAssessment" "assessment"
    ON "assessment"."simulationId" = "evaluation"."simulationId"
    AND "assessment"."actionId" = "action"."id"`

/**
 * Copies the assessments of the next simulations after the cursor, in
 * "simulationId" order, and returns the last of them as the next cursor (none
 * once every simulation is done) with the evaluations written:
 * - applicable with an impact → applicable, that number (0 included)
 * - applicable with an unknown impact → applicable, no value: the action can
 *   be taken but its impact can't be measured, which is not an impact of 0
 * - not applicable → not applicable, no value
 * - not defined → not defined, no value
 *
 * The assessment's creation time, stored without a time zone in UTC, becomes
 * the evaluation's. No missing variable is written: assessments had none. An
 * evaluation already stored wins: ON CONFLICT skips it with one probe of the
 * key, as an anti join would.
 *
 * The batch walks the ("simulationId", "actionId") index without touching the
 * table, then each simulation's assessments are read through it.
 */
const copyBatchSql = (
  cursor: string | undefined,
  limit: number
): string => /* sql */ `
  WITH "batch" AS (
    SELECT DISTINCT "simulationId"
    FROM "ngc"."ActionAssessment"
    ${cursor ? `WHERE "simulationId" > '${cursor}'` : ''}
    ORDER BY "simulationId"
    LIMIT ${limit}
  ), "inserted" AS (
    INSERT INTO "ngc"."RuleEvaluation"
      ("simulationId", "ruleId", "applicable", "valueNumber", "createdAt")
    SELECT
      "assessment"."simulationId",
      "action"."ruleIdV2",
      "assessment"."applicable",
      CASE WHEN "assessment"."applicable" THEN "assessment"."impact" END,
      "assessment"."createdAt" AT TIME ZONE 'UTC'
    FROM "batch"
    JOIN "ngc"."ActionAssessment" "assessment" USING ("simulationId")
    JOIN "ngc"."Action" "action" ON "action"."id" = "assessment"."actionId"
    WHERE "action"."ruleIdV2" IS NOT NULL
    ON CONFLICT ("simulationId", "ruleId") DO NOTHING
    RETURNING 1
  )
  SELECT
    (
      SELECT "simulationId" FROM "batch"
      ORDER BY "simulationId" DESC LIMIT 1
    ) AS "cursor",
    (SELECT count(*) FROM "inserted")::int AS "inserted"`

export interface ActionAssessmentsBackfillResult {
  dry: boolean
  /** Assessments to copy (dry) or evaluations written (apply). */
  matched: number
  /**
   * All assessments of an action not linked to its Rule row, counted before
   * the run: they are never copied.
   */
  unlinked: number
}

/**
 * Only assessments with no evaluation yet are copied, so a re-run is safe and
 * the script can run while the worker is live.
 */
export const backfillActionAssessments = async ({
  dry = true,
  batchSize = DEFAULT_BATCH_SIZE,
  client = prisma,
  onBatch,
}: {
  dry?: boolean
  /** Simulations per batch. */
  batchSize?: number
  client?: ActionAssessmentsBackfillClient
  onBatch?: (affected: number, total: number) => void
} = {}): Promise<ActionAssessmentsBackfillResult> => {
  const limit = positiveBatchSize(batchSize)

  const [counts] = await client.$queryRawUnsafe<
    { linked: number; unlinked: number }[]
  >(ASSESSMENT_COUNTS_SQL)
  const unlinked = counts?.unlinked ?? 0

  if (dry) {
    const [evaluated] = await client.$queryRawUnsafe<{ evaluated: number }[]>(
      EVALUATED_ASSESSMENTS_COUNT_SQL
    )
    const matched = (counts?.linked ?? 0) - (evaluated?.evaluated ?? 0)
    return { dry, matched, unlinked }
  }

  let total = 0
  // Keyset cursor: each batch scans forward only, never the rows already done.
  let cursor: string | undefined
  for (;;) {
    const [batch] = await client.$queryRawUnsafe<
      { cursor: string | null; inserted: number }[]
    >(copyBatchSql(cursor, limit))
    if (!batch?.cursor) return { dry, matched: total, unlinked }
    cursor = batch.cursor
    total += batch.inserted
    onBatch?.(batch.inserted, total)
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
 * --no-dry applies the backfill; --batch-size sets the simulations per
 * statement.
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
 * The process entry point: a dry run reports the assessments to copy, an
 * apply copies them. Both report the assessments of actions not linked to
 * their Rule row, which are never copied. A failed run exits with 1.
 */
const run = async () => {
  try {
    const { dry, batchSize } = readBackfillOptions(process.argv.slice(2))
    const result = await backfillActionAssessments({
      dry,
      batchSize,
      onBatch: (affected, total) =>
        logger.info('Action assessments backfill batch', { affected, total }),
    })
    logger.info(
      dry
        ? 'Action assessments backfill dry run'
        : 'Action assessments backfill done',
      result
    )
    process.exitCode = 0
  } catch (error) {
    logger.error('Action assessments backfill failed', errorMeta(error))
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
