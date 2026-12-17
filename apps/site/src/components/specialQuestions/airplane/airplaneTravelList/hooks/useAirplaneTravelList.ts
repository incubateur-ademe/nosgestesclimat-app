'use client'

import { useState } from 'react'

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

const createTravelId = (travels: AirplaneTravel[]) => {
  const existingIds = new Set(travels.map((travel) => travel.id))
  let index = travels.length

  while (existingIds.has(`travel-${index}`)) {
    index += 1
  }

  return `travel-${index}`
}

interface UseAirplaneTravelListOptions {
  initialTravels?: AirplaneTravel[]
  onChange?: (travels: AirplaneTravel[]) => void
}

export function useAirplaneTravelList({
  initialTravels,
  onChange,
}: UseAirplaneTravelListOptions = {}) {
  const [state, setState] = useState<AirplaneTravelListState>(() => {
    const travels =
      initialTravels && initialTravels.length > 0
        ? initialTravels
        : [createEmptyAirplaneTravel('travel-0')]

    return {
      travels,
      modes: Object.fromEntries(
        travels.map((travel) => [
          travel.id,
          getAirplaneTravelViewMode('minified', travel),
        ])
      ),
      focusTravelId: null,
    }
  })

  const commit = (
    nextTravels: AirplaneTravel[],
    nextModes: Record<string, AirplaneTravelMode>,
    nextFocusTravelId?: string | null
  ) => {
    setState((previousState) => ({
      travels: nextTravels,
      modes: nextModes,
      focusTravelId:
        nextFocusTravelId === undefined
          ? previousState.focusTravelId
          : nextFocusTravelId,
    }))
    onChange?.(nextTravels)
  }

  const changeTravel = (nextTravel: AirplaneTravel) => {
    const nextTravels = state.travels.map((travel) =>
      travel.id === nextTravel.id ? nextTravel : travel
    )

    commit(nextTravels, state.modes)
  }

  const changeMode = (id: string, mode: AirplaneTravelMode) => {
    setState((previousState) => {
      const travel = previousState.travels.find((travel) => travel.id === id)
      const currentViewMode = travel
        ? getAirplaneTravelViewMode(previousState.modes[id] ?? 'edit', travel)
        : null

      let focusTravelId = previousState.focusTravelId
      if (mode === 'edit' && currentViewMode === 'minified') {
        focusTravelId = id
      } else if (mode === 'minified' && focusTravelId === id) {
        focusTravelId = null
      }

      return {
        ...previousState,
        modes: { ...previousState.modes, [id]: mode },
        focusTravelId,
      }
    })
  }

  const consumeFocus = (id: string) => {
    setState((previousState) =>
      previousState.focusTravelId === id
        ? { ...previousState, focusTravelId: null }
        : previousState
    )
  }

  const canAddTravel =
    state.travels.length > 0 && state.travels.every(isAirplaneTravelComplete)

  const addTravel = () => {
    if (!canAddTravel) return

    const newTravel = createEmptyAirplaneTravel(createTravelId(state.travels))
    const nextTravels = [...state.travels, newTravel]
    const nextModes = {
      ...Object.fromEntries(
        state.travels.map((travel) => [travel.id, 'minified' as const])
      ),
      [newTravel.id]: 'edit' as const,
    }

    commit(nextTravels, nextModes, newTravel.id)
  }

  const removeTravel = (id: string) => {
    if (state.travels.length <= 1) return

    const nextTravels = state.travels.filter((travel) => travel.id !== id)
    const nextModes = { ...state.modes }

    delete nextModes[id]

    commit(
      nextTravels,
      nextModes,
      state.focusTravelId === id ? null : undefined
    )
  }

  return {
    travels: state.travels,
    modes: state.modes,
    focusTravelId: state.focusTravelId,
    canAddTravel,
    addTravel,
    changeTravel,
    changeMode,
    consumeFocus,
    removeTravel,
  }
}
