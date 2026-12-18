import { getUserSession } from '@/services/auth/get-user-session'
import { getSimulationComputationStatus as getSimulationComputationStatusService } from '@nosgestesclimat/core/features/simulation-computation/services/get-simulation-computation-status.service'
import { v4 as randomUUID } from 'uuid'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { getSimulationComputationStatus } from '../get-simulation-computation-status'

vi.mock('@/services/auth/get-user-session', () => ({
  getUserSession: vi.fn(),
}))

vi.mock(
  '@nosgestesclimat/core/features/simulation-computation/services/get-simulation-computation-status.service',
  () => ({
    getSimulationComputationStatus: vi.fn(),
  })
)

describe('getSimulationComputationStatus', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('returns null without a session', async () => {
    vi.mocked(getUserSession).mockResolvedValue(null)

    expect(await getSimulationComputationStatus(randomUUID())).toBeNull()
    expect(getSimulationComputationStatusService).not.toHaveBeenCalled()
  })

  it('returns null for a malformed simulation id', async () => {
    vi.mocked(getUserSession).mockResolvedValue({
      id: randomUUID(),
      email: 'alice@example.com',
      isAuth: true,
    })

    expect(await getSimulationComputationStatus('not-a-uuid')).toBeNull()
    expect(getSimulationComputationStatusService).not.toHaveBeenCalled()
  })

  it('forwards the simulation id and session user id to the core service', async () => {
    const userId = randomUUID()
    const simulationId = randomUUID()
    vi.mocked(getUserSession).mockResolvedValue({
      id: userId,
      email: 'alice@example.com',
      isAuth: true,
    })
    vi.mocked(getSimulationComputationStatusService).mockResolvedValue(
      'completed'
    )

    expect(await getSimulationComputationStatus(simulationId)).toBe('completed')
    expect(getSimulationComputationStatusService).toHaveBeenCalledWith({
      simulationId,
      userId,
    })
  })
})
