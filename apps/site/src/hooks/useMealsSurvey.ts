/**
 * TEMPORARY — while the meals PostHog survey is running.
 *
 * PostHog displays the survey on the
 * `meals_question_submission_with_number_meals_different_than_14` event. The
 * event is sent when clicking "Suivant" from the meals question with a total
 * other than 14. Navigation is not blocked.
 *
 * Remove together with its call in `Navigation`.
 */

import { useSimulator } from '@/providers/simulator/SimulatorProvider'
import type { DottedName } from '@incubateur-ademe/nosgestesclimat'
import posthog from 'posthog-js'
import { useCallback } from 'react'

const MEALS_QUESTION: DottedName =
  'alimentation . déjeuner et dîner . par semaine'

const EXPECTED_MEALS_NUMBER = 14

const MEALS_EVENT_NAME =
  'meals_question_submission_with_number_meals_different_than_14'

const MEAL_FIELDS = {
  vegetalian: 'alimentation . déjeuner et dîner . végétalien . nombre',
  vegetarian: 'alimentation . déjeuner et dîner . végétarien . nombre',
  whiteMeat: 'alimentation . déjeuner et dîner . viande blanche . nombre',
  redMeat: 'alimentation . déjeuner et dîner . viande rouge . nombre',
  fattyFish: 'alimentation . déjeuner et dîner . poisson gras . nombre',
  whiteFish: 'alimentation . déjeuner et dîner . poisson blanc . nombre',
} as const satisfies Record<string, DottedName>

type Meals = Record<keyof typeof MEAL_FIELDS, number>

export function useMealsSurvey(question: DottedName | null) {
  const { getNumericValue } = useSimulator()

  const captureMealsSurvey = useCallback((): void => {
    if (question !== MEALS_QUESTION) return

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

    if (numberOfMeals === EXPECTED_MEALS_NUMBER) return

    // Direct capture instead of `trackEvent`, whose `properties` type rejects
    // the nested `meals` breakdown. This event also triggers the survey.
    posthog.capture(MEALS_EVENT_NAME, { numberOfMeals, meals })
  }, [getNumericValue, question])

  return { captureMealsSurvey }
}
