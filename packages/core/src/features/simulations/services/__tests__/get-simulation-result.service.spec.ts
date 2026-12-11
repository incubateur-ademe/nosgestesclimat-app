import { randomUUID } from 'node:crypto'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { prisma } from '../../../../prisma/client.ts'
import { emptyDatabase } from '../../../../test-utils/empty-database.ts'
import { createTestLogger } from '../../../../test-utils/logger.ts'
import { groupFactory } from '../../../groups/factories/group.factory.ts'
import { pollFactory } from '../../../polls/factories/poll.factory.ts'
import { userFactory } from '../../../users/factories/user.factory.ts'
import { simulationFactory } from '../../factories/simulation.factory.ts'
import type { FindImpactCo2Values } from '../get-simulation-footprint-details.service.ts'
import { createGetSimulationResult } from '../get-simulation-result.service.ts'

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
const getSimulationResult = createGetSimulationResult({
  logger,
  findImpactCo2Values: vi.fn<FindImpactCo2Values>(),
})

describe('getSimulationResult', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    footprintDetailsMock.getSimulationFootprintDetails.mockResolvedValue(null)
  })

  afterEach(async () => {
    await emptyDatabase(prisma)
  })

  it('returns null when the simulation does not exist', async () => {
    const user = await userFactory.create()

    const result = await getSimulationResult({
      id: randomUUID(),
      userId: user.id,
      locale: 'fr',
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
      locale: 'fr',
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
      locale: 'fr',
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
      locale: 'fr',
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
      locale: 'fr',
    })

    expect(result?.group).toEqual(
      expect.objectContaining({
        type: 'poll',
        value: expect.objectContaining({ id: lastPoll.id }),
      })
    )
  })

  it('calls getSimulationFootprintDetails with the simulation id, the user id and the locale', async () => {
    const user = await userFactory.create()
    const simulation = await simulationFactory
      .withModelRegion('FR')
      .withValidComputedResults()
      .params({ userId: user.id })
      .create()

    await getSimulationResult({
      id: simulation.id,
      userId: user.id,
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
      .withValidComputedResults()
      .params({ userId: user.id })
      .create()

    await getSimulationResult({
      id: simulation.id,
      userId: user.id,
      locale: 'fr',
    })

    expect(migrateSimulationIfNeeded).toHaveBeenCalledTimes(1)
    expect(migrateSimulationIfNeeded).toHaveBeenCalledWith(
      expect.objectContaining({ id: simulation.id, userId: user.id })
    )
  })
})
