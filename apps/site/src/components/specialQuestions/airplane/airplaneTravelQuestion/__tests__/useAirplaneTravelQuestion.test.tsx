import { safeLocalStorage } from '@/utils/browser/safeLocalStorage'
import { act, renderHook } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import {
  BCN,
  CDG,
  createAirplaneTravel,
} from '@nosgestesclimat/core/features/airplane-travel/fixtures'
import { getAirplaneTravelStorageKey } from '../airplaneTravelStorage'
import { AIRPLANE_TRAVEL_ANNUAL_QUESTION } from '../constants'
import {
  AIRPLANE_TRAVEL_SYNC_DEBOUNCE_MS,
  useAirplaneTravelQuestion,
} from '../useAirplaneTravelQuestion'

const SIMULATION_ID = 'simulation-id'
const QUESTION = AIRPLANE_TRAVEL_ANNUAL_QUESTION
const STORAGE_KEY = getAirplaneTravelStorageKey(SIMULATION_ID, QUESTION)

const COMPLETE_TRAVEL = createAirplaneTravel({
  id: 'travel-1',
  departure: CDG,
  destination: BCN,
  type: 'roundTrip',
  count: 1,
})

const { simulationState, syncTravelsMock } = vi.hoisted(() => ({
  simulationState: {
    current: undefined as { id?: string } | undefined,
  },
  syncTravelsMock: vi.fn(),
}))

vi.mock('@/providers/SimulationMetaProvider', () => ({
  useOptionalSimulationMeta: () => simulationState.current,
}))

vi.mock('../useAirplaneTravelLengthSync', () => ({
  useAirplaneTravelLengthSync: () => ({
    syncTravels: syncTravelsMock,
  }),
}))

const setStoredTravels = (
  travels: unknown,
  key: string = STORAGE_KEY
): void => {
  safeLocalStorage.setItem(key, JSON.stringify(travels))
}

describe('useAirplaneTravelQuestion', () => {
  beforeEach(() => {
    vi.useFakeTimers()
    window.localStorage.clear()
    simulationState.current = { id: SIMULATION_ID }
    vi.clearAllMocks()
  })

  afterEach(() => {
    vi.useRealTimers()
  })

  it('loads travels from localStorage with a simulation-scoped key', () => {
    setStoredTravels([COMPLETE_TRAVEL])

    const { result } = renderHook(() => useAirplaneTravelQuestion(QUESTION))

    expect(result.current.travels).toEqual([COMPLETE_TRAVEL])
  })

  it('falls back to an empty list for absent, malformed or invalid stored data', () => {
    const first = renderHook(() => useAirplaneTravelQuestion(QUESTION))
    expect(first.result.current.travels).toEqual([])
    first.unmount()

    safeLocalStorage.setItem(STORAGE_KEY, 'not-json')
    const second = renderHook(() => useAirplaneTravelQuestion(QUESTION))
    expect(second.result.current.travels).toEqual([])
    second.unmount()

    setStoredTravels({ travels: [] })
    const third = renderHook(() => useAirplaneTravelQuestion(QUESTION))
    expect(third.result.current.travels).toEqual([])
    third.unmount()

    setStoredTravels([
      COMPLETE_TRAVEL,
      { ...COMPLETE_TRAVEL, id: 'invalid-count', count: 0 },
      {
        ...COMPLETE_TRAVEL,
        id: 'invalid-airport',
        departure: { ...CDG, latitude: 'not-a-number' },
      },
      { ...COMPLETE_TRAVEL, id: 'invalid-type', type: 'unknown' },
      null,
    ])
    const fourth = renderHook(() => useAirplaneTravelQuestion(QUESTION))
    expect(fourth.result.current.travels).toEqual([COMPLETE_TRAVEL])
  })

  it('persists changes to the scoped key only when a simulation id exists', () => {
    const { result, unmount } = renderHook(() =>
      useAirplaneTravelQuestion(QUESTION)
    )

    act(() => result.current.onChange([COMPLETE_TRAVEL]))

    expect(result.current.travels).toEqual([COMPLETE_TRAVEL])
    expect(safeLocalStorage.getItem(STORAGE_KEY)).toBe(
      JSON.stringify([COMPLETE_TRAVEL])
    )
    unmount()

    simulationState.current = undefined
    const setItemSpy = vi.spyOn(safeLocalStorage, 'setItem')
    const withoutSimulation = renderHook(() =>
      useAirplaneTravelQuestion(QUESTION)
    )

    act(() => withoutSimulation.result.current.onChange([COMPLETE_TRAVEL]))

    expect(setItemSpy).not.toHaveBeenCalled()
    setItemSpy.mockRestore()
  })

  it('does not sync on mount and debounces changes', async () => {
    setStoredTravels([COMPLETE_TRAVEL])
    const { result } = renderHook(() => useAirplaneTravelQuestion(QUESTION))

    await act(async () => {
      await vi.advanceTimersByTimeAsync(AIRPLANE_TRAVEL_SYNC_DEBOUNCE_MS * 2)
    })
    expect(syncTravelsMock).not.toHaveBeenCalled()

    const updatedTravel = { ...COMPLETE_TRAVEL, count: 2 }

    act(() => result.current.onChange([COMPLETE_TRAVEL]))
    await act(async () => {
      await vi.advanceTimersByTimeAsync(AIRPLANE_TRAVEL_SYNC_DEBOUNCE_MS / 2)
    })

    act(() => result.current.onChange([updatedTravel]))
    await act(async () => {
      await vi.advanceTimersByTimeAsync(AIRPLANE_TRAVEL_SYNC_DEBOUNCE_MS / 2)
    })
    expect(syncTravelsMock).not.toHaveBeenCalled()

    await act(async () => {
      await vi.advanceTimersByTimeAsync(AIRPLANE_TRAVEL_SYNC_DEBOUNCE_MS / 2)
    })
    expect(syncTravelsMock).toHaveBeenCalledTimes(1)
    expect(syncTravelsMock).toHaveBeenCalledWith([updatedTravel])
  })

  it('flushes the pending sync on unmount', async () => {
    const { result, unmount } = renderHook(() =>
      useAirplaneTravelQuestion(QUESTION)
    )

    act(() => result.current.onChange([COMPLETE_TRAVEL]))
    await act(async () => {
      await vi.advanceTimersByTimeAsync(AIRPLANE_TRAVEL_SYNC_DEBOUNCE_MS / 2)
    })
    unmount()

    expect(syncTravelsMock).toHaveBeenCalledTimes(1)
    expect(syncTravelsMock).toHaveBeenCalledWith([COMPLETE_TRAVEL])
  })
})
