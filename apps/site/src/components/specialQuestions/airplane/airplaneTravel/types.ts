import type { AirplaneTravel } from '@nosgestesclimat/core/features/airplane-travel/types/airplane-travel.type'
import * as v from 'valibot'

export type {
  AirplaneTravelType,
  CompleteAirplaneTravel,
} from '@nosgestesclimat/core/features/airplane-travel/types/airplane-travel.type'

export type AirplaneTravelMode = 'edit' | 'minified'

export type AirplaneTravelData = AirplaneTravel

export const AirplaneTravelTypeSchema = v.picklist(['roundTrip', 'oneWay'])

export const AirportSchema = v.object({
  iata: v.string(),
  airport: v.string(),
  city: v.string(),
  country_code: v.string(),
  city_code: v.optional(v.string()),
  latitude: v.pipe(v.number(), v.finite()),
  longitude: v.pipe(v.number(), v.finite()),
})

export const AirplaneTravelDataSchema = v.object({
  id: v.string(),
  departure: v.nullable(AirportSchema),
  destination: v.nullable(AirportSchema),
  type: AirplaneTravelTypeSchema,
  count: v.pipe(v.number(), v.integer(), v.minValue(1)),
})

export type AirplaneTravels = AirplaneTravelData[]

export interface AirplaneTravelRoute {
  from: string
  to: string
}

export interface AirplaneTravelProps {
  travel: AirplaneTravel
  mode: AirplaneTravelMode
  title: string
  onChange: (travel: AirplaneTravel) => void
  onModeChange: (mode: AirplaneTravelMode) => void
  onRemove?: (id: string) => void
  className?: string
}
