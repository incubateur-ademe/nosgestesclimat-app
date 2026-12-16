import type { AirplaneTravels } from '../types'
import { isAirplaneTravelComplete } from './airplaneTravelHelpers'
import {
  AIRPLANE_TRAVEL_LONG_FLIGHT_THRESHOLD_KM,
  computeAirplaneTravelInKilometers,
  computeAirplaneTravelOneWayDistanceInKilometers,
} from './computeAirplaneTravelsInKilometers'

export interface AirplaneTravelsInKilometersByTravelLength {
  shortHaulKilometers: number
  mediumLongHaulKilometers: number
}

export const computeAirplaneTravelsInKilometersByTravelLength = (
  travels: AirplaneTravels
): AirplaneTravelsInKilometersByTravelLength => {
  let shortHaulKilometers = 0
  let mediumLongHaulKilometers = 0

  travels.forEach((travel) => {
    if (!isAirplaneTravelComplete(travel)) return

    const oneWayDistance =
      computeAirplaneTravelOneWayDistanceInKilometers(travel)
    const travelKilometers = computeAirplaneTravelInKilometers(
      travel,
      oneWayDistance
    )

    if (oneWayDistance < AIRPLANE_TRAVEL_LONG_FLIGHT_THRESHOLD_KM) {
      shortHaulKilometers += travelKilometers
    } else {
      mediumLongHaulKilometers += travelKilometers
    }
  })

  return { shortHaulKilometers, mediumLongHaulKilometers }
}
