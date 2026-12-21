import {
  EMAIL_PAGE_PATH,
  END_PAGE_PATH,
  SIMULATOR_PATH,
  START_SIMULATION_PATH,
} from '@/constants/urls/paths'
import { getUserSession } from '@/services/auth/get-user-session'
import { simulationFactory } from '@nosgestesclimat/core/features/simulations/factories/simulation.factory'
import { getCurrentSimulationWithComputation } from '@nosgestesclimat/core/features/simulations/services/get-current-simulation-with-computation.service'
import { findSimulationResultGroup } from '@nosgestesclimat/core/features/simulations/services/get-simulation-result.service'
import { v4 as randomUUID } from 'uuid'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { getPreResultPageData } from '../get-pre-result-page-data'

vi.mock('@/services/auth/get-user-session', () => ({
  getUserSession: vi.fn(),
}))

vi.mock(
  '@nosgestesclimat/core/features/simulations/services/get-current-simulation-with-computation.service',
  () => ({
    getCurrentSimulationWithComputation: vi.fn(),
  })
)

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
    vi.mocked(getCurrentSimulationWithComputation).mockResolvedValue(null)

    await expect(getPreResultPageData()).rejects.toThrow(
      `REDIRECT:${START_SIMULATION_PATH}`
    )
  })

  it('redirects to the simulator when the simulation is not completed', async () => {
    const simulation = simulationFactory
      .withStatus('answering_major_questions')
      .build()
    vi.mocked(getUserSession).mockResolvedValue(aSession())
    vi.mocked(getCurrentSimulationWithComputation).mockResolvedValue({
      simulation,
      computationStatus: null,
    })

    await expect(getPreResultPageData()).rejects.toThrow(
      `REDIRECT:${SIMULATOR_PATH}`
    )
  })

  it('returns the email page and isComputing=true for an unverified user in a poll while pending', async () => {
    const simulation = simulationFactory.withStatus('full_result_seen').build()
    vi.mocked(getUserSession).mockResolvedValue(aSession({ isAuth: false }))
    vi.mocked(getCurrentSimulationWithComputation).mockResolvedValue({
      simulation,
      computationStatus: 'pending',
    })
    vi.mocked(findSimulationResultGroup).mockResolvedValue({
      type: 'poll',
      value: {} as never,
    })

    expect(await getPreResultPageData()).toEqual({
      simulationId: simulation.id,
      isComputing: true,
      nextHref: EMAIL_PAGE_PATH,
    })
  })

  it('returns the end page and isComputing=false for a verified user when completed', async () => {
    const simulation = simulationFactory.withStatus('full_result_seen').build()
    vi.mocked(getUserSession).mockResolvedValue(aSession({ isAuth: true }))
    vi.mocked(getCurrentSimulationWithComputation).mockResolvedValue({
      simulation,
      computationStatus: 'completed',
    })

    expect(await getPreResultPageData()).toEqual({
      simulationId: simulation.id,
      isComputing: false,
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
