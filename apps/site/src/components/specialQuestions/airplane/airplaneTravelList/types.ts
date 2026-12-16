import type { AirplaneTravel } from '@nosgestesclimat/core/features/airplane-travel/types/airplane-travel.type'

import type { AirplaneTravelMode } from '../airplaneTravel/types'

export interface AirplaneTravelListState {
  travels: AirplaneTravel[]
  modes: Record<string, AirplaneTravelMode>
}

export interface AirplaneTravelListProps {
  initialTravels?: AirplaneTravel[]
  onChange?: (travels: AirplaneTravel[]) => void
  className?: string
}
