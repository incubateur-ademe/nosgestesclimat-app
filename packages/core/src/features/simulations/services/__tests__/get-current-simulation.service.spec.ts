import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { prisma } from '../../../../prisma/client.ts'
import { emptyDatabase } from '../../../../test-utils/empty-database.ts'
import { createTestLogger } from '../../../../test-utils/logger.ts'
import { userFactory } from '../../../users/factories/user.factory.ts'
import { computedResultsFactory } from '../../factories/computed-results.factory.ts'
import { simulationFactory } from '../../factories/simulation.factory.ts'
import type { Simulation } from '../../types/simulation.ts'
import { getCurrentSimulation } from '../get-current-simulation.service.ts'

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

describe('getCurrentSimulation', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  afterEach(async () => {
    await emptyDatabase(prisma)
  })

  it('returns null when the user has no simulations', async () => {
    const user = await userFactory.create()

    const result = await getCurrentSimulation({ userId: user.id, logger })

    expect(result).toBeNull()
  })

  it('returns the latest simulation ordered by date', async () => {
    const user = await userFactory.create()
    const [, latest] = await Promise.all([
      simulationFactory
        .withModelRegion('FR')
        .withProgression(0.2)
        .withValidComputedResults()
        .params({
          userId: user.id,
          date: new Date('2024-01-01'),
        })
        .create(),
      simulationFactory
        .withModelRegion('FR')
        .withProgression(0.5)
        .withValidComputedResults()
        .params({
          userId: user.id,
          date: new Date('2024-02-01'),
        })
        .create(),
    ])

    const result = await getCurrentSimulation({ userId: user.id, logger })

    expect(result).toEqual({
      id: latest.id,
      date: latest.date,
      model: {
        region: 'FR',
        locale: 'fr',
        version: { publishedTag: expect.any(String) },
      },
      progression: 0.5,
      situation: {},
      foldedSteps: [],
      computedResults: computedResultsFactory.valid().build(),
      createdAt: latest.createdAt,
      updatedAt: latest.updatedAt,
      userId: user.id,
    })
  })

  it('does not return another user simulation', async () => {
    const [user, other] = await Promise.all([
      userFactory.create(),
      userFactory.create(),
    ])
    await simulationFactory
      .withProgression(0.5)
      .withValidComputedResults()
      .params({ userId: other.id })
      .create()

    const result = await getCurrentSimulation({ userId: user.id, logger })

    expect(result).toBeNull()
  })

  it('returns null when the latest simulation has invalid computedResults', async () => {
    const user = await userFactory.create()
    await simulationFactory
      .withProgression(0.5)
      .withDeprecatedComputedResults()
      .params({ userId: user.id })
      .create()

    const result = await getCurrentSimulation({ userId: user.id, logger })

    expect(result).toBeNull()
  })

  it('returns null when the model string cannot be parsed', async () => {
    const user = await userFactory.create()
    const simulation = await simulationFactory
      .withProgression(0.5)
      .withValidComputedResults()
      .params({ userId: user.id })
      .create()

    await prisma.simulation.update({
      where: { id: simulation.id },
      data: { model: 'FR-de-1.2.3' },
    })

    const result = await getCurrentSimulation({ userId: user.id, logger })

    expect(result).toBeNull()
  })

  it('serves the simulation through the read step', async () => {
    const user = await userFactory.create()
    const simulation = await simulationFactory
      .withModelRegion('FR')
      .withProgression(0.5)
      .withValidComputedResults()
      .params({ userId: user.id })
      .create()
    const served = {
      ...simulation,
      computedResults: computedResultsFactory.withCarboneBilan(42).build(),
    }
    readSimulations.mockResolvedValueOnce([served])

    const result = await getCurrentSimulation({ userId: user.id, logger })

    expect(createReadSimulations).toHaveBeenCalledWith({ logger })
    expect(readSimulations).toHaveBeenCalledExactlyOnceWith([simulation])
    expect(result).toEqual(served)
  })
})
