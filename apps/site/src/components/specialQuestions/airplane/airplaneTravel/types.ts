import type { AirplaneTravel } from '@nosgestesclimat/core/features/airplane-travel/types/airplane-travel.type'
import type { Airport } from '@nosgestesclimat/core/features/airplane-travel/types/airport.type'

export type {
  AirplaneTravel,
  AirplaneTravelType,
} from '@nosgestesclimat/core/features/airplane-travel/types/airplane-travel.type'

export type PartialAirplaneTravel = Omit<
  AirplaneTravel,
  'departure' | 'destination'
> & {
  departure: Airport | null
  destination: Airport | null
}

export type AirplaneTravelMode = 'edit' | 'minified'

export type AirplaneTravels = PartialAirplaneTravel[]

export interface AirplaneTravelRoute {
  from: string
  to: string
}

export interface AirplaneTravelProps {
  travel: PartialAirplaneTravel
  mode: AirplaneTravelMode
  title: string
  onChange: (travel: PartialAirplaneTravel) => void
  onModeChange: (mode: AirplaneTravelMode) => void
  onRemove?: (id: string) => void
  shouldFocus?: boolean
  onFocusConsumed?: () => void
  className?: string
}
