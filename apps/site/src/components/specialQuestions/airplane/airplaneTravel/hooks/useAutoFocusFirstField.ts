import { useEffect, type RefObject } from 'react'

export function useAutoFocusFirstField({
  shouldFocus,
  sectionRef,
  onFocusConsumed,
}: {
  shouldFocus: boolean
  sectionRef: RefObject<HTMLElement | null>
  onFocusConsumed?: () => void
}) {
  useEffect(() => {
    if (!shouldFocus) return

    sectionRef.current
      ?.querySelector<HTMLInputElement>('input[role="combobox"]')
      ?.focus()

    onFocusConsumed?.()
  }, [shouldFocus, sectionRef, onFocusConsumed])
}
