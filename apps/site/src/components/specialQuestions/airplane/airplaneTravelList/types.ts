import type {
  AirplaneTravelMode,
  PartialAirplaneTravel,
} from '../airplaneTravel/types'

export interface AirplaneTravelListState {
  travels: PartialAirplaneTravel[]
  modes: Record<string, AirplaneTravelMode>
}

export interface AirplaneTravelListProps {
  initialTravels?: PartialAirplaneTravel[]
  onChange?: (travels: PartialAirplaneTravel[]) => void
  className?: string
}
