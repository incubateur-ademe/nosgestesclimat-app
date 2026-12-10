import { act, renderHook } from '@testing-library/react'
import { useState, type ChangeEvent } from 'react'
import { describe, expect, it, vi } from 'vitest'

import type { AirportOption } from '@/design-system/inputs/airportComboBox/useAirportComboBox'

import type { AirplaneTravelData, AirplaneTravelMode } from '../../types'
import { useAirplaneTravel } from '../useAirplaneTravel'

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

const createTravel = (
  overrides: Partial<AirplaneTravelData> = {}
): AirplaneTravelData => ({
  id: 'travel-1',
  departure: null,
  destination: null,
  type: 'roundTrip',
  count: 1,
  ...overrides,
})

function useHarness({
  initialTravel,
  initialMode = 'edit',
}: {
  initialTravel: AirplaneTravelData
  initialMode?: AirplaneTravelMode
}) {
  const [travel, setTravel] = useState(initialTravel)
  const [mode, setMode] = useState<AirplaneTravelMode>(initialMode)
  const onRemove = vi.fn()

  const state = useAirplaneTravel({
    travel,
    mode,
    onChange: setTravel,
    onModeChange: setMode,
    onRemove,
  })

  return { ...state, travel, mode, onRemove }
}

const changeEvent = (value: string) =>
  ({ target: { value } }) as ChangeEvent<HTMLInputElement>

describe('useAirplaneTravel', () => {
  it('stays in edit mode and hides the trip type until both airports are set', () => {
    const { result } = renderHook(() =>
      useHarness({ initialTravel: createTravel() })
    )

    expect(result.current.viewMode).toBe('edit')
    expect(result.current.showTripType).toBe(false)
    expect(result.current.route).toBeNull()
    expect(result.current.subtitle).toBeNull()
  })

  it('falls back to edit mode when minified is requested for an incomplete travel', () => {
    const { result } = renderHook(() =>
      useHarness({
        initialTravel: createTravel({ departure: CDG }),
        initialMode: 'minified',
      })
    )

    expect(result.current.viewMode).toBe('edit')
    expect(result.current.route).toBeNull()
  })

  it('builds the minified view model for a complete travel', () => {
    const { result } = renderHook(() =>
      useHarness({
        initialTravel: createTravel({
          departure: CDG,
          destination: BCN,
          count: 2,
        }),
        initialMode: 'minified',
      })
    )

    expect(result.current.viewMode).toBe('minified')
    expect(result.current.showTripType).toBe(true)
    expect(result.current.route).toEqual({
      from: 'Paris Charles de Gaulle',
      to: 'Barcelona El Prat',
    })
    expect(result.current.tripTypeLabel).toBe('Aller-retour')
    expect(result.current.subtitle).toBe('Aller-retour · 2 fois')
  })

  it('exposes the translated labels', () => {
    const { result } = renderHook(() =>
      useHarness({ initialTravel: createTravel() })
    )

    expect(result.current.labels).toMatchObject({
      departure: 'Aéroport de départ',
      destination: 'Aéroport de destination',
      tripType: 'Type de voyage',
      count: 'Nombre de fois sur l’année',
      edit: 'Modifier',
      remove: 'Supprimer',
      direction: 'vers',
    })
    expect(result.current.labels.typeOptions).toEqual([
      { value: 'roundTrip', label: 'Aller retour' },
      { value: 'oneWay', label: 'Aller simple' },
    ])
  })

  it('updates the departure immutably', () => {
    const { result } = renderHook(() =>
      useHarness({ initialTravel: createTravel() })
    )
    const previousTravel = result.current.travel

    act(() => result.current.changeDeparture(CDG))

    expect(result.current.travel).not.toBe(previousTravel)
    expect(result.current.travel).toEqual({
      ...previousTravel,
      departure: CDG,
    })
  })

  it('updates the destination immutably', () => {
    const { result } = renderHook(() =>
      useHarness({ initialTravel: createTravel({ departure: CDG }) })
    )

    act(() => result.current.changeDestination(BCN))

    expect(result.current.travel.destination).toEqual(BCN)
  })

  it('updates the trip type', () => {
    const { result } = renderHook(() =>
      useHarness({ initialTravel: createTravel() })
    )

    act(() => result.current.changeType('oneWay'))

    expect(result.current.travel.type).toBe('oneWay')
  })

  it('updates the count from the input', () => {
    const { result } = renderHook(() =>
      useHarness({
        initialTravel: createTravel({ departure: CDG, destination: BCN }),
      })
    )

    act(() => result.current.changeCount(changeEvent('4')))

    expect(result.current.travel.count).toBe(4)
    expect(result.current.countInputValue).toBe('4')
  })

  it('increments and decrements the count', () => {
    const { result } = renderHook(() =>
      useHarness({
        initialTravel: createTravel({ departure: CDG, destination: BCN }),
      })
    )

    act(() => result.current.incrementCount())

    expect(result.current.travel.count).toBe(2)
    expect(result.current.countAnnouncement).toBe('2 fois sur l’année')

    act(() => result.current.decrementCount())

    expect(result.current.travel.count).toBe(1)
    expect(result.current.canDecrement).toBe(false)
  })

  it('switches back to edit mode on edit', () => {
    const { result } = renderHook(() =>
      useHarness({
        initialTravel: createTravel({ departure: CDG, destination: BCN }),
        initialMode: 'minified',
      })
    )

    act(() => result.current.edit())

    expect(result.current.mode).toBe('edit')
    expect(result.current.viewMode).toBe('edit')
  })

  it('requests the removal with the travel id', () => {
    const { result } = renderHook(() =>
      useHarness({
        initialTravel: createTravel({ departure: CDG, destination: BCN }),
        initialMode: 'minified',
      })
    )

    act(() => result.current.remove())

    expect(result.current.onRemove).toHaveBeenCalledWith('travel-1')
  })
})
