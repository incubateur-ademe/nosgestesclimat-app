import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { prisma } from '../../../../prisma/client.ts'
import { emptyDatabase } from '../../../../test-utils/empty-database.ts'
import { createTestLogger } from '../../../../test-utils/logger.ts'
import { ruleFactory } from '../../../models/factories/rule.factory.ts'
import { computedResultsFactory } from '../../factories/computed-results.factory.ts'
import { simulationFactory } from '../../factories/simulation.factory.ts'
import { evaluateRule } from '../../test-utils/rule-evaluations.ts'
import { createResolveComputedResults } from '../resolve-computed-results.service.ts'

const logger = createTestLogger()
const resolveComputedResults = createResolveComputedResults({ logger })

describe('resolveComputedResults', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  afterEach(async () => {
    await emptyDatabase(prisma)
  })

  it('warns and returns the stored column when the simulation has no rule evaluations and no computation row', async () => {
    const simulation = await simulationFactory
      .completed()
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
      .completed()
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
    const column = computedResultsFactory.build({
      carbone: {
        bilan: 1000,
        categories: { transport: 400 },
        subcategories: { 'transport . voiture': 123.5 },
      },
      eau: { bilan: 500 },
    })
    const simulation = await simulationFactory
      .completed()
      .withCompletedComputation()
      .params({ computedResults: column })
      .create()

    await evaluateRule(
      simulation,
      await ruleFactory.create({ name: 'bilan', appliesToWaterMetric: false }),
      {
        applicable: true,
        value: 1000,
      }
    )
    await evaluateRule(
      simulation,
      await ruleFactory.create({ name: 'bilan', appliesToWaterMetric: true }),
      {
        applicable: true,
        value: 500,
      }
    )
    await evaluateRule(
      simulation,
      await ruleFactory.create({
        name: 'transport',
        appliesToWaterMetric: false,
      }),
      {
        applicable: true,
        value: 400,
      }
    )
    await evaluateRule(
      simulation,
      await ruleFactory.create({
        name: 'transport . voiture',
        appliesToWaterMetric: false,
      }),
      { applicable: true, value: 123.5 }
    )
    // A boolean evaluation is not a footprint line: no subcategory for it.
    await evaluateRule(
      simulation,
      await ruleFactory.create({
        name: 'transport . motorisé',
        appliesToWaterMetric: false,
      }),
      { applicable: true, value: true }
    )

    const resolved = await resolveComputedResults(simulation)

    expect(resolved).toEqual(column)
    expect(logger.warn).not.toHaveBeenCalled()
  })

  it('warns once per differing leaf with its path and both values, and returns the stored column', async () => {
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

    await evaluateRule(
      simulation,
      await ruleFactory.create({ name: 'bilan', appliesToWaterMetric: false }),
      {
        applicable: true,
        value: 1000,
      }
    )
    await evaluateRule(
      simulation,
      await ruleFactory.create({ name: 'bilan', appliesToWaterMetric: true }),
      {
        applicable: true,
        value: 500,
      }
    )
    await evaluateRule(
      simulation,
      await ruleFactory.create({
        name: 'transport',
        appliesToWaterMetric: false,
      }),
      {
        applicable: true,
        value: 400,
      }
    )
    await evaluateRule(
      simulation,
      await ruleFactory.create({
        name: 'transport . voiture',
        appliesToWaterMetric: false,
      }),
      { applicable: true, value: 123.5 }
    )

    const resolved = await resolveComputedResults(simulation)

    expect(resolved).toEqual(stored)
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
})
