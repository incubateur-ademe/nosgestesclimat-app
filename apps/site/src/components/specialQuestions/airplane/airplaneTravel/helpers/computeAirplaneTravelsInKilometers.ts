import type { Airport } from '@nosgestesclimat/core/features/airports/types/airport.type'

import type { AirplaneTravels, CompleteAirplaneTravel } from '../types'
import { isAirplaneTravelComplete } from './airplaneTravelHelpers'

const EARTH_RADIUS_KM = 6371
export const AIRPLANE_TRAVEL_LONG_FLIGHT_THRESHOLD_KM = 1500
const LONG_FLIGHT_STOPOVER_FACTOR = 1.1

export const computeAirplaneTravelOneWayDistanceInKilometers = (
  travel: CompleteAirplaneTravel
): number =>
  applyStopoverFactor(
    computeOrthodromicDistanceInKilometers(travel.departure, travel.destination)
  )

export const computeAirplaneTravelsInKilometers = (
  travels: AirplaneTravels
): number =>
  travels.reduce(
    (total, travel) =>
      isAirplaneTravelComplete(travel)
        ? total + computeAirplaneTravelInKilometers(travel)
        : total,
    0
  )

export const computeAirplaneTravelInKilometers = (
  travel: CompleteAirplaneTravel,
  oneWayDistance = computeAirplaneTravelOneWayDistanceInKilometers(travel)
): number => {
  const tripMultiplier = travel.type === 'roundTrip' ? 2 : 1

  return oneWayDistance * tripMultiplier * travel.count
}

const applyStopoverFactor = (distanceInKilometers: number): number =>
  distanceInKilometers > AIRPLANE_TRAVEL_LONG_FLIGHT_THRESHOLD_KM
    ? distanceInKilometers * LONG_FLIGHT_STOPOVER_FACTOR
    : distanceInKilometers

const computeOrthodromicDistanceInKilometers = (
  from: Pick<Airport, 'latitude' | 'longitude'>,
  to: Pick<Airport, 'latitude' | 'longitude'>
): number => {
  const fromLatitude = toRadians(from.latitude)
  const toLatitude = toRadians(to.latitude)
  const deltaLatitude = toRadians(to.latitude - from.latitude)
  const deltaLongitude = toRadians(to.longitude - from.longitude)

  const a =
    Math.sin(deltaLatitude / 2) ** 2 +
    Math.cos(fromLatitude) *
      Math.cos(toLatitude) *
      Math.sin(deltaLongitude / 2) ** 2

  return (
    2 *
    EARTH_RADIUS_KM *
    Math.atan2(Math.sqrt(a), Math.sqrt(Math.max(0, 1 - a)))
  )
}

const toRadians = (degrees: number): number => (degrees * Math.PI) / 180
