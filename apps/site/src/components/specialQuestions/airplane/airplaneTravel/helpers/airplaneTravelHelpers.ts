import type { Airport } from '@nosgestesclimat/core/features/airports/types/airport.type'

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

export const createEmptyAirplaneTravel = (id: string): AirplaneTravelData => ({
  id,
  departure: null,
  destination: null,
  type: DEFAULT_AIRPLANE_TRAVEL_TYPE,
  count: DEFAULT_AIRPLANE_TRAVEL_COUNT,
})

export interface AirplaneTravelTypeOptionConfig {
  value: AirplaneTravelType
  labelKey: string
  fallbackLabel: string
  summaryLabelKey: string
  summaryFallbackLabel: string
}

export const AIRPLANE_TRAVEL_TYPE_OPTIONS: Record<
  AirplaneTravelType,
  AirplaneTravelTypeOptionConfig
> = {
  roundTrip: {
    value: 'roundTrip',
    labelKey: 'airplaneTravel.type.roundTrip',
    fallbackLabel: 'Aller retour',
    summaryLabelKey: 'airplaneTravel.type.roundTripSummary',
    summaryFallbackLabel: 'Aller-retour',
  },
  oneWay: {
    value: 'oneWay',
    labelKey: 'airplaneTravel.type.oneWay',
    fallbackLabel: 'Aller simple',
    summaryLabelKey: 'airplaneTravel.type.oneWaySummary',
    summaryFallbackLabel: 'Aller simple',
  },
}

export const getAirportDisplayName = (airport: Airport): string =>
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

export const normalizeAirplaneTravelCount = (value: number): number => {
  if (!Number.isFinite(value)) return MIN_AIRPLANE_TRAVEL_COUNT

  return Math.max(MIN_AIRPLANE_TRAVEL_COUNT, Math.trunc(value))
}
