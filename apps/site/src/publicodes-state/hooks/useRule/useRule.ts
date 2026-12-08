'use client'

import { carboneMetric } from '@/constants/model/metric'
import { useSimulator } from '@/publicodes-state'
import type { DottedName } from '@incubateur-ademe/nosgestesclimat'
import { useMemo } from 'react'
import type { Metric, PublicodesValue } from '../../types'
import { useOptionalSimulation } from '../useCurrentSimulation/useCurrentSimulation'

/** Everything the form reads about one question. */
export default function useRule<T extends PublicodesValue = PublicodesValue>(
  dottedName: DottedName,
  metric: Metric = carboneMetric
) {
  const simulator = useSimulator()
  const simulation = useOptionalSimulation()
  const situation = simulation?.situation
  const foldedSteps = simulation?.foldedSteps

  return useMemo(
    () => simulator.question<T>(dottedName, metric),
    // The simulator owns the state; the mirrored references trigger re-reads.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [simulator, dottedName, metric, situation, foldedSteps]
  )
}
