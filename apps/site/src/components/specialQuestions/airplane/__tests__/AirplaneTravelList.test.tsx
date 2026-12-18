import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import type { PropsWithChildren, ReactElement } from 'react'
import { useState } from 'react'
import { toast } from 'sonner'
import {
  afterAll,
  beforeAll,
  beforeEach,
  describe,
  expect,
  it,
  vi,
} from 'vitest'

import {
  BCN,
  CDG,
  createAirplaneTravel,
} from '@nosgestesclimat/core/features/airplane-travel/fixtures'
import type { PartialAirplaneTravel } from '../airplaneTravel/types'
import AirplaneTravelList from '../AirplaneTravelList'

vi.mock('sonner', () => ({
  toast: {
    success: vi.fn(),
  },
}))

vi.mock('@/hooks/useClientTranslation', () => ({
  useClientTranslation: () => ({
    t: (_key: string, defaultValue?: string) => defaultValue ?? _key,
  }),
}))

vi.mock('@/components/translation/trans/TransClient', () => ({
  default: ({ children }: PropsWithChildren) => <>{children}</>,
}))

const COMPLETE_TRAVEL = createAirplaneTravel({
  id: 'travel-complete',
  departure: CDG,
  destination: BCN,
})

const SECOND_COMPLETE_TRAVEL = createAirplaneTravel({
  id: 'travel-complete-2',
  departure: CDG,
  destination: BCN,
})

const THIRD_COMPLETE_TRAVEL = createAirplaneTravel({
  id: 'travel-complete-3',
  departure: CDG,
  destination: BCN,
})

const EMPTY_TRAVEL = createAirplaneTravel({
  id: 'travel-empty',
})

function AirplaneTravelListController({
  initialTravels,
}: {
  initialTravels: PartialAirplaneTravel[]
}) {
  const [travels, setTravels] = useState(initialTravels)

  return <AirplaneTravelList travels={travels} onChange={setTravels} />
}

const renderList = (ui: ReactElement) => {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false, gcTime: 0 } },
  })

  return render(
    <QueryClientProvider client={queryClient}>{ui}</QueryClientProvider>
  )
}

describe('AirplaneTravelList focus behaviour', () => {
  beforeAll(() => {
    vi.stubGlobal(
      'ResizeObserver',
      class {
        observe = vi.fn()
        unobserve = vi.fn()
        disconnect = vi.fn()
      }
    )
  })

  afterAll(() => {
    vi.unstubAllGlobals()
  })

  beforeEach(() => {
    vi.mocked(toast.success).mockClear()
  })

  it('focuses the first field of the newly added travel', async () => {
    const user = userEvent.setup()
    renderList(
      <AirplaneTravelListController initialTravels={[COMPLETE_TRAVEL]} />
    )

    expect(document.activeElement).toBe(document.body)

    await user.click(screen.getByRole('button', { name: 'Ajouter un voyage' }))

    const departureInput = await screen.findByRole('combobox', {
      name: 'Aéroport de départ',
    })
    await waitFor(() => expect(departureInput).toHaveFocus())
  })

  it('focuses the first field when a completed travel switches to edit', async () => {
    const user = userEvent.setup()
    renderList(
      <AirplaneTravelListController
        initialTravels={[COMPLETE_TRAVEL, SECOND_COMPLETE_TRAVEL]}
      />
    )

    expect(document.activeElement).toBe(document.body)

    await user.click(screen.getAllByRole('button', { name: /Modifier/ })[0])

    const departureInput = await screen.findByRole('combobox', {
      name: 'Aéroport de départ',
    })
    await waitFor(() => expect(departureInput).toHaveFocus())
  })

  it('focuses the edit button of the next minified travel after removal and shows a toast', async () => {
    const user = userEvent.setup()
    renderList(
      <AirplaneTravelListController
        initialTravels={[
          COMPLETE_TRAVEL,
          SECOND_COMPLETE_TRAVEL,
          THIRD_COMPLETE_TRAVEL,
        ]}
      />
    )

    await user.click(screen.getAllByRole('button', { name: 'Supprimer' })[0])

    const nextEditButton = (
      await screen.findAllByRole('button', { name: /Modifier/ })
    )[0]
    await waitFor(() => expect(nextEditButton).toHaveFocus())
    expect(toast.success).toHaveBeenCalledWith('Voyage supprimé', {
      duration: 5_000,
    })
  })

  it('focuses the previous minified travel after removing the last travel', async () => {
    const user = userEvent.setup()
    renderList(
      <AirplaneTravelListController
        initialTravels={[
          COMPLETE_TRAVEL,
          SECOND_COMPLETE_TRAVEL,
          THIRD_COMPLETE_TRAVEL,
        ]}
      />
    )

    await user.click(screen.getAllByRole('button', { name: 'Supprimer' })[2])

    const previousEditButton = (
      await screen.findAllByRole('button', { name: /Modifier/ })
    )[1]
    await waitFor(() => expect(previousEditButton).toHaveFocus())
  })

  it('focuses the first field of an edit-mode neighbor after removal', async () => {
    const user = userEvent.setup()
    renderList(
      <AirplaneTravelListController
        initialTravels={[COMPLETE_TRAVEL, SECOND_COMPLETE_TRAVEL, EMPTY_TRAVEL]}
      />
    )

    await user.click(screen.getAllByRole('button', { name: 'Supprimer' })[1])

    const departureInputs = await screen.findAllByRole('combobox', {
      name: 'Aéroport de départ',
    })
    await waitFor(() => expect(departureInputs[0]).toHaveFocus())
  })

  it('focuses the first field when removal leaves a single travel in edit mode', async () => {
    const user = userEvent.setup()
    renderList(
      <AirplaneTravelListController
        initialTravels={[COMPLETE_TRAVEL, SECOND_COMPLETE_TRAVEL]}
      />
    )

    await user.click(screen.getAllByRole('button', { name: 'Supprimer' })[0])

    const departureInput = await screen.findByRole('combobox', {
      name: 'Aéroport de départ',
    })
    await waitFor(() => expect(departureInput).toHaveFocus())
  })
})
