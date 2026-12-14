'use client'

import {
  EMPTY_FOLDED_STEPS,
  EMPTY_SITUATION,
  useEngine,
  useOptionalSimulation,
  useRule,
  useUser,
} from '@/publicodes-state'
import { safeLocalStorage } from '@/utils/browser/safeLocalStorage'
import { useDebounce } from '@/utils/debounce'
import type { DottedName } from '@incubateur-ademe/nosgestesclimat'
import { useCallback, useEffect, useState } from 'react'

import { computeAirplaneTravelsInKilometers } from '../airplaneTravel/helpers/computeAirplaneTravelsInKilometers'
import type { AirplaneTravels } from '../airplaneTravel/types'
import { areAirplaneTravelsValid } from '../airplaneTravelList/helpers/airplaneTravelListHelpers'

export const AIRPLANE_TRAVEL_SYNC_DEBOUNCE_MS = 1000

const readStoredTravels = (question: DottedName): AirplaneTravels => {
  const stored = safeLocalStorage.getItem(question)
  if (!stored) return []

  try {
    const parsed: unknown = JSON.parse(stored)
    return Array.isArray(parsed) ? (parsed as AirplaneTravels) : []
  } catch {
    return []
  }
}

export function useAirplaneTravelQuestion(question: DottedName) {
  const { setValue } = useRule(question)
  const { addToEngineSituation } = useEngine()
  const simulation = useOptionalSimulation()
  const { updateCurrentSimulation } = useUser()
  const foldedSteps = simulation?.foldedSteps ?? EMPTY_FOLDED_STEPS
  const situation = simulation?.situation ?? EMPTY_SITUATION

  const [travels, setTravels] = useState<AirplaneTravels>(() =>
    readStoredTravels(question)
  )

  const handleChange = useCallback(
    (nextTravels: AirplaneTravels) => {
      setTravels(nextTravels)
      safeLocalStorage.setItem(question, JSON.stringify(nextTravels))
    },
    [question]
  )

  const clearQuestion = useCallback(() => {
    const isFolded = foldedSteps.includes(question)
    const hasValue = question in situation

    if (!isFolded && !hasValue) return

    updateCurrentSimulation({
      ...(isFolded
        ? {
            foldedSteps: foldedSteps.filter(
              (foldedStep) => foldedStep !== question
            ),
          }
        : {}),
      ...(hasValue
        ? {
            situation: addToEngineSituation({ [question]: undefined }),
          }
        : {}),
    })
  }, [
    addToEngineSituation,
    foldedSteps,
    question,
    situation,
    updateCurrentSimulation,
  ])

  const syncTravels = useDebounce((travelsToSync: AirplaneTravels) => {
    if (!areAirplaneTravelsValid(travelsToSync)) {
      clearQuestion()
      return
    }

    setValue(computeAirplaneTravelsInKilometers(travelsToSync), {
      questionDottedName: question,
    })
  }, AIRPLANE_TRAVEL_SYNC_DEBOUNCE_MS)

  useEffect(() => {
    syncTravels(travels)
    return () => syncTravels.cancel()
  }, [syncTravels, travels])

  return { travels, onChange: handleChange }
}
