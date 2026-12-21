'use client'

import type { PropsWithChildren } from 'react'
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react'

import { invariant } from '@nosgestesclimat/core/lib/invariant'
import type { AirplaneTravelFocusTarget } from '../../airplaneTravel/types'

export interface AirplaneTravelFocusRequest {
  travelId: string
  target: AirplaneTravelFocusTarget
}

interface AirplaneTravelFocusContextValue {
  focusRequest: AirplaneTravelFocusRequest | null
  requestFocus: (travelId: string, target: AirplaneTravelFocusTarget) => void
}

const AirplaneTravelFocusContext = createContext<
  AirplaneTravelFocusContextValue | undefined
>(undefined)

export function AirplaneTravelFocusProvider({ children }: PropsWithChildren) {
  const [focusRequest, setFocusRequest] =
    useState<AirplaneTravelFocusRequest | null>(null)

  const requestFocus = useCallback(
    (travelId: string, target: AirplaneTravelFocusTarget) => {
      setFocusRequest({ travelId, target })
    },
    []
  )

  const value = useMemo(
    () => ({ focusRequest, requestFocus }),
    [focusRequest, requestFocus]
  )

  return (
    <AirplaneTravelFocusContext.Provider value={value}>
      {children}
    </AirplaneTravelFocusContext.Provider>
  )
}

export function useAirplaneTravelListFocusContext() {
  const context = useContext(AirplaneTravelFocusContext)

  invariant(
    !!context,
    'useAirplaneTravelListFocusContext must be used within an AirplaneTravelFocusProvider'
  )

  return context
}

export function useAirplaneTravelFocus(travelId: string) {
  const context = useContext(AirplaneTravelFocusContext)
  const firstFieldRef = useRef<HTMLInputElement>(null)
  const editButtonRef = useRef<HTMLButtonElement>(null)
  const focusRequest = context?.focusRequest

  useEffect(() => {
    if (focusRequest?.travelId !== travelId) return

    const target =
      focusRequest.target === 'editButton'
        ? editButtonRef.current
        : firstFieldRef.current

    target?.focus()
  }, [focusRequest, travelId])

  return { firstFieldRef, editButtonRef }
}
