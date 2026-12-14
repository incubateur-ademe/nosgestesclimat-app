import {
  DEFAULT_AIRPLANE_TRAVEL_COUNT,
  DEFAULT_AIRPLANE_TRAVEL_TYPE,
  isAirplaneTravelComplete,
} from '../../airplaneTravel/helpers/airplaneTravelHelpers'
import type {
  AirplaneTravelData,
  AirplaneTravelMode,
} from '../../airplaneTravel/types'
import type { AirplaneTravelListState } from '../types'

export const createEmptyAirplaneTravel = (id: string): AirplaneTravelData => ({
  id,
  departure: null,
  destination: null,
  type: DEFAULT_AIRPLANE_TRAVEL_TYPE,
  count: DEFAULT_AIRPLANE_TRAVEL_COUNT,
})

export const getInitialAirplaneTravelMode = (
  travel: AirplaneTravelData
): AirplaneTravelMode =>
  isAirplaneTravelComplete(travel) ? 'minified' : 'edit'

export const getAirplaneTravelModes = (
  travels: AirplaneTravelData[]
): Record<string, AirplaneTravelMode> =>
  Object.fromEntries(
    travels.map((travel) => [travel.id, getInitialAirplaneTravelMode(travel)])
  )

export const areAirplaneTravelsValid = (
  travels: AirplaneTravelData[]
): boolean => travels.length > 0 && travels.every(isAirplaneTravelComplete)

export const createAirplaneTravelListState = (
  initialTravels: AirplaneTravelData[] | undefined,
  createId: () => string
): AirplaneTravelListState => {
  const travels =
    initialTravels && initialTravels.length > 0
      ? initialTravels
      : [createEmptyAirplaneTravel(createId())]

  return { travels, modes: getAirplaneTravelModes(travels) }
}
