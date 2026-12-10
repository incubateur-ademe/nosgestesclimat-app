import { useClientTranslation } from '@/hooks/useClientTranslation'
import { trackEvent } from '@/utils/analytics/trackEvent'
import { captureUniqueSessionActionEvent } from '@/utils/analytics/trackUniqueEvent'
import type { PersonalizedAction } from '@nosgestesclimat/core/features/actions/types/action'
import type {
  FootprintSource,
  FootprintSources,
} from '@nosgestesclimat/core/features/simulations/types/footprint-source'
import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import FootprintSourcesSection from '../FootprintSourcesSection'

vi.mock('@/utils/analytics/trackEvent', () => ({ trackEvent: vi.fn() }))
vi.mock('@/utils/analytics/trackUniqueEvent', () => ({
  captureUniqueSessionActionEvent: vi.fn(),
}))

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
  solutions: {
    title: solutionsTitle,
    intro: { targeted: '', everyone: '', none: '' },
    linkedActions: [],
  },
})

const action = (title: string, impact: number) =>
  ({
    id: title,
    title,
    trackingId: `tracking ${title}`,
    theme: { trackingId: 'transport' },
    assessment: { applicable: true, impact },
  }) as PersonalizedAction

const carActions = [
  action('Covoiturer', 500),
  action('Écoconduite', 300),
  action('Vélo', 200),
  action('Train', 100),
]

const footprintSources: FootprintSources = {
  total: 4000,
  sources: [
    {
      source: source('car', 'Voiture', 1292),
      value: 1600,
      actions: carActions,
      introText: 'Se passer de la voiture, c’est **bon pour le climat**',
      equivalence: null,
    },
    {
      source: source('services', 'Services sociétaux', 1406, {
        solutionsTitle: 'Comment agir',
      }),
      value: 1000,
      actions: [],
      introText: 'Par le biais d’actions collectives',
      equivalence: null,
    },
    {
      source: source('plane', 'Avion', 933),
      value: 600,
      actions: [],
      introText: '',
      equivalence: null,
    },
  ],
}

// Action cards are rendered on the server
const actionCards = Object.fromEntries(
  carActions.map(({ id, title }) => [
    id,
    <a key={id} href={`/actions/${id}`}>
      {title}
    </a>,
  ])
)

const renderSection = () =>
  render(
    <FootprintSourcesSection
      footprintSources={footprintSources}
      actionCards={actionCards}
      locale="fr"
    />
  )

const header = (name: RegExp) => screen.getByRole('button', { name })
const panel = (name: RegExp) => screen.queryByRole('region', { name })

const actionsList = (panelElement: HTMLElement) =>
  within(panelElement).queryByRole('list', { name: /solutions|agir/ })

const shownActions = (panelElement: HTMLElement) =>
  within(actionsList(panelElement)!)
    .getAllByRole('link')
    .map((link) => link.textContent)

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
    expect(within(carPanel).getAllByRole('listitem')[0]).toHaveTextContent(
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

  describe('solutions', () => {
    it('shows the intro text, then the first two actions and the others on demand', async () => {
      renderSection()
      const carPanel = panel(/Voiture/)!

      expect(within(carPanel).getByText('bon pour le climat').tagName).toBe(
        'STRONG'
      )
      expect(shownActions(carPanel)).toEqual(['Covoiturer', 'Écoconduite'])

      await userEvent.click(
        within(carPanel).getByRole('button', {
          name: 'Voir 2 autre(s) action(s)',
        })
      )

      expect(shownActions(carPanel)).toEqual([
        'Covoiturer',
        'Écoconduite',
        'Vélo',
        'Train',
      ])

      await userEvent.click(
        within(carPanel).getByRole('button', {
          name: 'Masquer',
          expanded: true,
        })
      )

      expect(shownActions(carPanel)).toEqual(['Covoiturer', 'Écoconduite'])
    })

    it('shows two actions again when the source is closed and reopened', async () => {
      renderSection()
      await userEvent.click(
        within(panel(/Voiture/)!).getByRole('button', {
          name: 'Voir 2 autre(s) action(s)',
        })
      )

      await userEvent.click(header(/Voiture/))
      await userEvent.click(header(/Voiture/))

      expect(shownActions(panel(/Voiture/)!)).toEqual([
        'Covoiturer',
        'Écoconduite',
      ])
    })

    it('tracks each rendered action as displayed', async () => {
      renderSection()

      expect(
        vi
          .mocked(captureUniqueSessionActionEvent)
          .mock.calls.map(([event]) => event)
      ).toEqual([
        {
          eventName: 'action displayed',
          actionTrackingId: 'tracking Covoiturer',
          actionThemeTrackingId: 'transport',
          co2PotentialInKg: 500,
        },
        {
          eventName: 'action displayed',
          actionTrackingId: 'tracking Écoconduite',
          actionThemeTrackingId: 'transport',
          co2PotentialInKg: 300,
        },
      ])

      await userEvent.click(
        within(panel(/Voiture/)!).getByRole('button', {
          name: 'Voir 2 autre(s) action(s)',
        })
      )

      expect(
        vi
          .mocked(captureUniqueSessionActionEvent)
          .mock.calls.map(([{ actionTrackingId }]) => actionTrackingId)
      ).toEqual([
        'tracking Covoiturer',
        'tracking Écoconduite',
        'tracking Vélo',
        'tracking Train',
      ])
    })

    it('shows the intro text alone when no action applies', async () => {
      renderSection()

      await userEvent.click(header(/Services sociétaux/))

      const servicesPanel = panel(/Services sociétaux/)!
      expect(
        within(servicesPanel).getByText('Par le biais d’actions collectives')
      ).toBeInTheDocument()
      expect(actionsList(servicesPanel)).not.toBeInTheDocument()
    })

    it('renders nothing for an empty intro text', async () => {
      renderSection()

      await userEvent.click(header(/Avion/))

      // The impact text only
      expect(within(panel(/Avion/)!).getAllByTestId('markdown')).toHaveLength(1)
    })
  })
})
