'use client'

import { useId, useRef, useState } from 'react'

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
import type { AirplaneTravelListState } from '../types'

const createEmptyAirplaneTravel = (id: string): AirplaneTravel => ({
  id,
  departure: null,
  destination: null,
  type: DEFAULT_AIRPLANE_TRAVEL_TYPE,
  count: DEFAULT_AIRPLANE_TRAVEL_COUNT,
})

interface UseAirplaneTravelListOptions {
  initialTravels?: AirplaneTravel[]
  onChange?: (travels: AirplaneTravel[]) => void
}

export function useAirplaneTravelList({
  initialTravels,
  onChange,
}: UseAirplaneTravelListOptions = {}) {
  const listId = useId()
  const nextTravelIndex = useRef(1)

  const createTravelId = () => `${listId}-travel-${nextTravelIndex.current++}`

  const [state, setState] = useState<AirplaneTravelListState>(() => {
    const travels =
      initialTravels && initialTravels.length > 0
        ? initialTravels
        : [createEmptyAirplaneTravel(`${listId}-travel-0`)]

    return {
      travels,
      modes: Object.fromEntries(
        travels.map((travel) => [
          travel.id,
          getAirplaneTravelViewMode('minified', travel),
        ])
      ),
    }
  })

  const commit = (
    nextTravels: AirplaneTravel[],
    nextModes: Record<string, AirplaneTravelMode>
  ) => {
    setState({ travels: nextTravels, modes: nextModes })
    onChange?.(nextTravels)
  }

  const changeTravel = (nextTravel: AirplaneTravel) => {
    const nextTravels = state.travels.map((travel) =>
      travel.id === nextTravel.id ? nextTravel : travel
    )

    commit(nextTravels, state.modes)
  }

  const changeMode = (id: string, mode: AirplaneTravelMode) => {
    setState((previousState) => ({
      ...previousState,
      modes: { ...previousState.modes, [id]: mode },
    }))
  }

  const canAddTravel =
    state.travels.length > 0 && state.travels.every(isAirplaneTravelComplete)

  const addTravel = () => {
    if (!canAddTravel) return

    const newTravel = createEmptyAirplaneTravel(createTravelId())
    const nextTravels = [...state.travels, newTravel]
    const nextModes = {
      ...Object.fromEntries(
        state.travels.map((travel) => [travel.id, 'minified' as const])
      ),
      [newTravel.id]: 'edit' as const,
    }

    commit(nextTravels, nextModes)
  }

  const removeTravel = (id: string) => {
    if (state.travels.length <= 1) return

    const nextTravels = state.travels.filter((travel) => travel.id !== id)
    const nextModes = { ...state.modes }

    delete nextModes[id]

    commit(nextTravels, nextModes)
  }

  return {
    travels: state.travels,
    modes: state.modes,
    canAddTravel,
    addTravel,
    changeTravel,
    changeMode,
    removeTravel,
  }
}
