import type { AirportOption } from '@/design-system/inputs/airportComboBox/useAirportComboBox'
import { safeLocalStorage } from '@/utils/browser/safeLocalStorage'
import type { DottedName } from '@incubateur-ademe/nosgestesclimat'
import { act, renderHook } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { computeAirplaneTravelsInKilometers } from '../../airplaneTravel/helpers/computeAirplaneTravelsInKilometers'
import type { AirplaneTravelData } from '../../airplaneTravel/types'
import {
  AIRPLANE_TRAVEL_SYNC_DEBOUNCE_MS,
  useAirplaneTravelQuestion,
} from '../useAirplaneTravelQuestion'

const RULE = 'transport . avion . vols annuels' as DottedName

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

const INCOMPLETE_TRAVEL: AirplaneTravelData = {
  ...COMPLETE_TRAVEL,
  id: 'travel-incomplete',
  destination: null,
}

const {
  addToEngineSituationMock,
  setValueMock,
  simulationState,
  updateCurrentSimulationMock,
} = vi.hoisted(() => ({
  addToEngineSituationMock: vi.fn(
    (situationToAdd: Record<string, unknown>) => ({
      ...situationToAdd,
    })
  ),
  setValueMock: vi.fn(),
  simulationState: {
    current: undefined as
      | {
          foldedSteps?: DottedName[]
          situation?: Record<string, unknown>
        }
      | undefined,
  },
  updateCurrentSimulationMock: vi.fn(),
}))

vi.mock('@/publicodes-state', () => ({
  EMPTY_FOLDED_STEPS: [],
  EMPTY_SITUATION: {},
  useEngine: () => ({ addToEngineSituation: addToEngineSituationMock }),
  useOptionalSimulation: () => simulationState.current,
  useRule: () => ({ setValue: setValueMock }),
  useUser: () => ({ updateCurrentSimulation: updateCurrentSimulationMock }),
}))

const setStoredTravels = (travels: AirplaneTravelData[]) =>
  safeLocalStorage.setItem(RULE, JSON.stringify(travels))

describe('useAirplaneTravelQuestion', () => {
  beforeEach(() => {
    vi.useFakeTimers()
    window.localStorage.clear()
    simulationState.current = { foldedSteps: [], situation: {} }
    vi.clearAllMocks()
  })

  afterEach(() => {
    vi.useRealTimers()
  })

  it('loads travels from localStorage', () => {
    setStoredTravels([COMPLETE_TRAVEL])

    const { result } = renderHook(() => useAirplaneTravelQuestion(RULE))

    expect(result.current.travels).toEqual([COMPLETE_TRAVEL])
  })

  it('falls back to an empty list when stored data is absent or malformed', () => {
    const first = renderHook(() => useAirplaneTravelQuestion(RULE))
    expect(first.result.current.travels).toEqual([])
    first.unmount()

    safeLocalStorage.setItem(RULE, 'not-json')
    const second = renderHook(() => useAirplaneTravelQuestion(RULE))
    expect(second.result.current.travels).toEqual([])
    second.unmount()

    safeLocalStorage.setItem(RULE, JSON.stringify({ travels: [] }))
    const third = renderHook(() => useAirplaneTravelQuestion(RULE))
    expect(third.result.current.travels).toEqual([])
  })

  it('updates state and persists changes to localStorage', () => {
    const { result } = renderHook(() => useAirplaneTravelQuestion(RULE))

    act(() => result.current.onChange([COMPLETE_TRAVEL]))

    expect(result.current.travels).toEqual([COMPLETE_TRAVEL])
    expect(safeLocalStorage.getItem(RULE)).toBe(
      JSON.stringify([COMPLETE_TRAVEL])
    )
  })

  it('syncs valid travels after the debounce delay on mount', async () => {
    setStoredTravels([COMPLETE_TRAVEL])

    renderHook(() => useAirplaneTravelQuestion(RULE))

    await act(async () => {
      await vi.advanceTimersByTimeAsync(AIRPLANE_TRAVEL_SYNC_DEBOUNCE_MS - 1)
    })
    expect(setValueMock).not.toHaveBeenCalled()

    await act(async () => {
      await vi.advanceTimersByTimeAsync(1)
    })
    expect(setValueMock).toHaveBeenCalledWith(
      computeAirplaneTravelsInKilometers([COMPLETE_TRAVEL]),
      { questionDottedName: RULE }
    )
    expect(updateCurrentSimulationMock).not.toHaveBeenCalled()
  })

  it('restarts the debounce timer on each change and only syncs the last state', async () => {
    const { result } = renderHook(() => useAirplaneTravelQuestion(RULE))
    const updatedTravel = { ...COMPLETE_TRAVEL, count: 2 }

    act(() => result.current.onChange([COMPLETE_TRAVEL]))
    await act(async () => {
      await vi.advanceTimersByTimeAsync(AIRPLANE_TRAVEL_SYNC_DEBOUNCE_MS / 2)
    })

    act(() => result.current.onChange([updatedTravel]))
    await act(async () => {
      await vi.advanceTimersByTimeAsync(AIRPLANE_TRAVEL_SYNC_DEBOUNCE_MS / 2)
    })
    expect(setValueMock).not.toHaveBeenCalled()

    await act(async () => {
      await vi.advanceTimersByTimeAsync(AIRPLANE_TRAVEL_SYNC_DEBOUNCE_MS / 2)
    })
    expect(setValueMock).toHaveBeenCalledTimes(1)
    expect(setValueMock).toHaveBeenCalledWith(
      computeAirplaneTravelsInKilometers([updatedTravel]),
      { questionDottedName: RULE }
    )
  })

  it('clears the rule value and removes the question from folded steps when travels are invalid', async () => {
    simulationState.current = {
      foldedSteps: [RULE, 'other . question' as DottedName],
      situation: { [RULE]: 1234 },
    }
    setStoredTravels([INCOMPLETE_TRAVEL])

    renderHook(() => useAirplaneTravelQuestion(RULE))

    await act(async () => {
      await vi.advanceTimersByTimeAsync(AIRPLANE_TRAVEL_SYNC_DEBOUNCE_MS)
    })

    expect(setValueMock).not.toHaveBeenCalled()
    expect(addToEngineSituationMock).toHaveBeenCalledWith({ [RULE]: undefined })
    expect(updateCurrentSimulationMock).toHaveBeenCalledWith({
      foldedSteps: ['other . question'],
      situation: { [RULE]: undefined },
    })
  })

  it('does nothing when travels are invalid and the question is already unfolded without value', async () => {
    renderHook(() => useAirplaneTravelQuestion(RULE))

    await act(async () => {
      await vi.advanceTimersByTimeAsync(AIRPLANE_TRAVEL_SYNC_DEBOUNCE_MS)
    })

    expect(setValueMock).not.toHaveBeenCalled()
    expect(addToEngineSituationMock).not.toHaveBeenCalled()
    expect(updateCurrentSimulationMock).not.toHaveBeenCalled()
  })

  it('cancels the pending sync on unmount', async () => {
    setStoredTravels([COMPLETE_TRAVEL])

    const { unmount } = renderHook(() => useAirplaneTravelQuestion(RULE))

    await act(async () => {
      await vi.advanceTimersByTimeAsync(500)
    })
    unmount()
    await act(async () => {
      await vi.advanceTimersByTimeAsync(AIRPLANE_TRAVEL_SYNC_DEBOUNCE_MS)
    })

    expect(setValueMock).not.toHaveBeenCalled()
  })
})
