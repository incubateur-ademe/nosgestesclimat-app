'use client'

import type { NodeValue } from '@incubateur-ademe/nosgestesclimat'
import type { QuestionKind } from '@nosgestesclimat/simulator'
import { getDisplayValue } from '@nosgestesclimat/simulator'
import { useMemo } from 'react'

interface Props {
  value: NodeValue
  kind: QuestionKind | undefined
}

export default function useDisplayValue({ value, kind }: Props) {
  return useMemo(() => getDisplayValue({ value, kind }), [value, kind])
}
