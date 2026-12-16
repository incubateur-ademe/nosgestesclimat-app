'use client'

import { useOptionalSimulationMeta } from '@/providers/SimulationMetaProvider'
import { useDebounce } from '@/utils/debounce'
import type { DottedName } from '@incubateur-ademe/nosgestesclimat'
import { useCallback, useEffect, useState } from 'react'

import type { AirplaneTravels } from '../airplaneTravel/types'
import {
  getAirplaneTravelStorageKey,
  readStoredTravels,
  writeStoredTravels,
} from './airplaneTravelStorage'
import { useAirplaneTravelLengthSync } from './useAirplaneTravelLengthSync'

export const AIRPLANE_TRAVEL_SYNC_DEBOUNCE_MS = 1000

export function useAirplaneTravelQuestion(question: DottedName) {
  const simulation = useOptionalSimulationMeta()
  const simulationId = simulation?.id
  const storageKey = simulationId
    ? getAirplaneTravelStorageKey(simulationId, question)
    : undefined

  const { syncTravels } = useAirplaneTravelLengthSync(question)
  const [travels, setTravels] = useState<AirplaneTravels>(() =>
    readStoredTravels(storageKey)
  )

  const debouncedSyncTravels = useDebounce(
    syncTravels,
    AIRPLANE_TRAVEL_SYNC_DEBOUNCE_MS
  )

  useEffect(() => () => debouncedSyncTravels.flush(), [debouncedSyncTravels])

  const handleChange = useCallback(
    (nextTravels: AirplaneTravels) => {
      setTravels(nextTravels)
      writeStoredTravels(storageKey, nextTravels)
      debouncedSyncTravels(nextTravels)
    },
    [debouncedSyncTravels, storageKey]
  )

  return { travels, onChange: handleChange }
}
