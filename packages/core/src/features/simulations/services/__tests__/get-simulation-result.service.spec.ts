import { randomUUID } from 'node:crypto'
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
import { getSimulationResult } from '../get-simulation-result.service.ts'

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

describe('getSimulationResult', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  afterEach(async () => {
    await emptyDatabase(prisma)
  })

  it('returns null when the simulation does not exist', async () => {
    const user = await userFactory.create()

    const result = await getSimulationResult({
      id: randomUUID(),
      userId: user.id,
      logger,
    })

    expect(result).toBeNull()
  })

  it('does not return a simulation belonging to another user', async () => {
    const [user, other] = await Promise.all([
      userFactory.create(),
      userFactory.create(),
    ])
    const simulation = await simulationFactory
      .withModelRegion('FR')
      .withValidComputedResults()
      .params({ userId: other.id })
      .create()

    const result = await getSimulationResult({
      id: simulation.id,
      userId: user.id,
      logger,
    })

    expect(result).toBeNull()
  })

  it('returns a plain result with null group when the simulation has no group or poll', async () => {
    const user = await userFactory.create()
    const simulation = await simulationFactory
      .withModelRegion('FR')
      .withValidComputedResults()
      .params({ userId: user.id })
      .create()

    const result = await getSimulationResult({
      id: simulation.id,
      userId: user.id,
      logger,
    })

    expect(result).toEqual(
      expect.objectContaining({
        tendency: null,
        group: null,
      })
    )
    expect(result?.simulation.id).toBe(simulation.id)
  })

  it('resolves group info with type "group" when the simulation belongs to a group', async () => {
    const user = await userFactory.create()
    const group = await groupFactory.create()
    const simulation = await simulationFactory
      .withModelRegion('FR')
      .withValidComputedResults()
      .params({ userId: user.id })
      .create()
    await prisma.groupParticipant.create({
      data: { userId: user.id, simulationId: simulation.id, groupId: group.id },
    })

    const result = await getSimulationResult({
      id: simulation.id,
      userId: user.id,
      logger,
    })

    expect(result?.group).toEqual({
      type: 'group',
      value: group,
    })
  })

  it('resolves group info with type "poll" when the simulation belongs to a poll but no group', async () => {
    const user = await userFactory.create()
    const poll = await pollFactory.create()
    const simulation = await simulationFactory
      .withModelRegion('FR')
      .withValidComputedResults()
      .params({ userId: user.id })
      .create()
    await prisma.simulationPoll.create({
      data: { simulationId: simulation.id, pollId: poll.id },
    })

    const result = await getSimulationResult({
      id: simulation.id,
      userId: user.id,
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

  it('resolves the most recently joined poll when the simulation has several', async () => {
    const user = await userFactory.create()
    const [firstPoll, lastPoll] = await Promise.all([
      pollFactory.create(),
      pollFactory.create(),
    ])
    const simulation = await simulationFactory
      .withModelRegion('FR')
      .withValidComputedResults()
      .params({ userId: user.id })
      .withPollId(firstPoll.id, { createdAt: new Date('2024-01-01') })
      .withPollId(lastPoll.id, { createdAt: new Date('2024-06-01') })
      .create()

    const result = await getSimulationResult({
      id: simulation.id,
      userId: user.id,
      logger,
    })

    expect(result?.group).toEqual(
      expect.objectContaining({
        type: 'poll',
        value: expect.objectContaining({ id: lastPoll.id }),
      })
    )
  })

  it('serves the simulation through the read step', async () => {
    const user = await userFactory.create()
    const simulation = await simulationFactory
      .withModelRegion('FR')
      .completed()
      .withValidComputedResults()
      .params({ userId: user.id })
      .create()
    const served = {
      ...simulation,
      computedResults: computedResultsFactory.withCarboneBilan(42).build(),
    }
    readSimulations.mockResolvedValueOnce([served])

    const result = await getSimulationResult({
      id: simulation.id,
      userId: user.id,
      logger,
    })

    expect(createReadSimulations).toHaveBeenCalledWith({ logger })
    expect(readSimulations).toHaveBeenCalledExactlyOnceWith([simulation])
    expect(result?.simulation).toEqual(served)
  })
})
