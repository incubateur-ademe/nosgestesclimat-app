import * as v from 'valibot'

export type AirplaneTravelMode = 'edit' | 'minified'

export const AirplaneTravelTypeSchema = v.picklist(['roundTrip', 'oneWay'])

export type AirplaneTravelType = v.InferOutput<typeof AirplaneTravelTypeSchema>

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

export type AirplaneTravelData = v.InferOutput<typeof AirplaneTravelDataSchema>

export interface CompleteAirplaneTravel extends AirplaneTravelData {
  departure: Exclude<AirplaneTravelData['departure'], null>
  destination: Exclude<AirplaneTravelData['destination'], null>
}

export type AirplaneTravels = AirplaneTravelData[]

export interface AirplaneTravelRoute {
  from: string
  to: string
}

export interface AirplaneTravelLabelOption {
  value: AirplaneTravelType
  label: string
}

export interface AirplaneTravelLabels {
  departure: string
  destination: string
  tripType: string
  count: string
  incrementCount: string
  decrementCount: string
  edit: string
  remove: string
  direction: string
  typeOptions: AirplaneTravelLabelOption[]
}

export interface AirplaneTravelProps {
  travel: AirplaneTravelData
  mode: AirplaneTravelMode
  title: string
  onChange: (travel: AirplaneTravelData) => void
  onModeChange: (mode: AirplaneTravelMode) => void
  onRemove?: (id: string) => void
  className?: string
}
