'use client'

import {
  DEFAULT_AIRPLANE_TRAVEL_COUNT,
  DEFAULT_AIRPLANE_TRAVEL_TYPE,
} from '@nosgestesclimat/core/features/airplane-travel/constants/airplane-travel'
import { isAirplaneTravelComplete } from '@nosgestesclimat/core/features/airplane-travel/helpers/is-airplane-travel-complete'
import type { PartialAirplaneTravel } from '@nosgestesclimat/core/features/airplane-travel/types/airplane-travel.type'
import { useCallback, useMemo } from 'react'
import type {
  AirplaneTravelFocusTarget,
  AirplaneTravelMode,
} from '../../airplaneTravel/types'
import { useAirplaneTravelListFocus } from './useAirplaneTravelListFocus'
import { useAirplaneTravelListModes } from './useAirplaneTravelListModes'

interface UseAirplaneTravelListOptions {
  travels: PartialAirplaneTravel[]
  onChange: (travels: PartialAirplaneTravel[]) => void
}

export function useAirplaneTravelList({
  travels,
  onChange,
}: UseAirplaneTravelListOptions) {
  const travelsDisplayed = useMemo(
    () => getDisplayedTravels(travels),
    [travels]
  )

  const { focusRequest, requestFocus } = useAirplaneTravelListFocus()
  const { modes, changeMode, getModeForTravel, setNewTravelMode } =
    useAirplaneTravelListModes({
      travels: travelsDisplayed,
      requestFocus,
    })

  const changeTravel = useCallback(
    (nextTravel: PartialAirplaneTravel) => {
      onChange(replaceTravel(travelsDisplayed, nextTravel))
    },
    [travelsDisplayed, onChange]
  )

  const canAddTravel = useMemo(
    () => canAddAirplaneTravel(travelsDisplayed),
    [travelsDisplayed]
  )

  const addTravel = useCallback(() => {
    if (!canAddTravel) return

    const newTravel = createTravel(travelsDisplayed)

    setNewTravelMode(newTravel.id)
    requestFocus(newTravel.id, 'firstField')
    onChange([...travelsDisplayed, newTravel])
  }, [canAddTravel, travelsDisplayed, setNewTravelMode, requestFocus, onChange])

  const removeTravel = useCallback(
    (id: string) => {
      if (travelsDisplayed.length <= 1) return

      const removedIndex = travelsDisplayed.findIndex(
        (travel) => travel.id === id
      )

      if (removedIndex === -1) return

      const nextTravels = travelsDisplayed.filter((travel) => travel.id !== id)
      const neighbor = getNeighborTravel(nextTravels, removedIndex)
      const neighborMode = getModeForTravel(neighbor, nextTravels.length)

      requestFocus(neighbor.id, getFocusTarget(neighborMode))
      onChange(nextTravels)
    },
    [travelsDisplayed, getModeForTravel, requestFocus, onChange]
  )

  return {
    travels: travelsDisplayed,
    modes,
    focusRequest,
    canAddTravel,
    addTravel,
    changeTravel,
    changeMode,
    removeTravel,
  }
}

export const createEmptyAirplaneTravel = (
  id: string
): PartialAirplaneTravel => ({
  id,
  departure: null,
  destination: null,
  type: DEFAULT_AIRPLANE_TRAVEL_TYPE,
  count: DEFAULT_AIRPLANE_TRAVEL_COUNT,
})

const createTravelId = (travels: PartialAirplaneTravel[]) => {
  const existingIds = new Set(travels.map((travel) => travel.id))
  let index = travels.length

  while (existingIds.has(`travel-${index}`)) {
    index += 1
  }

  return `travel-${index}`
}

export const createTravel = (travels: PartialAirplaneTravel[]) =>
  createEmptyAirplaneTravel(createTravelId(travels))

export const getDisplayedTravels = (travels: PartialAirplaneTravel[]) =>
  travels.length > 0 ? travels : [createEmptyAirplaneTravel('travel-0')]

export const getNeighborTravel = (
  travels: PartialAirplaneTravel[],
  removedIndex: number
) => travels[removedIndex] ?? travels[removedIndex - 1]

export const getFocusTarget = (
  mode: AirplaneTravelMode
): AirplaneTravelFocusTarget =>
  mode === 'minified' ? 'editButton' : 'firstField'

export const canAddAirplaneTravel = (travels: PartialAirplaneTravel[]) =>
  travels.length > 0 && travels.every(isAirplaneTravelComplete)

export const replaceTravel = (
  travels: PartialAirplaneTravel[],
  nextTravel: PartialAirplaneTravel
) =>
  travels.map((travel) => (travel.id === nextTravel.id ? nextTravel : travel))
