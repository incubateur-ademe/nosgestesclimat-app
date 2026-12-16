'use client'

import { useSimulator } from '@/providers/simulator/SimulatorProvider'
import type { DottedName } from '@incubateur-ademe/nosgestesclimat'
import { computeAirplaneTravelsInKilometersByTravelLength } from '@nosgestesclimat/core/features/airplane-travel/helpers/compute-airplane-travels-in-kilometers-by-travel-length'
import { useCallback } from 'react'

import { isAirplaneTravelComplete } from '../airplaneTravel/hooks/useAirplaneTravel'
import type { AirplaneTravels } from '../airplaneTravel/types'

const SHORT_HAUL_KM_RULE_NAME: DottedName =
  'transport . avion . court courrier . km'
const MEDIUM_LONG_HAUL_KM_RULE_NAME: DottedName =
  'transport . avion . moyen et long courrier . km'

export function useAirplaneTravelLengthSync(questionDottedName: DottedName) {
  const {
    situation,
    foldedSteps,
    answerQuestion,
    foldQuestions,
    unfoldQuestions,
  } = useSimulator()

  const clearQuestion = useCallback(() => {
    const isFolded = foldedSteps.includes(questionDottedName)
    const hasValue =
      SHORT_HAUL_KM_RULE_NAME in situation ||
      MEDIUM_LONG_HAUL_KM_RULE_NAME in situation

    if (!isFolded && !hasValue) return

    if (hasValue) {
      answerQuestion(
        SHORT_HAUL_KM_RULE_NAME,
        { kind: 'number', value: undefined },
        { fold: false }
      )
      answerQuestion(
        MEDIUM_LONG_HAUL_KM_RULE_NAME,
        { kind: 'number', value: undefined },
        { fold: false }
      )
    }

    if (isFolded) {
      unfoldQuestions([questionDottedName])
    }
  }, [
    answerQuestion,
    foldedSteps,
    questionDottedName,
    situation,
    unfoldQuestions,
  ])

  const syncTravels = useCallback(
    (travels: AirplaneTravels) => {
      const completeTravels = travels.filter(isAirplaneTravelComplete)

      if (completeTravels.length === 0) {
        clearQuestion()
        return
      }

      const { shortHaulKilometers, mediumLongHaulKilometers } =
        computeAirplaneTravelsInKilometersByTravelLength(completeTravels)

      answerQuestion(
        SHORT_HAUL_KM_RULE_NAME,
        { kind: 'number', value: shortHaulKilometers },
        { fold: false }
      )
      answerQuestion(
        MEDIUM_LONG_HAUL_KM_RULE_NAME,
        { kind: 'number', value: mediumLongHaulKilometers },
        { fold: false }
      )
      foldQuestions([questionDottedName])
    },
    [answerQuestion, clearQuestion, foldQuestions, questionDottedName]
  )

  return { syncTravels }
}
