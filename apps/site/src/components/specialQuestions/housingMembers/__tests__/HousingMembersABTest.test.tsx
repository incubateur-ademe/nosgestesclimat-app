import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import HousingMembersABTest from '../HousingMembersABTest'

const { featureFlagState, trackEventMock } = vi.hoisted(() => {
  const featureFlagState: { current: string | undefined } = {
    current: 'control',
  }

  return { featureFlagState, trackEventMock: vi.fn() }
})

vi.mock('@/hooks/useFeatureFlag', () => ({
  useFeatureFlag: () => featureFlagState.current,
}))

vi.mock('@/components/form/Question', () => ({
  default: () => <div>control question</div>,
}))

vi.mock('../HousingMembersQuestionContent', () => ({
  default: ({
    onPartTimeToggle,
  }: {
    onPartTimeToggle?: (state: 'opened' | 'closed') => void
  }) => (
    <div>
      detailed question
      <button type="button" onClick={() => onPartTimeToggle?.('opened')}>
        toggle
      </button>
    </div>
  ),
}))

vi.mock('@/utils/analytics/trackEvent', () => ({
  trackEvent: trackEventMock,
}))

describe('HousingMembersABTest', () => {
  beforeEach(() => {
    featureFlagState.current = 'control'
    vi.clearAllMocks()
  })

  it('renders the control question for the control variant or unresolved flag', () => {
    const { rerender } = render(
      <HousingMembersABTest question="logement . habitants" />
    )
    expect(screen.getByText('control question')).toBeVisible()

    featureFlagState.current = undefined
    rerender(<HousingMembersABTest question="logement . habitants" />)
    expect(screen.getByText('control question')).toBeVisible()
  })

  it('renders the detailed content for the detailed variant', () => {
    featureFlagState.current = 'detailed'
    render(<HousingMembersABTest question="logement . habitants" />)

    expect(screen.getByText('detailed question')).toBeVisible()
  })

  it('tracks disclosure state changes from the detailed content', async () => {
    const user = userEvent.setup()
    featureFlagState.current = 'detailed'
    render(<HousingMembersABTest question="logement . habitants" />)

    await user.click(screen.getByRole('button', { name: 'toggle' }))

    expect(trackEventMock).toHaveBeenCalledWith({
      eventName: 'housing members part-time toggled',
      properties: {
        question: 'logement . habitants',
        state: 'opened',
      },
    })
  })
})
