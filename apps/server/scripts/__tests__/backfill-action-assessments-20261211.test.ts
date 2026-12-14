import { PGlite } from '@electric-sql/pglite'
import { readFile, readdir } from 'node:fs/promises'
import { createRequire } from 'node:module'
import path from 'node:path'
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest'
import {
  backfillActionAssessments,
  readBackfillOptions,
  type ActionAssessmentsBackfillClient,
} from '../backfill-action-assessments-20261211.ts'

const require = createRequire(import.meta.url)
const coreMain = require.resolve('@nosgestesclimat/core')
const MIGRATIONS_DIR = path.join(
  path.dirname(coreMain),
  '..',
  'prisma',
  'migrations'
)
// The backfill runs once actions are linked to their Rule row and before the
// action assessment table is dropped, so the suite replays the schema as it
// stands at that point.
const ACTION_RULE_ID_V2_MIGRATION = '20261211120000_add_action_rule_id_v2'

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

const clientOf = (pg: PGlite): ActionAssessmentsBackfillClient => ({
  $queryRawUnsafe: async <T>(query: string): Promise<T> =>
    (await pg.query(query)).rows as T,
  $executeRawUnsafe: async (query: string) =>
    (await pg.exec(query))[0]?.affectedRows ?? 0,
})

const insertSimulation = async (pg: PGlite): Promise<string> => {
  const [{ id }] = (
    await pg.query<{ id: string }>(
      `INSERT INTO ngc."Simulation"
         (id, date, "computedResults", situation, "foldedSteps", "createdAt", "updatedAt")
       VALUES (gen_random_uuid(), NOW(), '{}'::jsonb, '{}'::jsonb, ARRAY[]::jsonb[], NOW(), NOW())
       RETURNING id`
    )
  ).rows
  return id
}

const insertRule = async (pg: PGlite, name: string): Promise<number> => {
  const [{ id }] = (
    await pg.query<{ id: number }>(
      `INSERT INTO ngc."Rule" (name, public) VALUES ($1, true) RETURNING id`,
      [name]
    )
  ).rows
  return id
}

const insertAction = async (
  pg: PGlite,
  ruleId: number | null
): Promise<string> => {
  const [{ id }] = (
    await pg.query<{ id: string }>(
      `INSERT INTO ngc."Action"
         (id, "trackingId", "ruleId", "themeId", "ruleIdV2", "updatedAt")
       VALUES (gen_random_uuid(), 'tracking', gen_random_uuid(), gen_random_uuid(), $1, NOW())
       RETURNING id`,
      [ruleId]
    )
  ).rows
  return id
}

const insertAssessment = async (
  pg: PGlite,
  {
    simulationId,
    actionId,
    applicable,
    impact,
    createdAt = '2026-06-01 10:00:00',
  }: {
    simulationId: string
    actionId: string
    applicable: boolean | null
    impact: number | null
    createdAt?: string
  }
): Promise<void> => {
  await pg.query(
    `INSERT INTO ngc."ActionAssessment"
       (id, "simulationId", "actionId", applicable, impact, "createdAt", "updatedAt")
     VALUES (gen_random_uuid(), $1, $2, $3, $4, $5, NOW())`,
    [simulationId, actionId, applicable, impact, createdAt]
  )
}

interface StoredEvaluation {
  simulationId: string
  ruleId: number
  applicable: boolean | null
  valueNumber: number | null
  valueBoolean: boolean | null
  valueString: string | null
  createdAt: Date
}

const evaluations = async (pg: PGlite): Promise<StoredEvaluation[]> =>
  (
    await pg.query<StoredEvaluation>(
      `SELECT "simulationId", "ruleId", applicable, "valueNumber",
              "valueBoolean", "valueString", "createdAt"
       FROM ngc."RuleEvaluation" ORDER BY "ruleId", "simulationId"`
    )
  ).rows

describe('backfillActionAssessments', () => {
  const pg = new PGlite()
  const client = clientOf(pg)

  beforeAll(async () => {
    await runMigrations(pg, (name) => name <= ACTION_RULE_ID_V2_MIGRATION)
  })

  beforeEach(async () => {
    await pg.exec(`
      DELETE FROM ngc."RuleEvaluation";
      DELETE FROM ngc."ActionAssessment";
      DELETE FROM ngc."Action";
      DELETE FROM ngc."Rule";
      DELETE FROM ngc."Simulation";
    `)
  })

  afterAll(async () => {
    await pg.close()
  })

  it.each([
    {
      assessment: 'applicable with an impact',
      applicable: true,
      impact: 123.5,
      expected: { applicable: true, valueNumber: 123.5 },
    },
    {
      assessment: 'applicable with an impact of 0',
      applicable: true,
      impact: 0,
      expected: { applicable: true, valueNumber: 0 },
    },
    {
      assessment: 'applicable with an unknown impact',
      applicable: true,
      impact: null,
      expected: { applicable: true, valueNumber: null },
    },
    {
      assessment: 'not applicable',
      applicable: false,
      impact: null,
      expected: { applicable: false, valueNumber: null },
    },
    {
      assessment: 'not defined',
      applicable: null,
      impact: null,
      expected: { applicable: null, valueNumber: null },
    },
  ])(
    'stores an assessment $assessment as the evaluation of the action rule',
    async ({ applicable, impact, expected }) => {
      const simulationId = await insertSimulation(pg)
      const ruleId = await insertRule(pg, 'actions . vélo')
      const actionId = await insertAction(pg, ruleId)
      await insertAssessment(pg, { simulationId, actionId, applicable, impact })

      await backfillActionAssessments({ dry: false, client })

      expect(await evaluations(pg)).toEqual([
        expect.objectContaining({
          simulationId,
          ruleId,
          ...expected,
          valueBoolean: null,
          valueString: null,
        }),
      ])
    }
  )

  it('keeps the assessment creation time, stored in UTC', async () => {
    const simulationId = await insertSimulation(pg)
    const ruleId = await insertRule(pg, 'actions . vélo')
    const actionId = await insertAction(pg, ruleId)
    await insertAssessment(pg, {
      simulationId,
      actionId,
      applicable: true,
      impact: 10,
      createdAt: '2026-06-01 10:00:00.123',
    })

    // A session time zone other than UTC must not shift the time.
    await pg.exec(`SET TIME ZONE 'Europe/Paris'`)
    try {
      await backfillActionAssessments({ dry: false, client })
    } finally {
      await pg.exec(`SET TIME ZONE 'UTC'`)
    }

    const [evaluation] = await evaluations(pg)
    expect(evaluation.createdAt).toEqual(new Date('2026-06-01T10:00:00.123Z'))
  })

  it('leaves an evaluation the worker already stored untouched', async () => {
    const simulationId = await insertSimulation(pg)
    const ruleId = await insertRule(pg, 'actions . vélo')
    const actionId = await insertAction(pg, ruleId)
    await insertAssessment(pg, {
      simulationId,
      actionId,
      applicable: true,
      impact: 10,
    })
    await pg.query(
      `INSERT INTO ngc."RuleEvaluation"
         ("simulationId", "ruleId", applicable, "valueNumber", "createdAt")
       VALUES ($1, $2, true, 42, '2026-12-01T00:00:00Z')`,
      [simulationId, ruleId]
    )

    const result = await backfillActionAssessments({ dry: false, client })

    expect(result).toEqual({ dry: false, matched: 0, unlinked: 0 })
    expect(await evaluations(pg)).toEqual([
      expect.objectContaining({
        simulationId,
        ruleId,
        applicable: true,
        valueNumber: 42,
        createdAt: new Date('2026-12-01T00:00:00Z'),
      }),
    ])
  })

  describe('with assessments of linked and unlinked actions', () => {
    let linkedRuleId: number

    beforeEach(async () => {
      linkedRuleId = await insertRule(pg, 'actions . vélo')
      const linkedActionId = await insertAction(pg, linkedRuleId)
      const unlinkedActionId = await insertAction(pg, null)
      for (let i = 0; i < 3; i++) {
        const simulationId = await insertSimulation(pg)
        await insertAssessment(pg, {
          simulationId,
          actionId: linkedActionId,
          applicable: true,
          impact: i,
        })
        await insertAssessment(pg, {
          simulationId,
          actionId: unlinkedActionId,
          applicable: true,
          impact: i,
        })
      }
    })

    it('leaves out the assessments of unlinked actions and counts them', async () => {
      const result = await backfillActionAssessments({ dry: false, client })

      expect(result).toEqual({ dry: false, matched: 3, unlinked: 3 })
      const stored = await evaluations(pg)
      expect(stored).toHaveLength(3)
      expect(stored.every(({ ruleId }) => ruleId === linkedRuleId)).toBe(true)
    })

    it('reports the assessments to copy and writes nothing in dry mode', async () => {
      const result = await backfillActionAssessments({ client })

      expect(result).toEqual({ dry: true, matched: 3, unlinked: 3 })
      expect(await evaluations(pg)).toEqual([])
    })

    it('copies the assessments a batch at a time', async () => {
      const batches: [number, number][] = []
      const result = await backfillActionAssessments({
        dry: false,
        batchSize: 2,
        client,
        onBatch: (affected, total) => batches.push([affected, total]),
      })

      expect(result.matched).toBe(3)
      expect(batches).toEqual([
        [2, 2],
        [1, 3],
      ])
    })

    it('is idempotent: a second run changes nothing', async () => {
      await backfillActionAssessments({ dry: false, client })
      const before = await evaluations(pg)

      const second = await backfillActionAssessments({ dry: false, client })

      expect(second).toEqual({ dry: false, matched: 0, unlinked: 3 })
      expect(await evaluations(pg)).toEqual(before)
    })
  })

  it('rejects a non-positive batch size', async () => {
    await expect(
      backfillActionAssessments({ dry: false, batchSize: 0, client })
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
