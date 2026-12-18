'use client'

import { useCallback, useMemo, useState } from 'react'

import type { PartialAirplaneTravel } from '@nosgestesclimat/core/features/airplane-travel/types/airplane-travel.type'

import type {
  AirplaneTravelFocusTarget,
  AirplaneTravelMode,
} from '../../airplaneTravel/types'
import {
  getInitialViewModes,
  getTravelMode,
  getTravelModes,
} from '../../helpers'

interface UseAirplaneTravelListModesOptions {
  travels: PartialAirplaneTravel[]
  requestFocus: (travelId: string, target: AirplaneTravelFocusTarget) => void
}

export function useAirplaneTravelListModes({
  travels,
  requestFocus,
}: UseAirplaneTravelListModesOptions) {
  const [viewModes, setViewModes] = useState<
    Record<string, AirplaneTravelMode>
  >(() => getInitialViewModes(travels))

  const modes = useMemo(
    () => getTravelModes(travels, viewModes),
    [travels, viewModes]
  )

  const getModeForTravel = useCallback(
    (travel: PartialAirplaneTravel, travelCount = travels.length) =>
      getTravelMode(travel, travelCount, viewModes),
    [travels.length, viewModes]
  )

  const setNewTravelMode = useCallback((id: string) => {
    setViewModes({ [id]: 'edit' })
  }, [])

  const changeMode = useCallback(
    (id: string, mode: AirplaneTravelMode) => {
      const wasMinified = modes[id] === 'minified'

      setViewModes((previousViewModes) => ({
        ...previousViewModes,
        [id]: mode,
      }))

      if (mode === 'edit' && wasMinified) {
        requestFocus(id, 'firstField')
      }
    },
    [modes, requestFocus]
  )

  return { modes, changeMode, getModeForTravel, setNewTravelMode }
}
