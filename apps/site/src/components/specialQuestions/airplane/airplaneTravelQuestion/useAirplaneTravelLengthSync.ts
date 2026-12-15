'use client'

import {
  EMPTY_FOLDED_STEPS,
  EMPTY_SITUATION,
  useEngine,
  useOptionalSimulation,
  useRule,
  useUser,
} from '@/publicodes-state'
import type { DottedName } from '@incubateur-ademe/nosgestesclimat'
import { useCallback } from 'react'

import { isAirplaneTravelComplete } from '../airplaneTravel/helpers/airplaneTravelHelpers'
import { computeAirplaneTravelsInKilometersByTravelLength } from '../airplaneTravel/helpers/computeAirplaneTravelsInKilometersByTravelLength'
import type { AirplaneTravels } from '../airplaneTravel/types'
import { isAmortizedAirplaneTravelQuestion } from './constants'

const AIRPLANE_RULE_NAME: DottedName = 'transport . avion'
const SHORT_HAUL_KM_CHILD_RULE_NAME = 'court courrier . km'
const MEDIUM_LONG_HAUL_KM_CHILD_RULE_NAME = 'moyen et long courrier . km'
const SHORT_HAUL_KM_RULE_NAME: DottedName =
  'transport . avion . court courrier . km'
const MEDIUM_LONG_HAUL_KM_RULE_NAME: DottedName =
  'transport . avion . moyen et long courrier . km'
const AMORTIZATION_RULE_NAME: DottedName =
  'transport . avion . vols amortis . amortissement'

export function useAirplaneTravelLengthSync(questionDottedName: DottedName) {
  const { setValue } = useRule(AIRPLANE_RULE_NAME)
  const { numericValue: amortization } = useRule(AMORTIZATION_RULE_NAME)
  const { addToEngineSituation } = useEngine()
  const simulation = useOptionalSimulation()
  const { updateCurrentSimulation } = useUser()
  const foldedSteps = simulation?.foldedSteps ?? EMPTY_FOLDED_STEPS
  const situation = simulation?.situation ?? EMPTY_SITUATION

  const clearQuestion = useCallback(
    (questionToUnfold: DottedName = questionDottedName) => {
      const isFolded = foldedSteps.includes(questionToUnfold)
      const hasValue =
        SHORT_HAUL_KM_RULE_NAME in situation ||
        MEDIUM_LONG_HAUL_KM_RULE_NAME in situation

      if (!isFolded && !hasValue) return

      updateCurrentSimulation({
        ...(isFolded
          ? {
              foldedSteps: foldedSteps.filter(
                (foldedStep) => foldedStep !== questionToUnfold
              ),
            }
          : {}),
        ...(hasValue
          ? {
              situation: addToEngineSituation({
                [SHORT_HAUL_KM_RULE_NAME]: undefined,
                [MEDIUM_LONG_HAUL_KM_RULE_NAME]: undefined,
              }),
            }
          : {}),
      })
    },
    [
      addToEngineSituation,
      foldedSteps,
      questionDottedName,
      situation,
      updateCurrentSimulation,
    ]
  )

  const syncTravels = useCallback(
    (travels: AirplaneTravels) => {
      const completeTravels = travels.filter(isAirplaneTravelComplete)

      if (completeTravels.length === 0) {
        clearQuestion()
        return
      }

      const { shortHaulKilometers, mediumLongHaulKilometers } =
        computeAirplaneTravelsInKilometersByTravelLength(completeTravels)
      const amortizationFactor =
        isAmortizedAirplaneTravelQuestion(questionDottedName) &&
        amortization > 0
          ? amortization
          : 1

      setValue(
        {
          [SHORT_HAUL_KM_CHILD_RULE_NAME]:
            shortHaulKilometers / amortizationFactor,
          [MEDIUM_LONG_HAUL_KM_CHILD_RULE_NAME]:
            mediumLongHaulKilometers / amortizationFactor,
        },
        { questionDottedName }
      )
    },
    [amortization, clearQuestion, questionDottedName, setValue]
  )

  return { syncTravels, clearQuestion }
}
