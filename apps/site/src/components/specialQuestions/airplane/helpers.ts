import { isAirplaneTravelComplete } from '@nosgestesclimat/core/features/airplane-travel/helpers/is-airplane-travel-complete'
import type {
  AirplaneTravelMode,
  PartialAirplaneTravel,
} from './airplaneTravel/types'

export const getInitialViewModes = (
  travels: PartialAirplaneTravel[]
): Record<string, AirplaneTravelMode> =>
  Object.fromEntries(
    travels
      .filter((travel) => !isAirplaneTravelComplete(travel))
      .map((travel) => [travel.id, 'edit'])
  ) as Record<string, AirplaneTravelMode>

export const getTravelModes = (
  travels: PartialAirplaneTravel[],
  viewModes: Record<string, AirplaneTravelMode>
) =>
  Object.fromEntries(
    travels.map((travel) => [
      travel.id,
      getTravelMode(travel, travels.length, viewModes),
    ])
  ) as Record<string, AirplaneTravelMode>

export const getTravelMode = (
  travel: PartialAirplaneTravel,
  travelCount: number,
  viewModes: Record<string, AirplaneTravelMode>
): AirplaneTravelMode =>
  // Force edit mode if only one item
  travelCount === 1
    ? 'edit'
    : (viewModes[travel.id] ?? getAirplaneTravelViewMode('minified', travel))

export const getAirplaneTravelViewMode = (
  mode: AirplaneTravelMode,
  travel: PartialAirplaneTravel
): AirplaneTravelMode =>
  mode === 'minified' && isAirplaneTravelComplete(travel) ? 'minified' : 'edit'
