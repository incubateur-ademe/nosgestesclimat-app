import { safeLocalStorage } from '@/utils/browser/safeLocalStorage'
import type { DottedName } from '@incubateur-ademe/nosgestesclimat'
import * as v from 'valibot'

import {
  AirplaneTravelDataSchema,
  type AirplaneTravels,
} from '../airplaneTravel/types'

export const getAirplaneTravelStorageKey = (
  simulationId: string,
  question: DottedName
): string => `${simulationId}::${question}`

const parseStoredTravels = (stored: string | null): AirplaneTravels => {
  if (!stored) return []

  try {
    const parsed: unknown = JSON.parse(stored)
    return Array.isArray(parsed)
      ? parsed.filter((travel) => v.is(AirplaneTravelDataSchema, travel))
      : []
  } catch {
    return []
  }
}

export const readStoredTravels = (key: string | undefined): AirplaneTravels =>
  key ? parseStoredTravels(safeLocalStorage.getItem(key)) : []

export const writeStoredTravels = (
  key: string | undefined,
  travels: AirplaneTravels
): void => {
  if (!key) return
  safeLocalStorage.setItem(key, JSON.stringify(travels))
}
