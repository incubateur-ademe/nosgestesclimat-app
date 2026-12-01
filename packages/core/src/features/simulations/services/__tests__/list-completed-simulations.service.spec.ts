import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { prisma } from '../../../../prisma/client.ts'
import { emptyDatabase } from '../../../../test-utils/empty-database.ts'
import { createTestLogger } from '../../../../test-utils/logger.ts'
import { userFactory } from '../../../users/factories/user.factory.ts'
import { computedResultsFactory } from '../../factories/computed-results.factory.ts'
import { simulationFactory } from '../../factories/simulation.factory.ts'
import type { Simulation } from '../../types/simulation.ts'
import { listCompletedSimulations } from '../list-completed-simulations.service.ts'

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

describe('listCompletedSimulations', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  afterEach(async () => {
    await emptyDatabase(prisma)
  })

  it('returns an empty array when the user has no simulations', async () => {
    const user = await userFactory.create()

    const result = await listCompletedSimulations({ userId: user.id, logger })

    expect(result).toEqual([])
  })

  it('returns an empty array when the user has only in-progress simulations', async () => {
    const user = await userFactory.create()
    await simulationFactory
      .withModelRegion('FR')
      .withProgression(0.5)
      .withValidComputedResults()
      .params({
        userId: user.id,
        date: new Date('2024-02-01'),
      })
      .create()

    const result = await listCompletedSimulations({ userId: user.id, logger })

    expect(result).toEqual([])
  })

  it('returns completed simulations ordered by date descending', async () => {
    const user = await userFactory.create()
    const [older, newer] = await Promise.all([
      simulationFactory
        .withModelRegion('FR')
        .completed()
        .withValidComputedResults()
        .params({
          userId: user.id,
          date: new Date('2024-01-01'),
        })
        .create(),
      simulationFactory
        .withModelRegion('FR')
        .completed()
        .withValidComputedResults()
        .params({
          userId: user.id,
          date: new Date('2024-02-01'),
        })
        .create(),
    ])

    const result = await listCompletedSimulations({ userId: user.id, logger })

    expect(result).toEqual([
      {
        id: newer.id,
        date: newer.date,
        model: {
          region: 'FR',
          locale: 'fr',
          version: { publishedTag: expect.any(String) },
        },
        progression: 1,
        situation: {},
        foldedSteps: [],
        computedResults: computedResultsFactory.valid().build(),
        createdAt: newer.createdAt,
        updatedAt: newer.updatedAt,
        userId: user.id,
      },
      expect.objectContaining({ id: older.id, progression: 1 }),
    ])
  })

  it('ignores in-progress simulations and returns only completed ones', async () => {
    const user = await userFactory.create()
    const [completed] = await Promise.all([
      simulationFactory
        .withModelRegion('FR')
        .completed()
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

    const result = await listCompletedSimulations({ userId: user.id, logger })

    expect(result).toHaveLength(1)
    expect(result[0].id).toBe(completed.id)
  })

  it('does not return another user simulations', async () => {
    const [user, other] = await Promise.all([
      userFactory.create(),
      userFactory.create(),
    ])
    await simulationFactory
      .completed()
      .withValidComputedResults()
      .params({ userId: other.id })
      .create()

    const result = await listCompletedSimulations({ userId: user.id, logger })

    expect(result).toEqual([])
  })

  it('respects the limit', async () => {
    const user = await userFactory.create()
    await Promise.all([
      simulationFactory
        .withModelRegion('FR')
        .completed()
        .withValidComputedResults()
        .params({
          userId: user.id,
          date: new Date('2024-01-01'),
        })
        .create(),
      simulationFactory
        .withModelRegion('FR')
        .completed()
        .withValidComputedResults()
        .params({
          userId: user.id,
          date: new Date('2024-02-01'),
        })
        .create(),
      simulationFactory
        .withModelRegion('FR')
        .completed()
        .withValidComputedResults()
        .params({
          userId: user.id,
          date: new Date('2024-03-01'),
        })
        .create(),
    ])

    const result = await listCompletedSimulations({
      userId: user.id,
      limit: 2,
      logger,
    })

    expect(result).toHaveLength(2)
  })

  it('defaults the limit to 10 when none is provided', async () => {
    const user = await userFactory.create()
    await Promise.all(
      Array.from({ length: 11 }, () =>
        simulationFactory
          .withModelRegion('FR')
          .completed()
          .withValidComputedResults()
          .params({
            userId: user.id,
            date: new Date('2024-01-01'),
          })
          .create()
      ).map((promise, i) =>
        promise.then((simulation) =>
          prisma.simulation.update({
            where: { id: simulation.id },
            data: { date: new Date(2024, 0, 1 + i) },
          })
        )
      )
    )

    const result = await listCompletedSimulations({ userId: user.id, logger })

    expect(result).toHaveLength(10)
  })

  it('filters out simulations with invalid computedResults', async () => {
    const user = await userFactory.create()
    await simulationFactory
      .completed()
      .withDeprecatedComputedResults()
      .params({ userId: user.id })
      .create()

    const result = await listCompletedSimulations({ userId: user.id, logger })

    expect(result).toEqual([])
  })

  it('filters out simulations whose model string cannot be parsed', async () => {
    const user = await userFactory.create()
    const simulation = await simulationFactory
      .completed()
      .withValidComputedResults()
      .params({ userId: user.id })
      .create()

    await prisma.simulation.update({
      where: { id: simulation.id },
      data: { model: 'FR-de-1.2.3' },
    })

    const result = await listCompletedSimulations({ userId: user.id, logger })

    expect(result).toEqual([])
  })

  it('serves the simulations through the read step as one batch', async () => {
    const user = await userFactory.create()
    const [older, newer] = await Promise.all([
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
    const served = [newer, older].map((simulation) => ({
      ...simulation,
      computedResults: computedResultsFactory.withCarboneBilan(42).build(),
    }))
    readSimulations.mockResolvedValueOnce(served)

    const result = await listCompletedSimulations({ userId: user.id, logger })

    expect(createReadSimulations).toHaveBeenCalledWith({ logger })
    expect(readSimulations).toHaveBeenCalledExactlyOnceWith([newer, older])
    expect(result).toEqual(served)
  })
})
