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
 * Runs a batch at a time, each batch its own transaction so the WAL stays
 * bounded and a checkpoint can recycle it between batches.
 */

/**
 * The subset of the Prisma client the script uses: declaring it lets the test
 * run the script against its own database. Raw SQL keeps the script off the
 * Prisma types of the action assessment table, which is dropped after it runs.
 */
export interface ActionAssessmentsBackfillClient {
  $executeRawUnsafe(query: string): Promise<number>
  $queryRawUnsafe<T = unknown>(query: string): Promise<T>
}

/** Assessments copied per statement; each statement is its own transaction. */
const DEFAULT_BATCH_SIZE = 2000

/**
 * The assessments of a linked action whose simulation has no evaluation of
 * the action's rule yet: an evaluation the worker already stored wins.
 */
const PENDING_ASSESSMENTS_SQL = /* sql */ `
  SELECT "assessment"."id"
  FROM "ngc"."ActionAssessment" "assessment"
  JOIN "ngc"."Action" "action" ON "action"."id" = "assessment"."actionId"
  WHERE "action"."ruleIdV2" IS NOT NULL
  AND NOT EXISTS (
    SELECT 1 FROM "ngc"."RuleEvaluation" "evaluation"
    WHERE "evaluation"."simulationId" = "assessment"."simulationId"
    AND "evaluation"."ruleId" = "action"."ruleIdV2"
  )`

/** The assessments of an action not linked to its Rule row, never copied. */
const UNLINKED_ASSESSMENTS_COUNT_SQL = /* sql */ `
  SELECT count(*)::int AS count
  FROM "ngc"."ActionAssessment" "assessment"
  JOIN "ngc"."Action" "action" ON "action"."id" = "assessment"."actionId"
  WHERE "action"."ruleIdV2" IS NULL`

/**
 * Copies the given assessments:
 * - applicable with an impact → applicable, that number (0 included)
 * - applicable with an unknown impact → applicable, no value: the action can
 *   be taken but its impact can't be measured, which is not an impact of 0
 * - not applicable → not applicable, no value
 * - not defined → not defined, no value
 *
 * The assessment's creation time, stored without a time zone in UTC, becomes
 * the evaluation's. No missing variable is written: assessments had none.
 */
const copyAssessmentsSql = (ids: string[]): string => /* sql */ `
  INSERT INTO "ngc"."RuleEvaluation"
    ("simulationId", "ruleId", "applicable", "valueNumber", "createdAt")
  SELECT
    "assessment"."simulationId",
    "action"."ruleIdV2",
    "assessment"."applicable",
    CASE WHEN "assessment"."applicable" THEN "assessment"."impact" END,
    "assessment"."createdAt" AT TIME ZONE 'UTC'
  FROM "ngc"."ActionAssessment" "assessment"
  JOIN "ngc"."Action" "action" ON "action"."id" = "assessment"."actionId"
  WHERE "assessment"."id" IN (${ids.map((id) => `'${id}'`).join(', ')})
  ON CONFLICT ("simulationId", "ruleId") DO NOTHING`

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
 * Only assessments with no evaluation yet are copied, so a re-run resumes
 * where a previous one stopped, and the script can run while the worker is
 * live.
 */
export const backfillActionAssessments = async ({
  dry = true,
  batchSize = DEFAULT_BATCH_SIZE,
  client = prisma,
  onBatch,
}: {
  dry?: boolean
  batchSize?: number
  client?: ActionAssessmentsBackfillClient
  onBatch?: (affected: number, total: number) => void
} = {}): Promise<ActionAssessmentsBackfillResult> => {
  const limit = positiveBatchSize(batchSize)

  const [unlinkedRow] = await client.$queryRawUnsafe<{ count: number }[]>(
    UNLINKED_ASSESSMENTS_COUNT_SQL
  )
  const unlinked = unlinkedRow?.count ?? 0

  if (dry) {
    const rows = await client.$queryRawUnsafe<{ count: number }[]>(
      `SELECT count(*)::int AS count FROM (${PENDING_ASSESSMENTS_SQL}) "pending"`
    )
    return { dry, matched: rows[0]?.count ?? 0, unlinked }
  }

  let total = 0
  // Keyset cursor: each batch scans forward only, never the rows already done.
  let cursor: string | undefined
  for (;;) {
    const after = cursor ? `AND "assessment"."id" > '${cursor}'` : ''
    const batch = await client.$queryRawUnsafe<{ id: string }[]>(
      `${PENDING_ASSESSMENTS_SQL} ${after} ORDER BY "assessment"."id" LIMIT ${limit}`
    )
    if (batch.length === 0) return { dry, matched: total, unlinked }
    cursor = batch[batch.length - 1].id
    const affected = await client.$executeRawUnsafe(
      copyAssessmentsSql(batch.map(({ id }) => id))
    )
    total += affected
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
 * --no-dry applies the backfill; --batch-size sets the assessments per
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
