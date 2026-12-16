import type { Airport } from '../../airports/types/airport.type.ts'

export type AirplaneTravelType = 'roundTrip' | 'oneWay'

export interface AirplaneTravel {
  id: string
  departure: Airport | null
  destination: Airport | null
  type: AirplaneTravelType
  count: number
}

export interface CompleteAirplaneTravel extends AirplaneTravel {
  departure: Airport
  destination: Airport
}
