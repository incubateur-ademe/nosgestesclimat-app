import Progress from '@/components/simulation/topBar/Progress'
import type { TestCategory } from '@nosgestesclimat/simulator'
import { render, screen } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'

const mockUseOptionalFormFlow = vi.fn<
  () => {
    progression: number
    currentCategory: TestCategory | null
  }
>()

vi.mock('@/providers/form/FormFlowProvider', () => ({
  useOptionalFormFlow: () => mockUseOptionalFormFlow(),
}))

vi.mock('@/hooks/useIsClient', () => ({
  useIsClient: () => true,
}))

describe('Progress', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('renders the progress bar on a regular category', () => {
    mockUseOptionalFormFlow.mockReturnValue({
      progression: 0.5,
      currentCategory: 'logement',
    })

    render(<Progress />)

    expect(screen.getByRole('progressbar')).toBeInTheDocument()
  })

  it('hides the progress bar on profile questions', () => {
    mockUseOptionalFormFlow.mockReturnValue({
      progression: 0.9,
      currentCategory: 'profil',
    })

    render(<Progress />)

    expect(screen.queryByRole('progressbar')).not.toBeInTheDocument()
  })
})
