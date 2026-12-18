import {
  EMAIL_PAGE_PATH,
  END_PAGE_PATH,
  SIMULATOR_PATH,
  START_SIMULATION_PATH,
} from '@/constants/urls/paths'
import { getUserSession } from '@/services/auth/get-user-session'
import { getCurrentSimulation } from '@/services/simulations/get-current-simulation'
import { toSimulationDto } from '@/services/simulations/simulation.dto'
import { getSimulationComputationStatus } from '@nosgestesclimat/core/features/simulation-computation/services/get-simulation-computation-status.service'
import { simulationFactory } from '@nosgestesclimat/core/features/simulations/factories/simulation.factory'
import { findSimulationResultGroup } from '@nosgestesclimat/core/features/simulations/services/get-simulation-result.service'
import { render, screen } from '@testing-library/react'
import { v4 as randomUUID } from 'uuid'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import PreResultPage from '../page'

vi.mock('@/services/auth/get-user-session', () => ({
  getUserSession: vi.fn(),
}))

vi.mock('@/services/simulations/get-current-simulation', () => ({
  getCurrentSimulation: vi.fn(),
}))

vi.mock(
  '@nosgestesclimat/core/features/simulation-computation/services/get-simulation-computation-status.service',
  () => ({
    getSimulationComputationStatus: vi.fn(),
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

describe('PreResultPage', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    vi.mocked(getSimulationComputationStatus).mockResolvedValue('completed')
    vi.mocked(findSimulationResultGroup).mockResolvedValue(null)
  })

  it('redirects to start page without a session', async () => {
    vi.mocked(getUserSession).mockResolvedValue(null)

    await expect(PreResultPage()).rejects.toThrow(
      `REDIRECT:${START_SIMULATION_PATH}`
    )
  })

  it('redirects to start page without a current simulation', async () => {
    vi.mocked(getUserSession).mockResolvedValue(aSession())
    vi.mocked(getCurrentSimulation).mockResolvedValue(undefined)

    await expect(PreResultPage()).rejects.toThrow(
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

    await expect(PreResultPage()).rejects.toThrow(`REDIRECT:${SIMULATOR_PATH}`)
  })

  it('links to the email page for an unverified user in a poll or group', async () => {
    vi.mocked(getUserSession).mockResolvedValue(aSession({ isAuth: false }))
    vi.mocked(getCurrentSimulation).mockResolvedValue(
      toSimulationDto(simulationFactory.withStatus('full_result_seen').build())
    )
    vi.mocked(findSimulationResultGroup).mockResolvedValue({
      type: 'poll',
      value: {} as never,
    })

    render(await PreResultPage())

    expect(screen.getByTestId('pre-result-next-button')).toHaveAttribute(
      'href',
      EMAIL_PAGE_PATH
    )
  })

  it('links to the end page for a verified user even in a poll or group', async () => {
    vi.mocked(getUserSession).mockResolvedValue(aSession({ isAuth: true }))
    vi.mocked(getCurrentSimulation).mockResolvedValue(
      toSimulationDto(simulationFactory.withStatus('full_result_seen').build())
    )

    render(await PreResultPage())

    expect(findSimulationResultGroup).not.toHaveBeenCalled()
    expect(screen.getByTestId('pre-result-next-button')).toHaveAttribute(
      'href',
      END_PAGE_PATH
    )
  })
})

const aSession = (overrides: { isAuth?: boolean } = {}) => ({
  id: randomUUID(),
  email: 'alice@example.com',
  isAuth: true,
  ...overrides,
})
