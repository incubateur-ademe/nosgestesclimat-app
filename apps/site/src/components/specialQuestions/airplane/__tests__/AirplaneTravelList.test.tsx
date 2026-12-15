import '@testing-library/jest-dom'
import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import * as axe from 'axe-core'
import { useState } from 'react'
import { beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'

import { getAirportLabel as getLabel } from '@/design-system/inputs/airportComboBox/useAirportComboBox'

import AirplaneTravelList from '../AirplaneTravelList'
import { BCN, CDG, LHR, createAirplaneTravel } from '../airplaneTravel/fixtures'
import type { AirplaneTravelData } from '../airplaneTravel/types'

const { searchMock, getAirportsByCityMock, getAirportsByCityCodeMock } =
  vi.hoisted(() => ({
    searchMock: vi.fn(),
    getAirportsByCityMock: vi.fn(),
    getAirportsByCityCodeMock: vi.fn(),
  }))

vi.mock('airport-data-js/lite', () => ({
  search: searchMock,
  getAirportsByCity: getAirportsByCityMock,
  getAirportsByCityCode: getAirportsByCityCodeMock,
}))

vi.mock('@/hooks/useClientTranslation', () => ({
  useClientTranslation: () => ({
    t: (
      key: string,
      defaultValue?: string,
      options?: Record<string, unknown>
    ) => {
      const template = defaultValue ?? key

      if (!options) return template

      return Object.entries(options).reduce(
        (result, [name, value]) =>
          result.split(`{{${name}}}`).join(String(value)),
        template
      )
    },
  }),
}))

const COMPLETE_TRAVEL_1 = createAirplaneTravel({
  id: 'travel-1',
  departure: CDG,
  destination: BCN,
  type: 'roundTrip',
  count: 2,
})

const COMPLETE_TRAVEL_2 = createAirplaneTravel({
  id: 'travel-2',
  departure: CDG,
  destination: LHR,
  type: 'oneWay',
  count: 1,
})

function ControlledAirplaneTravelList({
  initialTravels = [],
  onChange,
}: {
  initialTravels?: AirplaneTravelData[]
  onChange?: (travels: AirplaneTravelData[]) => void
}) {
  const [travels, setTravels] = useState(initialTravels)

  return (
    <AirplaneTravelList
      travels={travels}
      onChange={(nextTravels) => {
        onChange?.(nextTravels)
        setTravels(nextTravels)
      }}
    />
  )
}

const waitForReady = (input: HTMLElement) =>
  waitFor(() => expect(input).not.toHaveAttribute('aria-busy'))

beforeAll(() => {
  vi.stubGlobal(
    'ResizeObserver',
    class ResizeObserver {
      observe = vi.fn()
      unobserve = vi.fn()
      disconnect = vi.fn()
    }
  )

  vi.stubGlobal(
    'matchMedia',
    vi.fn().mockImplementation((query: string) => ({
      matches: false,
      media: query,
      onchange: null,
      addListener: vi.fn(),
      removeListener: vi.fn(),
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
      dispatchEvent: vi.fn(),
    }))
  )

  vi.stubGlobal('PointerEvent', MouseEvent)

  Object.defineProperty(Element.prototype, 'scrollIntoView', {
    configurable: true,
    value: vi.fn(),
  })
  Object.defineProperty(Element.prototype, 'hasPointerCapture', {
    configurable: true,
    value: vi.fn(() => false),
  })
  Object.defineProperty(Element.prototype, 'setPointerCapture', {
    configurable: true,
    value: vi.fn(),
  })
  Object.defineProperty(Element.prototype, 'releasePointerCapture', {
    configurable: true,
    value: vi.fn(),
  })
})

describe('AirplaneTravelList', () => {
  beforeEach(() => {
    searchMock.mockReset()
    searchMock.mockResolvedValue([CDG])
    getAirportsByCityMock.mockReset()
    getAirportsByCityMock.mockResolvedValue([])
    getAirportsByCityCodeMock.mockReset()
    getAirportsByCityCodeMock.mockResolvedValue([])
  })

  it('starts with one empty travel and a disabled add button', () => {
    render(<ControlledAirplaneTravelList />)

    expect(
      screen.getByRole('heading', { name: 'Voyage 1' })
    ).toBeInTheDocument()
    expect(
      screen.getByRole('combobox', { name: 'Aéroport de départ' })
    ).toBeInTheDocument()
    expect(
      screen.getByRole('combobox', { name: 'Aéroport de destination' })
    ).toBeInTheDocument()
    expect(
      screen.getByRole('button', { name: 'Ajouter un voyage' })
    ).toHaveAttribute('aria-disabled', 'true')
  })

  it('disables the add button until the travel is complete, then adds a new travel', async () => {
    searchMock.mockImplementation((query: string) => {
      if (query.toLowerCase().includes('paris')) return Promise.resolve([CDG])
      if (query.toLowerCase().includes('barcelona')) {
        return Promise.resolve([BCN])
      }
      return Promise.resolve([])
    })

    const user = userEvent.setup()
    render(<ControlledAirplaneTravelList />)

    const addButton = screen.getByRole('button', {
      name: 'Ajouter un voyage',
    })
    const departure = screen.getByRole('combobox', {
      name: 'Aéroport de départ',
    })
    const destination = screen.getByRole('combobox', {
      name: 'Aéroport de destination',
    })

    await waitForReady(departure)
    await waitForReady(destination)

    await user.type(departure, 'paris')
    await user.click(await screen.findByText(getLabel(CDG)))

    expect(addButton).toHaveAttribute('aria-disabled', 'true')

    await user.type(destination, 'barcelona')
    await user.click(await screen.findByText(getLabel(BCN)))

    expect(addButton).not.toHaveAttribute('aria-disabled', 'true')

    await user.click(addButton)

    expect(screen.getByRole('heading', { name: 'Voyage 1' })).toHaveClass(
      'sr-only'
    )
    expect(screen.getByText('Paris Charles de Gaulle')).toBeInTheDocument()
    expect(screen.getByText('Barcelona El Prat')).toBeInTheDocument()
    expect(
      screen.queryByRole('group', { name: 'Type de voyage' })
    ).not.toBeInTheDocument()
    expect(
      screen.getByRole('heading', { name: 'Voyage 2' })
    ).toBeInTheDocument()
    expect(
      screen.getByRole('combobox', { name: 'Aéroport de départ' })
    ).toHaveValue('')
    expect(addButton).toHaveAttribute('aria-disabled', 'true')
  })

  it('keeps a single travel in edit mode and hides the remove button', async () => {
    render(
      <ControlledAirplaneTravelList initialTravels={[COMPLETE_TRAVEL_1]} />
    )

    expect(
      screen.queryByRole('button', { name: /^Modifier / })
    ).not.toBeInTheDocument()
    expect(
      screen.queryByRole('button', { name: 'Supprimer' })
    ).not.toBeInTheDocument()
    const departure = screen.getByRole('combobox', {
      name: 'Aéroport de départ',
    })
    await waitForReady(departure)
    expect(departure).toHaveValue(getLabel(CDG))
  })

  it('shows a remove button per travel when there are several travels', () => {
    render(
      <ControlledAirplaneTravelList
        initialTravels={[COMPLETE_TRAVEL_1, COMPLETE_TRAVEL_2]}
      />
    )

    expect(
      screen.getByRole('heading', { name: 'Voyage 1' })
    ).toBeInTheDocument()
    expect(
      screen.getByRole('heading', { name: 'Voyage 2' })
    ).toBeInTheDocument()
    expect(screen.getAllByRole('button', { name: 'Supprimer' })).toHaveLength(2)
  })

  it('removes a travel, renumbers the remaining ones and notifies the change', async () => {
    const onChange = vi.fn()
    const user = userEvent.setup()

    render(
      <ControlledAirplaneTravelList
        initialTravels={[COMPLETE_TRAVEL_1, COMPLETE_TRAVEL_2]}
        onChange={onChange}
      />
    )

    await user.click(screen.getAllByRole('button', { name: 'Supprimer' })[0])

    expect(screen.queryByText('Barcelona El Prat')).not.toBeInTheDocument()
    expect(
      screen.queryByRole('button', { name: /^Modifier / })
    ).not.toBeInTheDocument()
    const departure = screen.getByRole('combobox', {
      name: 'Aéroport de départ',
    })
    await waitForReady(departure)
    expect(departure).toHaveValue(getLabel(CDG))
    expect(
      screen.getByRole('combobox', { name: 'Aéroport de destination' })
    ).toHaveValue(getLabel(LHR))
    expect(
      screen.getByRole('heading', { name: 'Voyage 1' })
    ).toBeInTheDocument()
    expect(
      screen.queryByRole('heading', { name: 'Voyage 2' })
    ).not.toBeInTheDocument()
    expect(
      screen.queryByRole('button', { name: 'Supprimer' })
    ).not.toBeInTheDocument()
    expect(onChange).toHaveBeenLastCalledWith([COMPLETE_TRAVEL_2])
  })

  it('switches a minified travel back to edit mode', async () => {
    const user = userEvent.setup()

    render(
      <ControlledAirplaneTravelList
        initialTravels={[COMPLETE_TRAVEL_1, COMPLETE_TRAVEL_2]}
      />
    )

    await user.click(screen.getAllByRole('button', { name: /^Modifier / })[0])

    expect(
      await screen.findByRole('combobox', { name: 'Aéroport de départ' })
    ).toHaveValue(getLabel(CDG))
    expect(
      screen.getByRole('combobox', { name: 'Aéroport de destination' })
    ).toHaveValue(getLabel(BCN))
  })

  it('notifies when a travel field changes', async () => {
    const onChange = vi.fn()
    const user = userEvent.setup()

    render(
      <ControlledAirplaneTravelList
        initialTravels={[COMPLETE_TRAVEL_1]}
        onChange={onChange}
      />
    )

    await user.click(screen.getByRole('radio', { name: 'Aller simple' }))

    expect(onChange).toHaveBeenLastCalledWith([
      { ...COMPLETE_TRAVEL_1, type: 'oneWay' },
    ])
  })

  it('has no detectable accessibility violation', async () => {
    const { container } = render(
      <ControlledAirplaneTravelList
        initialTravels={[COMPLETE_TRAVEL_1, COMPLETE_TRAVEL_2]}
      />
    )

    const results = await axe.run(container, {
      rules: { 'color-contrast': { enabled: false } },
    })

    expect(results.violations).toEqual([])
  })
})
