'use client'

import type { DottedName, NGCRuleNode } from '@incubateur-ademe/nosgestesclimat'
import getQuestionKind from '@nosgestesclimat/simulator/getQuestionKind'
import type { EvaluatedNode } from 'publicodes'
import { useMemo } from 'react'

interface Props {
  dottedName: DottedName
  rule: NGCRuleNode | undefined
  evaluation: EvaluatedNode | null
}

export default function useType({ dottedName, rule, evaluation }: Props) {
  const type = useMemo(
    () => getQuestionKind({ dottedName, rule, evaluation }),
    [dottedName, rule, evaluation]
  )

  return { type }
}
