'use client'

import { useCallback, useMemo, useState } from 'react'

import {
  DEFAULT_AIRPLANE_TRAVEL_COUNT,
  DEFAULT_AIRPLANE_TRAVEL_TYPE,
} from '@nosgestesclimat/core/features/airplane-travel/constants/airplane-travel'
import type { AirplaneTravel } from '@nosgestesclimat/core/features/airplane-travel/types/airplane-travel.type'

import {
  getAirplaneTravelViewMode,
  isAirplaneTravelComplete,
} from '../../airplaneTravel/hooks/useAirplaneTravel'
import type { AirplaneTravelMode } from '../../airplaneTravel/types'

const createEmptyAirplaneTravel = (id: string): AirplaneTravel => ({
  id,
  departure: null,
  destination: null,
  type: DEFAULT_AIRPLANE_TRAVEL_TYPE,
  count: DEFAULT_AIRPLANE_TRAVEL_COUNT,
})

interface UseAirplaneTravelListOptions {
  travels: AirplaneTravel[]
  onChange: (travels: AirplaneTravel[]) => void
}

export function useAirplaneTravelList({
  travels,
  onChange,
}: UseAirplaneTravelListOptions) {
  const [fallbackTravel] = useState<AirplaneTravel>(() =>
    createEmptyAirplaneTravel('travel-0')
  )

  const displayTravels = useMemo(
    () => (travels.length > 0 ? travels : [fallbackTravel]),
    [fallbackTravel, travels]
  )

  const [modeOverrides, setModeOverrides] = useState<
    Record<string, AirplaneTravelMode>
  >({})

  const isSingleTravel = displayTravels.length === 1

  const modes = useMemo(
    () =>
      Object.fromEntries(
        displayTravels.map((travel) => [
          travel.id,
          isSingleTravel
            ? 'edit'
            : (modeOverrides[travel.id] ??
              getAirplaneTravelViewMode('minified', travel)),
        ])
      ),
    [displayTravels, isSingleTravel, modeOverrides]
  )

  const changeTravel = useCallback(
    (nextTravel: AirplaneTravel) => {
      onChange(
        displayTravels.map((travel) =>
          travel.id === nextTravel.id ? nextTravel : travel
        )
      )
    },
    [displayTravels, onChange]
  )

  const changeMode = useCallback((id: string, mode: AirplaneTravelMode) => {
    setModeOverrides((previousOverrides) => ({
      ...previousOverrides,
      [id]: mode,
    }))
  }, [])

  const canAddTravel =
    displayTravels.length > 0 && displayTravels.every(isAirplaneTravelComplete)

  const addTravel = useCallback(() => {
    if (!canAddTravel) return

    const newTravel = createEmptyAirplaneTravel(
      `travel-${displayTravels.length}`
    )
    const nextTravels = [...displayTravels, newTravel]

    setModeOverrides({ [newTravel.id]: 'edit' })
    onChange(nextTravels)
  }, [canAddTravel, displayTravels, onChange])

  const removeTravel = useCallback(
    (id: string) => {
      if (displayTravels.length <= 1) return

      const nextTravels = displayTravels.filter((travel) => travel.id !== id)

      onChange(nextTravels)
    },
    [displayTravels, onChange]
  )

  return {
    travels: displayTravels,
    modes,
    canAddTravel,
    addTravel,
    changeTravel,
    changeMode,
    removeTravel,
  }
}
