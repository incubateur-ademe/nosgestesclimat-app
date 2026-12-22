import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import DontKnowButton from '../DontKnowButton'

const { skipMock, trackEventMock } = vi.hoisted(() => ({
  skipMock: vi.fn(),
  trackEventMock: vi.fn(),
}))

vi.mock('@/providers/form/FormFlowProvider', () => ({
  useFormFlow: () => ({ skip: skipMock }),
}))

vi.mock('@/providers/SimulationMetaProvider', () => ({
  useOptionalSimulationMeta: () => ({ id: 'simulation-id', model: 'FR' }),
}))

vi.mock('@/utils/analytics/trackEvent', () => ({
  trackEvent: trackEventMock,
}))

describe('DontKnowButton', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('runs the question cleanup before skipping', async () => {
    const user = userEvent.setup()
    const onBeforeSkip = vi.fn()
    render(
      <DontKnowButton
        question="logement . habitants"
        isMissing
        value={1}
        onBeforeSkip={onBeforeSkip}
      />
    )

    await user.click(screen.getByTestId('skip-question-button'))

    expect(onBeforeSkip).toHaveBeenCalledOnce()
    expect(skipMock).toHaveBeenCalledOnce()
    expect(onBeforeSkip.mock.invocationCallOrder[0]).toBeLessThan(
      skipMock.mock.invocationCallOrder[0]
    )
  })
})
