import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { success } from '../../../../lib/result.ts'
import { prisma } from '../../../../prisma/client.ts'
import { emptyDatabase } from '../../../../test-utils/empty-database.ts'
import { createTestLogger } from '../../../../test-utils/logger.ts'
import { computedResultsFactory } from '../../../simulations/factories/computed-results.factory.ts'
import { simulationFactory } from '../../../simulations/factories/simulation.factory.ts'
import type { Simulation } from '../../../simulations/types/simulation.ts'
import { userFactory } from '../../../users/factories/user.factory.ts'
import { pollFactory } from '../../factories/poll.factory.ts'
import { getPollParticipationOptions } from '../get-poll-participation-options.service.ts'
import { createParticipateToPoll } from '../participate-to-poll.service.ts'

const { createReadSimulations, readSimulations } = vi.hoisted(() => {
  const readSimulations = vi.fn((simulations: Simulation[]) =>
    Promise.resolve(simulations)
  )
  return {
    readSimulations,
    createReadSimulations: vi.fn(() => readSimulations),
  }
})

vi.mock('../../../simulations/services/read-simulations.service.ts', () => ({
  createReadSimulations,
}))

const logger = createTestLogger()

/** The simulation as the read step serves it, with the given carbon bilan. */
const servedWithBilan = (
  simulation: Simulation,
  bilan: number
): Simulation => ({
  ...simulation,
  computedResults: computedResultsFactory.withCarboneBilan(bilan).build(),
})

const SIX_MONTHS_MS = 6 * 30 * 24 * 3600 * 1000

describe('getPollParticipationOptions', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  afterEach(async () => {
    await emptyDatabase(prisma)
  })

  it('does not offer to reuse a simulation when the user has none', async () => {
    const user = await userFactory.create()
    const poll = await pollFactory.create()

    const result = await getPollParticipationOptions({
      poll,
      userId: user.id,
      logger,
    })

    expect(result).toEqual({
      currentPollSimulation: null,
      canReuseExistingSimulation: false,
    })
  })

  it('returns the user existing participation to this poll without offering reuse another simulation', async () => {
    const user = await userFactory.create()
    const poll = await pollFactory.create()
    const simulation = await simulationFactory
      .withModelRegion('FR')
      .withProgression(0.5)
      .withValidComputedResults()
      .params({ userId: user.id })
      .create()
    await participateToPoll({
      userId: user.id,
      pollId: poll.id,
      simulationId: simulation.id,
    })

    const result = await getPollParticipationOptions({
      poll,
      userId: user.id,
      logger,
    })

    expect(result.canReuseExistingSimulation).toBe(false)
    expect(result.currentPollSimulation?.id).toBe(simulation.id)
  })

  it('does not offer to reuse a completed simulation when the user already started one for this poll', async () => {
    const user = await userFactory.create()
    const poll = await pollFactory.create()
    const pollSimulation = await simulationFactory
      .withModelRegion('FR')
      .withProgression(0.5)
      .withValidComputedResults()
      .params({ userId: user.id, date: new Date('2024-06-01') })
      .create()
    await participateToPoll({
      userId: user.id,
      pollId: poll.id,
      simulationId: pollSimulation.id,
    })
    await simulationFactory
      .withModelRegion('FR')
      .completed()
      .withValidComputedResults()
      .params({ userId: user.id, date: new Date('2024-05-01') })
      .create()

    const result = await getPollParticipationOptions({
      poll,
      userId: user.id,
      logger,
    })

    expect(result.canReuseExistingSimulation).toBe(false)
    expect(result.currentPollSimulation?.id).toBe(pollSimulation.id)
    // completedSimulation should not appear as reusable
    expect(
      'reusableSimulation' in result ? result.reusableSimulation.id : null
    ).toBeNull()
  })

  it('does not offer to reuse when the user already completed one for this poll', async () => {
    const user = await userFactory.create()
    const poll = await pollFactory.create()
    const pollSimulation = await simulationFactory
      .withModelRegion('FR')
      .completed()
      .withValidComputedResults()
      .params({ userId: user.id, date: new Date('2024-06-01') })
      .create()
    await participateToPoll({
      userId: user.id,
      pollId: poll.id,
      simulationId: pollSimulation.id,
    })
    // Recent completed simulation, eligible for reuse on its own
    await simulationFactory
      .withModelRegion('FR')
      .completed()
      .withValidComputedResults()
      .params({ userId: user.id, date: new Date() })
      .create()

    const result = await getPollParticipationOptions({
      poll,
      userId: user.id,
      logger,
    })

    expect(result.canReuseExistingSimulation).toBe(false)
    expect(result.currentPollSimulation?.id).toBe(pollSimulation.id)
    expect(
      'reusableSimulation' in result ? result.reusableSimulation.id : null
    ).toBeNull()
  })

  it('offers to reuse the user latest completed simulation when eligible', async () => {
    const user = await userFactory.create()
    const poll = await pollFactory.create()
    const completedSimulation = await simulationFactory
      .withModelRegion('FR')
      .completed()
      .withValidComputedResults()
      .params({ userId: user.id, date: new Date() })
      .create()

    const result = await getPollParticipationOptions({
      poll,
      userId: user.id,
      logger,
    })

    expect.assert(result.canReuseExistingSimulation)
    expect(result.reusableSimulation.id).toBe(completedSimulation.id)
    expect(result.reusableSimulationPolls).toEqual([])
    expect(result.currentPollSimulation).toBeNull()
  })

  it('includes the polls the reusable simulation already belongs to, regardless of order', async () => {
    const user = await userFactory.create()
    const poll = await pollFactory.create()
    const otherPoll = await pollFactory.create()
    const completedSimulation = await simulationFactory
      .withModelRegion('FR')
      .completed()
      .withValidComputedResults()
      .params({ userId: user.id, date: new Date() })
      .create()
    await participateToPoll({
      userId: user.id,
      pollId: otherPoll.id,
      simulationId: completedSimulation.id,
    })

    const result = await getPollParticipationOptions({
      poll,
      userId: user.id,
      logger,
    })

    expect.assert(result.canReuseExistingSimulation)
    expect(result.reusableSimulationPolls.map((poll) => poll.id)).toContain(
      otherPoll.id
    )
  })

  it('does not offer reuse for a scolaire poll', async () => {
    const user = await userFactory.create()
    const poll = await pollFactory.scolaire().create()
    await simulationFactory
      .withModelRegion('FR')
      .completed()
      .withValidComputedResults()
      .params({ userId: user.id, date: new Date() })
      .create()

    const result = await getPollParticipationOptions({
      poll,
      userId: user.id,
      logger,
    })

    expect(result.canReuseExistingSimulation).toBe(false)
  })

  it('does not offer reuse when the completed simulation was done in scolaire mode', async () => {
    const user = await userFactory.create()
    const poll = await pollFactory.create()
    await simulationFactory
      .withModelRegion('ED')
      .completed()
      .withValidComputedResults()
      .params({ userId: user.id, date: new Date() })
      .create()

    const result = await getPollParticipationOptions({
      poll,
      userId: user.id,
      logger,
    })

    expect(result.canReuseExistingSimulation).toBe(false)
  })

  it('does not offer reuse when the completed simulation is older than 6 months', async () => {
    const user = await userFactory.create()
    const poll = await pollFactory.create()
    await simulationFactory
      .withModelRegion('FR')
      .completed()
      .withValidComputedResults()
      .params({
        userId: user.id,
        date: new Date(Date.now() - SIX_MONTHS_MS - 24 * 3600 * 1000),
      })
      .create()

    const result = await getPollParticipationOptions({
      poll,
      userId: user.id,
      logger,
    })

    expect(result.canReuseExistingSimulation).toBe(false)
  })

  it('serves both the poll simulation and the reusable simulation through the read step', async () => {
    const user = await userFactory.create()
    const poll = await pollFactory.create()
    const pollSimulation = await simulationFactory
      .withModelRegion('FR')
      .withProgression(0.5)
      .withValidComputedResults()
      .params({ userId: user.id, date: new Date('2024-06-01') })
      .create()
    await participateToPoll({
      userId: user.id,
      pollId: poll.id,
      simulationId: pollSimulation.id,
    })
    const completedSimulation = await simulationFactory
      .withModelRegion('FR')
      .completed()
      .withValidComputedResults()
      .params({ userId: user.id, date: new Date('2024-05-01') })
      .create()
    const served = servedWithBilan(pollSimulation, 42)
    readSimulations.mockResolvedValueOnce([
      served,
      servedWithBilan(completedSimulation, 42),
    ])

    const result = await getPollParticipationOptions({
      poll,
      userId: user.id,
      logger,
    })

    expect(createReadSimulations).toHaveBeenCalledWith({ logger })
    expect(readSimulations).toHaveBeenCalledTimes(1)
    expect(readSimulations).toHaveBeenCalledWith([
      expect.objectContaining({ id: pollSimulation.id }),
      completedSimulation,
    ])
    expect(result.currentPollSimulation).toEqual(served)
  })

  it('offers the reusable simulation as the read step serves it', async () => {
    const user = await userFactory.create()
    const poll = await pollFactory.create()
    const completedSimulation = await simulationFactory
      .withModelRegion('FR')
      .completed()
      .withValidComputedResults()
      .params({ userId: user.id, date: new Date() })
      .create()
    const served = servedWithBilan(completedSimulation, 42)
    readSimulations.mockResolvedValueOnce([served])

    const result = await getPollParticipationOptions({
      poll,
      userId: user.id,
      logger,
    })

    expect(readSimulations).toHaveBeenCalledWith([completedSimulation])
    expect.assert(result.canReuseExistingSimulation)
    expect(result.reusableSimulation).toEqual(served)
  })
})

const participateToPollService = createParticipateToPoll({
  logger: createTestLogger(),
  sendEmail: vi.fn().mockResolvedValue(success()),
  origin: 'https://nosgestesclimat.fr',
  backgroundTaskRunner: vi.fn(),
})

const participateToPoll = ({
  userId,
  pollId,
  simulationId,
}: {
  userId: string
  pollId: string
  simulationId: string
}) =>
  participateToPollService({
    userSession: { id: userId, isAuth: false },
    pollId,
    locale: 'fr',
    reuseSimulationId: simulationId,
  })
