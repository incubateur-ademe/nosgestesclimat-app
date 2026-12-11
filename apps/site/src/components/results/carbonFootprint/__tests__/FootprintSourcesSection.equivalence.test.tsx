import { useClientTranslation } from '@/hooks/useClientTranslation'
import type { Locale } from '@/i18nConfig'
import type {
  FootprintSourceEquivalence,
  FootprintSources,
} from '@nosgestesclimat/core/features/simulations/types/footprint-source'
import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import FootprintSourcesSection from '../FootprintSourcesSection'

vi.mock('@/utils/analytics/trackEvent', () => ({ trackEvent: vi.fn() }))

// Renders the French default values, so that the source is found by its title
const t = (
  key: string,
  defaultValue?: string,
  options?: Record<string, unknown>
) =>
  (defaultValue ?? key).replace(/{{(\w+)}}/g, (_, name: string) =>
    String(options?.[name])
  )

const carEquivalence = ({
  footprintInKg = 200,
  quantities: [firstQuantity, secondQuantity] = [2083.4, 31.6],
}: {
  footprintInKg?: number
  quantities?: [number, number]
} = {}): FootprintSourceEquivalence => ({
  reference: {
    impactCo2Slug: 'voiturethermique',
    quantity: 1000,
    unit: { one: 'km', other: 'km' },
    subLabel: 'en voiture thermique, seul',
    footprintInKg,
  },
  equivalents: [
    {
      impactCo2Slug: 'voitureelectrique',
      quantity: firstQuantity,
      unit: { one: 'km', other: 'km' },
      subLabel: 'en voiture électrique, seul',
    },
    {
      impactCo2Slug: 'tgv-paris-marseille',
      quantity: secondQuantity,
      unit: { one: 'aller-retour', other: 'allers-retours' },
      subLabel: 'Paris–Marseille en TGV',
    },
  ],
})

const footprintSourcesWith = (
  equivalence: FootprintSourceEquivalence | null
): FootprintSources => ({
  total: 2000,
  sources: [
    {
      source: {
        id: 'car',
        ruleName: 'transport . voiture',
        title: 'Voiture',
        locale: 'fr',
        display: 'always',
        average: 1292,
        impact: {
          title: "L'impact de la voiture sur le climat",
          text: 'Les émissions de la voiture viennent de deux sources',
        },
        solutions: {
          title: 'Des solutions pour vous',
          intro: { targeted: '', everyone: '', none: '' },
        },
      },
      value: 1600,
      actions: [],
      introText: '',
      equivalence,
    },
  ],
})

// The first source is open on load
const renderOpenedSource = (
  equivalence: FootprintSourceEquivalence | null,
  locale: Locale = 'fr'
) => {
  render(
    <FootprintSourcesSection
      footprintSources={footprintSourcesWith(equivalence)}
      locale={locale}
      actionCards={{}}
    />
  )
  return screen.getByRole('region', { name: /Voiture/ })
}

// Testing Library matches text with its spaces normalised, so French thousands
// separators (narrow no-break spaces) read as plain spaces.
describe('FootprintSourcesSection equivalence', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    vi.mocked(useClientTranslation).mockReturnValue({
      t,
    } as unknown as ReturnType<typeof useClientTranslation>)
  })

  it('shows the reference with its footprint in tonnes, equal to two rounded equivalent amounts, each with its pictogram', () => {
    const panel = renderOpenedSource(carEquivalence())

    expect(within(panel).getByText('1 000 km')).toBeInTheDocument()
    expect(
      within(panel).getByText('en voiture thermique, seul')
    ).toBeInTheDocument()
    expect(within(panel).getByText('0,2 t')).toBeInTheDocument()

    expect(within(panel).getByText('2 100 km')).toBeInTheDocument()
    expect(
      within(panel).getByText('en voiture électrique, seul')
    ).toBeInTheDocument()
    expect(within(panel).getByText('32 allers-retours')).toBeInTheDocument()
    expect(
      within(panel).getByText('Paris–Marseille en TGV')
    ).toBeInTheDocument()

    const pictograms = panel.querySelectorAll('img')
    expect([...pictograms].map((img) => img.getAttribute('src'))).toEqual([
      'https://impactco2.fr/icons/voiturethermique.svg',
      'https://impactco2.fr/icons/voitureelectrique.svg',
      'https://impactco2.fr/icons/tgv-paris-marseille.svg',
    ])
  })

  it('shows the reference with its quantity display, not the quantity valued', () => {
    const equivalence = carEquivalence()
    const panel = renderOpenedSource({
      ...equivalence,
      reference: {
        impactCo2Slug: 'cafe',
        quantity: 365,
        quantityDisplay: 1,
        unit: { one: 'café par jour', other: 'cafés par jour' },
        subLabel: 'pendant un an',
        footprintInKg: 200,
      },
    })

    expect(within(panel).getByText('1 café par jour')).toBeInTheDocument()
    expect(within(panel).queryByText(/365/)).not.toBeInTheDocument()
  })

  it('formats the reference footprint like the action cards', () => {
    const panel = renderOpenedSource(carEquivalence({ footprintInKg: 1300 }))

    expect(within(panel).getByText('1,3 t')).toBeInTheDocument()
  })

  it.each([
    { quantity: 1.46, amount: '1,5 aller-retour' },
    { quantity: 1, amount: '1 aller-retour' },
    { quantity: 9.94, amount: '9,9 allers-retours' },
    { quantity: 12.5, amount: '13 allers-retours' },
    { quantity: 999.4, amount: '999 allers-retours' },
    { quantity: 1049, amount: '1 000 allers-retours' },
    { quantity: 23_460, amount: '23 500 allers-retours' },
  ])(
    'rounds a quantity of $quantity to « $amount » in French',
    ({ quantity, amount }) => {
      const panel = renderOpenedSource(
        carEquivalence({ quantities: [2000, quantity] })
      )

      expect(within(panel).getByText(amount)).toBeInTheDocument()
    }
  )

  it.each([
    { quantity: 1.5, amount: '1.5 return trips' },
    { quantity: 1, amount: '1 return trip' },
    { quantity: 2083.4, amount: '2,100 return trips' },
  ])(
    'writes a quantity of $quantity as « $amount » in English',
    ({ quantity, amount }) => {
      const equivalence = carEquivalence({ quantities: [2000, quantity] })
      equivalence.equivalents[1].unit = {
        one: 'return trip',
        other: 'return trips',
      }

      const panel = renderOpenedSource(equivalence, 'en')

      expect(within(panel).getByText(amount)).toBeInTheDocument()
    }
  )

  it('hides the impact text behind « Voir plus » on mobile when the source has an equivalence', async () => {
    const panel = renderOpenedSource(carEquivalence())

    const showMore = within(panel).getByRole('button', { name: 'Voir plus' })
    expect(showMore).toHaveAttribute('aria-expanded', 'false')
    const text = within(panel).getByText(
      'Les émissions de la voiture viennent de deux sources'
    )
    expect(
      document.getElementById(showMore.getAttribute('aria-controls')!)
    ).toContainElement(text)

    await userEvent.click(showMore)

    expect(
      within(panel).getByRole('button', { name: 'Voir moins' })
    ).toHaveAttribute('aria-expanded', 'true')
  })

  it('shows no equivalence, and always the impact text, without an equivalence', () => {
    const panel = renderOpenedSource(null)

    expect(panel.querySelector('img')).toBeNull()
    expect(within(panel).queryByText('=')).not.toBeInTheDocument()
    expect(
      within(panel).queryByRole('button', { name: 'Voir plus' })
    ).not.toBeInTheDocument()
    expect(
      within(panel).getByText(
        'Les émissions de la voiture viennent de deux sources'
      )
    ).toBeInTheDocument()
  })
})
