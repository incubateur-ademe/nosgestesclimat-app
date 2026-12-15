import type { Airport } from '@nosgestesclimat/core/features/airports/types/airport.type'

export type AirplaneTravelMode = 'edit' | 'minified'

export type AirplaneTravelType = 'roundTrip' | 'oneWay'

export type AirplaneTravelCountPeriod = 'year' | 'threeYears'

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
  countPeriod?: AirplaneTravelCountPeriod
  onChange: (travel: AirplaneTravelData) => void
  onModeChange: (mode: AirplaneTravelMode) => void
  onRemove?: (id: string) => void
  className?: string
}
