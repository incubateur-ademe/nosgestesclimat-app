'use client'

import useEngine from '@/publicodes-state/hooks/useEngine/useEngine'
import type { NGCRuleNode } from '@incubateur-ademe/nosgestesclimat'
import getChoices from '@nosgestesclimat/simulator/getChoices'
import { useMemo } from 'react'
interface Props {
  rule: NGCRuleNode | undefined
  type: string | undefined
}

export default function useChoices({ rule, type }: Props) {
  const { safeEvaluate, engine } = useEngine()
  return useMemo(
    () => getChoices({ rule, type, engine, safeEvaluate }),
    [rule, type, engine, safeEvaluate]
  )
}
