import { simulationFactory } from '@nosgestesclimat/core/features/simulations/factories/simulation.factory'
import type { SimulationResult } from '@nosgestesclimat/core/features/simulations/services/get-simulation-result.service'
import { v4 as randomUUID } from 'uuid'
import { beforeEach, describe, expect, it, vi } from 'vitest'

import { serverLoggerMock } from '@/helpers/tests/mockLogger'
import { getUserSession } from '@/services/auth/get-user-session'
import { getLatestSimulationResult } from '../get-latest-simulation-result'

const serviceMock = vi.hoisted(() => ({
  getLatestSimulationResultService: vi.fn(),
  getFootprintSourcesService: vi.fn(),
}))

const notFoundMock = vi.hoisted(() => vi.fn())

vi.mock('@/logger/logger.server', () => ({ default: serverLoggerMock }))

vi.mock('@/services/auth/get-user-session', () => ({
  getUserSession: vi.fn(),
}))

vi.mock(
  '@nosgestesclimat/core/features/simulations/services/get-latest-simulation-result.service',
  () => ({
    getLatestSimulationResult: serviceMock.getLatestSimulationResultService,
  })
)

vi.mock(
  '@nosgestesclimat/core/features/footprint-sources/services/get-footprint-sources.service',
  () => ({
    getFootprintSources: serviceMock.getFootprintSourcesService,
  })
)

vi.mock('next/navigation', () => ({
  // No-op, like `redirect`: the test decides who throws.
  unstable_rethrow: vi.fn(),
  notFound: notFoundMock,
}))

describe('getLatestSimulationResult', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    notFoundMock.mockImplementation(() => {
      throw new Error('NEXT_NOT_FOUND')
    })
  })

  it('calls notFound when there is no session', async () => {
    vi.mocked(getUserSession).mockResolvedValue(null)

    await expect(
      getLatestSimulationResult({ withTendency: false })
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
      getLatestSimulationResult({ withTendency: false })
    ).rejects.toThrow('NEXT_NOT_FOUND')
    expect(serviceMock.getLatestSimulationResultService).toHaveBeenCalledWith({
      withTendency: false,
      userId,
      logger: serverLoggerMock,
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
    }
    serviceMock.getLatestSimulationResultService.mockResolvedValue(coreResult)

    const result = await getLatestSimulationResult({ withTendency: false })

    expect(result).not.toBeNull()
    expect(result.group).toBeNull()
    expect(result.tendency).toBeNull()
    expect(result.simulation.computedResults).toEqual(entity.computedResults)
    expect(serviceMock.getLatestSimulationResultService).toHaveBeenCalledWith({
      withTendency: false,
      userId,
      logger: serverLoggerMock,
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
    }
    serviceMock.getLatestSimulationResultService.mockResolvedValue(coreResult)

    const result = await getLatestSimulationResult({ withTendency: true })

    expect(result).not.toBeNull()
    expect(result.tendency).toBe('decrease')
    expect(serviceMock.getLatestSimulationResultService).toHaveBeenCalledWith({
      withTendency: true,
      userId,
      logger: serverLoggerMock,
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
    }
    serviceMock.getLatestSimulationResultService.mockResolvedValue(coreResult)

    const result = await getLatestSimulationResult({ withTendency: false })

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

  it('loads footprint sources with the session user id, the simulation id and the locale when withFootprintSources is on', async () => {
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
    }
    serviceMock.getLatestSimulationResultService.mockResolvedValue(coreResult)
    const footprintSources = { total: 8000, sources: [] }
    serviceMock.getFootprintSourcesService.mockResolvedValue(footprintSources)

    const result = await getLatestSimulationResult({
      withTendency: false,
      withFootprintSources: true,
      locale: 'en',
    })

    expect(serviceMock.getFootprintSourcesService).toHaveBeenCalledWith({
      simulationId: entity.id,
      userId,
      locale: 'en',
    })
    expect(result.footprintSources).toEqual(footprintSources)
  })

  it('does not load footprint sources when withFootprintSources is off', async () => {
    vi.mocked(getUserSession).mockResolvedValue({
      id: randomUUID(),
      email: 'alice@example.com',
      isAuth: true,
    })

    const entity = simulationFactory.withModelRegion('FR').build()
    const coreResult: SimulationResult = {
      simulation: entity,
      group: null,
      tendency: null,
    }
    serviceMock.getLatestSimulationResultService.mockResolvedValue(coreResult)

    const result = await getLatestSimulationResult({ withTendency: false })

    expect(serviceMock.getFootprintSourcesService).not.toHaveBeenCalled()
    expect(result.footprintSources).toBeNull()
  })
})
