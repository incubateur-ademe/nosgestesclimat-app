'use client'

import _logger from '@/logger/logger.browser'
import type { Situation } from '@/publicodes-state/types'
import { isServerSide } from '@/utils/nextjs/isServerSide'
import type { DottedName, NGCRules } from '@incubateur-ademe/nosgestesclimat'
import { createSimulator, type Simulator } from '@nosgestesclimat/simulator'
import { useMemo } from 'react'

const logger = _logger.child({ scope: 'site.engine.simulator' })

export function useSimulator(
  rules: Partial<NGCRules>,
  situation: Situation,
  root: DottedName
): Simulator | undefined {
  return useMemo(
    () =>
      isServerSide()
        ? undefined
        : createSimulator({ rules, situation, root, logger }),
    // The situation seeds a rebuild; it is not what triggers one.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [rules, root]
  )
}
