'use client'

import { useOptionalSimulation } from '@/publicodes-state'
import { useDebounce } from '@/utils/debounce'
import type { DottedName } from '@incubateur-ademe/nosgestesclimat'
import { useCallback, useEffect, useRef, useState } from 'react'

import type { AirplaneTravels } from '../airplaneTravel/types'
import {
  getAirplaneTravelStorageKey,
  hasStoredTravels,
  readStoredTravels,
  removeStoredTravels,
  writeStoredTravels,
} from './airplaneTravelStorage'
import { getOtherAirplaneTravelQuestion } from './constants'
import { useAirplaneTravelLengthSync } from './useAirplaneTravelLengthSync'

export const AIRPLANE_TRAVEL_SYNC_DEBOUNCE_MS = 1000

export function useAirplaneTravelQuestion(question: DottedName) {
  const simulation = useOptionalSimulation()
  const simulationId = simulation?.id
  const storageKey = simulationId
    ? getAirplaneTravelStorageKey(simulationId, question)
    : undefined
  const otherQuestion = getOtherAirplaneTravelQuestion(question)
  const otherStorageKey = simulationId
    ? getAirplaneTravelStorageKey(simulationId, otherQuestion)
    : undefined

  const { syncTravels, clearQuestion } = useAirplaneTravelLengthSync(question)
  const [travels, setTravels] = useState<AirplaneTravels>(() =>
    readStoredTravels(storageKey)
  )
  const previousStorageKeyRef = useRef(storageKey)

  const debouncedSyncTravels = useDebounce(
    syncTravels,
    AIRPLANE_TRAVEL_SYNC_DEBOUNCE_MS
  )

  useEffect(() => {
    if (previousStorageKeyRef.current === storageKey) return

    previousStorageKeyRef.current = storageKey
    debouncedSyncTravels.cancel()
    setTravels(readStoredTravels(storageKey))
  }, [debouncedSyncTravels, storageKey])

  useEffect(() => {
    if (!storageKey || !otherStorageKey) return
    if (hasStoredTravels(storageKey)) return
    if (!hasStoredTravels(otherStorageKey)) return

    removeStoredTravels(otherStorageKey)
    clearQuestion(otherQuestion)
  }, [clearQuestion, otherQuestion, otherStorageKey, storageKey])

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
