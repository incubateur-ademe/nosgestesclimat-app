import { useClientTranslation } from '@/hooks/useClientTranslation'
import { trackEvent } from '@/utils/analytics/trackEvent'
import type {
  FootprintSource,
  FootprintSources,
} from '@nosgestesclimat/core/features/simulations/types/footprint-source'
import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import FootprintSourcesSection from '../FootprintSourcesSection'

vi.mock('@/utils/analytics/trackEvent', () => ({ trackEvent: vi.fn() }))

// Renders the French default values, so that rows are found by their title
const t = (
  key: string,
  defaultValue?: string,
  options?: Record<string, unknown>
) =>
  (defaultValue ?? key).replace(/{{(\w+)}}/g, (_, name: string) =>
    String(options?.[name])
  )

const source = (
  id: string,
  title: string,
  average: number,
  { solutionsTitle = 'Des solutions pour vous' } = {}
): FootprintSource => ({
  id,
  ruleName: 'transport . voiture',
  title,
  locale: 'fr',
  display: 'always',
  average,
  impact: {
    title: `L'impact ${title.toLowerCase()} sur le climat`,
    text: `Les émissions ${title.toLowerCase()} viennent :\n\n- ⛽ de l'**énergie**`,
  },
  solutions: { title: solutionsTitle },
})

const footprintSources: FootprintSources = {
  total: 4000,
  sources: [
    { source: source('car', 'Voiture', 1292), value: 1600, equivalence: null },
    {
      source: source('services', 'Services sociétaux', 1406, {
        solutionsTitle: 'Comment agir',
      }),
      value: 1000,
      equivalence: null,
    },
    { source: source('plane', 'Avion', 933), value: 600, equivalence: null },
  ],
}

const renderSection = () =>
  render(
    <FootprintSourcesSection footprintSources={footprintSources} locale="fr" />
  )

const header = (name: RegExp) => screen.getByRole('button', { name })
const panel = (name: RegExp) => screen.queryByRole('region', { name })

const scrollIntoView = vi.fn()

const openedEvent = (properties: Record<string, unknown>) => ({
  eventName: 'results footprint source opened',
  properties,
})

describe('FootprintSourcesSection', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    vi.mocked(useClientTranslation).mockReturnValue({
      t,
    } as unknown as ReturnType<typeof useClientTranslation>)
    Element.prototype.scrollIntoView = scrollIntoView
    window.matchMedia = vi.fn(() => ({ matches: false }) as MediaQueryList)
  })

  it('opens the first source on load and tracks it as opened automatically', () => {
    renderSection()

    expect(header(/Voiture/)).toHaveAttribute('aria-expanded', 'true')
    const carPanel = panel(/Voiture/)
    expect(carPanel).toBeInTheDocument()
    expect(
      within(carPanel!).getByRole('heading', {
        name: "L'impact voiture sur le climat",
      })
    ).toBeInTheDocument()
    expect(
      within(carPanel!).getByRole('heading', {
        name: 'Des solutions pour vous',
      })
    ).toBeInTheDocument()

    expect(header(/Avion/)).toHaveAttribute('aria-expanded', 'false')
    expect(panel(/Avion/)).not.toBeInTheDocument()

    expect(trackEvent).toHaveBeenCalledTimes(1)
    expect(trackEvent).toHaveBeenCalledWith(
      openedEvent({
        footprint_source: 'car',
        rank: 1,
        footprint_share_percent: 40,
        difference_from_average_kg: 308,
        trigger: 'auto',
      })
    )
  })

  it('shows the impact text of an opened source', () => {
    renderSection()

    const carPanel = panel(/Voiture/)!
    expect(
      within(carPanel).getByText('Les émissions voiture viennent :')
    ).toBeInTheDocument()
    expect(within(carPanel).getByRole('listitem')).toHaveTextContent(
      "de l'énergie"
    )
  })

  it('opens another source on click and tracks it with its rank, share and gap to the average', async () => {
    renderSection()

    await userEvent.click(header(/Avion/))

    expect(header(/Avion/)).toHaveAttribute('aria-expanded', 'true')
    expect(
      within(panel(/Avion/)!).getByRole('heading', {
        name: "L'impact avion sur le climat",
      })
    ).toBeInTheDocument()
    expect(trackEvent).toHaveBeenLastCalledWith(
      openedEvent({
        footprint_source: 'plane',
        rank: 3,
        footprint_share_percent: 15,
        difference_from_average_kg: -333,
        trigger: 'click',
      })
    )
  })

  it('shows the public services solutions title', async () => {
    renderSection()

    await userEvent.click(header(/Services sociétaux/))

    expect(
      within(panel(/Services sociétaux/)!).getByRole('heading', {
        name: 'Comment agir',
      })
    ).toBeInTheDocument()
  })

  it('keeps several sources open at once', async () => {
    renderSection()

    await userEvent.click(header(/Avion/))
    await userEvent.click(header(/Services sociétaux/))

    expect(panel(/Voiture/)).toBeInTheDocument()
    expect(panel(/Avion/)).toBeInTheDocument()
    expect(panel(/Services sociétaux/)).toBeInTheDocument()
  })

  it('removes the panel of a closed source, without tracking the closing', async () => {
    renderSection()

    await userEvent.click(header(/Voiture/))

    expect(header(/Voiture/)).toHaveAttribute('aria-expanded', 'false')
    expect(panel(/Voiture/)).not.toBeInTheDocument()
    expect(trackEvent).toHaveBeenCalledTimes(1)
  })

  it('closes a source from the button at the bottom of its panel and focuses its header', async () => {
    renderSection()

    await userEvent.click(
      within(panel(/Voiture/)!).getByRole('button', { name: 'Masquer' })
    )

    expect(panel(/Voiture/)).not.toBeInTheDocument()
    expect(header(/Voiture/)).toHaveAttribute('aria-expanded', 'false')
    expect(header(/Voiture/)).toHaveFocus()
    expect(scrollIntoView.mock.contexts).toEqual([header(/Voiture/)])
  })
})
