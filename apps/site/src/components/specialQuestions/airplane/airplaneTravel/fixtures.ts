import {
  DEFAULT_AIRPLANE_TRAVEL_COUNT,
  DEFAULT_AIRPLANE_TRAVEL_TYPE,
} from '@nosgestesclimat/core/features/airplane-travel/constants/airplane-travel'
import type { AirplaneTravel } from '@nosgestesclimat/core/features/airplane-travel/types/airplane-travel.type'
import type { Airport } from '@nosgestesclimat/core/features/airports/types/airport.type'

export const CDG: Airport = {
  iata: 'CDG',
  airport: 'Paris Charles de Gaulle Airport',
}

export const BCN: Airport = {
  iata: 'BCN',
  airport: 'Barcelona El Prat Airport',
}

export const LHR: AirportOption = {
  iata: 'LHR',
  airport: 'London Heathrow Airport',
  city: 'London',
  country_code: 'GB',
}

export const createAirplaneTravel = (
  overrides: Partial<AirplaneTravel> = {}
): AirplaneTravel => ({
  id: 'travel-1',
  departure: null,
  destination: null,
  type: DEFAULT_AIRPLANE_TRAVEL_TYPE,
  count: DEFAULT_AIRPLANE_TRAVEL_COUNT,
  ...overrides,
})

export const EMPTY_TRAVEL: AirplaneTravel = createAirplaneTravel()

export const COMPLETE_TRAVEL: AirplaneTravel = createAirplaneTravel({
  departure: CDG,
  destination: BCN,
})
