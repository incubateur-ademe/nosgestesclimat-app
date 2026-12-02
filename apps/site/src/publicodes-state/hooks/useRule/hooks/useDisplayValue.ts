'use client'

import type { NodeValue } from '@incubateur-ademe/nosgestesclimat'
import getDisplayValue from '@nosgestesclimat/simulator/getDisplayValue'
import type { QuestionKind } from '@nosgestesclimat/simulator/getQuestionKind'
import { useMemo } from 'react'

interface Props {
  value: NodeValue
  kind: QuestionKind | undefined
}

export default function useDisplayValue({ value, kind }: Props) {
  return useMemo(() => getDisplayValue({ value, kind }), [value, kind])
}
