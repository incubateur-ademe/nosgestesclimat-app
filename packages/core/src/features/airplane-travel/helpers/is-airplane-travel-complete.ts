import type {
  AirplaneTravel,
  PartialAirplaneTravel,
} from '../types/airplane-travel.type.ts'

export const isAirplaneTravelComplete = (
  travel: PartialAirplaneTravel
): travel is AirplaneTravel =>
  travel.departure !== null && travel.destination !== null
