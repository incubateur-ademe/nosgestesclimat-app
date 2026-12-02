/**
 * TEMPORARY — while the meals PostHog survey is running.
 *
 * PostHog displays the survey on the
 * `meals_question_submission_with_number_meals_different_than_14` event. The
 * first click on "Suivant" from the meals question with a total other than 14
 * sends that event and blocks the navigation. The next click lets the user
 * through, which treats an unanswered survey as a refusal. The survey is not
 * shown again in that browser.
 *
 * Remove together with its test file and its call in `Navigation`.
 */

import { useEngine } from '@/publicodes-state'
import { safeLocalStorage } from '@/utils/browser/safeLocalStorage'
import type { DottedName } from '@incubateur-ademe/nosgestesclimat'
import posthog from 'posthog-js'
import { useCallback, useRef } from 'react'

const MEALS_QUESTION: DottedName =
  'alimentation . déjeuner et dîner . par semaine'

const EXPECTED_MEALS_NUMBER = 14

const MEALS_EVENT_NAME =
  'meals_question_submission_with_number_meals_different_than_14'

/** Set once the survey has been requested, so it is never shown again. */
const SURVEY_SHOWN_STORAGE_KEY = 'meals-survey-shown'

const MEAL_FIELDS = {
  vegetalian: 'alimentation . déjeuner et dîner . végétalien . nombre',
  vegetarian: 'alimentation . déjeuner et dîner . végétarien . nombre',
  whiteMeat: 'alimentation . déjeuner et dîner . viande blanche . nombre',
  redMeat: 'alimentation . déjeuner et dîner . viande rouge . nombre',
  fattyFish: 'alimentation . déjeuner et dîner . poisson gras . nombre',
  whiteFish: 'alimentation . déjeuner et dîner . poisson blanc . nombre',
} as const satisfies Record<string, DottedName>

type Meals = Record<keyof typeof MEAL_FIELDS, number>

export function useMealsSurveyGate(question: DottedName) {
  const { getNumericValue } = useEngine()

  // Fallback when localStorage is unavailable: the second click must pass.
  const hasRequestedSurveyRef = useRef(false)

  const shouldTemporaryBlockNavigation = useCallback((): boolean => {
    if (question !== MEALS_QUESTION) return true

    if (hasRequestedSurveyRef.current) return true

    if (hasMealsSurveyBeenShown()) return true

    const meals = Object.fromEntries(
      Object.entries(MEAL_FIELDS).map(([key, dottedName]) => [
        key,
        getNumericValue(dottedName),
      ])
    ) as Meals

    const numberOfMeals = Object.values(meals).reduce(
      (total, value) => total + value,
      0
    )

    if (numberOfMeals === EXPECTED_MEALS_NUMBER) return true

    hasRequestedSurveyRef.current = true
    safeLocalStorage.setItem(SURVEY_SHOWN_STORAGE_KEY, 'true')

    // Direct capture instead of `trackEvent`, whose `properties` type rejects
    // the nested `meals` breakdown. This event also triggers the survey.
    posthog.capture(MEALS_EVENT_NAME, { numberOfMeals, meals })

    return false
  }, [getNumericValue, question])

  return { shouldTemporaryBlockNavigation }
}

function hasMealsSurveyBeenShown(): boolean {
  return safeLocalStorage.getItem(SURVEY_SHOWN_STORAGE_KEY) !== null
}
