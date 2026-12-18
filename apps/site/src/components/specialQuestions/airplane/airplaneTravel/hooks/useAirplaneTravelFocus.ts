'use client'

import { useEffect, useRef } from 'react'

import type { AirplaneTravelFocusRequest } from '../types'

export function useAirplaneTravelFocus({
  focusRequest,
}: {
  focusRequest?: AirplaneTravelFocusRequest
}) {
  const firstFieldRef = useRef<HTMLInputElement>(null)
  const editButtonRef = useRef<HTMLButtonElement>(null)

  useEffect(() => {
    if (!focusRequest) return

    const target =
      focusRequest.target === 'editButton'
        ? editButtonRef.current
        : firstFieldRef.current

    target?.focus()
  }, [focusRequest])

  return { firstFieldRef, editButtonRef }
}
