import type { PartialAirplaneTravel } from '@nosgestesclimat/core/features/airplane-travel/types/airplane-travel.type'

export interface AirplaneTravelListProps {
  travels: PartialAirplaneTravel[]
  onChange: (travels: PartialAirplaneTravel[]) => void
  className?: string
}
