import * as v from 'valibot'

import type {
  AirplaneTravelType,
  PartialAirplaneTravel,
} from './airplane-travel.type.ts'
import type { Airport } from './airport.type.ts'

export const AirportSchema: v.GenericSchema<Airport> = v.object({
  iata: v.string(),
  airport: v.string(),
  city: v.string(),
  countryCode: v.string(),
  cityCode: v.optional(v.string()),
  latitude: v.pipe(v.number(), v.finite()),
  longitude: v.pipe(v.number(), v.finite()),
})

export const AirplaneTravelTypeSchema: v.GenericSchema<AirplaneTravelType> =
  v.picklist(['roundTrip', 'oneWay'])

export const AirplaneTravelSchema: v.GenericSchema<PartialAirplaneTravel> =
  v.object({
    id: v.string(),
    departure: v.nullable(AirportSchema),
    destination: v.nullable(AirportSchema),
    type: AirplaneTravelTypeSchema,
    count: v.pipe(v.number(), v.integer(), v.minValue(1)),
  })
