import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { prisma } from '../../../../prisma/client.ts'
import { emptyDatabase } from '../../../../test-utils/empty-database.ts'
import { createTestLogger } from '../../../../test-utils/logger.ts'
import { upsertRules } from '../../../models/repositories/rules.repository.ts'
import { computedResultsFactory } from '../../factories/computed-results.factory.ts'
import { simulationFactory } from '../../factories/simulation.factory.ts'
import {
  evaluateSimulationWith,
  footprintModel,
} from '../../test-utils/rule-evaluations.ts'
import { createResolveComputedResults } from '../resolve-computed-results.service.ts'

const logger = createTestLogger()
const resolveComputedResults = createResolveComputedResults({
  logger,
  useRuleEvaluations: true,
})

describe('resolveComputedResults', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  afterEach(async () => {
    await emptyDatabase(prisma)
  })

  it('warns and returns the stored column when the simulation has no rule evaluations and no computation row', async () => {
    const simulation = await simulationFactory
      .withStatus('full_result_seen')
      .withValidComputedResults()
      .create()

    const resolved = await resolveComputedResults(simulation)

    expect(resolved).toEqual(simulation.computedResults)
    expect(logger.warn).toHaveBeenCalledTimes(1)
    expect(logger.child).toHaveBeenCalledWith({
      scope: 'core.service.resolveComputedResults',
      simulationId: simulation.id,
    })
    expect(logger.warn).toHaveBeenCalledWith(expect.any(String), {
      simulationId: simulation.id,
      computationStatus: null,
    })
  })

  it('includes the computation status in the warning when a computation row exists', async () => {
    const simulation = await simulationFactory
      .withStatus('full_result_seen')
      .withFailedComputation()
      .withValidComputedResults()
      .create()

    const resolved = await resolveComputedResults(simulation)

    expect(resolved).toEqual(simulation.computedResults)
    expect(logger.warn).toHaveBeenCalledTimes(1)
    expect(logger.warn).toHaveBeenCalledWith(expect.any(String), {
      simulationId: simulation.id,
      computationStatus: 'failed',
    })
  })

  it('returns the aggregate without warning when it matches the stored column', async () => {
    const column = computedResultsFactory
      .empty({ withZeroedSubcategories: true })
      .build({
        carbone: {
          bilan: 1000,
          categories: { transport: 400 },
          subcategories: { 'transport . voiture': 123.5 },
        },
        eau: {
          bilan: 500,
          subcategories: { 'transport . voiture': 60 },
        },
      })
    const simulation = await simulationFactory
      .withStatus('full_result_seen')
      .withCompletedComputation()
      .params({ computedResults: column })
      .create()

    await evaluateSimulationWith(
      simulation,
      footprintModel({
        carbone: {
          bilan: 1000,
          transport: 400,
          'transport . voiture': 123.5,
          // Public rules outside the bilan, its categories and their
          // subcategories are not part of computedResults.
          'transport . voiture . km': 12000,
          'logement . surface': 70,
          'transport . voiture . motorisé': true,
        },
        eau: { bilan: 500, 'transport . voiture': 60 },
      })
    )

    const resolved = await resolveComputedResults(simulation)

    expect(resolved).toEqual(column)
    expect(logger.warn).not.toHaveBeenCalled()
    expect(logger.error).not.toHaveBeenCalled()
  })

  it('reads only the evaluations of public rules', async () => {
    const column = computedResultsFactory
      .empty({ withZeroedSubcategories: true })
      .build({ carbone: { bilan: 1000 } })
    const simulation = await simulationFactory
      .withStatus('full_result_seen')
      .withCompletedComputation()
      .params({ computedResults: column })
      .create()

    await evaluateSimulationWith(
      simulation,
      footprintModel({ carbone: { bilan: 1000, 'transport . avion': 99 } })
    )
    // A later model made it private: its row is refreshed, its evaluation kept.
    await upsertRules([
      {
        name: 'transport . avion',
        public: false,
        appliesToWaterMetric: false,
        title: null,
        description: null,
      },
    ])

    const resolved = await resolveComputedResults(simulation)

    expect(resolved).toEqual(column)
    expect(logger.warn).not.toHaveBeenCalled()
    expect(logger.error).not.toHaveBeenCalled()
  })

  it('aggregates only the carbone subcategories the stored column holds, as they vary by region', async () => {
    const column = computedResultsFactory
      .empty({ withZeroedSubcategories: true })
      .build({
        carbone: { bilan: 1000, subcategories: { 'transport . voiture': 100 } },
      })
    // A region without trains, such as GF.
    delete column.carbone.subcategories['transport . train']
    const simulation = await simulationFactory
      .withStatus('full_result_seen')
      .withCompletedComputation()
      .params({ computedResults: column })
      .create()

    await evaluateSimulationWith(
      simulation,
      footprintModel({
        carbone: {
          bilan: 1000,
          'transport . voiture': 100,
          'transport . train': 0,
        },
      })
    )

    const resolved = await resolveComputedResults(simulation)

    expect(resolved).toEqual(column)
    expect(logger.warn).not.toHaveBeenCalled()
    expect(logger.error).not.toHaveBeenCalled()
  })

  it('logs an error once per differing leaf with its path and both values, and returns the stored column', async () => {
    const stored = computedResultsFactory
      .empty({ withZeroedSubcategories: true })
      .build({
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
      .withStatus('full_result_seen')
      .withCompletedComputation()
      .params({ computedResults: stored })
      .create()

    await evaluateSimulationWith(
      simulation,
      footprintModel({
        carbone: { bilan: 1000, transport: 400, 'transport . voiture': 123.5 },
        eau: { bilan: 500 },
      })
    )

    const resolved = await resolveComputedResults(simulation)

    expect(resolved).toEqual(stored)
    expect(logger.error).toHaveBeenCalledTimes(4)
    expect(logger.error).toHaveBeenCalledWith(expect.any(Error), {
      simulationId: simulation.id,
      path: 'carbone.bilan',
      aggregatedValue: 1000,
      storedValue: 999,
    })
    expect(logger.error).toHaveBeenCalledWith(expect.any(Error), {
      simulationId: simulation.id,
      path: 'carbone.subcategories[transport . voiture]',
      aggregatedValue: 123.5,
      storedValue: 100,
    })
    expect(logger.error).toHaveBeenCalledWith(expect.any(Error), {
      simulationId: simulation.id,
      path: 'carbone.subcategories[transport . avion]',
      aggregatedValue: 0,
      storedValue: 10,
    })
    expect(logger.error).toHaveBeenCalledWith(expect.any(Error), {
      simulationId: simulation.id,
      path: 'eau.categories.transport',
      aggregatedValue: 0,
      storedValue: 5,
    })
  })
})

describe('resolveComputedResults with useRuleEvaluations: false', () => {
  const resolveFromColumn = createResolveComputedResults({
    logger,
    useRuleEvaluations: false,
  })

  beforeEach(() => {
    vi.clearAllMocks()
  })

  afterEach(async () => {
    await emptyDatabase(prisma)
  })

  it('returns the stored column without querying rule evaluations or computations, even when evaluations disagree', async () => {
    const stored = computedResultsFactory
      .empty({ withZeroedSubcategories: true })
      .build({ carbone: { bilan: 999 } })
    const simulation = await simulationFactory
      .withStatus('full_result_seen')
      .withCompletedComputation()
      .params({ computedResults: stored })
      .create()

    await evaluateSimulationWith(
      simulation,
      footprintModel({ carbone: { bilan: 1000 } })
    )
    const findEvaluations = vi.spyOn(prisma.ruleEvaluation, 'findMany')
    const findComputation = vi.spyOn(prisma.simulationComputation, 'findUnique')

    const resolved = await resolveFromColumn(simulation)

    expect(resolved).toBe(simulation.computedResults)
    expect(findEvaluations).not.toHaveBeenCalled()
    expect(findComputation).not.toHaveBeenCalled()
    expect(logger.child).not.toHaveBeenCalled()
    expect(logger.warn).not.toHaveBeenCalled()
    expect(logger.error).not.toHaveBeenCalled()
  })
})
