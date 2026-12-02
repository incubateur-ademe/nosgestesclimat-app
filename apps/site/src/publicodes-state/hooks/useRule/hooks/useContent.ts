'use client'

import type { DottedName, NGCRuleNode } from '@incubateur-ademe/nosgestesclimat'
import getRuleContent from '@nosgestesclimat/simulator/getRuleContent'
import { useMemo } from 'react'

interface Props {
  dottedName: DottedName
  rule: NGCRuleNode | undefined
}

export default function useContent({ dottedName, rule }: Props) {
  return useMemo(() => getRuleContent({ dottedName, rule }), [dottedName, rule])
}
