import type { AirportOption } from '@/design-system/inputs/airportComboBox/useAirportComboBox'
import { safeLocalStorage } from '@/utils/browser/safeLocalStorage'
import type { DottedName } from '@incubateur-ademe/nosgestesclimat'

import type {
  AirplaneTravelData,
  AirplaneTravels,
  AirplaneTravelType,
} from '../airplaneTravel/types'

export const getAirplaneTravelStorageKey = (
  simulationId: string,
  question: DottedName
): string => `${simulationId}::${question}`

const isAirportOption = (value: unknown): value is AirportOption => {
  if (!value || typeof value !== 'object') return false

  const airport = value as Record<string, unknown>

  return (
    typeof airport.iata === 'string' &&
    typeof airport.airport === 'string' &&
    typeof airport.city === 'string' &&
    typeof airport.country_code === 'string' &&
    typeof airport.latitude === 'number' &&
    Number.isFinite(airport.latitude) &&
    typeof airport.longitude === 'number' &&
    Number.isFinite(airport.longitude)
  )
}

const isAirplaneTravelType = (value: unknown): value is AirplaneTravelType =>
  value === 'roundTrip' || value === 'oneWay'

const isAirplaneTravelData = (value: unknown): value is AirplaneTravelData => {
  if (!value || typeof value !== 'object') return false

  const travel = value as Record<string, unknown>

  return (
    typeof travel.id === 'string' &&
    isAirplaneTravelType(travel.type) &&
    typeof travel.count === 'number' &&
    Number.isInteger(travel.count) &&
    travel.count >= 1 &&
    (travel.departure === null || isAirportOption(travel.departure)) &&
    (travel.destination === null || isAirportOption(travel.destination))
  )
}

const parseStoredTravels = (stored: string | null): AirplaneTravels => {
  if (!stored) return []

  try {
    const parsed: unknown = JSON.parse(stored)
    return Array.isArray(parsed) ? parsed.filter(isAirplaneTravelData) : []
  } catch {
    return []
  }
}

export const readStoredTravels = (key: string | undefined): AirplaneTravels =>
  key ? parseStoredTravels(safeLocalStorage.getItem(key)) : []

export const hasStoredTravels = (key: string | undefined): boolean =>
  readStoredTravels(key).length > 0

export const writeStoredTravels = (
  key: string | undefined,
  travels: AirplaneTravels
): void => {
  if (!key) return
  safeLocalStorage.setItem(key, JSON.stringify(travels))
}

export const removeStoredTravels = (key: string | undefined): void => {
  if (!key) return
  safeLocalStorage.removeItem(key)
}
