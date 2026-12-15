'use client'

import { useCallback, useId, useMemo, useRef, useState } from 'react'

import {
  createEmptyAirplaneTravel,
  getAirplaneTravelViewMode,
  isAirplaneTravelComplete,
} from '../../airplaneTravel/helpers/airplaneTravelHelpers'
import type {
  AirplaneTravelData,
  AirplaneTravelMode,
} from '../../airplaneTravel/types'

interface UseAirplaneTravelListOptions {
  travels: AirplaneTravelData[]
  onChange: (travels: AirplaneTravelData[]) => void
}

export function useAirplaneTravelList({
  travels,
  onChange,
}: UseAirplaneTravelListOptions) {
  const listId = useId()
  const nextTravelIndex = useRef(1)

  const createTravelId = () => `${listId}-travel-${nextTravelIndex.current++}`

  const [fallbackTravel] = useState<AirplaneTravelData>(() =>
    createEmptyAirplaneTravel(`${listId}-travel-0`)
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
    (nextTravel: AirplaneTravelData) => {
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

    const newTravel = createEmptyAirplaneTravel(createTravelId())
    const nextTravels = [...displayTravels, newTravel]

    setModeOverrides({
      ...Object.fromEntries(
        displayTravels.map((travel) => [travel.id, 'minified' as const])
      ),
      [newTravel.id]: 'edit',
    })
    onChange(nextTravels)
    // createTravelId relies on stable refs and listId
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [canAddTravel, displayTravels, onChange])

  const removeTravel = useCallback(
    (id: string) => {
      if (displayTravels.length <= 1) return

      const nextTravels = displayTravels.filter((travel) => travel.id !== id)

      setModeOverrides((previousOverrides) => {
        const nextOverrides = { ...previousOverrides }
        delete nextOverrides[id]
        return nextOverrides
      })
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
