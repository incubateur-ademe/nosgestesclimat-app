import type { Airport } from '@/design-system/inputs/AirportComboBox'
import type { AirplaneTravelData } from './types'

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
