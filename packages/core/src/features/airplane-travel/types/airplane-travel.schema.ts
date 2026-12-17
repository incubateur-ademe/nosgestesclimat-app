import * as v from 'valibot'

import type { Airport } from '../../airports/types/airport.type.ts'
import type {
  AirplaneTravel,
  AirplaneTravelType,
} from './airplane-travel.type.ts'

export const AirportSchema: v.GenericSchema<Airport> = v.object({
  iata: v.string(),
  airport: v.string(),
  city: v.string(),
  country_code: v.string(),
  city_code: v.optional(v.string()),
  latitude: v.pipe(v.number(), v.finite()),
  longitude: v.pipe(v.number(), v.finite()),
})

export const AirplaneTravelTypeSchema: v.GenericSchema<AirplaneTravelType> =
  v.picklist(['roundTrip', 'oneWay'])

export const AirplaneTravelSchema: v.GenericSchema<AirplaneTravel> = v.object({
  id: v.string(),
  departure: v.nullable(AirportSchema),
  destination: v.nullable(AirportSchema),
  type: AirplaneTravelTypeSchema,
  count: v.pipe(v.number(), v.integer(), v.minValue(1)),
})
