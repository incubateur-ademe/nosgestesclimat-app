'use client'

import { useDebounce } from '@/utils/debounce'
import type { DottedName } from '@incubateur-ademe/nosgestesclimat'
import { useCallback, useEffect } from 'react'
import { useSpecialQuestionStorage } from '../../shared/useSpecialQuestionStorage'
import type { AirplaneTravels } from '../airplaneTravel/types'
import { AirplaneTravelsStorageSchema } from './airplaneTravelStorage'
import { useAirplaneTravelLengthSync } from './useAirplaneTravelLengthSync'

export const AIRPLANE_TRAVEL_SYNC_DEBOUNCE_MS = 1000

export function useAirplaneTravelQuestion(question: DottedName) {
  const { syncTravels } = useAirplaneTravelLengthSync(question)
  const { value: travels, updateValue } =
    useSpecialQuestionStorage<AirplaneTravels>({
      question,
      schema: AirplaneTravelsStorageSchema,
      getFallback: () => [],
    })

  const debouncedSyncTravels = useDebounce(
    syncTravels,
    AIRPLANE_TRAVEL_SYNC_DEBOUNCE_MS
  )

  useEffect(() => () => debouncedSyncTravels.flush(), [debouncedSyncTravels])

  const handleChange = useCallback(
    (nextTravels: AirplaneTravels) => {
      updateValue(nextTravels)
      debouncedSyncTravels(nextTravels)
    },
    [debouncedSyncTravels, updateValue]
  )

  return { travels, onChange: handleChange }
}
