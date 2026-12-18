import { getSimulationComputationStatus } from '@/services/simulations/get-simulation-computation-status'
import { act, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import PreResultNextButton from '../PreResultNextButton'

vi.mock('@/services/simulations/get-simulation-computation-status', () => ({
  getSimulationComputationStatus: vi.fn(),
}))

describe('PreResultNextButton', () => {
  beforeEach(() => {
    vi.useFakeTimers()
    vi.clearAllMocks()
  })

  afterEach(() => {
    vi.useRealTimers()
  })

  it.each(['completed', 'failed', null] as const)(
    'is immediately enabled without polling when initial status is %s',
    (initialStatus) => {
      render(
        <PreResultNextButton
          simulationId="sim-1"
          initialStatus={initialStatus}
          nextHref="/fin"
        />
      )

      const link = screen.getByTestId('pre-result-next-button')
      expect(link).toHaveAttribute('href', '/fin')
      expect(link).toHaveAttribute('aria-disabled', 'false')
      expect(getSimulationComputationStatus).not.toHaveBeenCalled()
    }
  )

  it('stays in loading state while computing and unlocks when completed', async () => {
    vi.mocked(getSimulationComputationStatus)
      .mockResolvedValueOnce('processing')
      .mockResolvedValueOnce('completed')

    render(
      <PreResultNextButton
        simulationId="sim-1"
        initialStatus="pending"
        nextHref="/fin"
      />
    )

    const link = screen.getByTestId('pre-result-next-button')
    expect(link).toHaveAttribute('aria-disabled', 'true')

    await act(async () => {
      await vi.advanceTimersByTimeAsync(1000)
    })
    expect(getSimulationComputationStatus).toHaveBeenCalledTimes(1)
    expect(link).toHaveAttribute('aria-disabled', 'true')

    await act(async () => {
      await vi.advanceTimersByTimeAsync(500)
    })
    expect(getSimulationComputationStatus).toHaveBeenCalledTimes(2)
    expect(link).toHaveAttribute('aria-disabled', 'false')

    await act(async () => {
      await vi.advanceTimersByTimeAsync(5000)
    })
    expect(getSimulationComputationStatus).toHaveBeenCalledTimes(2)
  })

  it('unlocks when the computation fails', async () => {
    vi.mocked(getSimulationComputationStatus).mockResolvedValueOnce('failed')

    render(
      <PreResultNextButton
        simulationId="sim-1"
        initialStatus="processing"
        nextHref="/simulateur/email"
      />
    )

    const link = screen.getByTestId('pre-result-next-button')
    expect(link).toHaveAttribute('href', '/simulateur/email')
    expect(link).toHaveAttribute('aria-disabled', 'true')

    await act(async () => {
      await vi.advanceTimersByTimeAsync(1000)
    })
    expect(link).toHaveAttribute('aria-disabled', 'false')
  })

  it('unlocks after the 5s polling cap if the computation is still pending', async () => {
    vi.mocked(getSimulationComputationStatus).mockResolvedValue('pending')

    render(
      <PreResultNextButton
        simulationId="sim-1"
        initialStatus="pending"
        nextHref="/fin"
      />
    )

    const link = screen.getByTestId('pre-result-next-button')
    expect(link).toHaveAttribute('aria-disabled', 'true')

    await act(async () => {
      await vi.advanceTimersByTimeAsync(5000)
    })
    expect(getSimulationComputationStatus).toHaveBeenCalledTimes(7)
    expect(link).toHaveAttribute('aria-disabled', 'false')
  })

  it('stops polling on unmount', async () => {
    vi.mocked(getSimulationComputationStatus).mockResolvedValue('pending')

    const { unmount } = render(
      <PreResultNextButton
        simulationId="sim-1"
        initialStatus="pending"
        nextHref="/fin"
      />
    )

    unmount()

    await act(async () => {
      await vi.advanceTimersByTimeAsync(5000)
    })
    expect(getSimulationComputationStatus).not.toHaveBeenCalled()
  })
})
