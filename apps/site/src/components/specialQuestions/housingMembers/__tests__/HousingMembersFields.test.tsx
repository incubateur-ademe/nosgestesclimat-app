import { DEFAULT_FOCUS_ELEMENT_ID } from '@/constants/accessibility'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import * as axe from 'axe-core'
import { describe, expect, it, vi } from 'vitest'
import HousingMembersFields from '../HousingMembersFields'
import type { HousingMembersSummaryData } from '../housingMembersQuestion/useHousingMembersQuestion'
import type { PartTimeHousingMemberData } from '../types'

vi.mock('@/hooks/useClientTranslation', () => ({
  useClientTranslation: () => ({
    t: (_key: string, fallback: string, options?: { number?: number }) =>
      fallback.replace('{{number}}', String(options?.number ?? '')),
  }),
}))

const validSummary: HousingMembersSummaryData = {
  status: 'valid',
  totalLabel: '1',
  personalShareLabel: '100 %',
}

function renderFields({
  isPanelOpen = false,
  summary = validSummary,
  partTimeMembers = [] as PartTimeHousingMemberData[],
}: {
  isPanelOpen?: boolean
  summary?: HousingMembersSummaryData
  partTimeMembers?: PartTimeHousingMemberData[]
} = {}) {
  const props = {
    otherFullTimeMembers: 0,
    otherMembersMax: 29,
    onChangeOtherMembers: vi.fn(),
    partTimeMembers,
    onChangePartTimeMembers: vi.fn(),
    canAddPartTimeMember: true,
    getDisabledFrequencies: () => [],
    isPanelOpen,
    onTogglePanel: vi.fn(),
    summary,
  }

  return { ...render(<HousingMembersFields {...props} />), props }
}

describe('HousingMembersFields', () => {
  it('renders the counted respondent and controlled stepper with a closed disclosure', () => {
    const { props } = renderFields()

    expect(screen.getByText('Vous êtes déjà compté')).toBeVisible()
    expect(
      screen.getByRole('textbox', {
        name: 'Les autres personnes qui vivent chez vous',
      })
    ).toHaveAttribute('id', DEFAULT_FOCUS_ELEMENT_ID)
    const toggle = screen.getByRole('button', {
      name: 'Ajouter des personnes qui ne sont pas là 100 % du temps',
    })
    expect(toggle).toHaveAttribute('aria-expanded', 'false')
    expect(toggle).toHaveAttribute('aria-controls', 'part-time-housing-panel')
    expect(
      screen.queryByTestId('housing-members-summary')
    ).not.toBeInTheDocument()
    expect(screen.queryByRole('list')).not.toBeInTheDocument()
    expect(props.onTogglePanel).not.toHaveBeenCalled()
  })

  it('toggles the part-time panel from the disclosure button', async () => {
    const user = userEvent.setup()
    const { props } = renderFields()

    await user.click(
      screen.getByRole('button', {
        name: 'Ajouter des personnes qui ne sont pas là 100 % du temps',
      })
    )

    expect(props.onTogglePanel).toHaveBeenCalledOnce()
  })

  it('shows the live total, share and list when the panel is open', () => {
    renderFields({
      isPanelOpen: true,
      partTimeMembers: [
        { id: 'member-0', frequency: 'half' },
        { id: 'member-1', frequency: 'half' },
      ],
      summary: {
        status: 'valid',
        totalLabel: '2',
        personalShareLabel: '50 %',
      },
    })

    expect(screen.getByRole('list')).toBeVisible()
    expect(screen.getAllByRole('listitem')).toHaveLength(2)
    expect(screen.getByTestId('housing-members-summary')).toHaveTextContent(
      '2 personnes au total'
    )
    expect(screen.getByTestId('housing-members-summary')).toHaveTextContent(
      'Votre part personnelle du logement : 50 %'
    )
    expect(
      screen.getByRole('button', { name: 'Fermer le panneau' })
    ).toHaveAttribute('aria-expanded', 'true')
  })

  it('explains an inherited fractional scalar and keeps it visible', () => {
    renderFields({
      isPanelOpen: true,
      summary: {
        status: 'inherited',
        totalLabel: '2,5',
        personalShareLabel: '40 %',
      },
    })

    expect(screen.getByTestId('housing-members-summary')).toHaveTextContent(
      '2,5 personnes au total'
    )
    expect(
      screen.getByText('Valeur existante conservée jusqu’à modification.')
    ).toBeVisible()
  })

  it('has no detectable accessibility violation when open', async () => {
    renderFields({
      isPanelOpen: true,
      partTimeMembers: [
        { id: 'member-0', frequency: 'half' },
        { id: 'member-1' },
      ],
      summary: {
        status: 'valid',
        totalLabel: '2',
        personalShareLabel: '50 %',
      },
    })

    const results = await axe.run(document.body, {
      rules: {
        'color-contrast': { enabled: false },
        region: { enabled: false },
      },
    })

    expect(results.violations).toEqual([])
  })

  it('does not display a numeric total for an incomplete member row', () => {
    renderFields({
      isPanelOpen: true,
      partTimeMembers: [{ id: 'member-0' }],
      summary: { status: 'incomplete' },
    })

    const summary = screen.getByTestId('housing-members-summary')
    expect(summary).toHaveTextContent(
      'Complétez la fréquence de chaque personne ajoutée pour calculer le total.'
    )
    expect(summary).not.toHaveTextContent('personnes au total')
  })
})
