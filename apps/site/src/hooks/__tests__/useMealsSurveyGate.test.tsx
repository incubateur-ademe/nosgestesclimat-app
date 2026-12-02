/**
 * TEMPORARY — while the meals PostHog survey is running.
 * Remove together with `useMealsSurveyGate` and its call in `Navigation`.
 */

import type { DottedName } from '@incubateur-ademe/nosgestesclimat'
import { renderHook } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { useMealsSurveyGate } from '../useMealsSurveyGate'

const posthogMock = vi.hoisted(() => ({
  capture: vi.fn(),
}))

vi.mock('posthog-js', () => ({ default: posthogMock }))

const { mockGetNumericValue } = vi.hoisted(() => ({
  mockGetNumericValue: vi.fn(),
}))

vi.mock('@/publicodes-state', () => ({
  useEngine: () => ({ getNumericValue: mockGetNumericValue }),
}))

const MEALS_QUESTION =
  'alimentation . déjeuner et dîner . par semaine' as DottedName
const OTHER_QUESTION = 'logement . surface' as DottedName

const EVENT_NAME =
  'meals_question_submission_with_number_meals_different_than_14'

const SURVEY_SHOWN_STORAGE_KEY = 'meals-survey-shown'

const MEAL_FIELDS = {
  vegetalian: 'alimentation . déjeuner et dîner . végétalien . nombre',
  vegetarian: 'alimentation . déjeuner et dîner . végétarien . nombre',
  whiteMeat: 'alimentation . déjeuner et dîner . viande blanche . nombre',
  redMeat: 'alimentation . déjeuner et dîner . viande rouge . nombre',
  fattyFish: 'alimentation . déjeuner et dîner . poisson gras . nombre',
  whiteFish: 'alimentation . déjeuner et dîner . poisson blanc . nombre',
} as const

type Meals = Record<keyof typeof MEAL_FIELDS, number>

const FOURTEEN_MEALS: Meals = {
  vegetalian: 3,
  vegetarian: 11,
  whiteMeat: 0,
  redMeat: 0,
  fattyFish: 0,
  whiteFish: 0,
}

const TEN_MEALS: Meals = {
  vegetalian: 3,
  vegetarian: 7,
  whiteMeat: 0,
  redMeat: 0,
  fattyFish: 0,
  whiteFish: 0,
}

beforeEach(() => {
  Object.defineProperty(window, 'localStorage', {
    value: createLocalStorageMock(),
    configurable: true,
  })
})

describe('useMealsSurveyGate', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    window.localStorage.clear()
    setMeals(FOURTEEN_MEALS)
  })

  it('should allow the navigation when the meals total is 14', () => {
    const { result } = renderHook(() => useMealsSurveyGate(MEALS_QUESTION))

    expect(result.current.shouldTemporaryBlockNavigation()).toBe(true)
    expect(posthogMock.capture).not.toHaveBeenCalled()
  })

  it('should allow the navigation and send nothing on another question', () => {
    setMeals(TEN_MEALS)

    const { result } = renderHook(() => useMealsSurveyGate(OTHER_QUESTION))

    expect(result.current.shouldTemporaryBlockNavigation()).toBe(true)
    expect(posthogMock.capture).not.toHaveBeenCalled()
  })

  it('should send the event once, with the meals breakdown, and block the first click', () => {
    setMeals(TEN_MEALS)

    const { result } = renderHook(() => useMealsSurveyGate(MEALS_QUESTION))

    expect(result.current.shouldTemporaryBlockNavigation()).toBe(false)
    expect(posthogMock.capture).toHaveBeenCalledTimes(1)
    expect(posthogMock.capture).toHaveBeenCalledWith(EVENT_NAME, {
      numberOfMeals: 10,
      meals: TEN_MEALS,
    })
    expect(window.localStorage.getItem(SURVEY_SHOWN_STORAGE_KEY)).toBe('true')
  })

  it('should allow the navigation on the second click', () => {
    setMeals(TEN_MEALS)

    const { result } = renderHook(() => useMealsSurveyGate(MEALS_QUESTION))

    expect(result.current.shouldTemporaryBlockNavigation()).toBe(false)
    expect(result.current.shouldTemporaryBlockNavigation()).toBe(true)
    expect(posthogMock.capture).toHaveBeenCalledTimes(1)
  })

  it('should not send anything when the survey was already shown', () => {
    setMeals(TEN_MEALS)
    window.localStorage.setItem(SURVEY_SHOWN_STORAGE_KEY, 'true')

    const { result } = renderHook(() => useMealsSurveyGate(MEALS_QUESTION))

    expect(result.current.shouldTemporaryBlockNavigation()).toBe(true)
    expect(posthogMock.capture).not.toHaveBeenCalled()
  })
})

function setMeals(meals: Meals) {
  mockGetNumericValue.mockImplementation((dottedName: DottedName) => {
    const field = Object.entries(MEAL_FIELDS).find(
      ([, name]) => name === dottedName
    )?.[0] as keyof Meals | undefined

    return field ? meals[field] : 0
  })
}

function createLocalStorageMock() {
  const store = new Map<string, string>()

  return {
    getItem: (key: string) => store.get(key) ?? null,
    setItem: (key: string, value: string) => store.set(key, value),
    removeItem: (key: string) => store.delete(key),
    clear: () => store.clear(),
  }
}
