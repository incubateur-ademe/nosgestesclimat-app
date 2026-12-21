import {
  END_PAGE_PATH,
  PRE_RESULT_PATH,
  START_SIMULATION_PATH,
} from '@/constants/urls/paths'
import { getCachedRules } from '@/helpers/modelFetching/getCachedRules'
import { serverLoggerMock } from '@/helpers/tests/mockLogger'
import { getUserSession } from '@/services/auth/get-user-session'
import { simulationFactory } from '@nosgestesclimat/core/features/simulations/factories/simulation.factory'
import { getCurrentSimulationWithComputation } from '@nosgestesclimat/core/features/simulations/services/get-current-simulation-with-computation.service'
import { v4 as randomUUID } from 'uuid'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { getSimulationLayoutData } from '../get-simulation-layout-data'

vi.mock('@/logger/logger.server', () => ({ default: serverLoggerMock }))

vi.mock('@/services/auth/get-user-session', () => ({
  getUserSession: vi.fn(),
}))

vi.mock('@/helpers/modelFetching/getCachedRules', () => ({
  getCachedRules: vi.fn(),
}))

vi.mock(
  '@nosgestesclimat/core/features/simulations/services/get-current-simulation-with-computation.service',
  () => ({
    getCurrentSimulationWithComputation: vi.fn(),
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
    vi.mocked(getCurrentSimulationWithComputation).mockResolvedValue(null)

    await expect(getSimulationLayoutData('fr')).rejects.toThrow(
      `REDIRECT:${START_SIMULATION_PATH}`
    )
  })

  it.each(['pending', 'processing'] as const)(
    'redirects to the pre-result page when the simulation is completed and computation is %s',
    async (computationStatus) => {
      const session = aSession()
      const simulation = simulationFactory
        .withStatus('full_result_seen')
        .build()
      vi.mocked(getUserSession).mockResolvedValue(session)
      vi.mocked(getCurrentSimulationWithComputation).mockResolvedValue({
        simulation,
        computationStatus,
      })

      await expect(getSimulationLayoutData('fr')).rejects.toThrow(
        `REDIRECT:${PRE_RESULT_PATH}`
      )
      expect(getCurrentSimulationWithComputation).toHaveBeenCalledWith({
        userId: session.id,
      })
    }
  )

  it.each(['completed', 'failed', null] as const)(
    'redirects to the end page when the simulation is completed and computation is %s',
    async (computationStatus) => {
      const simulation = simulationFactory
        .withStatus('full_result_seen')
        .build()
      vi.mocked(getUserSession).mockResolvedValue(aSession())
      vi.mocked(getCurrentSimulationWithComputation).mockResolvedValue({
        simulation,
        computationStatus,
      })

      await expect(getSimulationLayoutData('fr')).rejects.toThrow(
        `REDIRECT:${END_PAGE_PATH}`
      )
    }
  )

  it.each(['answering_major_questions', 'answering_minor_questions'] as const)(
    'returns the simulation, user, rules and model when the simulation is editable (%s)',
    async (status) => {
      const session = aSession()
      const simulation = simulationFactory.withStatus(status).build()
      vi.mocked(getUserSession).mockResolvedValue(session)
      vi.mocked(getCurrentSimulationWithComputation).mockResolvedValue({
        simulation,
        computationStatus:
          status === 'answering_minor_questions' ? 'completed' : null,
      })

      const data = await getSimulationLayoutData('fr')

      expect(data.user).toBe(session)
      expect(data.currentSimulation.id).toBe(simulation.id)
    }
  )

  it('redirects to /fin when the simulation is in major_questions_result_seen with a completed computation', async () => {
    const simulation = simulationFactory
      .withStatus('major_questions_result_seen')
      .build()
    vi.mocked(getUserSession).mockResolvedValue(aSession())
    vi.mocked(getCurrentSimulationWithComputation).mockResolvedValue({
      simulation,
      computationStatus: 'completed',
    })

    await expect(getSimulationLayoutData('fr')).rejects.toThrow(
      `REDIRECT:${END_PAGE_PATH}`
    )
  })
})

const aSession = () => ({
  id: randomUUID(),
  email: 'alice@example.com',
  isAuth: true,
})
