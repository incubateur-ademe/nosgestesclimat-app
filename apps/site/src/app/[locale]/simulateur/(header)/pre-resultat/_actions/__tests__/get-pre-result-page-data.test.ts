import {
  EMAIL_PAGE_PATH,
  END_PAGE_PATH,
  SIMULATOR_PATH,
  START_SIMULATION_PATH,
} from '@/constants/urls/paths'
import { getUserSession } from '@/services/auth/get-user-session'
import { getCurrentSimulation } from '@/services/simulations/get-current-simulation'
import { getSimulationComputationStatus } from '@/services/simulations/get-simulation-computation-status'
import { toSimulationDto } from '@/services/simulations/simulation.dto'
import { simulationFactory } from '@nosgestesclimat/core/features/simulations/factories/simulation.factory'
import { findSimulationResultGroup } from '@nosgestesclimat/core/features/simulations/services/get-simulation-result.service'
import { v4 as randomUUID } from 'uuid'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { getPreResultPageData } from '../get-pre-result-page-data'

vi.mock('@/services/auth/get-user-session', () => ({
  getUserSession: vi.fn(),
}))

vi.mock('@/services/simulations/get-current-simulation', () => ({
  getCurrentSimulation: vi.fn(),
}))

vi.mock('@/services/simulations/get-simulation-computation-status', () => ({
  getSimulationComputationStatus: vi.fn(),
}))

vi.mock(
  '@nosgestesclimat/core/features/simulations/services/get-simulation-result.service',
  () => ({
    findSimulationResultGroup: vi.fn(),
  })
)

vi.mock('next/navigation', () => ({
  redirect: (path: string) => {
    throw new Error(`REDIRECT:${path}`)
  },
}))

describe('getPreResultPageData', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    vi.mocked(getSimulationComputationStatus).mockResolvedValue('completed')
    vi.mocked(findSimulationResultGroup).mockResolvedValue(null)
  })

  it('redirects to start page without a session', async () => {
    vi.mocked(getUserSession).mockResolvedValue(null)

    await expect(getPreResultPageData()).rejects.toThrow(
      `REDIRECT:${START_SIMULATION_PATH}`
    )
  })

  it('redirects to start page without a current simulation', async () => {
    vi.mocked(getUserSession).mockResolvedValue(aSession())
    vi.mocked(getCurrentSimulation).mockResolvedValue(undefined)

    await expect(getPreResultPageData()).rejects.toThrow(
      `REDIRECT:${START_SIMULATION_PATH}`
    )
  })

  it('redirects to the simulator when the simulation is not completed', async () => {
    vi.mocked(getUserSession).mockResolvedValue(aSession())
    vi.mocked(getCurrentSimulation).mockResolvedValue(
      toSimulationDto(
        simulationFactory.withStatus('answering_major_questions').build()
      )
    )

    await expect(getPreResultPageData()).rejects.toThrow(
      `REDIRECT:${SIMULATOR_PATH}`
    )
  })

  it('returns the email page as nextHref for an unverified user in a poll or group', async () => {
    const simulation = toSimulationDto(
      simulationFactory.withStatus('full_result_seen').build()
    )
    vi.mocked(getUserSession).mockResolvedValue(aSession({ isAuth: false }))
    vi.mocked(getCurrentSimulation).mockResolvedValue(simulation)
    vi.mocked(getSimulationComputationStatus).mockResolvedValue('pending')
    vi.mocked(findSimulationResultGroup).mockResolvedValue({
      type: 'poll',
      value: {} as never,
    })

    expect(await getPreResultPageData()).toEqual({
      simulationId: simulation.id,
      computationStatus: 'pending',
      nextHref: EMAIL_PAGE_PATH,
    })
  })

  it('returns the end page as nextHref for a verified user without querying groups', async () => {
    const simulation = toSimulationDto(
      simulationFactory.withStatus('full_result_seen').build()
    )
    vi.mocked(getUserSession).mockResolvedValue(aSession({ isAuth: true }))
    vi.mocked(getCurrentSimulation).mockResolvedValue(simulation)

    expect(await getPreResultPageData()).toEqual({
      simulationId: simulation.id,
      computationStatus: 'completed',
      nextHref: END_PAGE_PATH,
    })
    expect(findSimulationResultGroup).not.toHaveBeenCalled()
  })
})

const aSession = (overrides: { isAuth?: boolean } = {}) => ({
  id: randomUUID(),
  email: 'alice@example.com',
  isAuth: true,
  ...overrides,
})
