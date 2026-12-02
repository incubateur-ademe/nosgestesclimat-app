'use client'

import useEngine from '@/publicodes-state/hooks/useEngine/useEngine'
import type { NGCRuleNode } from '@incubateur-ademe/nosgestesclimat'
import getChoices from '@nosgestesclimat/simulator/getChoices'
import type { QuestionKind } from '@nosgestesclimat/simulator/getQuestionKind'
import { useMemo } from 'react'
interface Props {
  rule: NGCRuleNode | undefined
  kind: QuestionKind | undefined
}

export default function useChoices({ rule, kind }: Props) {
  const { safeEvaluate, engine } = useEngine()
  return useMemo(
    () => getChoices({ rule, kind, engine, safeEvaluate }),
    [rule, kind, engine, safeEvaluate]
  )
}
