'use client'

import { useSimulator } from '@/providers/simulator/SimulatorProvider'
import type { DottedName } from '@incubateur-ademe/nosgestesclimat'
import type { AirplaneTravelsInKilometersByTravelLength } from '@nosgestesclimat/core/features/airplane-travel/helpers/compute-airplane-travels-in-kilometers-by-travel-length'
import { computeAirplaneTravelsInKilometersByTravelLength } from '@nosgestesclimat/core/features/airplane-travel/helpers/compute-airplane-travels-in-kilometers-by-travel-length'
import { isAirplaneTravelComplete } from '@nosgestesclimat/core/features/airplane-travel/helpers/is-airplane-travel-complete'
import { useCallback } from 'react'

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

  const writeKilometerAnswers = useCallback(
    (values: Partial<AirplaneTravelsInKilometersByTravelLength>) => {
      answerQuestion(
        SHORT_HAUL_KM_RULE_NAME,
        { kind: 'number', value: values.shortHaulKilometers },
        { fold: false }
      )
      answerQuestion(
        MEDIUM_LONG_HAUL_KM_RULE_NAME,
        { kind: 'number', value: values.mediumLongHaulKilometers },
        { fold: false }
      )
    },
    [answerQuestion]
  )

  const clearQuestion = useCallback(() => {
    const isFolded = foldedSteps.includes(questionDottedName)
    const hasValue =
      SHORT_HAUL_KM_RULE_NAME in situation ||
      MEDIUM_LONG_HAUL_KM_RULE_NAME in situation

    if (!isFolded && !hasValue) return

    if (hasValue) {
      writeKilometerAnswers({})
    }

    if (isFolded) {
      unfoldQuestions([questionDottedName])
    }
  }, [
    foldedSteps,
    questionDottedName,
    situation,
    unfoldQuestions,
    writeKilometerAnswers,
  ])

  const syncTravels = useCallback(
    (travels: AirplaneTravels) => {
      const completeTravels = travels.filter(isAirplaneTravelComplete)

      if (completeTravels.length === 0) {
        clearQuestion()
        return
      }

      const kilometerValues =
        computeAirplaneTravelsInKilometersByTravelLength(completeTravels)

      writeKilometerAnswers(kilometerValues)
      foldQuestions([questionDottedName])
    },
    [clearQuestion, foldQuestions, questionDottedName, writeKilometerAnswers]
  )

  return { syncTravels }
}
