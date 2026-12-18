import {
  END_PAGE_PATH,
  PRE_RESULT_PATH,
  START_SIMULATION_PATH,
} from '@/constants/urls/paths'
import { getCachedRules } from '@/helpers/modelFetching/getCachedRules'
import { serverLoggerMock } from '@/helpers/tests/mockLogger'
import { getUserSession } from '@/services/auth/get-user-session'
import { getCurrentSimulation } from '@/services/simulations/get-current-simulation'
import { toSimulationDto } from '@/services/simulations/simulation.dto'
import { getSimulationComputationStatus } from '@nosgestesclimat/core/features/simulation-computation/services/get-simulation-computation-status.service'
import { simulationFactory } from '@nosgestesclimat/core/features/simulations/factories/simulation.factory'
import { v4 as randomUUID } from 'uuid'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { getSimulationLayoutData } from '../get-simulation-layout-data'

vi.mock('@/logger/logger.server', () => ({ default: serverLoggerMock }))

vi.mock('@/services/auth/get-user-session', () => ({
  getUserSession: vi.fn(),
}))

vi.mock('@/services/simulations/get-current-simulation', () => ({
  getCurrentSimulation: vi.fn(),
}))

vi.mock('@/helpers/modelFetching/getCachedRules', () => ({
  getCachedRules: vi.fn(),
}))

vi.mock(
  '@nosgestesclimat/core/features/simulation-computation/services/get-simulation-computation-status.service',
  () => ({
    getSimulationComputationStatus: vi.fn(),
  })
)

vi.mock('next/navigation', () => ({
  redirect: (path: string) => {
    throw new Error(`REDIRECT:${path}`)
  },
}))

describe('getSimulationLayoutData', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    vi.mocked(getCachedRules).mockResolvedValue({} as never)
  })

  it('redirects to start page without a session', async () => {
    vi.mocked(getUserSession).mockResolvedValue(null)

    await expect(getSimulationLayoutData('fr')).rejects.toThrow(
      `REDIRECT:${START_SIMULATION_PATH}`
    )
  })

  it('redirects to start page without a current simulation', async () => {
    vi.mocked(getUserSession).mockResolvedValue(aSession())
    vi.mocked(getCurrentSimulation).mockResolvedValue(undefined)

    await expect(getSimulationLayoutData('fr')).rejects.toThrow(
      `REDIRECT:${START_SIMULATION_PATH}`
    )
  })

  it.each(['pending', 'processing'] as const)(
    'redirects to the pre-result page when the simulation is completed and computation is %s',
    async (status) => {
      const session = aSession()
      const simulation = toSimulationDto(
        simulationFactory.withStatus('full_result_seen').build()
      )
      vi.mocked(getUserSession).mockResolvedValue(session)
      vi.mocked(getCurrentSimulation).mockResolvedValue(simulation)
      vi.mocked(getSimulationComputationStatus).mockResolvedValue(status)

      await expect(getSimulationLayoutData('fr')).rejects.toThrow(
        `REDIRECT:${PRE_RESULT_PATH}`
      )
      expect(getSimulationComputationStatus).toHaveBeenCalledWith({
        simulationId: simulation.id,
        userId: session.id,
      })
    }
  )

  it.each(['completed', 'failed', null] as const)(
    'redirects to the end page when the simulation is completed and computation is %s',
    async (status) => {
      const session = aSession()
      const simulation = toSimulationDto(
        simulationFactory.withStatus('full_result_seen').build()
      )
      vi.mocked(getUserSession).mockResolvedValue(session)
      vi.mocked(getCurrentSimulation).mockResolvedValue(simulation)
      vi.mocked(getSimulationComputationStatus).mockResolvedValue(status)

      await expect(getSimulationLayoutData('fr')).rejects.toThrow(
        `REDIRECT:${END_PAGE_PATH}`
      )
    }
  )

  it('returns the simulation, user, rules and model when the simulation is in progress', async () => {
    const session = aSession()
    const simulation = toSimulationDto(
      simulationFactory.withStatus('answering_major_questions').build()
    )
    vi.mocked(getUserSession).mockResolvedValue(session)
    vi.mocked(getCurrentSimulation).mockResolvedValue(simulation)

    const data = await getSimulationLayoutData('fr')

    expect(data.user).toBe(session)
    expect(data.currentSimulation).toBe(simulation)
    expect(getSimulationComputationStatus).not.toHaveBeenCalled()
  })
})

const aSession = () => ({
  id: randomUUID(),
  email: 'alice@example.com',
  isAuth: true,
})
