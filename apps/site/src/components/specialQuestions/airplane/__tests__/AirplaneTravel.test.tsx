import '@testing-library/jest-dom'
import { act, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import * as axe from 'axe-core'
import { useState } from 'react'
import {
  afterEach,
  beforeAll,
  beforeEach,
  describe,
  expect,
  it,
  vi,
} from 'vitest'

import type * as FramerMotion from 'framer-motion'

import type { AirportOption } from '@/design-system/inputs/airportComboBox/useAirportComboBox'

import AirplaneTravel from '../AirplaneTravel'
import type {
  AirplaneTravelData,
  AirplaneTravelMode,
} from '../airplaneTravel/types'

const { searchMock, getAirportsByCityMock, getAirportsByCityCodeMock } =
  vi.hoisted(() => ({
    searchMock: vi.fn(),
    getAirportsByCityMock: vi.fn(),
    getAirportsByCityCodeMock: vi.fn(),
  }))

const reducedMotionMock = vi.hoisted(() => ({ enabled: false }))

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

vi.mock('framer-motion', async (importOriginal) => {
  const actual = await importOriginal<typeof FramerMotion>()
  return {
    ...actual,
    useReducedMotion: () => reducedMotionMock.enabled,
  }
})

const CDG: AirportOption = {
  iata: 'CDG',
  airport: 'Paris Charles de Gaulle Airport',
  city: 'Paris',
  country_code: 'FR',
}

const BCN: AirportOption = {
  iata: 'BCN',
  airport: 'Barcelona El Prat Airport',
  city: 'Barcelona',
  country_code: 'ES',
}

const EMPTY_TRAVEL: AirplaneTravelData = {
  id: 'travel-1',
  departure: null,
  destination: null,
  type: 'roundTrip',
  count: 1,
}

const COMPLETE_TRAVEL: AirplaneTravelData = {
  ...EMPTY_TRAVEL,
  departure: CDG,
  destination: BCN,
}

const getLabel = (airport: AirportOption) =>
  `${airport.airport.replace(/\s+Airport$/i, '')} (${airport.iata})`

const noop = () => undefined

const waitForReady = (input: HTMLElement) =>
  waitFor(() => expect(input).not.toHaveAttribute('aria-busy'))

interface HarnessProps {
  initialTravel?: AirplaneTravelData
  initialMode?: AirplaneTravelMode
  onModeChange?: (mode: AirplaneTravelMode) => void
  onRemove?: (id: string) => void
}

function Harness({
  initialTravel = EMPTY_TRAVEL,
  initialMode = 'edit',
  onModeChange,
  onRemove,
}: HarnessProps) {
  const [travel, setTravel] = useState(initialTravel)
  const [mode, setMode] = useState(initialMode)

  return (
    <AirplaneTravel
      travel={travel}
      mode={mode}
      title="Voyage 1"
      onChange={setTravel}
      onModeChange={(nextMode) => {
        setMode(nextMode)
        onModeChange?.(nextMode)
      }}
      onRemove={onRemove ?? noop}
    />
  )
}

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

describe('AirplaneTravel', () => {
  afterEach(() => {
    reducedMotionMock.enabled = false
  })

  beforeEach(() => {
    searchMock.mockReset()
    searchMock.mockResolvedValue([CDG])
    getAirportsByCityMock.mockReset()
    getAirportsByCityMock.mockResolvedValue([])
    getAirportsByCityCodeMock.mockReset()
    getAirportsByCityCodeMock.mockResolvedValue([])
  })

  it('renders both airport fields and hides the trip type until they are set', () => {
    render(<Harness />)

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
      screen.queryByRole('group', { name: 'Type de voyage' })
    ).not.toBeInTheDocument()
  })

  it('reveals the trip type and count once both airports are selected', async () => {
    searchMock.mockImplementation((query: string) => {
      if (query.toLowerCase().includes('paris')) return Promise.resolve([CDG])
      if (query.toLowerCase().includes('barcelona')) {
        return Promise.resolve([BCN])
      }
      return Promise.resolve([])
    })

    const user = userEvent.setup()
    render(<Harness />)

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

    await user.type(destination, 'barcelona')
    await user.click(await screen.findByText(getLabel(BCN)))

    expect(
      await screen.findByRole('group', { name: 'Type de voyage' })
    ).toBeInTheDocument()
    expect(
      screen.getByRole('radio', { name: 'Aller retour' })
    ).toBeInTheDocument()
    expect(
      screen.getByRole('spinbutton', { name: 'Nombre de fois sur l’année' })
    ).toHaveValue(1)
  })

  it('defaults to a round trip with a count of one', () => {
    render(<Harness initialTravel={COMPLETE_TRAVEL} />)

    expect(screen.getByRole('radio', { name: 'Aller retour' })).toBeChecked()
    expect(
      screen.getByRole('spinbutton', { name: 'Nombre de fois sur l’année' })
    ).toHaveValue(1)
  })

  it('changes the trip type', async () => {
    const user = userEvent.setup()
    render(<Harness initialTravel={COMPLETE_TRAVEL} />)

    await user.click(screen.getByRole('radio', { name: 'Aller simple' }))

    expect(screen.getByRole('radio', { name: 'Aller simple' })).toBeChecked()
  })

  it('increments and decrements the count within its bounds', async () => {
    const user = userEvent.setup()
    render(<Harness initialTravel={COMPLETE_TRAVEL} />)

    const increment = screen.getByRole('button', {
      name: 'Augmenter le nombre de fois sur l’année',
    })
    const decrement = screen.getByRole('button', {
      name: 'Diminuer le nombre de fois sur l’année',
    })
    const countInput = screen.getByRole('spinbutton', {
      name: 'Nombre de fois sur l’année',
    })

    expect(decrement).toHaveAttribute('aria-disabled', 'true')

    await user.click(increment)

    expect(countInput).toHaveValue(2)
    expect(decrement).not.toHaveAttribute('aria-disabled', 'true')
    expect(screen.getByRole('status')).toHaveTextContent('2 fois sur l’année')

    await user.click(decrement)

    expect(countInput).toHaveValue(1)
    expect(decrement).toHaveAttribute('aria-disabled', 'true')
  })

  it('supports keyboard interaction for the count and the trip type', async () => {
    const user = userEvent.setup()
    render(<Harness initialTravel={COMPLETE_TRAVEL} />)

    const countInput = screen.getByRole('spinbutton', {
      name: 'Nombre de fois sur l’année',
    })

    await user.clear(countInput)
    await user.type(countInput, '3')

    expect(countInput).toHaveValue(3)

    const oneWay = screen.getByRole('radio', { name: 'Aller simple' })
    act(() => oneWay.focus())
    await user.keyboard(' ')

    expect(oneWay).toBeChecked()
  })

  it('renders the minified summary with a clickable edit area and remove action', () => {
    const { container } = render(
      <Harness
        initialTravel={{ ...COMPLETE_TRAVEL, count: 2 }}
        initialMode="minified"
      />
    )

    expect(screen.getByRole('heading', { name: 'Voyage 1' })).toHaveClass(
      'sr-only'
    )
    expect(screen.getByText('Paris Charles de Gaulle')).toBeInTheDocument()
    expect(screen.getByText('Barcelona El Prat')).toBeInTheDocument()
    expect(screen.getByText('vers')).toHaveClass('sr-only')
    expect(screen.getByText('Aller-retour · 2 fois')).toBeInTheDocument()
    expect(
      screen.queryByRole('button', { name: 'Modifier' })
    ).not.toBeInTheDocument()
    expect(
      screen.getByRole('button', {
        name: 'Modifier Paris Charles de Gaulle vers Barcelona El Prat, Aller-retour · 2 fois',
      })
    ).toBeInTheDocument()
    expect(
      screen.getByRole('button', { name: 'Supprimer' })
    ).toBeInTheDocument()
    expect(screen.queryByRole('combobox')).not.toBeInTheDocument()
    expect(container.querySelector('section')).toHaveClass(
      'has-[[data-airplane-travel-edit]:hover]:border-primary-500'
    )
  })

  it('switches back to edit mode with the current values and focuses the departure field', async () => {
    const onModeChange = vi.fn()
    const user = userEvent.setup()

    render(
      <Harness
        initialTravel={COMPLETE_TRAVEL}
        initialMode="minified"
        onModeChange={onModeChange}
      />
    )

    await user.click(
      screen.getByRole('button', {
        name: 'Modifier Paris Charles de Gaulle vers Barcelona El Prat, Aller-retour · 1 fois',
      })
    )

    expect(onModeChange).toHaveBeenCalledWith('edit')
    const departure = await screen.findByRole('combobox', {
      name: 'Aéroport de départ',
    })
    expect(departure).toHaveValue(getLabel(CDG))
    await waitFor(() => expect(departure).toHaveFocus())
    expect(
      screen.getByRole('combobox', { name: 'Aéroport de destination' })
    ).toHaveValue(getLabel(BCN))
  })

  it('switches to edit mode immediately when reduced motion is enabled', async () => {
    reducedMotionMock.enabled = true
    const user = userEvent.setup()

    render(<Harness initialTravel={COMPLETE_TRAVEL} initialMode="minified" />)

    await user.click(
      screen.getByRole('button', {
        name: 'Modifier Paris Charles de Gaulle vers Barcelona El Prat, Aller-retour · 1 fois',
      })
    )

    expect(
      screen.getByRole('combobox', { name: 'Aéroport de départ' })
    ).toHaveFocus()
  })

  it.each(['{Enter}', ' '])(
    'activates the minified card with the keyboard (%s)',
    async (key) => {
      const onModeChange = vi.fn()
      const user = userEvent.setup()

      render(
        <Harness
          initialTravel={COMPLETE_TRAVEL}
          initialMode="minified"
          onModeChange={onModeChange}
        />
      )

      const editButton = screen.getByRole('button', { name: /^Modifier / })
      act(() => editButton.focus())
      await user.keyboard(key)

      expect(onModeChange).toHaveBeenCalledWith('edit')
      const departure = await screen.findByRole('combobox', {
        name: 'Aéroport de départ',
      })
      await waitFor(() => expect(departure).toHaveFocus())
    }
  )

  it('requests the removal of the current travel without switching to edit mode', async () => {
    const onRemove = vi.fn()
    const onModeChange = vi.fn()
    const user = userEvent.setup()

    render(
      <Harness
        initialTravel={COMPLETE_TRAVEL}
        initialMode="minified"
        onModeChange={onModeChange}
        onRemove={onRemove}
      />
    )

    await user.click(screen.getByRole('button', { name: 'Supprimer' }))

    expect(onRemove).toHaveBeenCalledWith('travel-1')
    expect(onModeChange).not.toHaveBeenCalled()
  })

  it('falls back to edit mode when a minified travel is incomplete', () => {
    render(<Harness initialMode="minified" />)

    expect(
      screen.getByRole('combobox', { name: 'Aéroport de départ' })
    ).toBeInTheDocument()
    expect(
      screen.getByRole('combobox', { name: 'Aéroport de destination' })
    ).toBeInTheDocument()
    expect(
      screen.queryByRole('button', { name: /^Modifier / })
    ).not.toBeInTheDocument()
  })

  it('has no detectable accessibility violation in edit mode', async () => {
    const { container } = render(<Harness initialTravel={COMPLETE_TRAVEL} />)

    await waitForReady(
      screen.getByRole('combobox', { name: 'Aéroport de départ' })
    )
    await waitForReady(
      screen.getByRole('combobox', { name: 'Aéroport de destination' })
    )

    const results = await axe.run(container, {
      rules: { 'color-contrast': { enabled: false } },
    })

    expect(results.violations).toEqual([])
  })

  it('has no detectable accessibility violation in minified mode', async () => {
    const { container } = render(
      <Harness initialTravel={COMPLETE_TRAVEL} initialMode="minified" />
    )

    const results = await axe.run(container, {
      rules: { 'color-contrast': { enabled: false } },
    })

    expect(results.violations).toEqual([])
  })
})
