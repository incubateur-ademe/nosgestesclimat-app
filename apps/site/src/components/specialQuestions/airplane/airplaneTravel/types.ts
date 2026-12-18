import type { PartialAirplaneTravel } from '@nosgestesclimat/core/features/airplane-travel/types/airplane-travel.type'

export type {
  AirplaneTravel,
  AirplaneTravelType,
  PartialAirplaneTravel,
} from '@nosgestesclimat/core/features/airplane-travel/types/airplane-travel.type'

export type AirplaneTravelMode = 'edit' | 'minified'

export type AirplaneTravelFocusTarget = 'firstField' | 'editButton'

export interface AirplaneTravelFocusRequest {
  target: AirplaneTravelFocusTarget
}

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
  focusRequest?: AirplaneTravelFocusRequest
  className?: string
}
