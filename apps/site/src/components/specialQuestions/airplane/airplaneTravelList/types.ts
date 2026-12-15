import type { AirplaneTravelData } from '../airplaneTravel/types'

export interface AirplaneTravelListProps {
  travels: AirplaneTravelData[]
  onChange: (travels: AirplaneTravelData[]) => void
  className?: string
}
