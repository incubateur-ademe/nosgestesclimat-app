import { simulationFactory } from '@nosgestesclimat/core/features/simulations/factories/simulation.factory'
import type { SimulationResult } from '@nosgestesclimat/core/features/simulations/services/get-simulation-result.service'
import { v4 as randomUUID } from 'uuid'
import { beforeEach, describe, expect, it, vi } from 'vitest'

import { serverLoggerMock } from '@/helpers/tests/mockLogger'
import { getUserSession } from '@/services/auth/get-user-session'
import { getSimulationResult } from '../get-simulation-result'

const serviceMock = vi.hoisted(() => ({
  getSimulationResultService: vi.fn(),
}))

const notFoundMock = vi.hoisted(() => vi.fn())

vi.mock('@/logger/logger.server', () => ({ default: serverLoggerMock }))

vi.mock('@/services/auth/get-user-session', () => ({
  getUserSession: vi.fn(),
}))

vi.mock(
  '@nosgestesclimat/core/features/simulations/services/get-simulation-result.service',
  () => ({
    createGetSimulationResult: () => serviceMock.getSimulationResultService,
  })
)

vi.mock('next/navigation', () => ({
  // No-op, like `redirect`: the test decides who throws.
  unstable_rethrow: vi.fn(),
  notFound: notFoundMock,
}))

describe('getSimulationResult', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    notFoundMock.mockImplementation(() => {
      throw new Error('NEXT_NOT_FOUND')
    })
  })

  it('calls notFound when there is no session', async () => {
    vi.mocked(getUserSession).mockResolvedValue(null)

    await expect(getSimulationResult(randomUUID(), 'fr')).rejects.toThrow(
      'NEXT_NOT_FOUND'
    )
    expect(serviceMock.getSimulationResultService).not.toHaveBeenCalled()
  })

  it('calls notFound when the core service returns null', async () => {
    const userId = randomUUID()
    const simulationId = randomUUID()
    vi.mocked(getUserSession).mockResolvedValue({
      id: userId,
      email: 'alice@example.com',
      isAuth: true,
    })
    serviceMock.getSimulationResultService.mockResolvedValue(null)

    await expect(getSimulationResult(simulationId, 'fr')).rejects.toThrow(
      'NEXT_NOT_FOUND'
    )
    expect(serviceMock.getSimulationResultService).toHaveBeenCalledWith({
      id: simulationId,
      userId,
      locale: 'fr',
    })
  })

  it('returns SimulationResult with null group when simulation has no groups or polls', async () => {
    const userId = randomUUID()
    vi.mocked(getUserSession).mockResolvedValue({
      id: userId,
      email: 'alice@example.com',
      isAuth: true,
    })

    const entity = simulationFactory.withModelRegion('FR').build()
    const coreResult: SimulationResult = {
      simulation: entity,
      group: null,
      tendency: null,
      footprintSources: null,
      computationStatus: null,
    }
    serviceMock.getSimulationResultService.mockResolvedValue(coreResult)

    const result = await getSimulationResult(entity.id, 'fr')

    expect(result).not.toBeNull()
    expect(result.group).toBeNull()
    expect(result.tendency).toBeNull()
    expect(result.simulation.computedResults).toEqual(entity.computedResults)
  })

  it('returns group info with type "group" when simulation has a group', async () => {
    const userId = randomUUID()
    const groupId = randomUUID()
    const administratorId = randomUUID()
    vi.mocked(getUserSession).mockResolvedValue({
      id: userId,
      email: 'alice@example.com',
      isAuth: true,
    })

    const entity = simulationFactory.withModelRegion('FR').build()
    const coreResult: SimulationResult = {
      simulation: entity,
      group: {
        type: 'group',
        value: {
          id: groupId,
          name: 'My Group',
          emoji: '🌍',
          administratorId,
          createdAt: new Date(),
          updatedAt: new Date(),
        },
      },
      tendency: null,
      footprintSources: null,
      computationStatus: null,
    }
    serviceMock.getSimulationResultService.mockResolvedValue(coreResult)

    const result = await getSimulationResult(entity.id, 'fr')

    expect(result).not.toBeNull()
    expect(result.group).toEqual({
      type: 'group',
      value: {
        id: groupId,
        name: 'My Group',
        emoji: '🌍',
        administratorId,
        createdAt: expect.any(Date),
        updatedAt: expect.any(Date),
      },
    })
  })

  it('returns group info with type "poll" when simulation has a poll but no group', async () => {
    const userId = randomUUID()
    const pollId = randomUUID()
    vi.mocked(getUserSession).mockResolvedValue({
      id: userId,
      email: 'alice@example.com',
      isAuth: true,
    })

    const entity = simulationFactory.withModelRegion('FR').build()
    const coreResult: SimulationResult = {
      simulation: entity,
      group: {
        type: 'poll',
        value: {
          id: pollId,
          name: 'My Poll',
          slug: 'my-poll',
          mode: 'standard',
          organisation: { name: 'My Organisation', slug: 'my-org' },
        },
      },
      tendency: null,
      footprintSources: null,
      computationStatus: null,
    }
    serviceMock.getSimulationResultService.mockResolvedValue(coreResult)

    const result = await getSimulationResult(entity.id, 'fr')

    expect(result).not.toBeNull()
    expect(result.group).toEqual({
      type: 'poll',
      value: {
        id: pollId,
        name: 'My Poll',
        slug: 'my-poll',
        mode: 'standard',
        organisation: { name: 'My Organisation', slug: 'my-org' },
      },
    })
  })
})
