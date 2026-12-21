import type { PartialAirplaneTravel } from '@nosgestesclimat/core/features/airplane-travel/types/airplane-travel.type'
import { act, renderHook } from '@testing-library/react'
import { useState } from 'react'
import { describe, expect, it, vi } from 'vitest'

import {
  BCN,
  CDG,
  createAirplaneTravel as createTravel,
} from '@nosgestesclimat/core/features/airplane-travel/fixtures'
import {
  AirplaneTravelFocusProvider,
  useAirplaneTravelListFocusContext,
} from '../../contexts/AirplaneTravelFocusContext'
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

function useTravelStateHarness({
  initialTravels = [],
  onChange = vi.fn(),
}: {
  initialTravels?: PartialAirplaneTravel[]
  onChange?: (travels: PartialAirplaneTravel[]) => void
} = {}) {
  const [travels, setTravels] = useState(initialTravels)
  const { focusRequest } = useAirplaneTravelListFocusContext()

  return {
    ...useAirplaneTravelList({
      travels,
      onChange: (nextTravels) => {
        onChange(nextTravels)
        setTravels(nextTravels)
      },
    }),
    focusRequest,
  }
}

const renderHookWithFocusProvider = <Result,>(hook: () => Result) =>
  renderHook(hook, { wrapper: AirplaneTravelFocusProvider })

describe('useAirplaneTravelList', () => {
  it('starts with one empty edit travel and disables adding', () => {
    const { result } = renderHookWithFocusProvider(() =>
      useTravelStateHarness()
    )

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

  it('derives the initial mode of provided travels from their completeness', () => {
    const singleComplete = renderHookWithFocusProvider(() =>
      useTravelStateHarness({ initialTravels: [COMPLETE_TRAVEL] })
    )
    expect(singleComplete.result.current.modes['travel-complete']).toBe(
      'minified'
    )
    expect(singleComplete.result.current.canAddTravel).toBe(true)
    singleComplete.unmount()

    const severalComplete = renderHookWithFocusProvider(() =>
      useTravelStateHarness({
        initialTravels: [COMPLETE_TRAVEL, SECOND_COMPLETE_TRAVEL],
      })
    )
    expect(severalComplete.result.current.modes['travel-complete']).toBe(
      'minified'
    )
    expect(severalComplete.result.current.modes['travel-complete-2']).toBe(
      'minified'
    )
    expect(severalComplete.result.current.canAddTravel).toBe(true)
    severalComplete.unmount()

    const incomplete = renderHookWithFocusProvider(() =>
      useTravelStateHarness({ initialTravels: [EMPTY_TRAVEL] })
    )
    expect(incomplete.result.current.modes['travel-empty']).toBe('edit')
    expect(incomplete.result.current.canAddTravel).toBe(false)
  })

  it('keeps an incomplete travel in edit mode once completed after mount', () => {
    const { result } = renderHookWithFocusProvider(() =>
      useTravelStateHarness({
        initialTravels: [COMPLETE_TRAVEL, EMPTY_TRAVEL],
      })
    )

    expect(result.current.modes[EMPTY_TRAVEL.id]).toBe('edit')

    const completedTravel = {
      ...EMPTY_TRAVEL,
      departure: CDG,
      destination: BCN,
    }

    act(() => result.current.changeTravel(completedTravel))

    expect(result.current.modes[EMPTY_TRAVEL.id]).toBe('edit')
  })

  it('updates a travel, keeps it in edit mode and notifies', () => {
    const onChange = vi.fn()
    const { result } = renderHookWithFocusProvider(() =>
      useTravelStateHarness({ initialTravels: [COMPLETE_TRAVEL], onChange })
    )

    const updatedTravel = { ...COMPLETE_TRAVEL, count: 3 }

    act(() => result.current.changeMode('travel-complete', 'edit'))
    act(() => result.current.changeTravel(updatedTravel))

    expect(result.current.travels).toEqual([updatedTravel])
    expect(result.current.modes['travel-complete']).toBe('edit')
    expect(onChange).toHaveBeenCalledWith([updatedTravel])
  })

  it('changes the mode of a travel and requests focus when leaving minified mode', () => {
    const onChange = vi.fn()
    const { result } = renderHookWithFocusProvider(() =>
      useTravelStateHarness({
        initialTravels: [COMPLETE_TRAVEL, SECOND_COMPLETE_TRAVEL],
        onChange,
      })
    )

    act(() => result.current.changeMode('travel-complete', 'edit'))

    expect(result.current.modes['travel-complete']).toBe('edit')
    expect(result.current.modes['travel-complete-2']).toBe('minified')
    expect(result.current.focusRequest).toEqual({
      travelId: 'travel-complete',
      target: 'firstField',
    })
    expect(onChange).not.toHaveBeenCalled()

    const alreadyEdit = renderHookWithFocusProvider(() =>
      useTravelStateHarness({ initialTravels: [EMPTY_TRAVEL] })
    )
    act(() => alreadyEdit.result.current.changeMode('travel-empty', 'edit'))
    expect(alreadyEdit.result.current.focusRequest).toBeNull()
  })

  it('adds an empty edit travel and minifies the existing ones', () => {
    const onChange = vi.fn()
    const { result } = renderHookWithFocusProvider(() =>
      useTravelStateHarness({ initialTravels: [COMPLETE_TRAVEL], onChange })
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
    expect(result.current.focusRequest).toEqual({
      travelId: result.current.travels[1].id,
      target: 'firstField',
    })
    expect(onChange).toHaveBeenCalledWith(result.current.travels)
  })

  it('generates a unique id when adding after a non-terminal removal', () => {
    const travelWithLengthId = createTravel({
      id: 'travel-1',
      departure: CDG,
      destination: BCN,
    })
    const { result } = renderHookWithFocusProvider(() =>
      useTravelStateHarness({
        initialTravels: [COMPLETE_TRAVEL, travelWithLengthId],
      })
    )

    act(() => result.current.removeTravel('travel-complete'))
    act(() => result.current.addTravel())

    expect(result.current.travels.map((travel) => travel.id)).toEqual([
      'travel-1',
      'travel-2',
    ])
  })

  it('ignores adding when a travel is incomplete', () => {
    const onChange = vi.fn()
    const { result } = renderHookWithFocusProvider(() =>
      useTravelStateHarness({
        initialTravels: [COMPLETE_TRAVEL, EMPTY_TRAVEL],
        onChange,
      })
    )

    act(() => result.current.addTravel())

    expect(result.current.travels).toHaveLength(2)
    expect(onChange).not.toHaveBeenCalled()
  })

  it('removes a travel and its mode, then ignores removing the last one', () => {
    const onChange = vi.fn()
    const secondTravel = createTravel({
      id: 'travel-second',
      departure: CDG,
      destination: BCN,
    })
    const { result } = renderHookWithFocusProvider(() =>
      useTravelStateHarness({
        initialTravels: [COMPLETE_TRAVEL, secondTravel],
        onChange,
      })
    )

    act(() => result.current.removeTravel('travel-complete'))

    expect(result.current.travels).toEqual([secondTravel])
    expect(result.current.modes).toEqual({ 'travel-second': 'minified' })
    expect(result.current.focusRequest).toEqual({
      travelId: 'travel-second',
      target: 'editButton',
    })
    expect(onChange).toHaveBeenCalledWith([secondTravel])

    act(() => result.current.removeTravel('travel-second'))

    expect(result.current.travels).toEqual([secondTravel])
    expect(result.current.focusRequest).toEqual({
      travelId: 'travel-second',
      target: 'editButton',
    })
    expect(onChange).toHaveBeenCalledTimes(1)
  })

  it('focuses the next minified travel when removing one from the list', () => {
    const thirdTravel = createTravel({
      id: 'travel-third',
      departure: CDG,
      destination: BCN,
    })
    const { result } = renderHookWithFocusProvider(() =>
      useTravelStateHarness({
        initialTravels: [COMPLETE_TRAVEL, SECOND_COMPLETE_TRAVEL, thirdTravel],
      })
    )

    act(() => result.current.removeTravel('travel-complete'))

    expect(result.current.focusRequest).toEqual({
      travelId: 'travel-complete-2',
      target: 'editButton',
    })
  })

  it('focuses the previous minified travel when removing the last travel', () => {
    const thirdTravel = createTravel({
      id: 'travel-third',
      departure: CDG,
      destination: BCN,
    })
    const { result } = renderHookWithFocusProvider(() =>
      useTravelStateHarness({
        initialTravels: [COMPLETE_TRAVEL, SECOND_COMPLETE_TRAVEL, thirdTravel],
      })
    )

    act(() => result.current.removeTravel('travel-third'))

    expect(result.current.focusRequest).toEqual({
      travelId: 'travel-complete-2',
      target: 'editButton',
    })
  })

  it('focuses the first field of an edit-mode neighbor when removing a travel', () => {
    const thirdTravel = createTravel({
      id: 'travel-third',
      departure: CDG,
      destination: BCN,
    })
    const { result } = renderHookWithFocusProvider(() =>
      useTravelStateHarness({
        initialTravels: [COMPLETE_TRAVEL, SECOND_COMPLETE_TRAVEL, thirdTravel],
      })
    )

    act(() => result.current.changeMode('travel-complete-2', 'edit'))
    act(() => result.current.removeTravel('travel-complete'))

    expect(result.current.focusRequest).toEqual({
      travelId: 'travel-complete-2',
      target: 'firstField',
    })
  })
})
