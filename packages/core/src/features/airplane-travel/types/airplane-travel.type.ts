import type { Airport } from '../../airports/types/airport.type.ts'

export type AirplaneTravelType = 'roundTrip' | 'oneWay'

export interface AirplaneTravelData {
  id: string
  departure: Airport | null
  destination: Airport | null
  type: AirplaneTravelType
  count: number
}

export interface CompleteAirplaneTravel extends AirplaneTravelData {
  departure: Airport
  destination: Airport
}
