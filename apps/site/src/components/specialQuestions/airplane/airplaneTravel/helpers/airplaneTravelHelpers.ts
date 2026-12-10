import type { AirportOption } from '@/design-system/inputs/airportComboBox/useAirportComboBox'

import type {
  AirplaneTravelData,
  AirplaneTravelMode,
  AirplaneTravelRoute,
  AirplaneTravelType,
  CompleteAirplaneTravel,
} from '../types'

export const DEFAULT_AIRPLANE_TRAVEL_TYPE: AirplaneTravelType = 'roundTrip'

export const MIN_AIRPLANE_TRAVEL_COUNT = 1

export const DEFAULT_AIRPLANE_TRAVEL_COUNT = MIN_AIRPLANE_TRAVEL_COUNT

export interface AirplaneTravelTypeOptionConfig {
  value: AirplaneTravelType
  labelKey: string
  fallbackLabel: string
}

export const AIRPLANE_TRAVEL_TYPE_OPTIONS: readonly AirplaneTravelTypeOptionConfig[] =
  [
    {
      value: 'roundTrip',
      labelKey: 'airplaneTravel.type.roundTrip',
      fallbackLabel: 'Aller retour',
    },
    {
      value: 'oneWay',
      labelKey: 'airplaneTravel.type.oneWay',
      fallbackLabel: 'Aller simple',
    },
  ]

const TRIP_TYPE_LABEL_KEYS: Record<AirplaneTravelType, string> = {
  roundTrip: 'airplaneTravel.type.roundTripSummary',
  oneWay: 'airplaneTravel.type.oneWaySummary',
}

export const getAirportDisplayName = (airport: AirportOption): string =>
  airport.airport.replace(/\s+Airport$/i, '')

export const isAirplaneTravelComplete = (
  travel: AirplaneTravelData
): travel is CompleteAirplaneTravel =>
  travel.departure !== null && travel.destination !== null

export const getAirplaneTravelViewMode = (
  mode: AirplaneTravelMode,
  travel: AirplaneTravelData
): AirplaneTravelMode =>
  mode === 'minified' && isAirplaneTravelComplete(travel) ? 'minified' : 'edit'

export const getAirplaneTravelRoute = (
  travel: CompleteAirplaneTravel
): AirplaneTravelRoute => ({
  from: getAirportDisplayName(travel.departure),
  to: getAirportDisplayName(travel.destination),
})

export const normalizeAirplaneTravelCount = (value: number | ''): number => {
  if (value === '') return MIN_AIRPLANE_TRAVEL_COUNT
  if (!Number.isFinite(value)) return MIN_AIRPLANE_TRAVEL_COUNT

  return Math.max(MIN_AIRPLANE_TRAVEL_COUNT, Math.trunc(value))
}

export const getTripTypeLabelKey = (type: AirplaneTravelType): string =>
  TRIP_TYPE_LABEL_KEYS[type]
