import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import HousingMembersQuestionContent from '../HousingMembersQuestionContent'

const { hookState } = vi.hoisted(() => ({
  hookState: {
    current: undefined as
      | {
          state: {
            otherFullTimeMembers: number
            partTimeMembers: { id: string; frequency?: 'half' }[]
          }
          summary: {
            status: 'valid'
            totalLabel: string
            personalShareLabel: string
          }
          isPanelOpen: boolean
          togglePanel: ReturnType<typeof vi.fn>
          otherMembersMax: number
          canAddPartTimeMember: boolean
          getDisabledFrequencies: () => []
          changeOtherMembers: ReturnType<typeof vi.fn>
          changePartTimeMembers: ReturnType<typeof vi.fn>
          clearQuestion: ReturnType<typeof vi.fn>
        }
      | undefined,
  },
}))

vi.mock('../housingMembersQuestion/useHousingMembersQuestion', () => ({
  useHousingMembersQuestion: () => hookState.current,
}))

vi.mock('@/components/form/Question', () => ({
  default: ({
    inputOverride,
    descriptionOverride,
    hideSuggestions,
    onBeforeSkip,
  }: {
    inputOverride: React.ReactNode
    descriptionOverride?: string
    hideSuggestions?: boolean
    onBeforeSkip?: () => void
  }) => (
    <div>
      <span data-testid="description-override">{descriptionOverride}</span>
      <span data-testid="hide-suggestions">{String(hideSuggestions)}</span>
      <button type="button" onClick={onBeforeSkip}>
        skip
      </button>
      {inputOverride}
    </div>
  ),
}))

vi.mock('@/hooks/useClientTranslation', () => ({
  useClientTranslation: () => ({
    t: (_key: string, fallback: string, options?: { number?: number }) =>
      fallback.replace('{{number}}', String(options?.number ?? '')),
  }),
}))

describe('HousingMembersQuestionContent', () => {
  beforeEach(() => {
    hookState.current = {
      state: { otherFullTimeMembers: 0, partTimeMembers: [] },
      summary: {
        status: 'valid',
        totalLabel: '1',
        personalShareLabel: '100 %',
      },
      isPanelOpen: false,
      togglePanel: vi.fn(),
      otherMembersMax: 29,
      canAddPartTimeMember: true,
      getDisabledFrequencies: () => [],
      changeOtherMembers: vi.fn(),
      changePartTimeMembers: vi.fn(),
      clearQuestion: vi.fn(),
    }
  })

  it('uses the hidden-description and hidden-suggestions variant of Question', () => {
    render(<HousingMembersQuestionContent question="logement . habitants" />)

    expect(screen.getByTestId('description-override')).toHaveTextContent('')
    expect(screen.getByTestId('hide-suggestions')).toHaveTextContent('true')
    expect(screen.getByText('Vous êtes déjà compté')).toBeVisible()
  })

  it('routes skip cleanup through Question', async () => {
    const user = userEvent.setup()
    render(<HousingMembersQuestionContent question="logement . habitants" />)

    await user.click(screen.getByRole('button', { name: 'skip' }))
    expect(hookState.current?.clearQuestion).toHaveBeenCalledOnce()
  })

  it('reports panel opening before toggling', async () => {
    const user = userEvent.setup()
    const onPartTimeToggle = vi.fn()
    render(
      <HousingMembersQuestionContent
        question="logement . habitants"
        onPartTimeToggle={onPartTimeToggle}
      />
    )

    await user.click(
      screen.getByRole('button', {
        name: 'Ajouter des personnes qui ne sont pas là 100 % du temps',
      })
    )

    expect(onPartTimeToggle).toHaveBeenCalledWith('opened')
    expect(hookState.current?.togglePanel).toHaveBeenCalledOnce()
  })
})
