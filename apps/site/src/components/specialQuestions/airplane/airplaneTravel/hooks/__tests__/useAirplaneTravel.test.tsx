import { act, renderHook } from '@testing-library/react'
import { useState } from 'react'
import { describe, expect, it, vi } from 'vitest'

import { BCN, CDG, createAirplaneTravel as createTravel } from '../../fixtures'
import type {
  AirplaneTravelData,
  AirplaneTravelMode,
  CompleteAirplaneTravel,
} from '../../types'
import {
  getAirplaneTravelRoute,
  getAirplaneTravelViewMode,
  getAirportDisplayName,
  isAirplaneTravelComplete,
  useAirplaneTravel,
} from '../useAirplaneTravel'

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

function useHarness({
  initialTravel,
  initialMode = 'edit',
  countPeriod = 'year',
}: {
  initialTravel: AirplaneTravelData
  initialMode?: AirplaneTravelMode
  countPeriod?: 'year' | 'threeYears'
}) {
  const [travel, setTravel] = useState(initialTravel)
  const [mode, setMode] = useState<AirplaneTravelMode>(initialMode)
  const onRemove = vi.fn()

  const state = useAirplaneTravel({
    travel,
    mode,
    countPeriod,
    onChange: setTravel,
    onModeChange: setMode,
    onRemove,
  })

  return { ...state, travel, mode, onRemove }
}

describe('useAirplaneTravel', () => {
  it('stays in edit mode and hides the trip type until both airports are set', () => {
    const { result } = renderHook(() =>
      useHarness({ initialTravel: createTravel() })
    )

    expect(result.current.viewMode).toBe('edit')
    expect(result.current.isDisplayingAllFields).toBe(false)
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
    expect(result.current.isDisplayingAllFields).toBe(true)
    expect(result.current.route).toEqual({
      from: 'Paris Charles de Gaulle',
      to: 'Barcelona El Prat',
    })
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
      { value: 'roundTrip', label: 'Aller-retour' },
      { value: 'oneWay', label: 'Aller simple' },
    ])
  })

  it('uses the three-year count wording when requested', () => {
    const { result } = renderHook(() =>
      useHarness({
        initialTravel: createTravel(),
        countPeriod: 'threeYears',
      })
    )

    expect(result.current.labels.count).toBe(
      'Nombre de fois sur les 3 dernières années'
    )
    expect(result.current.labels.incrementCount).toBe(
      'Augmenter le nombre de fois sur les 3 dernières années'
    )
    expect(result.current.labels.decrementCount).toBe(
      'Diminuer le nombre de fois sur les 3 dernières années'
    )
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

  it('exposes the count input value and announcement', () => {
    const { result } = renderHook(() =>
      useHarness({
        initialTravel: createTravel({
          departure: CDG,
          destination: BCN,
          count: 4,
        }),
      })
    )

    expect(result.current.countInputValue).toBe(4)
    expect(result.current.countAnnouncement).toBe('4 fois sur l’année')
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

    act(() => result.current.remove?.())

    expect(result.current.onRemove).toHaveBeenCalledWith('travel-1')
  })

  it('does not expose a removal handler without onRemove', () => {
    const { result } = renderHook(() =>
      useAirplaneTravel({
        travel: createTravel({ departure: CDG, destination: BCN }),
        mode: 'minified',
        onChange: () => undefined,
        onModeChange: () => undefined,
      })
    )

    expect(result.current.remove).toBeUndefined()
  })
})

describe('getAirportDisplayName', () => {
  it('removes the Airport suffix case-insensitively', () => {
    expect(getAirportDisplayName(CDG)).toBe('Paris Charles de Gaulle')
    expect(
      getAirportDisplayName({ ...CDG, airport: 'Paris Orly airport' })
    ).toBe('Paris Orly')
  })

  it('keeps names that do not have the suffix', () => {
    expect(getAirportDisplayName({ ...CDG, airport: 'Paris Orly' })).toBe(
      'Paris Orly'
    )
  })
})

describe('isAirplaneTravelComplete', () => {
  it('is false when an airport is missing', () => {
    expect(isAirplaneTravelComplete(createTravel())).toBe(false)
    expect(isAirplaneTravelComplete(createTravel({ departure: CDG }))).toBe(
      false
    )
    expect(isAirplaneTravelComplete(createTravel({ destination: BCN }))).toBe(
      false
    )
  })

  it('is true when both airports are selected', () => {
    expect(
      isAirplaneTravelComplete(
        createTravel({ departure: CDG, destination: BCN })
      )
    ).toBe(true)
  })
})

describe('getAirplaneTravelViewMode', () => {
  it('keeps edit mode when the travel is incomplete', () => {
    expect(getAirplaneTravelViewMode('edit', createTravel())).toBe('edit')
    expect(getAirplaneTravelViewMode('minified', createTravel())).toBe('edit')
  })

  it('returns the requested mode when the travel is complete', () => {
    const travel = createTravel({ departure: CDG, destination: BCN })

    expect(getAirplaneTravelViewMode('edit', travel)).toBe('edit')
    expect(getAirplaneTravelViewMode('minified', travel)).toBe('minified')
  })
})

describe('getAirplaneTravelRoute', () => {
  it('returns display names for both airports', () => {
    const travel: CompleteAirplaneTravel = {
      ...createTravel(),
      departure: CDG,
      destination: BCN,
    }

    expect(getAirplaneTravelRoute(travel)).toEqual({
      from: 'Paris Charles de Gaulle',
      to: 'Barcelona El Prat',
    })
  })
})
