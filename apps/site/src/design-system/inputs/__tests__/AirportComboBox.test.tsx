import '@testing-library/jest-dom'
import { act, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import * as axe from 'axe-core'
import { beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'
import AirportComboBox from '../AirportComboBox'
import type { AirportOption } from '../useAirportComboBox'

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
    t: (_key: string, defaultValue?: string) => defaultValue ?? _key,
  }),
}))

const CDG: AirportOption = {
  iata: 'CDG',
  airport: 'Paris Charles de Gaulle Airport',
  city: 'Paris',
  country_code: 'FR',
}

const LHR: AirportOption = {
  iata: 'LHR',
  airport: 'London Heathrow Airport',
  city: 'London',
  country_code: 'GB',
}

const ORY: AirportOption = {
  iata: 'ORY',
  airport: 'Paris Orly Airport',
  city: 'Paris',
  country_code: 'FR',
}

const getLabel = (airport: AirportOption) =>
  `${airport.iata} — ${airport.airport}`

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

describe('AirportComboBox', () => {
  beforeEach(() => {
    searchMock.mockReset()
    searchMock.mockResolvedValue([CDG, LHR])
    getAirportsByCityMock.mockReset()
    getAirportsByCityMock.mockResolvedValue([])
    getAirportsByCityCodeMock.mockReset()
    getAirportsByCityCodeMock.mockResolvedValue([])
  })

  it('renders an accessible combobox with its helper text', async () => {
    render(
      <AirportComboBox
        name="airport"
        label="Aéroport de départ"
        helperText="Recherchez un aéroport"
      />
    )

    const input = screen.getByRole('combobox', {
      name: 'Aéroport de départ',
    })

    expect(input).toBeInTheDocument()
    expect(input).toHaveAttribute(
      'aria-describedby',
      expect.stringContaining('helper')
    )

    await waitFor(() => expect(input).not.toHaveAttribute('aria-busy'))
  })

  it('uses aria-label when no visible label is provided', async () => {
    render(<AirportComboBox aria-label="Aéroport de départ" />)

    const input = screen.getByRole('combobox', {
      name: 'Aéroport de départ',
    })

    expect(input).toBeInTheDocument()
    await waitForReady(input)
  })

  it('shows the hint until 2 characters are typed', async () => {
    const user = userEvent.setup()
    render(<AirportComboBox name="airport" label="Aéroport de départ" />)

    const input = screen.getByRole('combobox')
    await waitForReady(input)
    await user.click(input)

    expect(
      await screen.findByText(
        'Saisissez au moins 2 caractères pour rechercher un aéroport'
      )
    ).toBeInTheDocument()
    expect(searchMock).not.toHaveBeenCalled()
  })

  it('searches and selects an airport with the pointer', async () => {
    const onChange = vi.fn()
    const user = userEvent.setup()

    render(
      <AirportComboBox
        name="airport"
        label="Aéroport de départ"
        onChange={onChange}
      />
    )

    const input = screen.getByRole('combobox')
    await waitForReady(input)
    await user.type(input, 'paris')

    expect(
      await screen.findByText(/CDG · Paris Charles de Gaulle Airport/)
    ).toBeInTheDocument()

    await user.click(screen.getByText(/CDG · Paris Charles de Gaulle Airport/))

    expect(onChange).toHaveBeenCalledWith(CDG)
    expect(input).toHaveValue(getLabel(CDG))

    const hiddenInput = document.querySelector<HTMLInputElement>(
      'input[name="airport"][aria-hidden="true"]'
    )
    expect(hiddenInput).toHaveValue('CDG')
  })

  it('selects an airport with the keyboard', async () => {
    const onChange = vi.fn()
    const user = userEvent.setup()

    render(
      <AirportComboBox
        name="airport"
        label="Aéroport de départ"
        onChange={onChange}
      />
    )

    const input = screen.getByRole('combobox')
    await waitForReady(input)
    await user.type(input, 'paris')

    await screen.findByText(/CDG · Paris Charles de Gaulle Airport/)

    await user.keyboard('{ArrowDown}{Enter}')

    await waitFor(() => expect(onChange).toHaveBeenCalledWith(CDG))
    expect(input).toHaveValue(getLabel(CDG))
  })

  it('shows the searching state while the search is pending', async () => {
    let resolveSearch: ((airports: AirportOption[]) => void) | undefined

    searchMock.mockImplementation(
      () =>
        new Promise((resolve) => {
          resolveSearch = resolve
        })
    )

    const user = userEvent.setup()
    render(<AirportComboBox name="airport" label="Aéroport de départ" />)

    const input = screen.getByRole('combobox')
    await waitForReady(input)
    await user.type(input, 'paris')

    expect(await screen.findByText('Recherche…')).toBeInTheDocument()
    expect(input).toHaveAttribute('aria-busy', 'true')

    await act(async () => {
      resolveSearch?.([CDG])
      await Promise.resolve()
    })

    expect(
      await screen.findByText(/CDG · Paris Charles de Gaulle Airport/)
    ).toBeInTheDocument()
  })

  it('keeps the selected value when the input is edited', async () => {
    const onChange = vi.fn()
    const user = userEvent.setup()

    render(
      <AirportComboBox
        name="airport"
        label="Aéroport de départ"
        defaultValue={CDG}
        onChange={onChange}
      />
    )

    const input = screen.getByRole('combobox')
    expect(input).toHaveValue(getLabel(CDG))
    await waitForReady(input)

    await user.type(input, 'lond')
    await user.tab()

    expect(input).toHaveValue(getLabel(CDG))
    expect(onChange).not.toHaveBeenCalled()
  })

  it('shows the selected airport and its city airports when the field is clicked', async () => {
    getAirportsByCityMock.mockResolvedValue([ORY])
    const user = userEvent.setup()

    render(
      <AirportComboBox
        name="airport"
        label="Aéroport de départ"
        defaultValue={CDG}
      />
    )

    const input = screen.getByRole('combobox')
    await waitForReady(input)

    await user.click(input)

    expect(
      await screen.findByText(/CDG · Paris Charles de Gaulle Airport/)
    ).toBeInTheDocument()
    expect(
      await screen.findByText(/ORY · Paris Orly Airport/)
    ).toBeInTheDocument()
    expect(getAirportsByCityMock).toHaveBeenCalledWith('Paris')
  })

  it('disables the field', async () => {
    const user = userEvent.setup()
    render(
      <AirportComboBox name="airport" label="Aéroport de départ" disabled />
    )

    const input = screen.getByRole('combobox')
    expect(input).toBeDisabled()
    await waitForReady(input)

    await user.click(input)
    expect(
      screen.queryByText(
        'Saisissez au moins 2 caractères pour rechercher un aéroport'
      )
    ).not.toBeInTheDocument()
  })

  it('renders the field error with role alert', async () => {
    render(
      <AirportComboBox
        name="airport"
        label="Aéroport de départ"
        error="Aéroport obligatoire"
      />
    )

    const input = screen.getByRole('combobox')
    await waitForReady(input)

    expect(screen.getByRole('alert')).toHaveTextContent('Aéroport obligatoire')
    expect(input).toHaveAttribute(
      'aria-describedby',
      expect.stringContaining('error')
    )
    expect(input).toHaveAttribute('aria-invalid', 'true')
  })

  it('marks the field as required', async () => {
    render(
      <AirportComboBox name="airport" label="Aéroport de départ" required />
    )

    const input = screen.getByRole('combobox')
    expect(input).toHaveAttribute('aria-required', 'true')

    await waitForReady(input)
  })

  it('has no detectable accessibility violation in the closed state', async () => {
    const { container } = render(
      <AirportComboBox
        name="airport"
        label="Aéroport de départ"
        helperText="Recherchez un aéroport"
      />
    )

    const input = screen.getByRole('combobox')
    await waitForReady(input)

    const results = await axe.run(container, {
      rules: { 'color-contrast': { enabled: false } },
    })

    expect(results.violations).toEqual([])
  })

  it('has no detectable accessibility violation when results are open', async () => {
    const user = userEvent.setup()
    render(<AirportComboBox name="airport" label="Aéroport de départ" />)

    const input = screen.getByRole('combobox')
    await waitForReady(input)
    await user.type(input, 'paris')
    await screen.findByText(/CDG · Paris Charles de Gaulle Airport/)

    const results = await axe.run(document.body, {
      rules: {
        'color-contrast': { enabled: false },
        region: { enabled: false },
      },
    })

    expect(results.violations).toEqual([])
  })

  it('shows an accessible retry action when the airport library cannot be loaded', async () => {
    vi.resetModules()
    vi.doMock('airport-data-js/lite', () => {
      throw new Error('Airport data import failed')
    })

    const { default: AirportComboBoxWithLoadError } =
      await import('../AirportComboBox')

    render(
      <AirportComboBoxWithLoadError name="airport" label="Aéroport de départ" />
    )

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Impossible de charger la liste des aéroports'
    )

    expect(
      screen.getByRole('button', { name: 'Réessayer' })
    ).toBeInTheDocument()

    vi.doUnmock('airport-data-js/lite')
  })
})
