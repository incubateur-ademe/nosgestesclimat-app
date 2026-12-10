import type { AirportOption } from '@/design-system/inputs/airportComboBox/useAirportComboBox'

export type AirplaneTravelMode = 'edit' | 'minified'

export type AirplaneTravelType = 'roundTrip' | 'oneWay'

export interface AirplaneTravelData {
  id: string
  departure: AirportOption | null
  destination: AirportOption | null
  type: AirplaneTravelType
  count: number
}

export interface CompleteAirplaneTravel extends AirplaneTravelData {
  departure: AirportOption
  destination: AirportOption
}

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
  headingLevel?: 2 | 3 | 4 | 5 | 6
  onChange: (travel: AirplaneTravelData) => void
  onModeChange: (mode: AirplaneTravelMode) => void
  onRemove: (id: string) => void
  className?: string
}
