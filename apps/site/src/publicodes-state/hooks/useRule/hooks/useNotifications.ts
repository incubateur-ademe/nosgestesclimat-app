'use client'

import type { SafeEvaluate, Situation } from '@/publicodes-state/types'
import type { DottedName } from '@incubateur-ademe/nosgestesclimat'
import getNotifications from '@nosgestesclimat/simulator/getNotifications'
import { useMemo } from 'react'

interface Props {
  dottedName: DottedName
  everyNotifications: DottedName[]
  safeEvaluate: SafeEvaluate
  situation: Situation
}

export default function useNotifications({
  dottedName,
  everyNotifications,
  safeEvaluate,
  situation,
}: Props) {
  return useMemo(
    () => getNotifications({ dottedName, everyNotifications, safeEvaluate }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [dottedName, everyNotifications, safeEvaluate, situation]
  )
}
