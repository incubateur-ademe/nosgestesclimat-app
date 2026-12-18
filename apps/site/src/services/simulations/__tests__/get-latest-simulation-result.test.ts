import { simulationFactory } from '@nosgestesclimat/core/features/simulations/factories/simulation.factory'
import type { SimulationResult } from '@nosgestesclimat/core/features/simulations/services/get-simulation-result.service'
import { v4 as randomUUID } from 'uuid'
import { beforeEach, describe, expect, it, vi } from 'vitest'

import { PRE_RESULT_PATH } from '@/constants/urls/paths'
import { serverLoggerMock } from '@/helpers/tests/mockLogger'
import { getUserSession } from '@/services/auth/get-user-session'
import { getLatestSimulationResult } from '../get-latest-simulation-result'

const serviceMock = vi.hoisted(() => ({
  getLatestSimulationResultService: vi.fn(),
}))

const notFoundMock = vi.hoisted(() => vi.fn())
const redirectMock = vi.hoisted(() => vi.fn())

vi.mock('@/logger/logger.server', () => ({ default: serverLoggerMock }))

vi.mock('@/services/auth/get-user-session', () => ({
  getUserSession: vi.fn(),
}))

vi.mock(
  '@nosgestesclimat/core/features/simulations/services/get-latest-simulation-result.service',
  () => ({
    createGetLatestSimulationResult: () =>
      serviceMock.getLatestSimulationResultService,
  })
)

vi.mock('next/navigation', () => ({
  // No-op, like `redirect`: the test decides who throws.
  unstable_rethrow: vi.fn(),
  notFound: notFoundMock,
  redirect: redirectMock,
}))

describe('getLatestSimulationResult', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    notFoundMock.mockImplementation(() => {
      throw new Error('NEXT_NOT_FOUND')
    })
    redirectMock.mockImplementation((path: string) => {
      throw new Error(`REDIRECT:${path}`)
    })
  })

  it('calls notFound when there is no session', async () => {
    vi.mocked(getUserSession).mockResolvedValue(null)

    await expect(
      getLatestSimulationResult({ withTendency: false, locale: 'fr' })
    ).rejects.toThrow('NEXT_NOT_FOUND')
    expect(serviceMock.getLatestSimulationResultService).not.toHaveBeenCalled()
  })

  it('calls notFound when the core service returns null', async () => {
    const userId = randomUUID()
    vi.mocked(getUserSession).mockResolvedValue({
      id: userId,
      email: 'alice@example.com',
      isAuth: true,
    })
    serviceMock.getLatestSimulationResultService.mockResolvedValue(null)

    await expect(
      getLatestSimulationResult({ withTendency: false, locale: 'fr' })
    ).rejects.toThrow('NEXT_NOT_FOUND')
    expect(serviceMock.getLatestSimulationResultService).toHaveBeenCalledWith({
      withTendency: false,
      locale: 'fr',
      userId,
    })
  })

  it('forwards withTendency: false and returns a plain SimulationResult with null group', async () => {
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
      computationStatus: 'completed',
    }
    serviceMock.getLatestSimulationResultService.mockResolvedValue(coreResult)

    const result = await getLatestSimulationResult({
      withTendency: false,
      locale: 'fr',
    })

    expect(result).not.toBeNull()
    expect(result.group).toBeNull()
    expect(result.tendency).toBeNull()
    expect(result.simulation.computedResults).toEqual(entity.computedResults)
    expect(serviceMock.getLatestSimulationResultService).toHaveBeenCalledWith({
      withTendency: false,
      locale: 'fr',
      userId,
    })
  })

  it('returns tendency result when withTendency is true', async () => {
    const userId = randomUUID()
    vi.mocked(getUserSession).mockResolvedValue({
      id: userId,
      email: 'alice@example.com',
      isAuth: true,
    })

    const entity = simulationFactory.withModelRegion('FR').build()
    entity.computedResults.carbone.bilan = 800

    const coreResult: SimulationResult = {
      simulation: entity,
      group: null,
      tendency: 'decrease',
      footprintSources: null,
      computationStatus: 'completed',
    }
    serviceMock.getLatestSimulationResultService.mockResolvedValue(coreResult)

    const result = await getLatestSimulationResult({
      withTendency: true,
      locale: 'fr',
    })

    expect(result).not.toBeNull()
    expect(result.tendency).toBe('decrease')
    expect(serviceMock.getLatestSimulationResultService).toHaveBeenCalledWith({
      withTendency: true,
      locale: 'fr',
      userId,
    })
  })

  it('returns group info with type "group" when the latest simulation has a group', async () => {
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
    serviceMock.getLatestSimulationResultService.mockResolvedValue(coreResult)

    const result = await getLatestSimulationResult({
      withTendency: false,
      locale: 'fr',
    })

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

  it.each(['pending', 'processing'] as const)(
    'redirects to the pre-result page when computation status is %s',
    async (computationStatus) => {
      const userId = randomUUID()
      vi.mocked(getUserSession).mockResolvedValue({
        id: userId,
        email: 'alice@example.com',
        isAuth: true,
      })

      const entity = simulationFactory.withModelRegion('FR').build()
      serviceMock.getLatestSimulationResultService.mockResolvedValue({
        simulation: entity,
        group: null,
        tendency: null,
        footprintSources: null,
        computationStatus,
      })

      await expect(
        getLatestSimulationResult({ withTendency: false, locale: 'fr' })
      ).rejects.toThrow(`REDIRECT:${PRE_RESULT_PATH}`)
    }
  )

  it.each(['completed', 'failed', null] as const)(
    'returns the result when computation status is %s',
    async (computationStatus) => {
      const userId = randomUUID()
      vi.mocked(getUserSession).mockResolvedValue({
        id: userId,
        email: 'alice@example.com',
        isAuth: true,
      })

      const entity = simulationFactory.withModelRegion('FR').build()
      serviceMock.getLatestSimulationResultService.mockResolvedValue({
        simulation: entity,
        group: null,
        tendency: null,
        footprintSources: null,
        computationStatus,
      })

      const result = await getLatestSimulationResult({
        withTendency: false,
        locale: 'fr',
      })
      expect(result.computationStatus).toBe(computationStatus)
    }
  )
})
