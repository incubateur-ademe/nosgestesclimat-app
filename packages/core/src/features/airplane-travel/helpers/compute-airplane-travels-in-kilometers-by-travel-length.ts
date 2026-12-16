import type {
  AirplaneTravel,
  CompleteAirplaneTravel,
} from '../types/airplane-travel.type.ts'
import {
  AIRPLANE_TRAVEL_LONG_FLIGHT_THRESHOLD_KM,
  computeAirplaneTravelInKilometers,
  computeAirplaneTravelOneWayDistanceInKilometers,
} from './compute-airplane-travels-in-kilometers.ts'

export interface AirplaneTravelsInKilometersByTravelLength {
  shortHaulKilometers: number
  mediumLongHaulKilometers: number
}

const isAirplaneTravelComplete = (
  travel: AirplaneTravel
): travel is CompleteAirplaneTravel =>
  travel.departure !== null && travel.destination !== null

export const computeAirplaneTravelsInKilometersByTravelLength = (
  travels: AirplaneTravel[]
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
