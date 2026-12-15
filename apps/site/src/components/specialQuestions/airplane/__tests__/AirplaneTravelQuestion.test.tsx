import type { DottedName } from '@incubateur-ademe/nosgestesclimat'
import '@testing-library/jest-dom'
import { render, screen } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'

import AirplaneTravelQuestion from '../AirplaneTravelQuestion'
import { AIRPLANE_TRAVEL_AMORTIZED_QUESTION } from '../airplaneTravelQuestion/constants'

const RULE = 'transport . avion . vols annuels' as DottedName

const { flagVariant, hookResult } = vi.hoisted(() => ({
  flagVariant: { current: undefined as string | undefined },
  hookResult: {
    current: {
      travels: [],
      onChange: vi.fn(),
    },
  },
}))

vi.mock('@/hooks/useFeatureFlag', () => ({
  useFeatureFlag: () => flagVariant.current,
}))

vi.mock('@/hooks/useClientTranslation', () => ({
  useClientTranslation: () => ({
    t: (key: string, defaultValue?: string) => defaultValue ?? key,
  }),
}))

vi.mock('../airplaneTravelQuestion/useAirplaneTravelQuestion', () => ({
  useAirplaneTravelQuestion: () => hookResult.current,
}))

vi.mock('@/components/form/Question', () => ({
  default: ({
    question,
    inputOverride,
    labelOverride,
    descriptionOverride,
  }: {
    question: string
    inputOverride?: React.ReactNode
    labelOverride?: string
    descriptionOverride?: string
  }) => (
    <div
      data-testid="question"
      data-question={question}
      data-label={labelOverride}
      data-description={descriptionOverride}>
      {inputOverride}
    </div>
  ),
}))

vi.mock('../AirplaneTravelList', () => ({
  default: ({ countPeriod }: { countPeriod?: string }) => (
    <div data-testid="airplane-travel-list" data-count-period={countPeriod} />
  ),
}))

describe('AirplaneTravelQuestion', () => {
  beforeEach(() => {
    flagVariant.current = undefined
  })

  it('renders the generic question when the flag is not on the new variant', () => {
    flagVariant.current = 'control'

    render(<AirplaneTravelQuestion question={RULE} />)

    expect(screen.getByTestId('question')).toHaveAttribute(
      'data-question',
      RULE
    )
    expect(screen.queryByTestId('airplane-travel-list')).not.toBeInTheDocument()
  })

  it('renders the airplane travel list as the question input for the new variant', () => {
    flagVariant.current = 'new-airplane-question'

    render(<AirplaneTravelQuestion question={RULE} />)

    expect(screen.getByTestId('question')).toHaveAttribute(
      'data-question',
      RULE
    )
    expect(screen.getByTestId('question')).toHaveAttribute(
      'data-label',
      'Vos vols en avion sur l’année'
    )
    expect(screen.getByTestId('airplane-travel-list')).toHaveAttribute(
      'data-count-period',
      'year'
    )
  })

  it('uses the three-year wording for vols amortis', () => {
    flagVariant.current = 'new-airplane-question'

    render(
      <AirplaneTravelQuestion question={AIRPLANE_TRAVEL_AMORTIZED_QUESTION} />
    )

    expect(screen.getByTestId('question')).toHaveAttribute(
      'data-label',
      'Vos vols en avion sur les 3 dernières années'
    )
    expect(screen.getByTestId('airplane-travel-list')).toHaveAttribute(
      'data-count-period',
      'threeYears'
    )
  })
})
