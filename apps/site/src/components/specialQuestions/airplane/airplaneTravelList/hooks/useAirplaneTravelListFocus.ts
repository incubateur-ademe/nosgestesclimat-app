'use client'

import { useCallback, useState } from 'react'

import type {
  AirplaneTravelFocusRequest,
  AirplaneTravelFocusTarget,
} from '../../airplaneTravel/types'

export type AirplaneTravelListFocusRequest = AirplaneTravelFocusRequest & {
  travelId: string
}

export function useAirplaneTravelListFocus() {
  const [focusRequest, setFocusRequest] =
    useState<AirplaneTravelListFocusRequest | null>(null)

  const requestFocus = useCallback(
    (travelId: string, target: AirplaneTravelFocusTarget) => {
      setFocusRequest({ travelId, target })
    },
    []
  )

  return { focusRequest, requestFocus }
}
