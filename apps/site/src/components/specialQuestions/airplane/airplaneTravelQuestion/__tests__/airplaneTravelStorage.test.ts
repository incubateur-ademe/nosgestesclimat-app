import { safeLocalStorage } from '@/utils/browser/safeLocalStorage'
import { beforeEach, describe, expect, it, vi } from 'vitest'

import {
  BCN,
  CDG,
  createAirplaneTravel,
} from '@nosgestesclimat/core/features/airplane-travel/fixtures'
import {
  readSpecialQuestionStorage,
  writeSpecialQuestionStorage,
} from '../../../shared/specialQuestionStorage'
import {
  AirplaneTravelsStorageSchema,
  getAirplaneTravelStorageKey,
} from '../airplaneTravelStorage'
import { AIRPLANE_TRAVEL_ANNUAL_QUESTION } from '../constants'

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

describe('airplaneTravelStorage', () => {
  beforeEach(() => {
    window.localStorage.clear()
    vi.restoreAllMocks()
  })

  it('reads and writes travels under the simulation-scoped key', () => {
    writeSpecialQuestionStorage({
      simulationId: SIMULATION_ID,
      question: QUESTION,
      value: [COMPLETE_TRAVEL],
    })

    expect(safeLocalStorage.getItem(STORAGE_KEY)).toBe(
      JSON.stringify([COMPLETE_TRAVEL])
    )
    expect(
      readSpecialQuestionStorage({
        simulationId: SIMULATION_ID,
        question: QUESTION,
        schema: AirplaneTravelsStorageSchema,
        fallback: [],
      })
    ).toEqual([COMPLETE_TRAVEL])
  })

  it('returns an empty list and writes nothing when simulation id is absent', () => {
    safeLocalStorage.setItem(STORAGE_KEY, JSON.stringify([COMPLETE_TRAVEL]))
    const setItemSpy = vi.spyOn(safeLocalStorage, 'setItem')

    expect(
      readSpecialQuestionStorage({
        simulationId: undefined,
        question: QUESTION,
        schema: AirplaneTravelsStorageSchema,
        fallback: [],
      })
    ).toEqual([])

    writeSpecialQuestionStorage({
      simulationId: undefined,
      question: QUESTION,
      value: [COMPLETE_TRAVEL],
    })

    expect(setItemSpy).not.toHaveBeenCalled()
  })
})
