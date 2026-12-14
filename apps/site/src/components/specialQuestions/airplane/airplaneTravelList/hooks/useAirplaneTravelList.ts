'use client'

import { useId, useRef, useState } from 'react'

import type {
  AirplaneTravelData,
  AirplaneTravelMode,
} from '../../airplaneTravel/types'
import {
  areAirplaneTravelsValid,
  createAirplaneTravelListState,
  createEmptyAirplaneTravel,
} from '../helpers/airplaneTravelListHelpers'
import type { AirplaneTravelListState } from '../types'

interface UseAirplaneTravelListOptions {
  initialTravels?: AirplaneTravelData[]
  onChange?: (travels: AirplaneTravelData[]) => void
}

export function useAirplaneTravelList({
  initialTravels,
  onChange,
}: UseAirplaneTravelListOptions = {}) {
  const listId = useId()
  const nextTravelIndex = useRef(1)

  const createTravelId = () => `${listId}-travel-${nextTravelIndex.current++}`

  const [state, setState] = useState<AirplaneTravelListState>(() =>
    createAirplaneTravelListState(initialTravels, () => `${listId}-travel-0`)
  )

  const commit = (
    nextTravels: AirplaneTravelData[],
    nextModes: Record<string, AirplaneTravelMode>
  ) => {
    setState({ travels: nextTravels, modes: nextModes })
    onChange?.(nextTravels)
  }

  const changeTravel = (nextTravel: AirplaneTravelData) => {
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

  const canAddTravel = areAirplaneTravelsValid(state.travels)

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
