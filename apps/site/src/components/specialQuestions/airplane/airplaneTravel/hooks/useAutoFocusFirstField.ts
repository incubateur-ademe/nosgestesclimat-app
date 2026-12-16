import { useEffect, type RefObject } from 'react'
import type { AirplaneTravelMode } from '../types'

export function useAutoFocusFirstField({
  viewMode,
  sectionRef,
}: {
  viewMode: AirplaneTravelMode
  sectionRef: RefObject<HTMLElement | null>
}) {
  useEffect(() => {
    if (viewMode !== 'edit') return

    sectionRef.current
      ?.querySelector<HTMLInputElement>('input[role="combobox"]')
      ?.focus()
  }, [viewMode, sectionRef])
}
