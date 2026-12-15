import type { Airport } from '@nosgestesclimat/core/features/airports/types/airport.type'
import type { AirplaneTravelData } from './types'

export const CDG: Airport = {
  iata: 'CDG',
  airport: 'Paris Charles de Gaulle Airport',
  city: 'Paris',
  country_code: 'FR',
  latitude: 49.0032,
  longitude: 2.567,
}

export const BCN: Airport = {
  iata: 'BCN',
  airport: 'Barcelona El Prat Airport',
  city: 'Barcelona',
  country_code: 'ES',
  latitude: 41.303,
  longitude: 2.0759,
}

export const createEquatorAirport = (
  iata: string,
  longitude: number
): Airport => ({
  iata,
  airport: `Equator ${longitude}`,
  city: 'Equator',
  country_code: 'XX',
  latitude: 0,
  longitude,
})

export const LHR: Airport = {
  iata: 'LHR',
  airport: 'London Heathrow Airport',
  city: 'London',
  country_code: 'GB',
  latitude: 51.4696,
  longitude: -0.4536,
}

export const createAirplaneTravel = (
  overrides: Partial<AirplaneTravelData> = {}
): AirplaneTravelData => ({
  id: 'travel-1',
  departure: null,
  destination: null,
  type: 'roundTrip',
  count: 1,
  ...overrides,
})

export const EMPTY_TRAVEL: AirplaneTravelData = createAirplaneTravel()

export const COMPLETE_TRAVEL: AirplaneTravelData = createAirplaneTravel({
  departure: CDG,
  destination: BCN,
})
