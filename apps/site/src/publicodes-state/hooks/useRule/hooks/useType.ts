'use client'

import type { DottedName, NGCRuleNode } from '@incubateur-ademe/nosgestesclimat'
import getType from '@nosgestesclimat/simulator/getType'
import type { EvaluatedNode } from 'publicodes'
import { useMemo } from 'react'

interface Props {
  dottedName: DottedName
  rule: NGCRuleNode | undefined
  evaluation: EvaluatedNode | null
}

export default function useType({ dottedName, rule, evaluation }: Props) {
  const type = useMemo<
    | 'notQuestion'
    | 'numberMosaic'
    | 'selectMosaic'
    | 'choices'
    | 'boolean'
    | 'number'
    | undefined
  >(() => {
    return getType({ dottedName, rule, evaluation })
  }, [dottedName, rule, evaluation])

  return { type, getType }
}
