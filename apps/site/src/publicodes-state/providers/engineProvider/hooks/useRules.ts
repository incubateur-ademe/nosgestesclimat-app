import type { Engine } from '@/publicodes-state/types'
import type { DottedName } from '@incubateur-ademe/nosgestesclimat'
import { getRules } from '@nosgestesclimat/simulator/getRules'
import { useMemo } from 'react'

interface Props {
  engine?: Engine
  root: DottedName
}

export function useRules({ engine, root }: Props) {
  return useMemo(() => getRules({ engine, root }), [engine, root])
}
