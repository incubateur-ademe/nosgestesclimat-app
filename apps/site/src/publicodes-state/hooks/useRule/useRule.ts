'use client'

import { carboneMetric } from '@/constants/model/metric'
import { useSimulator } from '@/publicodes-state'
import type { DottedName } from '@incubateur-ademe/nosgestesclimat'
import { getRuleProjection } from '@nosgestesclimat/simulator'
import { useMemo } from 'react'
import type { Metric, PublicodesValue } from '../../types'
import {
  EMPTY_FOLDED_STEPS,
  EMPTY_SITUATION,
  useOptionalSimulation,
} from '../useCurrentSimulation/useCurrentSimulation'

/** Everything the form reads about one rule. */
export default function useRule<T extends PublicodesValue = PublicodesValue>(
  dottedName: DottedName,
  metric: Metric = carboneMetric
) {
  const simulator = useSimulator()
  const simulation = useOptionalSimulation()
  const situation = simulation?.situation ?? EMPTY_SITUATION
  const foldedSteps = simulation?.foldedSteps ?? EMPTY_FOLDED_STEPS

  return useMemo(
    () =>
      getRuleProjection<T>({
        simulator: simulator,
        dottedName,
        situation,
        foldedSteps,
        metric,
      }),
    [simulator, dottedName, situation, foldedSteps, metric]
  )
}
