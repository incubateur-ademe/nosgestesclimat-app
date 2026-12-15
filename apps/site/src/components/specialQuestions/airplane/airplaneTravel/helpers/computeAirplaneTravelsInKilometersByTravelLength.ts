import type { AirplaneTravels } from '../types'
import { isAirplaneTravelComplete } from './airplaneTravelHelpers'
import {
  AIRPLANE_TRAVEL_LONG_FLIGHT_THRESHOLD_KM,
  computeAirplaneTravelOneWayDistanceInKilometers,
  computeAirplaneTravelsInKilometers,
} from './computeAirplaneTravelsInKilometers'

export interface AirplaneTravelsInKilometersByTravelLength {
  shortHaulKilometers: number
  mediumLongHaulKilometers: number
}

export const computeAirplaneTravelsInKilometersByTravelLength = (
  travels: AirplaneTravels
): AirplaneTravelsInKilometersByTravelLength => {
  const shortHaulTravels: AirplaneTravels = []
  const mediumLongHaulTravels: AirplaneTravels = []

  travels.filter(isAirplaneTravelComplete).forEach((travel) => {
    const oneWayDistance =
      computeAirplaneTravelOneWayDistanceInKilometers(travel)

    if (oneWayDistance < AIRPLANE_TRAVEL_LONG_FLIGHT_THRESHOLD_KM) {
      shortHaulTravels.push(travel)
    } else {
      mediumLongHaulTravels.push(travel)
    }
  })

  return {
    shortHaulKilometers: computeAirplaneTravelsInKilometers(shortHaulTravels),
    mediumLongHaulKilometers: computeAirplaneTravelsInKilometers(
      mediumLongHaulTravels
    ),
  }
}
