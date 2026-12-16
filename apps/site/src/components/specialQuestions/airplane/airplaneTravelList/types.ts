import type { AirplaneTravel } from '@nosgestesclimat/core/features/airplane-travel/types/airplane-travel.type'

export interface AirplaneTravelListProps {
  travels: AirplaneTravel[]
  onChange: (travels: AirplaneTravel[]) => void
  className?: string
}
