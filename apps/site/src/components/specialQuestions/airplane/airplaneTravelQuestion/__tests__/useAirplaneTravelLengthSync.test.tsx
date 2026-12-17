import type { DottedName } from '@incubateur-ademe/nosgestesclimat'
import { act, renderHook } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'

import {
  BCN,
  CDG,
  createCompleteAirplaneTravel,
  createEquatorAirport,
} from '@nosgestesclimat/core/features/airplane-travel/fixtures'
import { computeAirplaneTravelsInKilometersByTravelLength } from '@nosgestesclimat/core/features/airplane-travel/helpers/compute-airplane-travels-in-kilometers-by-travel-length'
import { AIRPLANE_TRAVEL_ANNUAL_QUESTION } from '../constants'
import { useAirplaneTravelLengthSync } from '../useAirplaneTravelLengthSync'

const QUESTION = AIRPLANE_TRAVEL_ANNUAL_QUESTION
const SHORT_HAUL_KM_RULENAME =
  'transport . avion . court courrier . km' as DottedName
const MEDIUM_LONG_HAUL_KM_RULENAME =
  'transport . avion . moyen et long courrier . km' as DottedName

const SHORT_TRAVEL = createCompleteAirplaneTravel({
  id: 'travel-short',
  departure: CDG,
  destination: BCN,
  type: 'roundTrip',
  count: 2,
})

const LONG_TRAVEL = createCompleteAirplaneTravel({
  id: 'travel-long',
  departure: createEquatorAirport('E00', 0),
  destination: createEquatorAirport('E14', 14),
  type: 'oneWay',
  count: 1,
})

const INCOMPLETE_TRAVEL = {
  ...SHORT_TRAVEL,
  id: 'travel-incomplete',
  destination: null,
}

const {
  answerQuestionMock,
  foldQuestionsMock,
  simulatorState,
  unfoldQuestionsMock,
} = vi.hoisted(() => ({
  answerQuestionMock: vi.fn(),
  foldQuestionsMock: vi.fn(),
  simulatorState: {
    current: {
      foldedSteps: [] as DottedName[],
      situation: {},
    },
  },
  unfoldQuestionsMock: vi.fn(),
}))

vi.mock('@/providers/simulator/SimulatorProvider', () => ({
  useSimulator: () => ({
    answerQuestion: answerQuestionMock,
    foldQuestions: foldQuestionsMock,
    foldedSteps: simulatorState.current.foldedSteps,
    situation: simulatorState.current.situation,
    unfoldQuestions: unfoldQuestionsMock,
  }),
}))

describe('useAirplaneTravelLengthSync', () => {
  beforeEach(() => {
    simulatorState.current = { foldedSteps: [], situation: {} }
    vi.clearAllMocks()
  })

  it('writes both km rules with explicit zero and folds the question', () => {
    const { result } = renderHook(() => useAirplaneTravelLengthSync(QUESTION))
    const expected = computeAirplaneTravelsInKilometersByTravelLength([
      SHORT_TRAVEL,
    ])

    act(() => result.current.syncTravels([SHORT_TRAVEL]))

    expect(answerQuestionMock).toHaveBeenNthCalledWith(
      1,
      SHORT_HAUL_KM_RULENAME,
      { kind: 'number', value: expected.shortHaulKilometers },
      { fold: false }
    )
    expect(answerQuestionMock).toHaveBeenNthCalledWith(
      2,
      MEDIUM_LONG_HAUL_KM_RULENAME,
      { kind: 'number', value: 0 },
      { fold: false }
    )
    expect(foldQuestionsMock).toHaveBeenCalledWith([QUESTION])
    expect(unfoldQuestionsMock).not.toHaveBeenCalled()
  })

  it('splits km between short-haul and medium/long-haul', () => {
    const { result } = renderHook(() => useAirplaneTravelLengthSync(QUESTION))
    const expected = computeAirplaneTravelsInKilometersByTravelLength([
      SHORT_TRAVEL,
      LONG_TRAVEL,
    ])

    act(() => result.current.syncTravels([SHORT_TRAVEL, LONG_TRAVEL]))

    expect(answerQuestionMock).toHaveBeenNthCalledWith(
      1,
      SHORT_HAUL_KM_RULENAME,
      { kind: 'number', value: expected.shortHaulKilometers },
      { fold: false }
    )
    expect(answerQuestionMock).toHaveBeenNthCalledWith(
      2,
      MEDIUM_LONG_HAUL_KM_RULENAME,
      { kind: 'number', value: expected.mediumLongHaulKilometers },
      { fold: false }
    )
  })

  it('aggregates complete travels and ignores incomplete ones', () => {
    const { result } = renderHook(() => useAirplaneTravelLengthSync(QUESTION))
    const expected = computeAirplaneTravelsInKilometersByTravelLength([
      SHORT_TRAVEL,
    ])

    act(() => result.current.syncTravels([SHORT_TRAVEL, INCOMPLETE_TRAVEL]))

    expect(answerQuestionMock).toHaveBeenNthCalledWith(
      1,
      SHORT_HAUL_KM_RULENAME,
      { kind: 'number', value: expected.shortHaulKilometers },
      { fold: false }
    )
    expect(answerQuestionMock).toHaveBeenNthCalledWith(
      2,
      MEDIUM_LONG_HAUL_KM_RULENAME,
      { kind: 'number', value: 0 },
      { fold: false }
    )
    expect(foldQuestionsMock).toHaveBeenCalledWith([QUESTION])
  })

  it('clears both km rules and unfolds the question when no travel is complete', () => {
    simulatorState.current = {
      foldedSteps: [QUESTION, 'other . question' as DottedName],
      situation: {
        [SHORT_HAUL_KM_RULENAME]: 1000,
        [MEDIUM_LONG_HAUL_KM_RULENAME]: 2000,
      },
    }
    const { result } = renderHook(() => useAirplaneTravelLengthSync(QUESTION))

    act(() => result.current.syncTravels([INCOMPLETE_TRAVEL]))

    expect(answerQuestionMock).toHaveBeenNthCalledWith(
      1,
      SHORT_HAUL_KM_RULENAME,
      { kind: 'number', value: undefined },
      { fold: false }
    )
    expect(answerQuestionMock).toHaveBeenNthCalledWith(
      2,
      MEDIUM_LONG_HAUL_KM_RULENAME,
      { kind: 'number', value: undefined },
      { fold: false }
    )
    expect(unfoldQuestionsMock).toHaveBeenCalledWith([QUESTION])
    expect(foldQuestionsMock).not.toHaveBeenCalled()
  })

  it('does nothing when no travel is complete and the question is already unfolded without values', () => {
    const { result } = renderHook(() => useAirplaneTravelLengthSync(QUESTION))

    act(() => result.current.syncTravels([]))

    expect(answerQuestionMock).not.toHaveBeenCalled()
    expect(unfoldQuestionsMock).not.toHaveBeenCalled()
    expect(foldQuestionsMock).not.toHaveBeenCalled()
  })
})
