import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { prisma } from '../../../../prisma/client.ts'
import { emptyDatabase } from '../../../../test-utils/empty-database.ts'
import { createTestLogger } from '../../../../test-utils/logger.ts'
import { groupFactory } from '../../../groups/factories/group.factory.ts'
import { pollFactory } from '../../../polls/factories/poll.factory.ts'
import { userFactory } from '../../../users/factories/user.factory.ts'
import { computedResultsFactory } from '../../factories/computed-results.factory.ts'
import { simulationFactory } from '../../factories/simulation.factory.ts'
import type { Simulation } from '../../types/simulation.ts'
import { getLatestSimulationResult } from '../get-latest-simulation-result.service.ts'

const { createReadSimulations, readSimulations } = vi.hoisted(() => {
  const readSimulations = vi.fn((simulations: Simulation[]) =>
    Promise.resolve(simulations)
  )
  return {
    readSimulations,
    createReadSimulations: vi.fn(() => readSimulations),
  }
})

vi.mock('../read-simulations.service.ts', () => ({ createReadSimulations }))

const logger = createTestLogger()

/** The simulation as the read step serves it, with the given carbon bilan. */
const servedWithBilan = (
  simulation: Simulation,
  bilan: number
): Simulation => ({
  ...simulation,
  computedResults: computedResultsFactory.withCarboneBilan(bilan).build(),
})

describe('getLatestSimulationResult', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  afterEach(async () => {
    await emptyDatabase(prisma)
  })

  it('returns null when the user has no completed simulations', async () => {
    const user = await userFactory.create()

    const result = await getLatestSimulationResult({
      userId: user.id,
      withTendency: false,
      logger,
    })

    expect(result).toBeNull()
  })

  it('ignores in-progress simulations', async () => {
    const user = await userFactory.create()
    await simulationFactory
      .withModelRegion('FR')
      .withProgression(0.5)
      .withValidComputedResults()
      .params({ userId: user.id })
      .create()

    const result = await getLatestSimulationResult({
      userId: user.id,
      withTendency: false,
      logger,
    })

    expect(result).toBeNull()
  })

  it('returns a plain result for the latest completed simulation when withTendency is false', async () => {
    const user = await userFactory.create()
    const [, latest] = await Promise.all([
      simulationFactory
        .withModelRegion('FR')
        .completed()
        .withValidComputedResults()
        .params({ userId: user.id, date: new Date('2024-01-01') })
        .create(),
      simulationFactory
        .withModelRegion('FR')
        .completed()
        .withValidComputedResults()
        .params({ userId: user.id, date: new Date('2024-02-01') })
        .create(),
    ])

    const result = await getLatestSimulationResult({
      userId: user.id,
      withTendency: false,
      logger,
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
        .completed()
        .withValidComputedResults()
        .params({ userId: user.id, date: new Date('2024-01-01') })
        .create(),
      simulationFactory
        .withModelRegion('FR')
        .completed()
        .withValidComputedResults()
        .params({ userId: user.id, date: new Date('2024-02-01') })
        .create(),
    ])

    const result = await getLatestSimulationResult({
      userId: user.id,
      withTendency: false,
      logger,
    })

    expect(result?.tendency).toBeNull()
  })

  it('returns an increasing tendency when the footprint went up', async () => {
    const user = await userFactory.create()
    await Promise.all([
      simulationFactory
        .withModelRegion('FR')
        .completed()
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
        .completed()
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
      logger,
    })

    expect(result).toEqual(expect.objectContaining({ tendency: 'increase' }))
  })

  it('returns a decreasing tendency when the footprint went down', async () => {
    const user = await userFactory.create()
    await Promise.all([
      simulationFactory
        .withModelRegion('FR')
        .completed()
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
        .completed()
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
      logger,
    })

    expect(result).toEqual(expect.objectContaining({ tendency: 'decrease' }))
  })

  it('returns a plain result when withTendency is true but there is no previous completed simulation', async () => {
    const user = await userFactory.create()
    const simulation = await simulationFactory
      .withModelRegion('FR')
      .completed()
      .withValidComputedResults()
      .params({ userId: user.id })
      .create()

    const result = await getLatestSimulationResult({
      userId: user.id,
      withTendency: true,
      logger,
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
      .completed()
      .withValidComputedResults()
      .params({ userId: other.id })
      .create()

    const result = await getLatestSimulationResult({
      userId: user.id,
      withTendency: false,
      logger,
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
        .completed()
        .withValidComputedResults()
        .params({ userId: other.id, date: new Date('2024-01-01') })
        .create(),
      simulationFactory
        .withModelRegion('FR')
        .completed()
        .withValidComputedResults()
        .params({ userId: other.id, date: new Date('2024-02-01') })
        .create(),
    ])
    const simulation = await simulationFactory
      .withModelRegion('FR')
      .completed()
      .withValidComputedResults()
      .params({ userId: user.id, date: new Date('2024-03-01') })
      .create()

    const result = await getLatestSimulationResult({
      userId: user.id,
      withTendency: true,
      logger,
    })

    expect(result).toEqual(expect.objectContaining({ tendency: null }))
    expect(result?.simulation.id).toBe(simulation.id)
  })

  it('resolves group info with type "group" when the latest simulation belongs to a group', async () => {
    const user = await userFactory.create()
    const group = await groupFactory.create()
    const simulation = await simulationFactory
      .withModelRegion('FR')
      .completed()
      .withValidComputedResults()
      .params({ userId: user.id })
      .create()
    await prisma.groupParticipant.create({
      data: { userId: user.id, simulationId: simulation.id, groupId: group.id },
    })

    const result = await getLatestSimulationResult({
      userId: user.id,
      withTendency: false,
      logger,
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
      .completed()
      .withValidComputedResults()
      .params({ userId: user.id })
      .create()
    await prisma.simulationPoll.create({
      data: { simulationId: simulation.id, pollId: poll.id },
    })

    const result = await getLatestSimulationResult({
      userId: user.id,
      withTendency: false,
      logger,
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

  it('serves the latest and previous simulations through the read step when withTendency is set', async () => {
    const user = await userFactory.create()
    const [previous, latest] = await Promise.all([
      simulationFactory
        .completed()
        .withValidComputedResults()
        .params({ userId: user.id, date: new Date('2024-01-01') })
        .create(),
      simulationFactory
        .completed()
        .withValidComputedResults()
        .params({ userId: user.id, date: new Date('2024-02-01') })
        .create(),
    ])
    const served = servedWithBilan(latest, 42)
    readSimulations.mockResolvedValueOnce([
      served,
      servedWithBilan(previous, 42),
    ])

    const result = await getLatestSimulationResult({
      userId: user.id,
      withTendency: true,
      logger,
    })

    expect(createReadSimulations).toHaveBeenCalledWith({ logger })
    expect(readSimulations).toHaveBeenCalledTimes(1)
    expect(readSimulations).toHaveBeenCalledWith([latest, previous])
    expect(result?.simulation).toEqual(served)
  })

  it('serves only the latest simulation through the read step when withTendency is false', async () => {
    const user = await userFactory.create()
    const [, latest] = await Promise.all([
      simulationFactory
        .completed()
        .withValidComputedResults()
        .params({ userId: user.id, date: new Date('2024-01-01') })
        .create(),
      simulationFactory
        .completed()
        .withValidComputedResults()
        .params({ userId: user.id, date: new Date('2024-02-01') })
        .create(),
    ])

    await getLatestSimulationResult({
      userId: user.id,
      withTendency: false,
      logger,
    })

    expect(readSimulations).toHaveBeenCalledTimes(1)
    expect(readSimulations).toHaveBeenCalledWith([latest])
  })

  it('computes the tendency from the bilans the read step serves, not the stored ones', async () => {
    const user = await userFactory.create()
    const [previous, latest] = await Promise.all([
      simulationFactory
        .completed()
        .params({
          userId: user.id,
          date: new Date('2024-01-01'),
          computedResults: computedResultsFactory.withCarboneBilan(800).build(),
        })
        .create(),
      simulationFactory
        .completed()
        .params({
          userId: user.id,
          date: new Date('2024-02-01'),
          computedResults: computedResultsFactory
            .withCarboneBilan(1200)
            .build(),
        })
        .create(),
    ])
    readSimulations.mockResolvedValueOnce([
      servedWithBilan(latest, 700),
      servedWithBilan(previous, 900),
    ])

    const result = await getLatestSimulationResult({
      userId: user.id,
      withTendency: true,
      logger,
    })

    expect(result?.tendency).toBe('decrease')
  })
})
