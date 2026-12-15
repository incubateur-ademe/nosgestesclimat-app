import type { AirportOption } from '@/design-system/inputs/airportComboBox/airportHelpers'

import type { AirplaneTravelData } from './types'

export const CDG: AirportOption = {
  iata: 'CDG',
  airport: 'Paris Charles de Gaulle Airport',
  city: 'Paris',
  country_code: 'FR',
}

export const BCN: AirportOption = {
  iata: 'BCN',
  airport: 'Barcelona El Prat Airport',
  city: 'Barcelona',
  country_code: 'ES',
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
