import type { Airport } from '@/design-system/inputs/AirportComboBox'

export type AirplaneTravelMode = 'edit' | 'minified'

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

export interface AirplaneTravelRoute {
  from: string
  to: string
}

export interface AirplaneTravelProps {
  travel: AirplaneTravelData
  mode: AirplaneTravelMode
  title: string
  onChange: (travel: AirplaneTravelData) => void
  onModeChange: (mode: AirplaneTravelMode) => void
  onRemove: (id: string) => void
  className?: string
}
