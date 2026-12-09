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
  createAnswerDrafts,
  createModel,
  createSimulator,
  type AnswerDraftMap,
  type AnswerDrafts,
  type SimulationState,
  type Simulator,
} from '@nosgestesclimat/simulator'
import { type PropsWithChildren, useCallback, useMemo, useState } from 'react'
import { AnswerDraftsContext, SimulatorContext } from './context'

const logger = _logger.child({ scope: 'site.engine.simulator' })
const EMPTY_DRAFTS: AnswerDraftMap = {}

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
  // Falls back to an empty situation on routes without an active simulation.
  const simulation = useOptionalSimulation()
  const { setSimulation } = useUser()
  const situation = initialSituation ?? simulation?.situation ?? EMPTY_SITUATION
  const foldedSteps = simulation?.foldedSteps ?? EMPTY_FOLDED_STEPS
  const simulationId = simulation?.id

  // Scope drafts to the active simulation id so switching simulations drops them synchronously.
  const [draftState, setDraftState] = useState<{
    simulationId: string | undefined
    entries: AnswerDraftMap
  }>({ simulationId, entries: EMPTY_DRAFTS })

  const drafts =
    draftState.simulationId === simulationId ? draftState.entries : EMPTY_DRAFTS

  const setDrafts = useCallback(
    (updater: (prev: AnswerDraftMap) => AnswerDraftMap) => {
      setDraftState((prev) => {
        const current =
          prev.simulationId === simulationId ? prev.entries : EMPTY_DRAFTS
        const next = updater(current)
        if (next === current && prev.simulationId === simulationId) return prev
        return { simulationId, entries: next }
      })
    },
    [simulationId]
  )

  const model = useMemo(
    () => (isServerSide() ? undefined : createModel({ rules, root, logger })),
    [rules, root]
  )

  const setState = useCallback(
    (updater: (prev: SimulationState) => SimulationState) => {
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
    [setSimulation]
  )

  const simulator = useMemo<Simulator | undefined>(
    () =>
      model &&
      createSimulator({
        model,
        state: { situation, foldedSteps },
        setState,
      }),
    [model, situation, foldedSteps, setState]
  )

  const answerDrafts = useMemo<AnswerDrafts | undefined>(
    () =>
      simulator &&
      createAnswerDrafts({
        simulator,
        drafts,
        setDrafts,
      }),
    [simulator, drafts, setDrafts]
  )

  return (
    <SimulatorContext.Provider value={simulator}>
      <AnswerDraftsContext.Provider value={answerDrafts}>
        {children}
      </AnswerDraftsContext.Provider>
    </SimulatorContext.Provider>
  )
}
