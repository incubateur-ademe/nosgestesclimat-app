import { act, renderHook } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'

import type { AirportOption } from '@/design-system/inputs/airportComboBox/useAirportComboBox'

import type { AirplaneTravelData } from '../../../airplaneTravel/types'
import { useAirplaneTravelList } from '../useAirplaneTravelList'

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

const COMPLETE_TRAVEL = createTravel({
  id: 'travel-complete',
  departure: CDG,
  destination: BCN,
})

const EMPTY_TRAVEL = createTravel({ id: 'travel-empty' })

describe('useAirplaneTravelList', () => {
  it('starts with one empty edit travel and disables adding', () => {
    const { result } = renderHook(() => useAirplaneTravelList())

    expect(result.current.travels).toHaveLength(1)
    expect(result.current.travels[0]).toMatchObject({
      departure: null,
      destination: null,
      type: 'roundTrip',
      count: 1,
    })
    expect(result.current.modes[result.current.travels[0].id]).toBe('edit')
    expect(result.current.canAddTravel).toBe(false)
  })

  it('starts provided complete travels in minified mode and allows adding', () => {
    const { result } = renderHook(() =>
      useAirplaneTravelList({ initialTravels: [COMPLETE_TRAVEL] })
    )

    expect(result.current.modes['travel-complete']).toBe('minified')
    expect(result.current.canAddTravel).toBe(true)
  })

  it('keeps provided incomplete travels in edit mode', () => {
    const { result } = renderHook(() =>
      useAirplaneTravelList({ initialTravels: [EMPTY_TRAVEL] })
    )

    expect(result.current.modes['travel-empty']).toBe('edit')
    expect(result.current.canAddTravel).toBe(false)
  })

  it('updates a travel and notifies without exposing modes', () => {
    const onChange = vi.fn()
    const { result } = renderHook(() =>
      useAirplaneTravelList({
        initialTravels: [COMPLETE_TRAVEL],
        onChange,
      })
    )

    const updatedTravel = { ...COMPLETE_TRAVEL, count: 3 }

    act(() => result.current.changeTravel(updatedTravel))

    expect(result.current.travels).toEqual([updatedTravel])
    expect(onChange).toHaveBeenCalledWith([updatedTravel])
  })

  it('changes the mode of a travel without notifying', () => {
    const onChange = vi.fn()
    const { result } = renderHook(() =>
      useAirplaneTravelList({
        initialTravels: [COMPLETE_TRAVEL],
        onChange,
      })
    )

    act(() => result.current.changeMode('travel-complete', 'edit'))

    expect(result.current.modes['travel-complete']).toBe('edit')
    expect(onChange).not.toHaveBeenCalled()
  })

  it('adds an empty edit travel and minifies the existing ones', () => {
    const onChange = vi.fn()
    const { result } = renderHook(() =>
      useAirplaneTravelList({
        initialTravels: [COMPLETE_TRAVEL],
        onChange,
      })
    )

    act(() => result.current.addTravel())

    expect(result.current.travels).toHaveLength(2)
    expect(result.current.travels[0]).toEqual(COMPLETE_TRAVEL)
    expect(result.current.travels[1]).toMatchObject({
      departure: null,
      destination: null,
      type: 'roundTrip',
      count: 1,
    })
    expect(result.current.modes['travel-complete']).toBe('minified')
    expect(result.current.modes[result.current.travels[1].id]).toBe('edit')
    expect(result.current.canAddTravel).toBe(false)
    expect(onChange).toHaveBeenCalledWith(result.current.travels)
  })

  it('ignores adding when a travel is incomplete', () => {
    const onChange = vi.fn()
    const { result } = renderHook(() =>
      useAirplaneTravelList({
        initialTravels: [COMPLETE_TRAVEL, EMPTY_TRAVEL],
        onChange,
      })
    )

    act(() => result.current.addTravel())

    expect(result.current.travels).toHaveLength(2)
    expect(onChange).not.toHaveBeenCalled()
  })

  it('removes a travel and its mode, then notifies', () => {
    const onChange = vi.fn()
    const secondTravel = createTravel({
      id: 'travel-second',
      departure: CDG,
      destination: BCN,
    })
    const { result } = renderHook(() =>
      useAirplaneTravelList({
        initialTravels: [COMPLETE_TRAVEL, secondTravel],
        onChange,
      })
    )

    act(() => result.current.removeTravel('travel-complete'))

    expect(result.current.travels).toEqual([secondTravel])
    expect(result.current.modes).toEqual({ 'travel-second': 'minified' })
    expect(onChange).toHaveBeenCalledWith([secondTravel])
  })

  it('ignores removing the last remaining travel', () => {
    const onChange = vi.fn()
    const { result } = renderHook(() =>
      useAirplaneTravelList({
        initialTravels: [COMPLETE_TRAVEL],
        onChange,
      })
    )

    act(() => result.current.removeTravel('travel-complete'))

    expect(result.current.travels).toEqual([COMPLETE_TRAVEL])
    expect(onChange).not.toHaveBeenCalled()
  })
})
