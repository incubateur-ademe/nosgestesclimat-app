import type { Airport } from './airport.type.ts'

export type AirplaneTravelType = 'roundTrip' | 'oneWay'

export interface AirplaneTravel {
  id: string
  departure: Airport
  destination: Airport
  type: AirplaneTravelType
  count: number
}

export type PartialAirplaneTravel = Omit<
  AirplaneTravel,
  'departure' | 'destination'
> & {
  departure: Airport | null
  destination: Airport | null
}
