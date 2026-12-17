'use client'

import { useCallback, useMemo, useState } from 'react'

import {
  DEFAULT_AIRPLANE_TRAVEL_COUNT,
  DEFAULT_AIRPLANE_TRAVEL_TYPE,
} from '@nosgestesclimat/core/features/airplane-travel/constants/airplane-travel'
import { isAirplaneTravelComplete } from '@nosgestesclimat/core/features/airplane-travel/helpers/is-airplane-travel-complete'
import type { PartialAirplaneTravel } from '@nosgestesclimat/core/features/airplane-travel/types/airplane-travel.type'

import { getAirplaneTravelViewMode } from '../../airplaneTravel/hooks/useAirplaneTravel'
import type { AirplaneTravelMode } from '../../airplaneTravel/types'

const createEmptyAirplaneTravel = (id: string): PartialAirplaneTravel => ({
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

interface UseAirplaneTravelListOptions {
  travels: PartialAirplaneTravel[]
  onChange: (travels: PartialAirplaneTravel[]) => void
}

export function useAirplaneTravelList({
  travels,
  onChange,
}: UseAirplaneTravelListOptions) {
  const travelsDisplayed = useMemo(
    () =>
      travels.length > 0 ? travels : [createEmptyAirplaneTravel('travel-0')],
    [travels]
  )

  const [modeOverrides, setModeOverrides] = useState<
    Record<string, AirplaneTravelMode>
  >({})

  const modes = useMemo(
    () =>
      Object.fromEntries(
        travelsDisplayed.map((travel) => [
          travel.id,
          // Force edit mode if only one item
          travelsDisplayed.length === 1
            ? 'edit'
            : (modeOverrides[travel.id] ??
              getAirplaneTravelViewMode('minified', travel)),
        ])
      ),
    [travelsDisplayed, modeOverrides]
  )

  const [focusTravelId, setFocusTravelId] = useState<string | null>(null)

  const changeTravel = useCallback(
    (nextTravel: PartialAirplaneTravel) => {
      onChange(
        travelsDisplayed.map((travel) =>
          travel.id === nextTravel.id ? nextTravel : travel
        )
      )
    },
    [travelsDisplayed, onChange]
  )

  const changeMode = useCallback(
    (id: string, mode: AirplaneTravelMode) => {
      const travel = travelsDisplayed.find((travel) => travel.id === id)
      const currentViewMode = travel
        ? getAirplaneTravelViewMode(modes[travel.id] ?? 'edit', travel)
        : null

      setModeOverrides((previousOverrides) => ({
        ...previousOverrides,
        [id]: mode,
      }))

      if (mode === 'edit' && currentViewMode === 'minified') {
        setFocusTravelId(id)
      } else if (mode === 'minified') {
        setFocusTravelId((previousFocusTravelId) =>
          previousFocusTravelId === id ? null : previousFocusTravelId
        )
      }
    },
    [travelsDisplayed, modes]
  )

  const consumeFocus = useCallback((id: string) => {
    setFocusTravelId((previousFocusTravelId) =>
      previousFocusTravelId === id ? null : previousFocusTravelId
    )
  }, [])

  const canAddTravel =
    travelsDisplayed.length > 0 &&
    travelsDisplayed.every(isAirplaneTravelComplete)

  const addTravel = useCallback(() => {
    if (!canAddTravel) return

    const newTravel = createEmptyAirplaneTravel(
      createTravelId(travelsDisplayed)
    )
    const nextTravels = [...travelsDisplayed, newTravel]

    setModeOverrides({ [newTravel.id]: 'edit' })
    setFocusTravelId(newTravel.id)
    onChange(nextTravels)
  }, [canAddTravel, travelsDisplayed, onChange])

  const removeTravel = useCallback(
    (id: string) => {
      if (travelsDisplayed.length <= 1) return

      const nextTravels = travelsDisplayed.filter((travel) => travel.id !== id)

      setFocusTravelId((previousFocusTravelId) =>
        previousFocusTravelId === id ? null : previousFocusTravelId
      )
      onChange(nextTravels)
    },
    [travelsDisplayed, onChange]
  )

  return {
    travels: travelsDisplayed,
    modes,
    focusTravelId,
    canAddTravel,
    addTravel,
    changeTravel,
    changeMode,
    consumeFocus,
    removeTravel,
  }
}
