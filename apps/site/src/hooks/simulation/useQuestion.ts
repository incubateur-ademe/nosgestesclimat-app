'use client'

import { useSimulator } from '@/providers/simulator/SimulatorProvider'
import type { DottedName } from '@incubateur-ademe/nosgestesclimat'
import { useMemo } from 'react'

/** Committed question state and form metadata for one rule. */
export default function useQuestion(dottedName: DottedName) {
  const simulator = useSimulator()

  return useMemo(
    () => simulator.getQuestion(dottedName),
    [simulator, dottedName]
  )
}
