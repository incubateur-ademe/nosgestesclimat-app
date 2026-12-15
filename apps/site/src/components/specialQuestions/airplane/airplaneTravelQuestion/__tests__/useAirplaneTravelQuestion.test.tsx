import type { AirportOption } from '@/design-system/inputs/airportComboBox/useAirportComboBox'
import { safeLocalStorage } from '@/utils/browser/safeLocalStorage'
import type { DottedName } from '@incubateur-ademe/nosgestesclimat'
import { act, renderHook } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import type { AirplaneTravelData } from '../../airplaneTravel/types'
import { getAirplaneTravelStorageKey } from '../airplaneTravelStorage'
import {
  AIRPLANE_TRAVEL_AMORTIZED_QUESTION,
  AIRPLANE_TRAVEL_ANNUAL_QUESTION,
} from '../constants'
import {
  AIRPLANE_TRAVEL_SYNC_DEBOUNCE_MS,
  useAirplaneTravelQuestion,
} from '../useAirplaneTravelQuestion'

const SIMULATION_ID = 'simulation-id'
const QUESTION = AIRPLANE_TRAVEL_ANNUAL_QUESTION
const OTHER_QUESTION = AIRPLANE_TRAVEL_AMORTIZED_QUESTION
const STORAGE_KEY = getAirplaneTravelStorageKey(SIMULATION_ID, QUESTION)
const OTHER_STORAGE_KEY = getAirplaneTravelStorageKey(
  SIMULATION_ID,
  OTHER_QUESTION
)

const CDG: AirportOption = {
  iata: 'CDG',
  airport: 'Paris Charles de Gaulle Airport',
  city: 'Paris',
  country_code: 'FR',
  latitude: 49.0032,
  longitude: 2.567,
}

const BCN: AirportOption = {
  iata: 'BCN',
  airport: 'Barcelona El Prat Airport',
  city: 'Barcelona',
  country_code: 'ES',
  latitude: 41.303,
  longitude: 2.0759,
}

const COMPLETE_TRAVEL: AirplaneTravelData = {
  id: 'travel-1',
  departure: CDG,
  destination: BCN,
  type: 'roundTrip',
  count: 1,
}

const { clearQuestionMock, simulationState, syncTravelsMock } = vi.hoisted(
  () => ({
    clearQuestionMock: vi.fn(),
    simulationState: {
      current: undefined as { id?: string } | undefined,
    },
    syncTravelsMock: vi.fn(),
  })
)

vi.mock('@/publicodes-state', () => ({
  useOptionalSimulation: () => simulationState.current,
}))

vi.mock('../useAirplaneTravelLengthSync', () => ({
  useAirplaneTravelLengthSync: () => ({
    syncTravels: syncTravelsMock,
    clearQuestion: clearQuestionMock,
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

  it('falls back to an empty list when stored data is absent or malformed', () => {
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
  })

  it('filters out invalid stored travels and keeps valid ones', () => {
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

    const { result } = renderHook(() => useAirplaneTravelQuestion(QUESTION))

    expect(result.current.travels).toEqual([COMPLETE_TRAVEL])
  })

  it('updates state and persists changes to the scoped localStorage key', () => {
    const { result } = renderHook(() => useAirplaneTravelQuestion(QUESTION))

    act(() => result.current.onChange([COMPLETE_TRAVEL]))

    expect(result.current.travels).toEqual([COMPLETE_TRAVEL])
    expect(safeLocalStorage.getItem(STORAGE_KEY)).toBe(
      JSON.stringify([COMPLETE_TRAVEL])
    )
  })

  it('does not read or write localStorage without a simulation id', () => {
    simulationState.current = undefined
    const setItemSpy = vi.spyOn(safeLocalStorage, 'setItem')

    const { result } = renderHook(() => useAirplaneTravelQuestion(QUESTION))

    act(() => result.current.onChange([COMPLETE_TRAVEL]))

    expect(setItemSpy).not.toHaveBeenCalled()
    setItemSpy.mockRestore()
  })

  it('does not sync to the model on mount', async () => {
    setStoredTravels([COMPLETE_TRAVEL])

    renderHook(() => useAirplaneTravelQuestion(QUESTION))

    await act(async () => {
      await vi.advanceTimersByTimeAsync(AIRPLANE_TRAVEL_SYNC_DEBOUNCE_MS * 2)
    })

    expect(syncTravelsMock).not.toHaveBeenCalled()
    expect(clearQuestionMock).not.toHaveBeenCalled()
  })

  it('syncs changes after the debounce delay and restarts the timer', async () => {
    const { result } = renderHook(() => useAirplaneTravelQuestion(QUESTION))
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

  it('reloads stored travels when the question changes', () => {
    const amortizedTravel = { ...COMPLETE_TRAVEL, id: 'amortized-travel' }
    setStoredTravels([COMPLETE_TRAVEL])
    setStoredTravels([amortizedTravel], OTHER_STORAGE_KEY)

    const { result, rerender } = renderHook(
      ({ question }: { question: DottedName }) =>
        useAirplaneTravelQuestion(question),
      { initialProps: { question: QUESTION } }
    )
    expect(result.current.travels).toEqual([COMPLETE_TRAVEL])

    rerender({ question: OTHER_QUESTION })

    expect(result.current.travels).toEqual([amortizedTravel])
  })

  it('clears model values and other question storage when switching plane question', () => {
    setStoredTravels([COMPLETE_TRAVEL], OTHER_STORAGE_KEY)

    renderHook(() => useAirplaneTravelQuestion(QUESTION))

    expect(clearQuestionMock).toHaveBeenCalledWith(OTHER_QUESTION)
    expect(safeLocalStorage.getItem(OTHER_STORAGE_KEY)).toBeNull()
  })

  it('does not clear when the current question has stored travels', () => {
    setStoredTravels([COMPLETE_TRAVEL])
    setStoredTravels([COMPLETE_TRAVEL], OTHER_STORAGE_KEY)

    renderHook(() => useAirplaneTravelQuestion(QUESTION))

    expect(clearQuestionMock).not.toHaveBeenCalled()
    expect(safeLocalStorage.getItem(OTHER_STORAGE_KEY)).not.toBeNull()
  })
})
