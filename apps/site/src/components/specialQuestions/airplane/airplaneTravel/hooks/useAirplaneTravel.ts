'use client'

import type {
  AirplaneTravel,
  AirplaneTravelType,
  CompleteAirplaneTravel,
} from '@nosgestesclimat/core/features/airplane-travel/types/airplane-travel.type'
import type { Airport } from '@nosgestesclimat/core/features/airports/types/airport.type'

import type { AirplaneTravelMode, AirplaneTravelRoute } from '../types'

interface UseAirplaneTravelOptions {
  travel: AirplaneTravel
  mode: AirplaneTravelMode
  onChange: (travel: AirplaneTravel) => void
  onModeChange: (mode: AirplaneTravelMode) => void
  onRemove?: (id: string) => void
}

export function useAirplaneTravel({
  travel,
  mode,
  onChange,
  onModeChange,
  onRemove,
}: UseAirplaneTravelOptions) {
  const isComplete = isAirplaneTravelComplete(travel)
  const viewMode = getAirplaneTravelViewMode(mode, travel)
  const route = isComplete ? getAirplaneTravelRoute(travel) : null

  const changeDeparture = (departure: Airport | null) => {
    onChange({ ...travel, departure })
  }

  const changeDestination = (destination: Airport | null) => {
    onChange({ ...travel, destination })
  }

  const changeType = (type: AirplaneTravelType) => {
    onChange({ ...travel, type })
  }

  const decrementCount = () => {
    onChange({ ...travel, count: travel.count - 1 })
  }

  const incrementCount = () => {
    onChange({ ...travel, count: travel.count + 1 })
  }

  const edit = () => {
    onModeChange('edit')
  }

  const remove = onRemove ? () => onRemove(travel.id) : undefined

  return {
    viewMode,
    isDisplayingAllFields: isComplete,
    route,
    changeDeparture,
    changeDestination,
    changeType,
    decrementCount,
    incrementCount,
    edit,
    remove,
  }
}

export const getAirportDisplayName = (airport: Airport): string =>
  airport.airport.replace(/\s+Airport$/i, '')

export const isAirplaneTravelComplete = (
  travel: AirplaneTravel
): travel is CompleteAirplaneTravel =>
  travel.departure !== null && travel.destination !== null

export const getAirplaneTravelViewMode = (
  mode: AirplaneTravelMode,
  travel: AirplaneTravel
): AirplaneTravelMode =>
  mode === 'minified' && isAirplaneTravelComplete(travel) ? 'minified' : 'edit'

export const getAirplaneTravelRoute = (
  travel: CompleteAirplaneTravel
): AirplaneTravelRoute => ({
  from: getAirportDisplayName(travel.departure),
  to: getAirportDisplayName(travel.destination),
})
