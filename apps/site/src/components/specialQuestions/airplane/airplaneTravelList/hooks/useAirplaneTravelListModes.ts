'use client'

import { useCallback, useMemo, useState } from 'react'

import type { PartialAirplaneTravel } from '@nosgestesclimat/core/features/airplane-travel/types/airplane-travel.type'

import type { AirplaneTravelMode } from '../../airplaneTravel/types'
import {
  getInitialViewModes,
  getTravelMode,
  getTravelModes,
} from '../../helpers'
import { useAirplaneTravelListFocusContext } from '../contexts/AirplaneTravelFocusContext'

interface UseAirplaneTravelListModesOptions {
  travels: PartialAirplaneTravel[]
}

export function useAirplaneTravelListModes({
  travels,
}: UseAirplaneTravelListModesOptions) {
  const { requestFocus } = useAirplaneTravelListFocusContext()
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
