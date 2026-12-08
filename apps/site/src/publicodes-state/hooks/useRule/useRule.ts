'use client'

import { carboneMetric } from '@/constants/model/metric'
import { useSimulator } from '@/publicodes-state'
import type { DottedName } from '@incubateur-ademe/nosgestesclimat'
import { useMemo } from 'react'
import type { Metric, PublicodesValue } from '../../types'

/** Everything the form reads about one question. */
export default function useRule<T extends PublicodesValue = PublicodesValue>(
  dottedName: DottedName,
  metric: Metric = carboneMetric
) {
  const simulator = useSimulator()

  return useMemo(
    () => simulator.getQuestion<T>(dottedName, metric),
    [simulator, dottedName, metric]
  )
}
