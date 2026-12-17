import type { PartialAirplaneTravel } from '@nosgestesclimat/core/features/airplane-travel/types/airplane-travel.type'
import { act, renderHook } from '@testing-library/react'
import { useState } from 'react'
import { describe, expect, it, vi } from 'vitest'

import {
  BCN,
  CDG,
  createAirplaneTravel as createTravel,
} from '@nosgestesclimat/core/features/airplane-travel/fixtures'
import { useAirplaneTravelList } from '../useAirplaneTravelList'

const COMPLETE_TRAVEL: PartialAirplaneTravel = createTravel({
  id: 'travel-complete',
  departure: CDG,
  destination: BCN,
})

const EMPTY_TRAVEL: PartialAirplaneTravel = createTravel({
  id: 'travel-empty',
})

const SECOND_COMPLETE_TRAVEL = createTravel({
  id: 'travel-complete-2',
  departure: CDG,
  destination: BCN,
})

function useHarness({
  initialTravels = [],
  onChange = vi.fn(),
}: {
  initialTravels?: PartialAirplaneTravel[]
  onChange?: (travels: PartialAirplaneTravel[]) => void
} = {}) {
  const [travels, setTravels] = useState(initialTravels)

  return useAirplaneTravelList({
    travels,
    onChange: (nextTravels) => {
      onChange(nextTravels)
      setTravels(nextTravels)
    },
  })
}

describe('useAirplaneTravelList', () => {
  it('starts with one empty edit travel and disables adding', () => {
    const { result } = renderHook(() => useHarness())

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

  it('keeps a complete single travel in edit mode and allows adding', () => {
    const { result } = renderHook(() =>
      useHarness({ initialTravels: [COMPLETE_TRAVEL] })
    )

    expect(result.current.modes['travel-complete']).toBe('edit')
    expect(result.current.canAddTravel).toBe(true)
  })

  it('starts provided complete travels in minified mode when there are several', () => {
    const { result } = renderHook(() =>
      useHarness({
        initialTravels: [COMPLETE_TRAVEL, SECOND_COMPLETE_TRAVEL],
      })
    )

    expect(result.current.modes['travel-complete']).toBe('minified')
    expect(result.current.modes['travel-complete-2']).toBe('minified')
    expect(result.current.canAddTravel).toBe(true)
  })

  it('keeps a travel in edit mode when it is completed', () => {
    const { result } = renderHook(() => useHarness())
    const travelId = result.current.travels[0].id

    act(() =>
      result.current.changeTravel({
        ...result.current.travels[0],
        departure: CDG,
        destination: BCN,
      })
    )

    expect(result.current.modes[travelId]).toBe('edit')
  })

  it('keeps provided incomplete travels in edit mode', () => {
    const { result } = renderHook(() =>
      useHarness({ initialTravels: [EMPTY_TRAVEL] })
    )

    expect(result.current.modes['travel-empty']).toBe('edit')
    expect(result.current.canAddTravel).toBe(false)
  })

  it('updates a travel and notifies without exposing modes', () => {
    const onChange = vi.fn()
    const { result } = renderHook(() =>
      useHarness({ initialTravels: [COMPLETE_TRAVEL], onChange })
    )

    const updatedTravel = { ...COMPLETE_TRAVEL, count: 3 }

    act(() => result.current.changeTravel(updatedTravel))

    expect(result.current.travels).toEqual([updatedTravel])
    expect(onChange).toHaveBeenCalledWith([updatedTravel])
  })

  it('changes the mode of a travel without notifying', () => {
    const onChange = vi.fn()
    const { result } = renderHook(() =>
      useHarness({
        initialTravels: [COMPLETE_TRAVEL, SECOND_COMPLETE_TRAVEL],
        onChange,
      })
    )

    act(() => result.current.changeMode('travel-complete', 'edit'))

    expect(result.current.modes['travel-complete']).toBe('edit')
    expect(result.current.modes['travel-complete-2']).toBe('minified')
    expect(onChange).not.toHaveBeenCalled()
  })

  it('adds an empty edit travel and minifies the existing ones', () => {
    const onChange = vi.fn()
    const { result } = renderHook(() =>
      useHarness({ initialTravels: [COMPLETE_TRAVEL], onChange })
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
    expect(result.current.focusTravelId).toBe(result.current.travels[1].id)
    expect(onChange).toHaveBeenCalledWith(result.current.travels)
  })

  it('generates a unique id when adding after a non-terminal removal', () => {
    const travelWithLengthId = createTravel({
      id: 'travel-1',
      departure: CDG,
      destination: BCN,
    })
    const { result } = renderHook(() =>
      useHarness({ initialTravels: [COMPLETE_TRAVEL, travelWithLengthId] })
    )

    act(() => result.current.removeTravel('travel-complete'))
    act(() => result.current.addTravel())

    expect(result.current.travels.map((travel) => travel.id)).toEqual([
      'travel-1',
      'travel-2',
    ])
  })

  it('requests focus when a complete travel switches from minified to edit', () => {
    const { result } = renderHook(() =>
      useHarness({
        initialTravels: [COMPLETE_TRAVEL, SECOND_COMPLETE_TRAVEL],
      })
    )

    expect(result.current.focusTravelId).toBeNull()

    act(() => result.current.changeMode('travel-complete', 'edit'))

    expect(result.current.focusTravelId).toBe('travel-complete')
  })

  it('does not request focus when an already edit travel is set to edit', () => {
    const { result } = renderHook(() =>
      useHarness({ initialTravels: [EMPTY_TRAVEL] })
    )

    act(() => result.current.changeMode('travel-empty', 'edit'))
    expect(result.current.focusTravelId).toBeNull()
  })

  it('clears a pending focus request when the travel returns to minified', () => {
    const { result } = renderHook(() =>
      useHarness({
        initialTravels: [COMPLETE_TRAVEL, SECOND_COMPLETE_TRAVEL],
      })
    )

    act(() => result.current.changeMode('travel-complete', 'edit'))
    act(() => result.current.changeMode('travel-complete', 'minified'))

    expect(result.current.focusTravelId).toBeNull()
  })

  it('consumes a focus request only for the matching travel', () => {
    const { result } = renderHook(() =>
      useHarness({
        initialTravels: [COMPLETE_TRAVEL, SECOND_COMPLETE_TRAVEL],
      })
    )

    act(() => result.current.changeMode('travel-complete', 'edit'))
    act(() => result.current.consumeFocus('travel-complete-2'))
    expect(result.current.focusTravelId).toBe('travel-complete')

    act(() => result.current.consumeFocus('travel-complete'))
    expect(result.current.focusTravelId).toBeNull()
  })

  it('ignores adding when a travel is incomplete', () => {
    const onChange = vi.fn()
    const { result } = renderHook(() =>
      useHarness({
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
      useHarness({
        initialTravels: [COMPLETE_TRAVEL, secondTravel],
        onChange,
      })
    )

    act(() => result.current.removeTravel('travel-complete'))

    expect(result.current.travels).toEqual([secondTravel])
    expect(result.current.modes).toEqual({ 'travel-second': 'edit' })
    expect(onChange).toHaveBeenCalledWith([secondTravel])
  })

  it('ignores removing the last remaining travel', () => {
    const onChange = vi.fn()
    const { result } = renderHook(() =>
      useHarness({ initialTravels: [COMPLETE_TRAVEL], onChange })
    )

    act(() => result.current.removeTravel('travel-complete'))

    expect(result.current.travels).toEqual([COMPLETE_TRAVEL])
    expect(onChange).not.toHaveBeenCalled()
  })
})
