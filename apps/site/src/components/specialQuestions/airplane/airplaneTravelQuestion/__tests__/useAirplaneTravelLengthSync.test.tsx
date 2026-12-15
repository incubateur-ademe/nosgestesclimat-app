import type { AirportOption } from '@/design-system/inputs/airportComboBox/useAirportComboBox'
import type { DottedName } from '@incubateur-ademe/nosgestesclimat'
import { act, renderHook } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'

import { computeAirplaneTravelsInKilometersByTravelLength } from '../../airplaneTravel/helpers/computeAirplaneTravelsInKilometersByTravelLength'
import type { AirplaneTravelData } from '../../airplaneTravel/types'
import {
  AIRPLANE_TRAVEL_AMORTIZED_QUESTION,
  AIRPLANE_TRAVEL_ANNUAL_QUESTION,
} from '../constants'
import { useAirplaneTravelLengthSync } from '../useAirplaneTravelLengthSync'

const QUESTION = AIRPLANE_TRAVEL_ANNUAL_QUESTION
const AMORTIZED_QUESTION = AIRPLANE_TRAVEL_AMORTIZED_QUESTION
const AMORTIZATION_RULE =
  'transport . avion . vols amortis . amortissement' as DottedName
const SHORT_HAUL_KM_RULENAME =
  'transport . avion . court courrier . km' as DottedName
const MEDIUM_LONG_HAUL_KM_RULENAME =
  'transport . avion . moyen et long courrier . km' as DottedName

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

const EQUATOR_START: AirportOption = {
  iata: 'E00',
  airport: 'Equator 0',
  city: 'Equator',
  country_code: 'XX',
  latitude: 0,
  longitude: 0,
}

const EQUATOR_14: AirportOption = {
  iata: 'E14',
  airport: 'Equator 14',
  city: 'Equator',
  country_code: 'XX',
  latitude: 0,
  longitude: 14,
}

const SHORT_TRAVEL: AirplaneTravelData = {
  id: 'travel-short',
  departure: CDG,
  destination: BCN,
  type: 'roundTrip',
  count: 2,
}

const LONG_TRAVEL: AirplaneTravelData = {
  id: 'travel-long',
  departure: EQUATOR_START,
  destination: EQUATOR_14,
  type: 'oneWay',
  count: 1,
}

const INCOMPLETE_TRAVEL: AirplaneTravelData = {
  ...SHORT_TRAVEL,
  id: 'travel-incomplete',
  destination: null,
}

const {
  addToEngineSituationMock,
  setValueMock,
  simulationState,
  updateCurrentSimulationMock,
  useRuleMock,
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
  useRuleMock: vi.fn(),
}))

vi.mock('@/publicodes-state', () => ({
  EMPTY_FOLDED_STEPS: [],
  EMPTY_SITUATION: {},
  useEngine: () => ({ addToEngineSituation: addToEngineSituationMock }),
  useOptionalSimulation: () => simulationState.current,
  useRule: (dottedName: DottedName) => {
    useRuleMock(dottedName)
    return dottedName === AMORTIZATION_RULE
      ? { setValue: vi.fn(), numericValue: 3 }
      : { setValue: setValueMock, numericValue: 0 }
  },
  useUser: () => ({ updateCurrentSimulation: updateCurrentSimulationMock }),
}))

describe('useAirplaneTravelLengthSync', () => {
  beforeEach(() => {
    simulationState.current = { foldedSteps: [], situation: {} }
    vi.clearAllMocks()
  })

  it('writes both km rules with explicit zero when a category has no travel', () => {
    const { result } = renderHook(() => useAirplaneTravelLengthSync(QUESTION))
    const expected = computeAirplaneTravelsInKilometersByTravelLength([
      SHORT_TRAVEL,
    ])

    act(() => result.current.syncTravels([SHORT_TRAVEL]))

    expect(useRuleMock).toHaveBeenCalledWith('transport . avion')
    expect(useRuleMock).toHaveBeenCalledWith(AMORTIZATION_RULE)
    expect(setValueMock).toHaveBeenCalledWith(
      {
        'court courrier . km': expected.shortHaulKilometers,
        'moyen et long courrier . km': 0,
      },
      { questionDottedName: QUESTION }
    )
    expect(updateCurrentSimulationMock).not.toHaveBeenCalled()
  })

  it('splits km between court and moyen et long courrier', () => {
    const { result } = renderHook(() => useAirplaneTravelLengthSync(QUESTION))
    const expected = computeAirplaneTravelsInKilometersByTravelLength([
      SHORT_TRAVEL,
      LONG_TRAVEL,
    ])

    act(() => result.current.syncTravels([SHORT_TRAVEL, LONG_TRAVEL]))

    expect(setValueMock).toHaveBeenCalledWith(
      {
        'court courrier . km': expected.shortHaulKilometers,
        'moyen et long courrier . km': expected.mediumLongHaulKilometers,
      },
      { questionDottedName: QUESTION }
    )
  })

  it('aggregates complete travels and ignores incomplete ones', () => {
    const { result } = renderHook(() => useAirplaneTravelLengthSync(QUESTION))
    const expected = computeAirplaneTravelsInKilometersByTravelLength([
      SHORT_TRAVEL,
    ])

    act(() => result.current.syncTravels([SHORT_TRAVEL, INCOMPLETE_TRAVEL]))

    expect(setValueMock).toHaveBeenCalledWith(
      {
        'court courrier . km': expected.shortHaulKilometers,
        'moyen et long courrier . km': 0,
      },
      { questionDottedName: QUESTION }
    )
    expect(updateCurrentSimulationMock).not.toHaveBeenCalled()
  })

  it('clears both km rules and unfolds the question when no travel is complete', () => {
    simulationState.current = {
      foldedSteps: [QUESTION, 'other . question' as DottedName],
      situation: {
        [SHORT_HAUL_KM_RULENAME]: 1000,
        [MEDIUM_LONG_HAUL_KM_RULENAME]: 2000,
      },
    }
    const { result } = renderHook(() => useAirplaneTravelLengthSync(QUESTION))

    act(() => result.current.syncTravels([INCOMPLETE_TRAVEL]))

    expect(setValueMock).not.toHaveBeenCalled()
    expect(addToEngineSituationMock).toHaveBeenCalledWith({
      [SHORT_HAUL_KM_RULENAME]: undefined,
      [MEDIUM_LONG_HAUL_KM_RULENAME]: undefined,
    })
    expect(updateCurrentSimulationMock).toHaveBeenCalledWith({
      foldedSteps: ['other . question'],
      situation: {
        [SHORT_HAUL_KM_RULENAME]: undefined,
        [MEDIUM_LONG_HAUL_KM_RULENAME]: undefined,
      },
    })
  })

  it('does nothing when no travel is complete and the question is already unfolded without values', () => {
    const { result } = renderHook(() => useAirplaneTravelLengthSync(QUESTION))

    act(() => result.current.syncTravels([]))

    expect(setValueMock).not.toHaveBeenCalled()
    expect(addToEngineSituationMock).not.toHaveBeenCalled()
    expect(updateCurrentSimulationMock).not.toHaveBeenCalled()
  })

  it('divides distances by the model amortization for vols amortis', () => {
    const { result } = renderHook(() =>
      useAirplaneTravelLengthSync(AMORTIZED_QUESTION)
    )
    const expected = computeAirplaneTravelsInKilometersByTravelLength([
      SHORT_TRAVEL,
    ])

    act(() => result.current.syncTravels([SHORT_TRAVEL]))

    expect(setValueMock).toHaveBeenCalledWith(
      {
        'court courrier . km': expected.shortHaulKilometers / 3,
        'moyen et long courrier . km': 0,
      },
      { questionDottedName: AMORTIZED_QUESTION }
    )
  })

  it('can clear values and unfold another plane question during mount cleanup', () => {
    simulationState.current = {
      foldedSteps: [AMORTIZED_QUESTION],
      situation: {
        [SHORT_HAUL_KM_RULENAME]: 1000,
        [MEDIUM_LONG_HAUL_KM_RULENAME]: 2000,
      },
    }
    const { result } = renderHook(() => useAirplaneTravelLengthSync(QUESTION))

    act(() => result.current.clearQuestion(AMORTIZED_QUESTION))

    expect(updateCurrentSimulationMock).toHaveBeenCalledWith({
      foldedSteps: [],
      situation: {
        [SHORT_HAUL_KM_RULENAME]: undefined,
        [MEDIUM_LONG_HAUL_KM_RULENAME]: undefined,
      },
    })
  })
})
