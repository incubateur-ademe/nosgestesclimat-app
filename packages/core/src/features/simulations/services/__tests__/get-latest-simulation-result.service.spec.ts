import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { prisma } from '../../../../prisma/client.ts'
import { emptyDatabase } from '../../../../test-utils/empty-database.ts'
import { createTestLogger } from '../../../../test-utils/logger.ts'
import { groupFactory } from '../../../groups/factories/group.factory.ts'
import { pollFactory } from '../../../polls/factories/poll.factory.ts'
import { userFactory } from '../../../users/factories/user.factory.ts'
import { computedResultsFactory } from '../../factories/computed-results.factory.ts'
import { simulationFactory } from '../../factories/simulation.factory.ts'
import {
  evaluateSimulationWith,
  footprintModel,
} from '../../test-utils/rule-evaluations.ts'
import { createGetLatestSimulationResult } from '../get-latest-simulation-result.service.ts'
import type { FetchManyEcv } from '../get-simulation-footprint-details.service.ts'

vi.mock('../../helpers/migrate-simulation.ts', () => ({
  migrateSimulationIfNeeded: vi.fn((simulation) => simulation),
}))

const footprintDetailsMock = vi.hoisted(() => ({
  getSimulationFootprintDetails: vi.fn(),
}))

vi.mock('../get-simulation-footprint-details.service.ts', () => ({
  createGetSimulationFootprintDetails: () =>
    footprintDetailsMock.getSimulationFootprintDetails,
}))

const logger = createTestLogger()
const getLatestSimulationResult = createGetLatestSimulationResult({
  logger,
  fetchManyEcv: vi.fn<FetchManyEcv>(),
})

describe('getLatestSimulationResult', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    footprintDetailsMock.getSimulationFootprintDetails.mockResolvedValue(null)
  })

  afterEach(async () => {
    await emptyDatabase(prisma)
  })

  it('returns null when the user has no completed simulations', async () => {
    const user = await userFactory.create()

    const result = await getLatestSimulationResult({
      userId: user.id,
      withTendency: false,
      locale: 'fr',
    })

    expect(result).toBeNull()
  })

  it('ignores in-progress simulations', async () => {
    const user = await userFactory.create()
    await simulationFactory
      .withModelRegion('FR')
      .withStatus('answering_major_questions')
      .withValidComputedResults()
      .params({ userId: user.id })
      .create()

    const result = await getLatestSimulationResult({
      userId: user.id,
      withTendency: false,
      locale: 'fr',
    })

    expect(result).toBeNull()
  })

  it('returns a plain result for the latest completed simulation when withTendency is false', async () => {
    const user = await userFactory.create()
    const [, latest] = await Promise.all([
      simulationFactory
        .withModelRegion('FR')
        .withStatus('full_result_seen')
        .withValidComputedResults()
        .params({ userId: user.id, date: new Date('2024-01-01') })
        .create(),
      simulationFactory
        .withModelRegion('FR')
        .withStatus('full_result_seen')
        .withValidComputedResults()
        .params({ userId: user.id, date: new Date('2024-02-01') })
        .create(),
    ])

    const result = await getLatestSimulationResult({
      userId: user.id,
      withTendency: false,
      locale: 'fr',
    })

    expect(result).toEqual(
      expect.objectContaining({
        tendency: null,
        group: null,
      })
    )
    expect(result?.simulation.id).toBe(latest.id)
  })

  it('does not compute a tendency when withTendency is false even if a previous simulation exists', async () => {
    const user = await userFactory.create()
    await Promise.all([
      simulationFactory
        .withModelRegion('FR')
        .withStatus('full_result_seen')
        .withValidComputedResults()
        .params({ userId: user.id, date: new Date('2024-01-01') })
        .create(),
      simulationFactory
        .withModelRegion('FR')
        .withStatus('full_result_seen')
        .withValidComputedResults()
        .params({ userId: user.id, date: new Date('2024-02-01') })
        .create(),
    ])

    const result = await getLatestSimulationResult({
      userId: user.id,
      withTendency: false,
      locale: 'fr',
    })

    expect(result?.tendency).toBeNull()
  })

  it('returns an increasing tendency when the footprint went up', async () => {
    const user = await userFactory.create()
    await Promise.all([
      simulationFactory
        .withModelRegion('FR')
        .withStatus('full_result_seen')
        .params({
          userId: user.id,
          date: new Date('2024-01-01'),
          computedResults: computedResultsFactory
            .valid()
            .withCarboneBilan(800)
            .build(),
        })
        .create(),
      simulationFactory
        .withModelRegion('FR')
        .withStatus('full_result_seen')
        .params({
          userId: user.id,
          date: new Date('2024-02-01'),
          computedResults: computedResultsFactory
            .valid()
            .withCarboneBilan(1200)
            .build(),
        })
        .create(),
    ])

    const result = await getLatestSimulationResult({
      userId: user.id,
      withTendency: true,
      locale: 'fr',
    })

    expect(result).toEqual(expect.objectContaining({ tendency: 'increase' }))
  })

  it('returns a decreasing tendency when the footprint went down', async () => {
    const user = await userFactory.create()
    await Promise.all([
      simulationFactory
        .withModelRegion('FR')
        .withStatus('full_result_seen')
        .params({
          userId: user.id,
          date: new Date('2024-01-01'),
          computedResults: computedResultsFactory
            .valid()
            .withCarboneBilan(1200)
            .build(),
        })
        .create(),
      simulationFactory
        .withModelRegion('FR')
        .withStatus('full_result_seen')
        .params({
          userId: user.id,
          date: new Date('2024-02-01'),
          computedResults: computedResultsFactory
            .valid()
            .withCarboneBilan(800)
            .build(),
        })
        .create(),
    ])

    const result = await getLatestSimulationResult({
      userId: user.id,
      withTendency: true,
      locale: 'fr',
    })

    expect(result).toEqual(expect.objectContaining({ tendency: 'decrease' }))
  })

  it('returns the stored column without querying rule evaluations', async () => {
    const user = await userFactory.create()
    const column = computedResultsFactory
      .empty({ withZeroedSubcategories: true })
      .build({
        carbone: {
          bilan: 1000,
          categories: { transport: 400 },
          subcategories: { 'transport . voiture': 123.5 },
        },
        eau: { bilan: 500 },
      })
    const simulation = await simulationFactory
      .withModelRegion('FR')
      .withStatus('full_result_seen')
      .withCompletedComputation()
      .params({ userId: user.id, computedResults: column })
      .create()

    await evaluateSimulationWith(
      simulation,
      footprintModel({
        carbone: { bilan: 1000, transport: 400, 'transport . voiture': 123.5 },
        eau: { bilan: 500 },
      })
    )
    const findEvaluations = vi.spyOn(prisma.ruleEvaluation, 'findMany')

    const result = await getLatestSimulationResult({
      userId: user.id,
      withTendency: false,
      locale: 'fr',
    })

    expect(result?.simulation.computedResults).toEqual(column)
    expect(findEvaluations).not.toHaveBeenCalled()
    expect(logger.warn).not.toHaveBeenCalled()
    expect(logger.error).not.toHaveBeenCalled()
  })

  it('does not warn when the latest simulation has no rule evaluations', async () => {
    const user = await userFactory.create()
    const simulation = await simulationFactory
      .withModelRegion('FR')
      .withStatus('full_result_seen')
      .withFailedComputation()
      .withValidComputedResults()
      .params({ userId: user.id })
      .create()

    const result = await getLatestSimulationResult({
      userId: user.id,
      withTendency: false,
      locale: 'fr',
    })

    expect(result?.simulation.computedResults).toEqual(
      simulation.computedResults
    )
    expect(logger.warn).not.toHaveBeenCalled()
    expect(logger.error).not.toHaveBeenCalled()
  })

  it('serves the stored column without comparing it to the rule evaluations', async () => {
    const user = await userFactory.create()
    const stored = computedResultsFactory
      .empty({ withZeroedSubcategories: true })
      .build({
        carbone: {
          bilan: 999,
          categories: { transport: 400 },
          subcategories: { 'transport . voiture': 100 },
        },
        eau: { bilan: 500 },
      })
    const simulation = await simulationFactory
      .withModelRegion('FR')
      .withStatus('full_result_seen')
      .withCompletedComputation()
      .params({ userId: user.id, computedResults: stored })
      .create()

    await evaluateSimulationWith(
      simulation,
      footprintModel({
        carbone: { bilan: 1000, transport: 400, 'transport . voiture': 123.5 },
        eau: { bilan: 500 },
      })
    )
    const findEvaluations = vi.spyOn(prisma.ruleEvaluation, 'findMany')

    const result = await getLatestSimulationResult({
      userId: user.id,
      withTendency: false,
      locale: 'fr',
    })

    expect(result?.simulation.computedResults).toEqual(stored)
    expect(findEvaluations).not.toHaveBeenCalled()
    expect(logger.warn).not.toHaveBeenCalled()
    expect(logger.error).not.toHaveBeenCalled()
  })

  it('reads the previous simulation as well when withTendency is set, without resolving rule evaluations', async () => {
    const user = await userFactory.create()
    await simulationFactory
      .withModelRegion('FR')
      .withStatus('full_result_seen')
      .withValidComputedResults()
      .params({ userId: user.id, date: new Date('2024-01-01') })
      .create()
    const latest = await simulationFactory
      .withModelRegion('FR')
      .withStatus('full_result_seen')
      .withValidComputedResults()
      .params({ userId: user.id, date: new Date('2024-02-01') })
      .create()

    const result = await getLatestSimulationResult({
      userId: user.id,
      withTendency: true,
      locale: 'fr',
    })

    expect(result?.simulation.id).toBe(latest.id)
    expect(result?.tendency).not.toBeNull()
    expect(logger.warn).not.toHaveBeenCalled()
    expect(logger.error).not.toHaveBeenCalled()
  })

  it('serves the stored column of the latest simulation without logging when withTendency is false', async () => {
    const user = await userFactory.create()
    await simulationFactory
      .withModelRegion('FR')
      .withStatus('full_result_seen')
      .withValidComputedResults()
      .params({ userId: user.id, date: new Date('2024-01-01') })
      .create()
    const latest = await simulationFactory
      .withModelRegion('FR')
      .withStatus('full_result_seen')
      .withValidComputedResults()
      .params({ userId: user.id, date: new Date('2024-02-01') })
      .create()

    const result = await getLatestSimulationResult({
      userId: user.id,
      withTendency: false,
      locale: 'fr',
    })

    expect(result?.simulation.id).toBe(latest.id)
    expect(result?.simulation.computedResults).toEqual(latest.computedResults)
    expect(logger.warn).not.toHaveBeenCalled()
    expect(logger.error).not.toHaveBeenCalled()
  })

  it('computes the tendency from the stored bilans, ignoring the rule evaluations', async () => {
    const user = await userFactory.create()
    const zeroedColumn = (bilan: number) =>
      computedResultsFactory
        .empty({ withZeroedSubcategories: true })
        .build({ carbone: { bilan } })
    const previous = await simulationFactory
      .withModelRegion('FR')
      .withStatus('full_result_seen')
      .withCompletedComputation()
      .params({
        userId: user.id,
        date: new Date('2024-01-01'),
        computedResults: zeroedColumn(800),
      })
      .create()
    const latest = await simulationFactory
      .withModelRegion('FR')
      .withStatus('full_result_seen')
      .withCompletedComputation()
      .params({
        userId: user.id,
        date: new Date('2024-02-01'),
        computedResults: zeroedColumn(1200),
      })
      .create()
    // The evaluations disagree with the stored columns: still ignored.
    await evaluateSimulationWith(
      previous,
      footprintModel({ carbone: { bilan: 100 } })
    )
    await evaluateSimulationWith(
      latest,
      footprintModel({ carbone: { bilan: 2000 } })
    )

    const result = await getLatestSimulationResult({
      userId: user.id,
      withTendency: true,
      locale: 'fr',
    })

    expect(result?.simulation.computedResults.carbone.bilan).toBe(1200)
    expect(result?.tendency).toBe('increase')
    expect(logger.warn).not.toHaveBeenCalled()
    expect(logger.error).not.toHaveBeenCalled()
  })

  it('returns a plain result when withTendency is true but there is no previous completed simulation', async () => {
    const user = await userFactory.create()
    const simulation = await simulationFactory
      .withModelRegion('FR')
      .withStatus('full_result_seen')
      .withValidComputedResults()
      .params({ userId: user.id })
      .create()

    const result = await getLatestSimulationResult({
      userId: user.id,
      withTendency: true,
      locale: 'fr',
    })

    expect(result).toEqual(
      expect.objectContaining({
        tendency: null,
      })
    )
    expect(result?.simulation.id).toBe(simulation.id)
  })

  it('does not return another user simulation', async () => {
    const [user, other] = await Promise.all([
      userFactory.create(),
      userFactory.create(),
    ])
    await simulationFactory
      .withStatus('full_result_seen')
      .withValidComputedResults()
      .params({ userId: other.id })
      .create()

    const result = await getLatestSimulationResult({
      userId: user.id,
      withTendency: false,
      locale: 'fr',
    })

    expect(result).toBeNull()
  })

  it('does not mix tendency computation across users', async () => {
    const [user, other] = await Promise.all([
      userFactory.create(),
      userFactory.create(),
    ])
    await Promise.all([
      simulationFactory
        .withModelRegion('FR')
        .withStatus('full_result_seen')
        .withValidComputedResults()
        .params({ userId: other.id, date: new Date('2024-01-01') })
        .create(),
      simulationFactory
        .withModelRegion('FR')
        .withStatus('full_result_seen')
        .withValidComputedResults()
        .params({ userId: other.id, date: new Date('2024-02-01') })
        .create(),
    ])
    const simulation = await simulationFactory
      .withModelRegion('FR')
      .withStatus('full_result_seen')
      .withValidComputedResults()
      .params({ userId: user.id, date: new Date('2024-03-01') })
      .create()

    const result = await getLatestSimulationResult({
      userId: user.id,
      withTendency: true,
      locale: 'fr',
    })

    expect(result).toEqual(expect.objectContaining({ tendency: null }))
    expect(result?.simulation.id).toBe(simulation.id)
  })

  it('resolves group info with type "group" when the latest simulation belongs to a group', async () => {
    const user = await userFactory.create()
    const group = await groupFactory.create()
    const simulation = await simulationFactory
      .withModelRegion('FR')
      .withStatus('full_result_seen')
      .withValidComputedResults()
      .params({ userId: user.id })
      .create()
    await prisma.groupParticipant.create({
      data: { userId: user.id, simulationId: simulation.id, groupId: group.id },
    })

    const result = await getLatestSimulationResult({
      userId: user.id,
      withTendency: false,
      locale: 'fr',
    })

    expect(result?.group).toEqual({
      type: 'group',
      value: group,
    })
  })

  it('resolves group info with type "poll" when the latest simulation belongs to a poll but no group', async () => {
    const user = await userFactory.create()
    const poll = await pollFactory.create()
    const simulation = await simulationFactory
      .withModelRegion('FR')
      .withStatus('full_result_seen')
      .withValidComputedResults()
      .params({ userId: user.id })
      .create()
    await prisma.simulationPoll.create({
      data: { simulationId: simulation.id, pollId: poll.id },
    })

    const result = await getLatestSimulationResult({
      userId: user.id,
      withTendency: false,
      locale: 'fr',
    })

    expect(result?.group).toEqual({
      type: 'poll',
      value: {
        id: poll.id,
        name: poll.name,
        slug: poll.slug,
        mode: poll.mode,
        organisation: {
          name: poll.organisation.name,
          slug: poll.organisation.slug,
        },
      },
    })
  })

  it('calls getSimulationFootprintDetails with the latest simulation id, the user id and the locale', async () => {
    const user = await userFactory.create()
    const simulation = await simulationFactory
      .withModelRegion('FR')
      .withStatus('full_result_seen')
      .withValidComputedResults()
      .params({ userId: user.id })
      .create()

    await getLatestSimulationResult({
      userId: user.id,
      withTendency: false,
      locale: 'en',
    })

    expect(
      footprintDetailsMock.getSimulationFootprintDetails
    ).toHaveBeenCalledWith({
      simulationId: simulation.id,
      userId: user.id,
      locale: 'en',
    })
  })

  it('delegates migration to migrateSimulationIfNeeded', async () => {
    const { migrateSimulationIfNeeded } =
      await import('../../helpers/migrate-simulation.ts')
    const user = await userFactory.create()
    const simulation = await simulationFactory
      .withModelRegion('FR')
      .withStatus('full_result_seen')
      .withValidComputedResults()
      .params({ userId: user.id })
      .create()

    await getLatestSimulationResult({
      userId: user.id,
      withTendency: false,
      locale: 'fr',
    })

    expect(migrateSimulationIfNeeded).toHaveBeenCalledTimes(1)
    expect(migrateSimulationIfNeeded).toHaveBeenCalledWith(
      expect.objectContaining({ id: simulation.id, userId: user.id })
    )
  })

  it('includes the computation status when a computation row exists, and null otherwise', async () => {
    const user = await userFactory.create()
    await simulationFactory
      .withModelRegion('FR')
      .withStatus('full_result_seen')
      .withValidComputedResults()
      .params({ userId: user.id, date: new Date('2024-01-01') })
      .create()

    const withoutJob = await getLatestSimulationResult({
      userId: user.id,
      withTendency: false,
      locale: 'fr',
    })
    expect(withoutJob?.computationStatus).toBeNull()

    await simulationFactory
      .withModelRegion('FR')
      .withStatus('full_result_seen')
      .withPendingComputation()
      .withValidComputedResults()
      .params({ userId: user.id, date: new Date('2024-02-01') })
      .create()

    const withJob = await getLatestSimulationResult({
      userId: user.id,
      withTendency: false,
      locale: 'fr',
    })
    expect(withJob?.computationStatus).toBe('pending')
  })
})
