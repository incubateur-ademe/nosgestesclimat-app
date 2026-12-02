'use client'

import type { NodeValue } from '@incubateur-ademe/nosgestesclimat'
import getDisplayValue from '@nosgestesclimat/simulator/getDisplayValue'
import { useMemo } from 'react'

interface Props {
  value: NodeValue
  type: string | undefined
}

export default function useDisplayValue({ value, type }: Props) {
  return useMemo(() => getDisplayValue({ value, type }), [value, type])
}
