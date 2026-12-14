'use client'

import { useSimulator } from '@/publicodes-state'
import type { DottedName } from '@incubateur-ademe/nosgestesclimat'
import { useMemo } from 'react'

/** Static metadata for one rule. */
export default function useRule(dottedName: DottedName) {
  const simulator = useSimulator()

  return useMemo(() => simulator.getRule(dottedName), [simulator, dottedName])
}
