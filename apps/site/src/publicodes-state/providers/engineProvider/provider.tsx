'use client'

import _logger from '@/logger/logger.browser'
import {
  EMPTY_FOLDED_STEPS,
  EMPTY_SITUATION,
  useOptionalSimulation,
} from '@/publicodes-state/hooks/useCurrentSimulation/useCurrentSimulation'
import useUser from '@/publicodes-state/hooks/useUser/useUser'
import type { Situation } from '@/publicodes-state/types'
import { isServerSide } from '@/utils/nextjs/isServerSide'
import type { DottedName, NGCRules } from '@incubateur-ademe/nosgestesclimat'
import {
  createModel,
  createSimulator,
  type SimulationStateUpdater,
} from '@nosgestesclimat/simulator'
import {
  type PropsWithChildren,
  useCallback,
  useEffect,
  useMemo,
} from 'react'
import { SimulatorContext } from './context'
import { createDraftsStore, DraftsContext } from './drafts'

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
  const simulation = useOptionalSimulation()
  const { setSimulation } = useUser()
  const situation = initialSituation ?? simulation?.situation ?? EMPTY_SITUATION
  const foldedSteps = simulation?.foldedSteps ?? EMPTY_FOLDED_STEPS

  const drafts = useMemo(() => createDraftsStore(), [])

  const simulationId = simulation?.id
  useEffect(() => {
    drafts.clear()
  }, [drafts, simulationId])

  const model = useMemo(
    () => (isServerSide() ? undefined : createModel({ rules, root, logger })),
    [rules, root]
  )

  const setState = useCallback<SimulationStateUpdater>(
    (updater) => {
      drafts.clear()
      setSimulation((prev) => {
        if (!prev) return prev
        const next = updater({
          situation: prev.situation,
          foldedSteps: prev.foldedSteps,
        })
        return {
          ...prev,
          situation: next.situation,
          foldedSteps: next.foldedSteps,
        }
      })
    },
    [drafts, setSimulation]
  )

  const simulator = useMemo(
    () =>
      model
        ? createSimulator({
            model,
            state: { situation, foldedSteps },
            setState,
          })
        : undefined,
    [model, situation, foldedSteps, setState]
  )

  return (
    <DraftsContext.Provider value={drafts}>
      <SimulatorContext.Provider value={simulator}>
        {children}
      </SimulatorContext.Provider>
    </DraftsContext.Provider>
  )
}
