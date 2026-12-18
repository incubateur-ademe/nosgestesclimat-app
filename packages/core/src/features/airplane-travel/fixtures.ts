import {
  DEFAULT_AIRPLANE_TRAVEL_COUNT,
  DEFAULT_AIRPLANE_TRAVEL_TYPE,
} from './constants/airplane-travel.ts'
import type {
  AirplaneTravel,
  PartialAirplaneTravel,
} from './types/airplane-travel.type.ts'
import type { Airport } from './types/airport.type.ts'

export const CDG: Airport = {
  iata: 'CDG',
  airport: 'Paris Charles de Gaulle Airport',
  city: 'Paris',
  countryCode: 'FR',
  latitude: 49.0032,
  longitude: 2.567,
}

export const BCN: Airport = {
  iata: 'BCN',
  airport: 'Barcelona El Prat Airport',
  city: 'Barcelona',
  countryCode: 'ES',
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
  countryCode: 'XX',
  latitude: 0,
  longitude,
})

export const LHR: Airport = {
  iata: 'LHR',
  airport: 'London Heathrow Airport',
  city: 'London',
  countryCode: 'GB',
  latitude: 51.4696,
  longitude: -0.4536,
}

export const createAirplaneTravel = (
  overrides: Partial<PartialAirplaneTravel> = {}
): PartialAirplaneTravel => ({
  id: 'travel-1',
  departure: null,
  destination: null,
  type: DEFAULT_AIRPLANE_TRAVEL_TYPE,
  count: DEFAULT_AIRPLANE_TRAVEL_COUNT,
  ...overrides,
})

export const EMPTY_TRAVEL: PartialAirplaneTravel = createAirplaneTravel()

export const COMPLETE_TRAVEL: PartialAirplaneTravel = createAirplaneTravel({
  departure: CDG,
  destination: BCN,
})

export const createCompleteAirplaneTravel = (
  overrides: Partial<AirplaneTravel> = {}
): AirplaneTravel => ({
  id: 'travel-1',
  departure: CDG,
  destination: BCN,
  type: DEFAULT_AIRPLANE_TRAVEL_TYPE,
  count: DEFAULT_AIRPLANE_TRAVEL_COUNT,
  ...overrides,
})
