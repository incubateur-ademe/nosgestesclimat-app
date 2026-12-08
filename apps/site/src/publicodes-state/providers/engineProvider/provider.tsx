'use client'

import _logger from '@/logger/logger.browser'
import {
  EMPTY_SITUATION,
  useOptionalSimulation,
} from '@/publicodes-state/hooks/useCurrentSimulation/useCurrentSimulation'
import type { Situation } from '@/publicodes-state/types'
import { isServerSide } from '@/utils/nextjs/isServerSide'
import type { DottedName, NGCRules } from '@incubateur-ademe/nosgestesclimat'
import { createSimulator } from '@nosgestesclimat/simulator'
import { type PropsWithChildren, useMemo } from 'react'
import { SimulatorContext } from './context'

const logger = _logger.child({ scope: 'site.engine.simulator' })

interface Props {
  rules: Partial<NGCRules>
  root?: DottedName
  initialSituation?: Situation
}

export default function EngineProvider({
  rules,
  root = 'bilan',
  children,
  initialSituation,
}: PropsWithChildren<Props>) {
  // Mounted on routes where the user may have no simulation yet (documentation,
  // plan du site, actions with no completed test…): fall back to an empty situation.
  const situationFromUser = useOptionalSimulation()?.situation
  const foldedStepsFromUser = useOptionalSimulation()?.foldedSteps
  /**
   * The situation the engine is seeded with. Deliberately not frozen at mount:
   * the engine is rebuilt whenever the `rules` prop changes identity, and the
   * server hands over a new (deep-equal) rules object on every route refresh.
   * Seeding it with the answers given so far — rather than with the ones held
   * at mount — keeps a rebuild from silently resetting the user's footprint to
   * the model defaults mid-test.
   */
  const situation = initialSituation ?? situationFromUser ?? EMPTY_SITUATION

  const simulator = useMemo(
    () =>
      isServerSide()
        ? undefined
        : createSimulator({
            rules,
            situation,
            foldedSteps: foldedStepsFromUser,
            root,
            logger,
          }),
    // The situation seeds a rebuild; it is not what triggers one.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [rules, root]
  )

  return (
    <SimulatorContext.Provider value={simulator}>
      {children}
    </SimulatorContext.Provider>
  )
}
