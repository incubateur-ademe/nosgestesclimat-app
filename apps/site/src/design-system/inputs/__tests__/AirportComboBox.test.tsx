import type * as AirportSearchService from '@/services/airports/airport-search'
import { AirportDataLoadError } from '@/services/airports/airport-search'
import '@testing-library/jest-dom'
import { act, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import * as axe from 'axe-core'
import { beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'
import AirportComboBox from '../AirportComboBox'
import {
  getAirportLabel,
  type AirportOption,
} from '../airportComboBox/airportHelpers'
import { CDG, ORY } from './fixtures'

const { searchAirportsMock, getCityAirportsMock } = vi.hoisted(() => ({
  searchAirportsMock: vi.fn(),
  getCityAirportsMock: vi.fn(),
}))

vi.mock('@/services/airports/airport-search', async (importOriginal) => {
  const actual = await importOriginal<typeof AirportSearchService>()
  return {
    ...actual,
    searchAirports: searchAirportsMock,
    getCityAirports: getCityAirportsMock,
  }
})

vi.mock('@/hooks/useClientTranslation', () => ({
  useClientTranslation: () => ({
    t: (_key: string, defaultValue?: string) => defaultValue ?? _key,
  }),
}))

const getLabel = getAirportLabel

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
    searchAirportsMock.mockReset()
    searchAirportsMock.mockResolvedValue([CDG])
    getCityAirportsMock.mockReset()
    getCityAirportsMock.mockResolvedValue([])
  })

  it('shows the hint until 2 characters are typed', async () => {
    const user = userEvent.setup()
    render(<AirportComboBox name="airport" label="Aéroport de départ" />)

    const input = screen.getByRole('combobox', {
      name: 'Aéroport de départ',
    })
    await waitForReady(input)
    await user.click(input)

    expect(
      await screen.findByText(
        'Saisir au moins 2 caractères pour rechercher un aéroport'
      )
    ).toBeInTheDocument()
    expect(searchAirportsMock).not.toHaveBeenCalled()
  })

  it('searches and selects an airport with the pointer', async () => {
    const onChange = vi.fn()
    const user = userEvent.setup()

    const { container } = render(
      <AirportComboBox
        name="airport"
        label="Aéroport de départ"
        onChange={onChange}
      />
    )

    const input = screen.getByRole('combobox', {
      name: 'Aéroport de départ',
    })
    await waitForReady(input)
    await user.type(input, 'paris')

    expect(await screen.findByText(getLabel(CDG))).toBeInTheDocument()

    await user.click(screen.getByText(getLabel(CDG)))

    expect(onChange).toHaveBeenCalledWith(CDG)
    expect(input).toHaveValue(getLabel(CDG))

    const hiddenInput = document.querySelector<HTMLInputElement>(
      'input[name="airport"][aria-hidden="true"]'
    )
    expect(hiddenInput).toHaveValue('CDG')
    expect(container.querySelectorAll('input[name="airport"]')).toHaveLength(1)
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

    const input = screen.getByRole('combobox', {
      name: 'Aéroport de départ',
    })
    await waitForReady(input)
    await user.type(input, 'paris')

    await screen.findByText(getLabel(CDG))

    await user.keyboard('{ArrowDown}{Enter}')

    await waitFor(() => expect(onChange).toHaveBeenCalledWith(CDG))
    expect(input).toHaveValue(getLabel(CDG))
  })

  it('shows the searching state while the search is pending', async () => {
    let resolveSearch: ((airports: AirportOption[]) => void) | undefined

    searchAirportsMock.mockImplementation(
      () =>
        new Promise((resolve) => {
          resolveSearch = resolve
        })
    )

    const user = userEvent.setup()
    render(<AirportComboBox name="airport" label="Aéroport de départ" />)

    const input = screen.getByRole('combobox', {
      name: 'Aéroport de départ',
    })
    await waitForReady(input)
    await user.type(input, 'paris')

    expect(await screen.findByText('Recherche…')).toBeInTheDocument()
    expect(input).toHaveAttribute('aria-busy', 'true')

    await act(async () => {
      resolveSearch?.([CDG])
      await Promise.resolve()
    })

    expect(await screen.findByText(getLabel(CDG))).toBeInTheDocument()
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

    const input = screen.getByRole('combobox', {
      name: 'Aéroport de départ',
    })
    expect(input).toHaveValue(getLabel(CDG))
    await waitForReady(input)

    await user.type(input, 'lond')
    await user.tab()

    expect(input).toHaveValue(getLabel(CDG))
    expect(onChange).not.toHaveBeenCalled()
  })

  it('shows the selected airport and its city airports when the field is clicked', async () => {
    getCityAirportsMock.mockResolvedValue([ORY])
    const user = userEvent.setup()

    render(
      <AirportComboBox
        name="airport"
        label="Aéroport de départ"
        defaultValue={CDG}
      />
    )

    const input = screen.getByRole('combobox', {
      name: 'Aéroport de départ',
    })
    await waitForReady(input)

    await user.click(input)

    expect(await screen.findByText(getLabel(CDG))).toBeInTheDocument()
    expect(await screen.findByText(getLabel(ORY))).toBeInTheDocument()
    expect(getCityAirportsMock).toHaveBeenCalledWith({
      city: 'Paris',
      cityCode: undefined,
    })
  })

  it('has no detectable accessibility violation when results are open', async () => {
    const user = userEvent.setup()
    render(<AirportComboBox name="airport" label="Aéroport de départ" />)

    const input = screen.getByRole('combobox', {
      name: 'Aéroport de départ',
    })
    await waitForReady(input)
    await user.type(input, 'paris')
    await screen.findByText(getLabel(CDG))

    const results = await axe.run(document.body, {
      rules: {
        'color-contrast': { enabled: false },
        region: { enabled: false },
      },
    })

    expect(results.violations).toEqual([])
  })

  it('shows an accessible error when the airport library cannot be loaded', async () => {
    searchAirportsMock.mockRejectedValue(
      new AirportDataLoadError(new Error('Airport data import failed'))
    )
    const user = userEvent.setup()

    render(<AirportComboBox name="airport" label="Aéroport de départ" />)

    const input = screen.getByRole('combobox', {
      name: 'Aéroport de départ',
    })
    await user.type(input, 'pa')

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Impossible de charger la liste des aéroports'
    )
    expect(
      screen.queryByRole('button', { name: 'Réessayer' })
    ).not.toBeInTheDocument()
  })
})
