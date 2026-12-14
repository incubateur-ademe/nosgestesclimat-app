import type {
  AirplaneTravelData,
  AirplaneTravelMode,
} from '../airplaneTravel/types'

export interface AirplaneTravelListState {
  travels: AirplaneTravelData[]
  modes: Record<string, AirplaneTravelMode>
}

export interface AirplaneTravelListProps {
  initialTravels?: AirplaneTravelData[]
  onChange?: (travels: AirplaneTravelData[]) => void
  className?: string
}
