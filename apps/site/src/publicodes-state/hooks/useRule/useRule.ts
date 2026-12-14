'use client'

import type { DottedName } from '@incubateur-ademe/nosgestesclimat'
import { getRule } from '@nosgestesclimat/simulator'
import { useMemo } from 'react'
import { useModel } from '../../providers/simulatorProvider/provider'

/** Static metadata for one rule. */
export default function useRule(dottedName: DottedName) {
  const model = useModel()

  return useMemo(() => getRule(model, dottedName), [model, dottedName])
}
