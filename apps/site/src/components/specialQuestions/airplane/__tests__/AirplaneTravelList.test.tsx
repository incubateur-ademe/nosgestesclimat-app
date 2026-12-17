import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import type { PropsWithChildren, ReactElement } from 'react'
import { describe, expect, it, vi } from 'vitest'

import AirplaneTravelList from '../AirplaneTravelList'
import { BCN, CDG, createAirplaneTravel } from '../airplaneTravel/fixtures'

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

const renderList = (ui: ReactElement) => {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false, gcTime: 0 } },
  })

  return render(
    <QueryClientProvider client={queryClient}>{ui}</QueryClientProvider>
  )
}

describe('AirplaneTravelList focus behaviour', () => {
  it('does not focus any field on initial mount', () => {
    renderList(<AirplaneTravelList />)

    expect(
      screen.getByRole('combobox', { name: 'Aéroport de départ' })
    ).toBeInTheDocument()
    expect(document.activeElement).toBe(document.body)
  })

  it('focuses the first field of the newly added travel', async () => {
    const user = userEvent.setup()
    renderList(<AirplaneTravelList initialTravels={[COMPLETE_TRAVEL]} />)

    expect(document.activeElement).toBe(document.body)

    await user.click(screen.getByRole('button', { name: 'Ajouter un voyage' }))

    const departureInput = await screen.findByRole('combobox', {
      name: 'Aéroport de départ',
    })
    await waitFor(() => expect(departureInput).toHaveFocus())
  })

  it('focuses the first field when a completed travel switches to edit', async () => {
    const user = userEvent.setup()
    renderList(<AirplaneTravelList initialTravels={[COMPLETE_TRAVEL]} />)

    expect(document.activeElement).toBe(document.body)

    await user.click(screen.getByRole('button', { name: /Modifier/ }))

    const departureInput = await screen.findByRole('combobox', {
      name: 'Aéroport de départ',
    })
    await waitFor(() => expect(departureInput).toHaveFocus())
  })
})
