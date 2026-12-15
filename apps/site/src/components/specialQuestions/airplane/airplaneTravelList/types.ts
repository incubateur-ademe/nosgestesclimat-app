import type {
  AirplaneTravelCountPeriod,
  AirplaneTravelData,
} from '../airplaneTravel/types'

export interface AirplaneTravelListProps {
  travels: AirplaneTravelData[]
  onChange: (travels: AirplaneTravelData[]) => void
  countPeriod?: AirplaneTravelCountPeriod
  className?: string
}
