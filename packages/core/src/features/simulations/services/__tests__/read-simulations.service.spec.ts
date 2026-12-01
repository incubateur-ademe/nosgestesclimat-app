import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { transaction } from '../../../../lib/transaction.ts'
import { prisma } from '../../../../prisma/client.ts'
import { emptyDatabase } from '../../../../test-utils/empty-database.ts'
import { createTestLogger } from '../../../../test-utils/logger.ts'
import { ruleFactory } from '../../../models/factories/rule.factory.ts'
import { CURRENT_MODEL_VERSION } from '../../../models/helpers/model-versions.ts'
import type { Rule } from '../../../models/types/rule.ts'
import {
  createTestEngine,
  METRIC_RULE,
} from '../../../simulation-computation/factories/engine.factory.ts'
import { computedResultsFactory } from '../../factories/computed-results.factory.ts'
import { simulationFactory } from '../../factories/simulation.factory.ts'
import type { Simulation } from '../../types/simulation.ts'
import { createEvaluateSimulation } from '../evaluate-simulation.service.ts'
import { createReadSimulations } from '../read-simulations.service.ts'

const logger = createTestLogger()
const readSimulations = createReadSimulations({ logger })

// Its own logger: the seeding logs are not the read step's.
const evaluateSimulation = createEvaluateSimulation({
  logger: createTestLogger(),
})

/** The footprint rule rows: the carbon and water `bilan`, a category, a subcategory. */
const storeFootprintRules = (): Promise<Rule[]> =>
  Promise.all([
    ruleFactory.create({ name: 'bilan', appliesToWaterMetric: false }),
    ruleFactory.create({ name: 'bilan', appliesToWaterMetric: true }),
    ruleFactory.create({ name: 'transport', appliesToWaterMetric: false }),
    ruleFactory.create({
      name: 'transport . voiture',
      appliesToWaterMetric: false,
    }),
  ])

interface Footprint {
  carbonBilan: number
  waterBilan: number
  transport: number
  voiture: number
}

/** Seeds the simulation's rule evaluations through the computation write path. */
const evaluate = async (
  simulation: Simulation,
  rules: Rule[],
  { carbonBilan, waterBilan, transport, voiture }: Footprint
) => {
  const engine = createTestEngine({
    ...METRIC_RULE,
    bilan: {
      public: 'oui',
      'empreinte eau': 'oui',
      variations: [
        { si: "métrique = 'eau'", alors: waterBilan },
        { sinon: carbonBilan },
      ],
    },
    transport: { public: 'oui', valeur: transport },
    'transport . voiture': { public: 'oui', valeur: voiture },
  })
  const result = await transaction((session) =>
    evaluateSimulation(engine, simulation.id, rules, { session })
  )
  expect(result.success).toBe(true)
}

/** The column matching `footprint`. */
const columnOf = ({ carbonBilan, waterBilan, transport, voiture }: Footprint) =>
  computedResultsFactory.build({
    carbone: {
      bilan: carbonBilan,
      categories: { transport },
      subcategories: { 'transport . voiture': voiture },
    },
    eau: { bilan: waterBilan },
  })

const FOOTPRINT: Footprint = {
  carbonBilan: 1000,
  waterBilan: 500,
  transport: 400,
  voiture: 123.5,
}

describe('readSimulations', () => {
  let rules: Rule[]

  beforeEach(async () => {
    vi.clearAllMocks()
    rules = await storeFootprintRules()
  })

  afterEach(async () => {
    await emptyDatabase(prisma)
  })

  it('returns an empty batch for an empty input', async () => {
    expect(await readSimulations([])).toEqual([])
    expect(logger.warn).not.toHaveBeenCalled()
  })

  it('serves the aggregate of a completed simulation’s rule evaluations when it matches the stored column', async () => {
    const simulation = await simulationFactory
      .completed()
      .withCompletedComputation()
      .params({ computedResults: columnOf(FOOTPRINT) })
      .create()
    await evaluate(simulation, rules, FOOTPRINT)

    const [read] = await readSimulations([simulation])

    expect(read.computedResults).toEqual(columnOf(FOOTPRINT))
    expect(logger.warn).not.toHaveBeenCalled()
  })

  it('serves the stored column and warns once per differing leaf when the aggregate differs from it', async () => {
    const stored = computedResultsFactory.build({
      carbone: {
        bilan: 999,
        categories: { transport: 400 },
        subcategories: {
          'transport . voiture': 100,
          'transport . avion': 10,
        },
      },
      eau: { bilan: 500, categories: { transport: 5 } },
    })
    const simulation = await simulationFactory
      .completed()
      .withCompletedComputation()
      .params({ computedResults: stored })
      .create()
    await evaluate(simulation, rules, FOOTPRINT)

    const [read] = await readSimulations([simulation])

    expect(read.computedResults).toEqual(stored)
    expect(logger.warn).toHaveBeenCalledTimes(4)
    expect(logger.warn).toHaveBeenCalledWith(expect.any(String), {
      simulationId: simulation.id,
      path: 'carbone.bilan',
      aggregatedValue: 1000,
      storedValue: 999,
    })
    expect(logger.warn).toHaveBeenCalledWith(expect.any(String), {
      simulationId: simulation.id,
      path: 'carbone.subcategories[transport . voiture]',
      aggregatedValue: 123.5,
      storedValue: 100,
    })
    expect(logger.warn).toHaveBeenCalledWith(expect.any(String), {
      simulationId: simulation.id,
      path: 'carbone.subcategories[transport . avion]',
      aggregatedValue: undefined,
      storedValue: 10,
    })
    expect(logger.warn).toHaveBeenCalledWith(expect.any(String), {
      simulationId: simulation.id,
      path: 'eau.categories.transport',
      aggregatedValue: 0,
      storedValue: 5,
    })
  })

  it('serves the stored column of a completed simulation without rule evaluations, and warns with its computation status', async () => {
    const simulation = await simulationFactory
      .completed()
      .withFailedComputation()
      .withValidComputedResults()
      .create()

    const [read] = await readSimulations([simulation])

    expect(read.computedResults).toEqual(simulation.computedResults)
    expect(logger.warn).toHaveBeenCalledTimes(1)
    expect(logger.warn).toHaveBeenCalledWith(expect.any(String), {
      simulations: [
        { simulationId: simulation.id, computationStatus: 'failed' },
      ],
    })
  })

  it('warns with a null computation status when the completed simulation has no computation row', async () => {
    const simulation = await simulationFactory
      .completed()
      .withValidComputedResults()
      .create()

    const [read] = await readSimulations([simulation])

    expect(read.computedResults).toEqual(simulation.computedResults)
    expect(logger.warn).toHaveBeenCalledTimes(1)
    expect(logger.warn).toHaveBeenCalledWith(expect.any(String), {
      simulations: [{ simulationId: simulation.id, computationStatus: null }],
    })
  })

  it('serves an in-progress simulation’s stored column unchanged and logs nothing, even with rule evaluations', async () => {
    const stored = columnOf({ ...FOOTPRINT, carbonBilan: 999 })
    const [withEvaluations, withoutEvaluations] = await Promise.all([
      simulationFactory
        .withProgression(0.5)
        .params({ computedResults: stored })
        .create(),
      simulationFactory
        .withProgression(0.5)
        .params({ computedResults: stored })
        .create(),
    ])
    await evaluate(withEvaluations, rules, FOOTPRINT)

    const read = await readSimulations([withEvaluations, withoutEvaluations])

    expect(read.map(({ computedResults }) => computedResults)).toEqual([
      stored,
      stored,
    ])
    expect(logger.warn).not.toHaveBeenCalled()
  })

  it('warns once for a mixed batch, covering only its completed simulations without rule evaluations, and keeps the input order', async () => {
    const [failed, evaluated, inProgress, uncomputed] = await Promise.all([
      simulationFactory
        .completed()
        .withFailedComputation()
        .withValidComputedResults()
        .create(),
      simulationFactory
        .completed()
        .withCompletedComputation()
        .params({ computedResults: columnOf(FOOTPRINT) })
        .create(),
      simulationFactory
        .withProgression(0.5)
        .withValidComputedResults()
        .create(),
      simulationFactory.completed().withValidComputedResults().create(),
    ])
    await evaluate(evaluated, rules, FOOTPRINT)

    const read = await readSimulations([
      failed,
      evaluated,
      inProgress,
      uncomputed,
    ])

    expect(read.map(({ id }) => id)).toEqual([
      failed.id,
      evaluated.id,
      inProgress.id,
      uncomputed.id,
    ])
    expect(logger.warn).toHaveBeenCalledTimes(1)
    expect(logger.warn).toHaveBeenCalledWith(expect.any(String), {
      simulations: [
        { simulationId: failed.id, computationStatus: 'failed' },
        { simulationId: uncomputed.id, computationStatus: null },
      ],
    })
  })

  it('migrates a simulation made on an older model', async () => {
    const simulation = await simulationFactory
      .withModelVersion({ publishedTag: '1.0.0' })
      .withProgression(0.5)
      .create()

    const [read] = await readSimulations([simulation])

    expect(read.model.version).toEqual({ publishedTag: CURRENT_MODEL_VERSION })
  })
})
